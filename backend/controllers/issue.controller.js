import mongoose from 'mongoose';
import { IssueRecord } from '../models/IssueRecord.js';
import { Book } from '../models/Book.js';
import { User } from '../models/User.js';
import { Reservation } from '../models/Reservation.js';

const MAX_BORROW_CAP = 3;
const MAX_RENEW_COUNT = 2;
const DEFAULT_LOAN_DAYS = 14;
const DAILY_FINE_RATE = Number(process.env.DAILY_FINE_RATE) || 5;

/**
 * Issue a book to a library member
 * Guard: librarian, admin
 * Enforces borrowing caps, member verification, and atomic inventory decrement
 */
export const issueBook = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const { bookId, userId, memberId, dueDays = DEFAULT_LOAN_DAYS } = req.body;

    // 1. Resolve Target User
    let targetUser;
    if (userId) {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_ID', message: 'Valid user ID is required' },
        });
      }
      targetUser = await User.findById(userId);
    } else if (memberId) {
      targetUser = await User.findOne({ memberId: memberId.trim().toUpperCase() });
    }

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'Member account not found' },
      });
    }

    if (!targetUser.isActive) {
      return res.status(400).json({
        success: false,
        error: { code: 'ACCOUNT_SUSPENDED', message: 'Member account is currently suspended' },
      });
    }

    // 2. Resolve Target Book
    if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_ID', message: 'Valid book ID is required' },
      });
    }

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({
        success: false,
        error: { code: 'BOOK_NOT_FOUND', message: 'Requested book not found in catalogue' },
      });
    }

    // 3. Enforce Per-Member Borrowing Cap
    const activeLoansCount = await IssueRecord.countDocuments({
      userId: targetUser._id,
      status: { $in: ['active', 'overdue'] },
    });

    if (activeLoansCount >= MAX_BORROW_CAP) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'BORROW_CAP_EXCEEDED',
          message: `Member has reached the maximum borrowing limit (${MAX_BORROW_CAP} active books).`,
        },
      });
    }

    // 4. Prevent Duplicate Loan of Same Title
    const existingLoan = await IssueRecord.findOne({
      userId: targetUser._id,
      bookId: book._id,
      status: { $in: ['active', 'overdue'] },
    });

    if (existingLoan) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'DUPLICATE_LOAN',
          message: 'Member already has an active loan for this book.',
        },
      });
    }

    // 5. Execute Atomic Conditional Decrement within Transaction
    let createdIssue;
    await session.withTransaction(async () => {
      // Atomic find and decrement - only succeeds if availableCopies > 0
      const updatedBook = await Book.findOneAndUpdate(
        { _id: book._id, availableCopies: { $gt: 0 } },
        { $inc: { availableCopies: -1 } },
        { session, new: true }
      );

      if (!updatedBook) {
        const error = new Error('No physical copies currently available for issue.');
        error.code = 'OUT_OF_STOCK';
        error.status = 409;
        throw error;
      }

      const dueAtDate = new Date(Date.now() + Math.max(1, Number(dueDays)) * 86400000);

      const [record] = await IssueRecord.create(
        [
          {
            bookId: updatedBook._id,
            userId: targetUser._id,
            issuedAt: new Date(),
            dueAt: dueAtDate,
            status: 'active',
          },
        ],
        { session }
      );

      // If user had an active reservation for this book, mark it fulfilled and re-index queue
      const existingRes = await Reservation.findOne({
        bookId: updatedBook._id,
        userId: targetUser._id,
        status: { $in: ['waiting', 'notified'] },
      }).session(session);

      if (existingRes) {
        const oldPos = existingRes.position;
        existingRes.status = 'fulfilled';
        await existingRes.save({ session });

        await Reservation.updateMany(
          {
            bookId: updatedBook._id,
            status: { $in: ['waiting', 'notified'] },
            position: { $gt: oldPos },
          },
          { $inc: { position: -1 } },
          { session }
        );
      }

      createdIssue = record;
    });

    // Populate references for client response
    const populated = await IssueRecord.findById(createdIssue._id)
      .populate('bookId', 'title author isbn coverUrl shelfLocation')
      .populate('userId', 'name email memberId');

    return res.status(201).json({
      success: true,
      message: 'Book issued successfully.',
      data: populated,
    });
  } catch (err) {
    if (err.code === 'OUT_OF_STOCK') {
      return res.status(409).json({
        success: false,
        error: { code: 'OUT_OF_STOCK', message: err.message },
      });
    }
    next(err);
  } finally {
    session.endSession();
  }
};

/**
 * Return an issued book
 * Guard: librarian, admin
 * Calculates overdue fines, marks returnedAt, and atomically increments availableCopies
 */
export const returnBook = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_ID', message: 'Valid issue record ID is required' },
      });
    }

    const issue = await IssueRecord.findById(id);
    if (!issue) {
      return res.status(404).json({
        success: false,
        error: { code: 'ISSUE_NOT_FOUND', message: 'Circulation record not found' },
      });
    }

    if (issue.status === 'returned') {
      return res.status(400).json({
        success: false,
        error: { code: 'ALREADY_RETURNED', message: 'This book has already been marked as returned.' },
      });
    }

    const returnedAt = new Date();
    let fineAmount = 0;

    // Server-side overdue date math
    if (returnedAt > issue.dueAt) {
      const overdueDays = Math.max(1, Math.floor((returnedAt.getTime() - issue.dueAt.getTime()) / 86400000));
      fineAmount = overdueDays * DAILY_FINE_RATE;
    }

    let notifiedReservation = null;

    await session.withTransaction(async () => {
      // 1. Atomically return copy to inventory
      await Book.findByIdAndUpdate(
        issue.bookId,
        { $inc: { availableCopies: 1 } },
        { session }
      );

      // 2. Mark issue record as returned
      issue.returnedAt = returnedAt;
      issue.status = 'returned';
      issue.fineAmount = fineAmount;
      await issue.save({ session });

      // 3. FIFO Reservation Queue Notification
      const nextInQueue = await Reservation.findOne({
        bookId: issue.bookId,
        status: 'waiting',
      })
        .sort({ position: 1 })
        .session(session);

      if (nextInQueue) {
        nextInQueue.status = 'notified';
        nextInQueue.notifiedAt = new Date();
        nextInQueue.expiresAt = new Date(Date.now() + 48 * 3600000); // 48-hour pickup window
        await nextInQueue.save({ session });
        notifiedReservation = nextInQueue;
      }
    });

    const populated = await IssueRecord.findById(issue._id)
      .populate('bookId', 'title author isbn coverUrl shelfLocation')
      .populate('userId', 'name email memberId');

    return res.status(200).json({
      success: true,
      message: fineAmount > 0
        ? `Book returned with late fee of ₹${fineAmount}.`
        : 'Book returned successfully on time.',
      data: {
        issue: populated,
        fineAmount,
        isOverdue: fineAmount > 0,
        reservationNotified: notifiedReservation
          ? {
              id: notifiedReservation._id,
              userId: notifiedReservation.userId,
              expiresAt: notifiedReservation.expiresAt,
            }
          : null,
      },
    });
  } catch (err) {
    next(err);
  } finally {
    session.endSession();
  }
};

/**
 * Renew an active book loan
 * Guard: member (own loan), librarian, admin
 */
export const renewBook = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_ID', message: 'Valid issue record ID is required' },
      });
    }

    const issue = await IssueRecord.findById(id);
    if (!issue) {
      return res.status(404).json({
        success: false,
        error: { code: 'ISSUE_NOT_FOUND', message: 'Circulation record not found' },
      });
    }

    // Authorization: member can only renew their own loan
    if (req.user.role === 'member' && issue.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'You can only renew your own book loans' },
      });
    }

    if (issue.status === 'returned') {
      return res.status(400).json({
        success: false,
        error: { code: 'ALREADY_RETURNED', message: 'Cannot renew a book that has already been returned' },
      });
    }

    if (issue.renewCount >= MAX_RENEW_COUNT) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'RENEW_LIMIT_REACHED',
          message: `Maximum renewal limit (${MAX_RENEW_COUNT} renewals) reached for this loan.`,
        },
      });
    }

    // Extend due date by 14 days from current due date (or now, whichever is later)
    const baseDate = issue.dueAt > new Date() ? issue.dueAt : new Date();
    issue.dueAt = new Date(baseDate.getTime() + DEFAULT_LOAN_DAYS * 86400000);
    issue.renewCount += 1;
    issue.status = 'active';
    await issue.save();

    const populated = await IssueRecord.findById(issue._id)
      .populate('bookId', 'title author isbn coverUrl shelfLocation')
      .populate('userId', 'name email memberId');

    return res.status(200).json({
      success: true,
      message: `Book loan renewed until ${issue.dueAt.toLocaleDateString()}. (Renewal ${issue.renewCount}/${MAX_RENEW_COUNT})`,
      data: populated,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Settle / Pay overdue fine
 * Guard: librarian, admin
 */
export const payFine = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { paymentMethod = 'cash' } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_ID', message: 'Valid issue record ID is required' },
      });
    }

    const issue = await IssueRecord.findById(id)
      .populate('bookId', 'title author isbn')
      .populate('userId', 'name email memberId');

    if (!issue) {
      return res.status(404).json({
        success: false,
        error: { code: 'ISSUE_NOT_FOUND', message: 'Circulation record not found' },
      });
    }

    if (issue.finePaid) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'ALREADY_PAID',
          message: `Fine for this loan has already been settled on ${issue.paidAt ? new Date(issue.paidAt).toLocaleDateString() : 'record'}.`,
        },
      });
    }

    // Determine outstanding fine amount
    let outstandingFine = issue.fineAmount;
    if (issue.status !== 'returned' && new Date() > issue.dueAt) {
      outstandingFine = issue.accruedFine;
      issue.fineAmount = outstandingFine;
    }

    if (outstandingFine <= 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'NO_FINE_DUE', message: 'No late fee or fine is due on this loan.' },
      });
    }

    // Generate unique verifiable institutional receipt ID
    const receiptNumber = Math.floor(100000 + Math.random() * 900000);
    const receiptId = `REC-${new Date().getFullYear()}-${receiptNumber}`;

    issue.finePaid = true;
    issue.paidAt = new Date();
    issue.paymentMethod = ['cash', 'upi', 'card', 'waiver'].includes(paymentMethod)
      ? paymentMethod
      : 'cash';
    issue.receiptId = receiptId;
    await issue.save();

    return res.status(200).json({
      success: true,
      message: `Fine of ₹${outstandingFine} successfully settled. Receipt: ${receiptId}`,
      data: {
        issue,
        receipt: {
          receiptId,
          amountPaid: outstandingFine,
          paymentMethod: issue.paymentMethod,
          paidAt: issue.paidAt,
          member: issue.userId,
          book: issue.bookId,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * List all overdue loans with dynamically accrued fine calculations
 * Guard: librarian, admin
 */
export const getOverdueIssues = async (req, res, next) => {
  try {
    const now = new Date();

    // Query both actively overdue loans and returned loans with unpaid fines
    const query = {
      $or: [
        { status: 'active', dueAt: { $lt: now } },
        { status: 'returned', fineAmount: { $gt: 0 }, finePaid: false },
      ],
    };

    const overdueRecords = await IssueRecord.find(query)
      .sort({ dueAt: 1 })
      .populate('bookId', 'title author isbn coverUrl shelfLocation')
      .populate('userId', 'name email memberId');

    let totalAccruedFineAmount = 0;
    const formatted = overdueRecords.map((rec) => {
      const isReturned = rec.status === 'returned';
      const referenceDate = isReturned ? rec.returnedAt : now;
      const overdueMs = Math.max(0, referenceDate.getTime() - rec.dueAt.getTime());
      const daysOverdue = Math.max(1, Math.floor(overdueMs / 86400000));
      const fineToPay = isReturned ? rec.fineAmount : rec.accruedFine;

      if (!rec.finePaid) {
        totalAccruedFineAmount += fineToPay;
      }

      return {
        _id: rec._id,
        book: rec.bookId,
        member: rec.userId,
        issuedAt: rec.issuedAt,
        dueAt: rec.dueAt,
        returnedAt: rec.returnedAt,
        status: rec.status,
        daysOverdue,
        fineAmount: fineToPay,
        finePaid: rec.finePaid,
        receiptId: rec.receiptId,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        records: formatted,
        totalOverdue: formatted.length,
        totalUnpaidFines: totalAccruedFineAmount,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * List all circulation records with filtering & pagination
 * Guard: librarian, admin
 */
export const getIssues = async (req, res, next) => {
  try {
    const { status, userId, bookId, page = 1, limit = 20 } = req.query;

    const query = {};
    if (status && ['active', 'returned', 'overdue'].includes(status)) {
      query.status = status;
    }
    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      query.userId = userId;
    }
    if (bookId && mongoose.Types.ObjectId.isValid(bookId)) {
      query.bookId = bookId;
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [issues, total] = await Promise.all([
      IssueRecord.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('bookId', 'title author isbn coverUrl shelfLocation')
        .populate('userId', 'name email memberId'),
      IssueRecord.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        issues,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get active loans, history, and outstanding balance for authenticated user
 * Guard: authenticate
 */
export const getMyIssues = async (req, res, next) => {
  try {
    const issues = await IssueRecord.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('bookId', 'title author isbn coverUrl shelfLocation category')
      .lean();

    const active = issues.filter((i) => i.status !== 'returned');
    const returned = issues.filter((i) => i.status === 'returned');

    // Calculate total unpaid fines
    let totalUnpaidFine = 0;
    let overdueCount = 0;
    const now = new Date();

    issues.forEach((i) => {
      if (!i.finePaid) {
        if (i.status === 'returned') {
          totalUnpaidFine += i.fineAmount || 0;
        } else if (now > i.dueAt) {
          totalUnpaidFine += i.accruedFine || 0;
          overdueCount += 1;
        }
      }
    });

    return res.status(200).json({
      success: true,
      data: {
        active,
        history: returned,
        totalActive: active.length,
        totalHistory: returned.length,
        totalUnpaidFine,
        overdueCount,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get circulation statistics
 * Guard: librarian, admin
 */
export const getCirculationStats = async (req, res, next) => {
  try {
    const now = new Date();
    const [totalActive, totalReturned, overdueCount, unpaidFinesAgg] = await Promise.all([
      IssueRecord.countDocuments({ status: 'active' }),
      IssueRecord.countDocuments({ status: 'returned' }),
      IssueRecord.countDocuments({ status: 'active', dueAt: { $lt: now } }),
      IssueRecord.aggregate([
        { $match: { finePaid: false, fineAmount: { $gt: 0 } } },
        { $group: { _id: null, total: { $sum: '$fineAmount' } } },
      ]),
    ]);

    const totalFinesRecorded = unpaidFinesAgg[0]?.total || 0;

    return res.status(200).json({
      success: true,
      data: {
        activeLoans: totalActive,
        returnedLoans: totalReturned,
        overdueLoans: overdueCount,
        totalUnpaidFines: totalFinesRecorded,
      },
    });
  } catch (err) {
    next(err);
  }
};

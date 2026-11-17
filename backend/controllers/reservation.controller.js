import mongoose from 'mongoose';
import { Reservation } from '../models/Reservation.js';
import { Book } from '../models/Book.js';
import { User } from '../models/User.js';
import { IssueRecord } from '../models/IssueRecord.js';

/**
 * Create a new book reservation
 * Guard: protect (all authenticated roles)
 * Rules:
 * - Only permitted if book has 0 available physical copies
 * - Member cannot already have an active loan for this book
 * - Member cannot already have an active reservation for this book
 * - Assigned next FIFO position in queue
 */
export const createReservation = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const { bookId, userId: requestedUserId, notes } = req.body;

    if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_BOOK_ID',
          message: 'A valid book ID is required.',
        },
      });
    }

    // Determine target member
    let targetUserId = req.user._id;
    if (requestedUserId) {
      if (!['librarian', 'admin'].includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Only library staff can reserve titles on behalf of other patrons.',
          },
        });
      }
      if (!mongoose.Types.ObjectId.isValid(requestedUserId)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_USER_ID',
            message: 'A valid member user ID is required.',
          },
        });
      }
      targetUserId = requestedUserId;
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'Target member record does not exist.',
        },
      });
    }

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'BOOK_NOT_FOUND',
          message: 'Book not found in library catalogue.',
        },
      });
    }

    // Guard: Only allowed when 0 copies available
    if (book.availableCopies > 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'COPIES_AVAILABLE',
          message: `This title currently has ${book.availableCopies} available copy/copies. Physical holdings can be issued directly without reservation.`,
        },
      });
    }

    // Guard: Check active loan
    const activeLoan = await IssueRecord.findOne({
      userId: targetUserId,
      bookId,
      status: 'active',
    });
    if (activeLoan) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'ACTIVE_LOAN_EXISTS',
          message: 'Member already holds an active loan for this book.',
        },
      });
    }

    // Guard: Check active reservation
    const existingReservation = await Reservation.findOne({
      userId: targetUserId,
      bookId,
      status: { $in: ['waiting', 'notified'] },
    });
    if (existingReservation) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'DUPLICATE_RESERVATION',
          message: `Member already holds active reservation position #${existingReservation.position} for this title.`,
        },
      });
    }

    let createdReservation;
    await session.withTransaction(async () => {
      const activeCount = await Reservation.countDocuments({
        bookId,
        status: { $in: ['waiting', 'notified'] },
      }).session(session);

      const position = activeCount + 1;

      const [resDoc] = await Reservation.create(
        [
          {
            bookId,
            userId: targetUserId,
            position,
            status: 'waiting',
            notes: notes || '',
          },
        ],
        { session }
      );

      createdReservation = resDoc;
    });

    const populated = await Reservation.findById(createdReservation._id)
      .populate('bookId', 'title author isbn coverUrl shelfLocation availableCopies totalCopies')
      .populate('userId', 'name email memberId');

    return res.status(201).json({
      success: true,
      message: `Reservation placed successfully. You are position #${populated.position} in the waitlist queue.`,
      data: populated,
    });
  } catch (err) {
    next(err);
  } finally {
    session.endSession();
  }
};

/**
 * Cancel an active reservation and re-index subsequent queue positions
 * Guard: protect (owner or librarian/admin)
 */
export const cancelReservation = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_ID',
          message: 'A valid reservation record ID is required.',
        },
      });
    }

    const reservation = await Reservation.findById(id);
    if (!reservation) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'RESERVATION_NOT_FOUND',
          message: 'Reservation record not found.',
        },
      });
    }

    const isOwner = reservation.userId.toString() === req.user._id.toString();
    const isStaff = ['librarian', 'admin'].includes(req.user.role);

    if (!isOwner && !isStaff) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'You are not authorized to cancel this reservation.',
        },
      });
    }

    if (reservation.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'ALREADY_CANCELLED',
          message: 'This reservation has already been cancelled.',
        },
      });
    }

    if (reservation.status === 'fulfilled') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'ALREADY_FULFILLED',
          message: 'Fulfilled reservations cannot be cancelled.',
        },
      });
    }

    const oldPosition = reservation.position;
    const targetBookId = reservation.bookId;

    await session.withTransaction(async () => {
      reservation.status = 'cancelled';
      await reservation.save({ session });

      // Re-index subsequent active reservations so queue has no gaps
      await Reservation.updateMany(
        {
          bookId: targetBookId,
          status: { $in: ['waiting', 'notified'] },
          position: { $gt: oldPosition },
        },
        { $inc: { position: -1 } },
        { session }
      );
    });

    return res.status(200).json({
      success: true,
      message: 'Reservation cancelled successfully. Queue positions have been re-indexed.',
      data: {
        id: reservation._id,
        status: 'cancelled',
      },
    });
  } catch (err) {
    next(err);
  } finally {
    session.endSession();
  }
};

/**
 * Get reservations for currently authenticated member
 * Guard: protect
 */
export const getMyReservations = async (req, res, next) => {
  try {
    const reservations = await Reservation.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('bookId', 'title author isbn coverUrl shelfLocation availableCopies totalCopies')
      .lean();

    return res.status(200).json({
      success: true,
      count: reservations.length,
      data: reservations,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get active reservation queue for a specific book
 * Guard: librarian, admin
 */
export const getBookReservations = async (req, res, next) => {
  try {
    const { bookId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(bookId)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_BOOK_ID',
          message: 'A valid book ID is required.',
        },
      });
    }

    const reservations = await Reservation.find({
      bookId,
      status: { $in: ['waiting', 'notified'] },
    })
      .sort({ position: 1 })
      .populate('userId', 'name email memberId');

    return res.status(200).json({
      success: true,
      count: reservations.length,
      data: reservations,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get all reservations across the institution with filtering
 * Guard: librarian, admin
 */
export const getAllReservations = async (req, res, next) => {
  try {
    const { status, bookId } = req.query;
    const filter = {};

    if (status) {
      filter.status = status;
    }
    if (bookId && mongoose.Types.ObjectId.isValid(bookId)) {
      filter.bookId = bookId;
    }

    const reservations = await Reservation.find(filter)
      .sort({ createdAt: -1 })
      .populate('bookId', 'title author isbn coverUrl shelfLocation availableCopies totalCopies')
      .populate('userId', 'name email memberId');

    return res.status(200).json({
      success: true,
      count: reservations.length,
      data: reservations,
    });
  } catch (err) {
    next(err);
  }
};

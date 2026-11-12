import mongoose from 'mongoose';
import { IssueRecord } from '../models/IssueRecord.js';
import { Book } from '../models/Book.js';
import { User } from '../models/User.js';
import { Reservation } from '../models/Reservation.js';

/**
 * Get Top Most Borrowed Books
 * Aggregation Pipeline: $group by bookId, $sort count desc, $limit 10, $lookup book metadata
 * Guard: librarian, admin
 */
export const getPopularBooks = async (req, res, next) => {
  try {
    const limit = Math.min(25, Math.max(1, Number(req.query.limit) || 10));

    const pipeline = [
      {
        $group: {
          _id: '$bookId',
          totalLoans: { $sum: 1 },
          activeLoans: {
            $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] },
          },
          returnedLoans: {
            $sum: { $cond: [{ $eq: ['$status', 'returned'] }, 1, 0] },
          },
        },
      },
      { $sort: { totalLoans: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: 'books',
          localField: '_id',
          foreignField: '_id',
          as: 'book',
        },
      },
      { $unwind: '$book' },
      {
        $project: {
          _id: 1,
          totalLoans: 1,
          activeLoans: 1,
          returnedLoans: 1,
          title: '$book.title',
          author: '$book.author',
          category: '$book.category',
          isbn: '$book.isbn',
          coverUrl: '$book.coverUrl',
          shelfLocation: '$book.shelfLocation',
          availableCopies: '$book.availableCopies',
          totalCopies: '$book.totalCopies',
        },
      },
    ];

    const results = await IssueRecord.aggregate(pipeline);

    return res.status(200).json({
      success: true,
      count: results.length,
      data: results,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get Comprehensive Institutional Circulation Metrics & Trends
 * Aggregation Pipeline: $facet for multi-dimensional statistical summaries
 * Guard: librarian, admin
 */
export const getCirculationMetrics = async (req, res, next) => {
  try {
    const [statsFacet] = await IssueRecord.aggregate([
      {
        $facet: {
          statusBreakdown: [
            {
              $group: {
                _id: '$status',
                count: { $sum: 1 },
              },
            },
          ],
          financialFines: [
            {
              $group: {
                _id: null,
                totalFinesAccrued: { $sum: '$fineAmount' },
                totalFinesCollected: {
                  $sum: { $cond: ['$finePaid', '$fineAmount', 0] },
                },
                totalFinesPending: {
                  $sum: { $cond: ['$finePaid', 0, '$fineAmount'] },
                },
                settledTransactionsCount: {
                  $sum: { $cond: ['$finePaid', 1, 0] },
                },
              },
            },
          ],
          categoryBreakdown: [
            {
              $lookup: {
                from: 'books',
                localField: 'bookId',
                foreignField: '_id',
                as: 'book',
              },
            },
            { $unwind: '$book' },
            {
              $group: {
                _id: '$book.category',
                loanCount: { $sum: 1 },
              },
            },
            { $sort: { loanCount: -1 } },
          ],
        },
      },
    ]);

    // Format status breakdown map
    const statusMap = { active: 0, returned: 0, overdue: 0 };
    if (statsFacet?.statusBreakdown) {
      statsFacet.statusBreakdown.forEach((s) => {
        if (s._id) statusMap[s._id] = s.count;
      });
    }

    const fines = statsFacet?.financialFines?.[0] || {
      totalFinesAccrued: 0,
      totalFinesCollected: 0,
      totalFinesPending: 0,
      settledTransactionsCount: 0,
    };

    const categories = statsFacet?.categoryBreakdown || [];

    // Count active waitlist reservations
    const activeWaitlistCount = await Reservation.countDocuments({
      status: { $in: ['waiting', 'notified'] },
    });

    return res.status(200).json({
      success: true,
      data: {
        totalCirculationRecords: (statusMap.active || 0) + (statusMap.returned || 0) + (statusMap.overdue || 0),
        status: statusMap,
        fines,
        categories,
        activeWaitlistCount,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get Overdue Exposure Analysis
 * Aggregates all currently overdue loans grouped by overdue severity bands
 * Guard: librarian, admin
 */
export const getOverdueReport = async (req, res, next) => {
  try {
    const now = new Date();

    const overdueRecords = await IssueRecord.aggregate([
      {
        $match: {
          status: 'active',
          dueAt: { $lt: now },
        },
      },
      {
        $lookup: {
          from: 'books',
          localField: 'bookId',
          foreignField: '_id',
          as: 'book',
        },
      },
      { $unwind: '$book' },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 1,
          issuedAt: 1,
          dueAt: 1,
          daysOverdue: {
            $max: [
              1,
              {
                $floor: {
                  $divide: [{ $subtract: [now, '$dueAt'] }, 86400000],
                },
              },
            ],
          },
          book: {
            _id: '$book._id',
            title: '$book.title',
            author: '$book.author',
            isbn: '$book.isbn',
            shelfLocation: '$book.shelfLocation',
          },
          borrower: {
            _id: '$user._id',
            name: '$user.name',
            email: '$user.email',
            memberId: '$user.memberId',
          },
        },
      },
      {
        $sort: { daysOverdue: -1 },
      },
    ]);

    const bands = {
      minor_1_to_3_days: 0,
      moderate_4_to_7_days: 0,
      severe_8_plus_days: 0,
    };

    let totalPotentialFines = 0;
    const rate = Number(process.env.DAILY_FINE_RATE) || 5;

    overdueRecords.forEach((rec) => {
      const fine = rec.daysOverdue * rate;
      totalPotentialFines += fine;
      rec.accruedFine = fine;

      if (rec.daysOverdue <= 3) {
        bands.minor_1_to_3_days += 1;
      } else if (rec.daysOverdue <= 7) {
        bands.moderate_4_to_7_days += 1;
      } else {
        bands.severe_8_plus_days += 1;
      }
    });

    return res.status(200).json({
      success: true,
      count: overdueRecords.length,
      data: {
        totalOverdue: overdueRecords.length,
        totalPotentialFines,
        bands,
        records: overdueRecords,
      },
    });
  } catch (err) {
    next(err);
  }
};

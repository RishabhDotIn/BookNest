import cron from 'node-cron';
import { IssueRecord } from '../models/IssueRecord.js';
import { Reservation } from '../models/Reservation.js';
import { Book } from '../models/Book.js';
import { User } from '../models/User.js';
import {
  sendDueReminderEmail,
  sendOverdueNoticeEmail,
  sendHoldReadyEmail,
} from './email.service.js';

const DAILY_FINE_RATE = Number(process.env.DAILY_FINE_RATE) || 5;

/**
 * Core Institutional Maintenance Sweep
 * - Sweeps overdue loans and sends delinquency notifications
 * - Sweeps loans due in <= 48 hours and sends courtesy reminders
 * - Sweeps expired reservation holds and promotes next waitlist patron in FIFO order
 */
export const runMaintenanceSweep = async () => {
  const now = new Date();
  const summary = {
    timestamp: now.toISOString(),
    overdueNoticesSent: 0,
    dueRemindersSent: 0,
    expiredHoldsProcessed: 0,
    nextWaitlistPromoted: 0,
  };

  try {
    // 1. Overdue Loan Sweep
    const overdueLoans = await IssueRecord.find({
      status: 'active',
      dueAt: { $lt: now },
    })
      .populate('userId', 'name email memberId')
      .populate('bookId', 'title');

    for (const loan of overdueLoans) {
      if (!loan.userId?.email || !loan.bookId) continue;
      const overdueDays = Math.max(
        1,
        Math.floor((now.getTime() - new Date(loan.dueAt).getTime()) / 86400000)
      );
      const accruedFine = overdueDays * DAILY_FINE_RATE;

      try {
        await sendOverdueNoticeEmail({
          to: loan.userId.email,
          memberName: loan.userId.name,
          bookTitle: loan.bookId.title,
          dueAt: loan.dueAt,
          overdueDays,
          fineAmount: accruedFine,
        });
        summary.overdueNoticesSent += 1;
      } catch (err) {
        console.error(`Failed to send overdue email to ${loan.userId.email}:`, err.message);
      }
    }

    // 2. Upcoming Due-Date Reminders (Due in the next 48 hours)
    const in48Hours = new Date(now.getTime() + 48 * 3600000);
    const upcomingLoans = await IssueRecord.find({
      status: 'active',
      dueAt: { $gte: now, $lte: in48Hours },
    })
      .populate('userId', 'name email')
      .populate('bookId', 'title');

    for (const loan of upcomingLoans) {
      if (!loan.userId?.email || !loan.bookId) continue;
      const daysRemaining = Math.max(
        1,
        Math.ceil((new Date(loan.dueAt).getTime() - now.getTime()) / 86400000)
      );

      try {
        await sendDueReminderEmail({
          to: loan.userId.email,
          memberName: loan.userId.name,
          bookTitle: loan.bookId.title,
          dueAt: loan.dueAt,
          daysRemaining,
        });
        summary.dueRemindersSent += 1;
      } catch (err) {
        console.error(`Failed to send reminder email to ${loan.userId.email}:`, err.message);
      }
    }

    // 3. Expired Reservation Holds Sweep
    // If a hold was notified and 48 hours elapsed without checkout, cancel and promote next patron
    const expiredHolds = await Reservation.find({
      status: 'notified',
      expiresAt: { $lt: now },
    })
      .populate('bookId', 'title availableCopies')
      .populate('userId', 'name email');

    for (const hold of expiredHolds) {
      hold.status = 'cancelled';
      hold.notes = 'Hold expired after 48-hour pickup window.';
      await hold.save();
      summary.expiredHoldsProcessed += 1;

      // Find next in queue for this book
      const nextPatron = await Reservation.findOne({
        bookId: hold.bookId._id,
        status: 'waiting',
      })
        .sort({ position: 1 })
        .populate('userId', 'name email');

      if (nextPatron) {
        nextPatron.status = 'notified';
        nextPatron.notifiedAt = new Date();
        nextPatron.expiresAt = new Date(now.getTime() + 48 * 3600000);
        await nextPatron.save();

        summary.nextWaitlistPromoted += 1;

        if (nextPatron.userId?.email) {
          try {
            await sendHoldReadyEmail({
              to: nextPatron.userId.email,
              memberName: nextPatron.userId.name,
              bookTitle: hold.bookId.title,
              expiresAt: nextPatron.expiresAt,
            });
          } catch (e) {
            // Silently continue
          }
        }
      }
    }

    console.log('[CRON SWEEP COMPLETED]', JSON.stringify(summary));
  } catch (err) {
    console.error('[CRON SWEEP ERROR]', err);
  }

  return summary;
};

/**
 * Initialize Background Scheduler
 */
export const startCronJobs = () => {
  if (process.env.NODE_ENV === 'test') return;

  // Run every night at 00:00 (Midnight)
  cron.schedule('0 0 * * *', async () => {
    console.log('[CRON] Executing scheduled daily midnight circulation maintenance sweep...');
    await runMaintenanceSweep();
  });

  console.log('[CRON] Automated circulation reminder & expired hold scheduler initialized.');
};

import mongoose from 'mongoose';
// Ensure referenced models are registered in Mongoose schema registry before population
import './Book.js';
import './User.js';

const issueRecordSchema = new mongoose.Schema(
  {
    bookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: [true, 'Book ID is required'],
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    issuedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    dueAt: {
      type: Date,
      required: [true, 'Due date is required'],
      index: true,
    },
    returnedAt: {
      type: Date,
      default: null,
    },
    renewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    fineAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    finePaid: {
      type: Boolean,
      default: false,
      index: true,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'upi', 'card', 'waiver', null],
      default: null,
    },
    receiptId: {
      type: String,
      default: null,
      sparse: true,
    },
    status: {
      type: String,
      enum: ['active', 'returned', 'overdue'],
      default: 'active',
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Performance compound indexes
issueRecordSchema.index({ userId: 1, status: 1 });
issueRecordSchema.index({ bookId: 1, status: 1 });
issueRecordSchema.index({ status: 1, dueAt: 1 });
issueRecordSchema.index({ finePaid: 1, fineAmount: 1 });
issueRecordSchema.index({ createdAt: -1 });

// Virtual to determine if current loan is actively overdue
issueRecordSchema.virtual('isOverdue').get(function () {
  if (this.status === 'returned') return false;
  return new Date() > this.dueAt;
});

// Virtual to calculate dynamically accrued fine for active loans
issueRecordSchema.virtual('accruedFine').get(function () {
  if (this.status === 'returned') {
    return this.fineAmount;
  }
  const now = new Date();
  if (now > this.dueAt) {
    const overdueDays = Math.max(1, Math.floor((now.getTime() - this.dueAt.getTime()) / 86400000));
    const dailyRate = Number(process.env.DAILY_FINE_RATE) || 5;
    return overdueDays * dailyRate;
  }
  return 0;
});

issueRecordSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export const IssueRecord = mongoose.model('IssueRecord', issueRecordSchema);

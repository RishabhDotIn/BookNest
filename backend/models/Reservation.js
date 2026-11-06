import mongoose from 'mongoose';
import './Book.js';
import './User.js';

const reservationSchema = new mongoose.Schema(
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
    position: {
      type: Number,
      required: [true, 'Queue position is required'],
      min: 1,
    },
    status: {
      type: String,
      enum: ['waiting', 'notified', 'fulfilled', 'cancelled'],
      default: 'waiting',
      index: true,
    },
    notifiedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for queue ordering, user active reservations, and expiry sweeps
reservationSchema.index({ bookId: 1, status: 1, position: 1 });
reservationSchema.index({ userId: 1, bookId: 1, status: 1 });
reservationSchema.index({ status: 1, expiresAt: 1 });
reservationSchema.index({ createdAt: -1 });

export const Reservation =
  mongoose.models.Reservation || mongoose.model('Reservation', reservationSchema);

export default Reservation;

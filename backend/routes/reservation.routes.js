import express from 'express';
import {
  createReservation,
  cancelReservation,
  getMyReservations,
  getBookReservations,
  getAllReservations,
} from '../controllers/reservation.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/rbac.middleware.js';

const router = express.Router();

// 1. Member self-service routes
router.get('/my', authenticate, getMyReservations);
router.post('/', authenticate, createReservation);
router.delete('/:id', authenticate, cancelReservation);
router.patch('/:id/cancel', authenticate, cancelReservation);

// 2. Staff management routes (librarian & admin)
router.get('/book/:bookId', authenticate, requireRole(['librarian', 'admin']), getBookReservations);
router.get('/', authenticate, requireRole(['librarian', 'admin']), getAllReservations);

export default router;

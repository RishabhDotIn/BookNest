import express from 'express';
import {
  issueBook,
  returnBook,
  renewBook,
  payFine,
  getIssues,
  getOverdueIssues,
  getMyIssues,
  getCirculationStats,
} from '../controllers/issue.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/rbac.middleware.js';

const router = express.Router();

// 1. Member and Self-Service Routes
router.get('/my', authenticate, getMyIssues);
router.patch('/:id/renew', authenticate, renewBook);

// 2. Circulation Desk Routes (Librarian & Admin Only)
router.get('/stats', authenticate, requireRole(['librarian', 'admin']), getCirculationStats);
router.get('/overdue', authenticate, requireRole(['librarian', 'admin']), getOverdueIssues);
router.get('/', authenticate, requireRole(['librarian', 'admin']), getIssues);
router.post('/', authenticate, requireRole(['librarian', 'admin']), issueBook);
router.patch('/:id/return', authenticate, requireRole(['librarian', 'admin']), returnBook);
router.patch('/:id/pay-fine', authenticate, requireRole(['librarian', 'admin']), payFine);

export default router;

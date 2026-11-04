import express from 'express';
import {
  issueBook,
  getIssues,
  getMyIssues,
  getCirculationStats,
} from '../controllers/issue.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/rbac.middleware.js';

const router = express.Router();

router.get('/my', authenticate, getMyIssues);
router.get('/stats', authenticate, requireRole(['librarian', 'admin']), getCirculationStats);
router.get('/', authenticate, requireRole(['librarian', 'admin']), getIssues);
router.post('/', authenticate, requireRole(['librarian', 'admin']), issueBook);

export default router;

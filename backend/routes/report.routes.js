import express from 'express';
import {
  getPopularBooks,
  getCirculationMetrics,
  getOverdueReport,
} from '../controllers/report.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/rbac.middleware.js';

const router = express.Router();

// All analytics and report endpoints require library staff or administrator privileges
router.use(authenticate, requireRole(['librarian', 'admin']));

router.get('/popular', getPopularBooks);
router.get('/circulation', getCirculationMetrics);
router.get('/overdue', getOverdueReport);

export default router;

import { Router } from 'express';
import { body } from 'express-validator';
import { register, login, getMe, getAllUsers } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/rbac.middleware.js';
import { handleValidation } from '../middleware/validate.middleware.js';
import { authRateLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

// Public: Member Self-Registration (Guarded by Rate Limiter)
router.post(
  '/register',
  authRateLimiter,
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
    body('email').isEmail().normalizeEmail().withMessage('A valid institutional email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    handleValidation,
  ],
  register
);

// Public: Authentication / Login (Guarded by Rate Limiter)
router.post(
  '/login',
  authRateLimiter,
  [
    body('email').isEmail().normalizeEmail().withMessage('A valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
    handleValidation,
  ],
  login
);

// Protected: Session Restoration & Profile
router.get('/me', authenticate, getMe);

// Librarian & Admin: List/Search User Accounts for Circulation Desk & Admin
router.get('/users', authenticate, requireRole(['admin', 'librarian']), getAllUsers);

export default router;

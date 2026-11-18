import { Router } from 'express';
import { body } from 'express-validator';
import {
  register,
  login,
  getMe,
  getAllUsers,
  createUser,
  updateUserRole,
  updateUserStatus,
  deleteUser,
} from '../controllers/auth.controller.js';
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

// Admin Only: Create User / Librarian Account
router.post(
  '/users',
  authenticate,
  requireRole(['admin']),
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
    body('email').isEmail().normalizeEmail().withMessage('A valid institutional email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('role').isIn(['member', 'librarian', 'admin']).withMessage('Role must be member, librarian, or admin'),
    handleValidation,
  ],
  createUser
);

// Admin Only: Update User Role (Promote / Demote)
router.patch(
  '/users/:id/role',
  authenticate,
  requireRole(['admin']),
  [
    body('role').isIn(['member', 'librarian', 'admin']).withMessage('Role must be member, librarian, or admin'),
    handleValidation,
  ],
  updateUserRole
);

// Admin Only: Update User Status (Active / Suspended)
router.patch(
  '/users/:id/status',
  authenticate,
  requireRole(['admin']),
  [
    body('isActive').isBoolean().withMessage('isActive must be a boolean'),
    handleValidation,
  ],
  updateUserStatus
);

// Admin Only: Delete User Account
router.delete('/users/:id', authenticate, requireRole(['admin']), deleteUser);

export default router;

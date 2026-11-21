import { Router } from 'express';
import { body } from 'express-validator';
import {
  getBooks,
  getBookStats,
  getFeaturedBooks,
  getBookById,
  lookupBookByIsbn,
  getRecommendations,
  createBook,
  updateBook,
  deleteBook,
} from '../controllers/book.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/rbac.middleware.js';
import { handleValidation } from '../middleware/validate.middleware.js';

const router = Router();

// 1. Specific queries (Registered before dynamic /:id parameter)
router.get('/stats', getBookStats);
router.get('/featured', getFeaturedBooks);
router.get('/recommendations', authenticate, getRecommendations);
router.get(
  '/lookup-isbn/:isbn',
  authenticate,
  requireRole(['admin', 'librarian']),
  lookupBookByIsbn
);

// 2. Public catalogue routes
router.get('/', getBooks);
router.get('/:id', getBookById);

// Protected mutation routes (requires Librarian or Admin role)
router.post(
  '/',
  authenticate,
  requireRole(['admin', 'librarian']),
  [
    body('title').trim().notEmpty().withMessage('Book title is required'),
    body('author').trim().notEmpty().withMessage('Author name is required'),
    body('isbn').trim().notEmpty().withMessage('ISBN is required'),
    body('category').trim().notEmpty().withMessage('Category is required'),
    body('totalCopies').isInt({ min: 1 }).withMessage('Total copies must be at least 1'),
    body('shelfLocation').trim().notEmpty().withMessage('Shelf location is required (e.g. CS-04-B)'),
    handleValidation,
  ],
  createBook
);

router.put(
  '/:id',
  authenticate,
  requireRole(['admin', 'librarian']),
  [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('author').optional().trim().notEmpty().withMessage('Author cannot be empty'),
    body('isbn').optional().trim().notEmpty().withMessage('ISBN cannot be empty'),
    body('totalCopies').optional().isInt({ min: 1 }).withMessage('Total copies must be at least 1'),
    handleValidation,
  ],
  updateBook
);

router.delete('/:id', authenticate, requireRole(['admin', 'librarian']), deleteBook);

export default router;


import { Book } from '../models/Book.js';
import { Reservation } from '../models/Reservation.js';
import { IssueRecord } from '../models/IssueRecord.js';

/**
 * Safely escape characters that have special meaning in regular expressions
 * to protect against ReDoS attacks and regex syntax exceptions.
 */
export const escapeRegex = (str) => {
  if (typeof str !== 'string') return '';
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

export const getBooks = async (req, res, next) => {
  try {
    const { search, category, available, page = 1, limit = 20 } = req.query;

    const query = {};

    // Multi-attribute search (title, author, isbn, asin) with bound length & escaped regex
    if (search && typeof search === 'string' && search.trim() !== '') {
      const sanitized = escapeRegex(search.trim().slice(0, 100));
      const regex = new RegExp(sanitized, 'i');
      query.$or = [{ title: regex }, { author: regex }, { isbn: regex }, { asin: regex }];
    }

    // Category filter
    if (category && category !== 'All' && typeof category === 'string' && category.trim() !== '') {
      query.category = category.trim();
    }

    // Availability filter
    if (available === 'true' || available === true) {
      query.availableCopies = { $gt: 0 };
    }

    // Server-side pagination bounds: default 20, ceiling 50
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [books, total] = await Promise.all([
      Book.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Book.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: {
        books,
        pagination: {
          total,
          page: pageNum,
          pages: Math.ceil(total / limitNum) || 1,
          limit: limitNum,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getBookStats = async (req, res, next) => {
  try {
    // 4 metrics derived purely from persisted Book records for Phase 1
    const [counts, categoryAgg] = await Promise.all([
      Book.aggregate([
        {
          $group: {
            _id: null,
            totalTitles: { $sum: 1 },
            totalVolumes: { $sum: '$totalCopies' },
            availableCopies: { $sum: '$availableCopies' },
          },
        },
      ]),
      Book.aggregate([
        { $match: { category: { $nin: [null, ''] } } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
      ]),
    ]);

    const stats = counts[0] || {
      totalTitles: 0,
      totalVolumes: 0,
      availableCopies: 0,
    };

    const categoriesWithCounts = categoryAgg.map((item) => ({
      name: item._id,
      count: item.count,
    }));
    const categories = categoriesWithCounts.map((item) => item.name);

    res.status(200).json({
      success: true,
      data: {
        totalTitles: stats.totalTitles,
        totalVolumes: stats.totalVolumes,
        availableCopies: stats.availableCopies,
        categoriesCount: categories.length,
        categories,
        categoriesWithCounts,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getBookById = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'BOOK_NOT_FOUND',
          message: 'The requested book was not found in the catalogue.',
        },
      });
    }

    res.status(200).json({
      success: true,
      data: {
        book,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Intelligent Recommendation Engine based on member borrowing history
 * Identifies past borrowed categories, weights preferences, and recommends
 * available catalog titles the member has not yet borrowed.
 */
export const createBook = async (req, res, next) => {
  try {
    const { title, author, isbn, category, coverUrl, totalCopies, shelfLocation, publisher, publishedYear } = req.body;

    const copiesCount = parseInt(totalCopies, 10) || 1;

    // Check duplicate ISBN explicitly for immediate clarity
    const existingIsbn = await Book.findOne({ isbn: isbn.trim().toUpperCase() });
    if (existingIsbn) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'DUPLICATE_ISBN',
          message: `A book with ISBN '${isbn}' already exists in the catalogue.`,
        },
      });
    }

    const book = await Book.create({
      title: title.trim(),
      author: author.trim(),
      isbn: isbn.trim().toUpperCase(),
      category: category.trim(),
      coverUrl: coverUrl?.trim() || undefined,
      totalCopies: copiesCount,
      availableCopies: copiesCount, // Initial copies are fully available
      shelfLocation: shelfLocation.trim().toUpperCase(),
      publisher: publisher?.trim() || '',
      publishedYear: publishedYear?.trim() || '',
    });

    res.status(201).json({
      success: true,
      message: 'Book created successfully.',
      data: {
        book,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'BOOK_NOT_FOUND',
          message: 'The requested book was not found in the catalogue.',
        },
      });
    }

    const { title, author, isbn, category, coverUrl, totalCopies, shelfLocation, availableCopies, publisher, publishedYear } = req.body;

    // Check duplicate ISBN if changed
    if (isbn && isbn.trim().toUpperCase() !== book.isbn) {
      const existingIsbn = await Book.findOne({ isbn: isbn.trim().toUpperCase() });
      if (existingIsbn) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'DUPLICATE_ISBN',
            message: `A book with ISBN '${isbn}' already exists in the catalogue.`,
          },
        });
      }
      book.isbn = isbn.trim().toUpperCase();
    }

    if (title !== undefined) book.title = title.trim();
    if (author !== undefined) book.author = author.trim();
    if (category !== undefined) book.category = category.trim();
    if (coverUrl !== undefined) book.coverUrl = coverUrl.trim();
    if (shelfLocation !== undefined) book.shelfLocation = shelfLocation.trim().toUpperCase();
    if (publisher !== undefined) book.publisher = publisher.trim();
    if (publishedYear !== undefined) book.publishedYear = publishedYear.trim();

    if (totalCopies !== undefined) {
      const newTotal = parseInt(totalCopies, 10);
      if (newTotal < 1) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_TOTAL_COPIES',
            message: 'Total copies must be at least 1.',
          },
        });
      }

      // In Phase 1 without circulation, adjust availableCopies proportionally if needed
      const diff = newTotal - book.totalCopies;
      book.totalCopies = newTotal;
      book.availableCopies = Math.max(0, Math.min(newTotal, book.availableCopies + diff));
    }

    if (availableCopies !== undefined) {
      const newAvail = parseInt(availableCopies, 10);
      if (newAvail < 0 || newAvail > book.totalCopies) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_AVAILABLE_COPIES',
            message: `Available copies must be between 0 and total copies (${book.totalCopies}).`,
          },
        });
      }
      book.availableCopies = newAvail;
    }

    await book.save();

    // If copies became available, notify top waiting reservations in FIFO queue order
    let notifiedReservationsCount = 0;
    if (book.availableCopies > 0) {
      const waiting = await Reservation.find({
        bookId: book._id,
        status: 'waiting',
      })
        .sort({ position: 1 })
        .limit(book.availableCopies);

      for (const resDoc of waiting) {
        resDoc.status = 'notified';
        resDoc.notifiedAt = new Date();
        resDoc.expiresAt = new Date(Date.now() + 48 * 3600000); // 48-hour pickup window
        await resDoc.save();
        notifiedReservationsCount += 1;
      }
    }

    res.status(200).json({
      success: true,
      message:
        notifiedReservationsCount > 0
          ? `Book details updated. ${notifiedReservationsCount} waitlist member(s) notified for pickup.`
          : 'Book details updated successfully.',
      data: {
        book,
        notifiedReservationsCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'BOOK_NOT_FOUND',
          message: 'The requested book was not found in the catalogue.',
        },
      });
    }

    await book.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Book successfully removed from catalogue.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Third-Party ISBN Auto-fill (Open Library API with Google Books fallback)
 * Guard: librarian, admin
 */

import { describe, it, expect } from 'vitest';
import { isValidIsbn10, parseCsvLine, transformRecord, runImporter } from '../scripts/import-kaggle-books.js';
import { escapeRegex } from '../controllers/book.controller.js';

describe('Kaggle Book Dataset Importer Suite', () => {
  describe('ISBN-10 Checksum Validation', () => {
    it('should validate standard 10-digit numeric ISBNs with valid modulo-11 checksums', () => {
      // 0761183272: 0*10 + 7*9 + 6*8 + 1*7 + 1*6 + 8*5 + 3*4 + 2*3 + 7*2 + 2 = 198 % 11 = 0
      expect(isValidIsbn10('0761183272')).toBe(true);
      expect(isValidIsbn10('1623439671')).toBe(true);
      expect(isValidIsbn10('1578052084')).toBe(true);
      expect(isValidIsbn10('1578052076')).toBe(true);
    });

    it('should validate ISBN-10 ending with checksum X (value 10)', () => {
      // 0201633612 is Design Patterns (Gamma et al.) ISBN-10: 0201633612
      // 080442957X is an example ISBN ending in X
      expect(isValidIsbn10('080442957X')).toBe(true);
      expect(isValidIsbn10('080442957x')).toBe(true);
    });

    it('should reject invalid checksums', () => {
      expect(isValidIsbn10('0761183273')).toBe(false); // Tampered last digit
      expect(isValidIsbn10('0123456788')).toBe(false);
    });

    it('should reject non-10 digit strings and B-prefix ASINs', () => {
      expect(isValidIsbn10('B00O80WC6I')).toBe(false);
      expect(isValidIsbn10('9780132350884')).toBe(false); // 13 digits
      expect(isValidIsbn10('')).toBe(false);
      expect(isValidIsbn10(null)).toBe(false);
    });
  });

  describe('CSV Line Parser', () => {
    it('should parse standard comma-delimited columns', () => {
      const line = '"123","123.jpg","http://example.com/1.jpg","Book Title","Author Name","1","Category"';
      const parsed = parseCsvLine(line);
      expect(parsed).toEqual([
        '123',
        '123.jpg',
        'http://example.com/1.jpg',
        'Book Title',
        'Author Name',
        '1',
        'Category',
      ]);
    });

    it('should preserve commas inside double quotes', () => {
      const line = '"B001","B001.jpg","http://example.com/2.jpg","Title, With Comma, And More","Author, Jr.","2","Science"';
      const parsed = parseCsvLine(line);
      expect(parsed[3]).toBe('Title, With Comma, And More');
      expect(parsed[4]).toBe('Author, Jr.');
      expect(parsed.length).toBe(7);
    });

    it('should handle escaped double quotes', () => {
      const line = '"B002","B002.jpg","http://example.com/3.jpg","He said ""Hello""","Author","3","History"';
      const parsed = parseCsvLine(line);
      expect(parsed[3]).toBe('He said "Hello"');
    });
  });

  describe('Record Transformation & Normalization', () => {
    it('should transform a valid row with ISBN into a BookNest document', () => {
      const row = [
        '761183272',
        '0761183272.jpg',
        'http://ecx.images-amazon.com/images/I/61Y5cOdHJbL.jpg',
        'Mom\'s Family Wall Calendar 2016',
        'Sandra Boynton',
        '3',
        'Calendars',
      ];

      const res = transformRecord(row, 2);
      expect(res.valid).toBe(true);
      expect(res.data.title).toBe('Mom\'s Family Wall Calendar 2016');
      expect(res.data.author).toBe('Sandra Boynton');
      expect(res.data.isbn).toBe('0761183272');
      expect(res.data.asin).toBe('0761183272');
      expect(res.data.category).toBe('Calendars');
      expect(res.data.coverUrl).toBe('https://ecx.images-amazon.com/images/I/61Y5cOdHJbL.jpg'); // Upgraded to HTTPS
      expect(res.data.shelfLocation).toBe('CAL-03-3272');
      expect(res.data.totalCopies).toBe(2);
      expect(res.data.availableCopies).toBe(2);
      expect(res.data.importSource).toBe('kaggle-book-cover-dataset');
    });

    it('should transform an ASIN-only row without inventing an ISBN', () => {
      const row = [
        'B00O80WC6I',
        'B00O80WC6I.jpg',
        'http://ecx.images-amazon.com/images/I/41X-KQqsFUL.jpg',
        'Moleskine 2016 Weekly Notebook',
        'Moleskine',
        '3',
        'Calendars',
      ];

      const res = transformRecord(row, 1);
      expect(res.valid).toBe(true);
      expect(res.data.isbn).toBeUndefined(); // Must not fabricate ISBN
      expect(res.data.asin).toBe('B00O80WC6I');
      expect(res.data.coverUrl.startsWith('https://')).toBe(true);
    });

    it('should reject records missing title', () => {
      const row = ['123', '123.jpg', 'http://img.jpg', '', 'Author', '1', 'Cat'];
      const res = transformRecord(row);
      expect(res.valid).toBe(false);
      expect(res.reason).toBe('MISSING_TITLE');
    });

    it('should reject records missing author', () => {
      const row = ['123', '123.jpg', 'http://img.jpg', 'Title', '', '1', 'Cat'];
      const res = transformRecord(row);
      expect(res.valid).toBe(false);
      expect(res.reason).toBe('MISSING_AUTHOR');
    });

    it('should reject records with invalid canonical ID length', () => {
      const row = ['123', 'short.jpg', 'http://img.jpg', 'Title', 'Author', '1', 'Cat'];
      const res = transformRecord(row);
      expect(res.valid).toBe(false);
      expect(res.reason).toBe('INVALID_CANONICAL_ID');
    });
  });

  describe('Search Query Regex Escaping (ReDoS Protection)', () => {
    it('should escape regex special characters properly', () => {
      expect(escapeRegex('C++ Programming')).toBe('C\\+\\+ Programming');
      expect(escapeRegex('Design Patterns (Gamma)')).toBe('Design Patterns \\(Gamma\\)');
      expect(escapeRegex('Book [Vol. 1] *Special*?')).toBe('Book \\[Vol\\. 1\\] \\*Special\\*\\?');
      expect(escapeRegex(null)).toBe('');
      expect(escapeRegex(undefined)).toBe('');
    });

    it('should construct valid safe regex without throwing SyntaxError on special chars', () => {
      const dangerousInputs = [
        'c++',
        '[test]',
        '(unclosed parenthesis',
        '***',
        'a{1000,}',
        '\\',
        '^start$end',
      ];

      for (const input of dangerousInputs) {
        expect(() => {
          const escaped = escapeRegex(input);
          new RegExp(escaped, 'i');
        }).not.toThrow();
      }
    });
  });

  describe('Dry-Run Execution', () => {
    it('should run importer in dry-run mode and return accurate metrics without writing to DB', async () => {
      const res = await runImporter({
        dryRun: true,
        limit: 100,
      });

      expect(res.success).toBe(true);
      expect(res.metrics.eligibleRecords).toBe(100);
      expect(res.metrics.totalRowsRead).toBeGreaterThanOrEqual(100);
      expect(res.metrics.insertedCount).toBe(0); // 0 database writes in dry-run
    });
  });
});

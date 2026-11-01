import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Book } from '../models/Book.js';
import { signToken } from '../services/token.service.js';

let adminToken;
let memberToken;
let testBookId;

beforeAll(async () => {
  await connectDB();
  await User.deleteMany({});
  await Book.deleteMany({});

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash('TestPass2026!', salt);

  const admin = await User.create({
    name: 'Admin Tester',
    email: 'admin_test@booknest.edu',
    passwordHash: hash,
    role: 'admin',
    memberId: 'BN-ADM-999',
  });
  adminToken = signToken(admin);

  const member = await User.create({
    name: 'Member Tester',
    email: 'member_test@booknest.edu',
    passwordHash: hash,
    role: 'member',
    memberId: 'BN-MEM-999',
  });
  memberToken = signToken(member);

  // Insert test books
  const b1 = await Book.create({
    title: 'The Pragmatic Programmer',
    author: 'Andrew Hunt, David Thomas',
    isbn: '9780201616224',
    category: 'Technology',
    totalCopies: 5,
    availableCopies: 5,
    shelfLocation: 'TECH-01-A',
  });
  testBookId = b1._id.toString();

  await Book.create({
    title: 'Refactoring: Improving the Design of Existing Code',
    author: 'Martin Fowler',
    isbn: '9780201485677',
    category: 'Technology',
    totalCopies: 3,
    availableCopies: 0, // out of stock
    shelfLocation: 'TECH-01-B',
  });

  await Book.create({
    title: 'Brave New World',
    author: 'Aldous Huxley',
    isbn: '9780060850524',
    category: 'Literature',
    totalCopies: 4,
    availableCopies: 4,
    shelfLocation: 'LIT-01-A',
  });
}, 25000);

afterAll(async () => {
  await User.deleteMany({});
  await Book.deleteMany({});
  await disconnectDB();
});

describe('Book Catalogue & Management Suite', () => {
  it('GET /api/books should list books with pagination metadata', async () => {
    const res = await request(app).get('/api/books');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.books.length).toBe(3);
    expect(res.body.data.pagination.total).toBe(3);
  });

  it('GET /api/books?search=Pragmatic should filter by title', async () => {
    const res = await request(app).get('/api/books?search=Pragmatic');

    expect(res.status).toBe(200);
    expect(res.body.data.books.length).toBe(1);
    expect(res.body.data.books[0].title).toBe('The Pragmatic Programmer');
  });

  it('GET /api/books?category=Literature should filter by category', async () => {
    const res = await request(app).get('/api/books?category=Literature');

    expect(res.status).toBe(200);
    expect(res.body.data.books.length).toBe(1);
    expect(res.body.data.books[0].title).toBe('Brave New World');
  });

  it('GET /api/books?available=true should return only books with available copies', async () => {
    const res = await request(app).get('/api/books?available=true');

    expect(res.status).toBe(200);
    expect(res.body.data.books.length).toBe(2);
    res.body.data.books.forEach((b) => {
      expect(b.availableCopies).toBeGreaterThan(0);
    });
  });

  it('GET /api/books/stats should return the 4 Book model metrics accurately', async () => {
    const res = await request(app).get('/api/books/stats');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    // 3 books total, total volumes = 5 + 3 + 4 = 12, available copies = 5 + 0 + 4 = 9, categories = Technology, Literature (2)
    expect(res.body.data.totalTitles).toBe(3);
    expect(res.body.data.totalVolumes).toBe(12);
    expect(res.body.data.availableCopies).toBe(9);
    expect(res.body.data.categoriesCount).toBe(2);
  });

  it('POST /api/books should reject unauthenticated requests with 401', async () => {
    const res = await request(app)
      .post('/api/books')
      .send({
        title: 'Unauthorized Book',
        author: 'Anon',
        isbn: '9780000000001',
        category: 'Technology',
        totalCopies: 2,
        shelfLocation: 'A1',
      });

    expect(res.status).toBe(401);
  });

  it('POST /api/books should reject member requests with 403 Forbidden', async () => {
    const res = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        title: 'Member Created Book',
        author: 'Member',
        isbn: '9780000000002',
        category: 'Technology',
        totalCopies: 2,
        shelfLocation: 'A1',
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('POST /api/books should allow admin to create a book and initialize availableCopies', async () => {
    const newBook = {
      title: 'Domain-Driven Design',
      author: 'Eric Evans',
      isbn: '9780321125217',
      category: 'Technology',
      totalCopies: 4,
      shelfLocation: 'TECH-03-A',
    };

    const res = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(newBook);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.book.title).toBe(newBook.title);
    expect(res.body.data.book.availableCopies).toBe(4);
  });

  it('POST /api/books should reject duplicate ISBN with 409 Conflict', async () => {
    const res = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Duplicate ISBN Book',
        author: 'Someone',
        isbn: '9780201616224', // Already exists (The Pragmatic Programmer)
        category: 'Technology',
        totalCopies: 2,
        shelfLocation: 'TECH-01-A',
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_ISBN');
  });

  it('PUT /api/books/:id should allow admin to update details', async () => {
    const res = await request(app)
      .put(`/api/books/${testBookId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        shelfLocation: 'TECH-99-Z',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.book.shelfLocation).toBe('TECH-99-Z');
  });

  it('DELETE /api/books/:id should block member with 403 and allow admin with 200', async () => {
    const memberDelete = await request(app)
      .delete(`/api/books/${testBookId}`)
      .set('Authorization', `Bearer ${memberToken}`);

    expect(memberDelete.status).toBe(403);

    const adminDelete = await request(app)
      .delete(`/api/books/${testBookId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(adminDelete.status).toBe(200);
    expect(adminDelete.body.success).toBe(true);

    // Verify it is gone
    const checkRes = await request(app).get(`/api/books/${testBookId}`);
    expect(checkRes.status).toBe(404);
  });
});


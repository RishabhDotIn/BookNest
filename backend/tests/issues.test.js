import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Book } from '../models/Book.js';
import { IssueRecord } from '../models/IssueRecord.js';
import { signToken } from '../services/token.service.js';

let adminToken;
let librarianToken;
let memberToken;
let otherMemberToken;
let memberUser;
let singleCopyBook;
let multiCopyBook;

beforeAll(async () => {
  await connectDB();
  await User.deleteMany({});
  await Book.deleteMany({});
  await IssueRecord.deleteMany({});

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash('TestPass2026!', salt);

  const admin = await User.create({
    name: 'Admin Circulation',
    email: 'admin_circ@booknest.edu',
    passwordHash: hash,
    role: 'admin',
    memberId: 'BN-ADM-001',
  });
  adminToken = signToken(admin);

  const librarian = await User.create({
    name: 'Librarian Eleanor',
    email: 'librarian_circ@booknest.edu',
    passwordHash: hash,
    role: 'librarian',
    memberId: 'BN-LIB-001',
  });
  librarianToken = signToken(librarian);

  memberUser = await User.create({
    name: 'Member Julian',
    email: 'member_circ@booknest.edu',
    passwordHash: hash,
    role: 'member',
    memberId: 'BN-MEM-001',
  });
  memberToken = signToken(memberUser);

  const otherMember = await User.create({
    name: 'Other Member',
    email: 'other_circ@booknest.edu',
    passwordHash: hash,
    role: 'member',
    memberId: 'BN-MEM-002',
  });
  otherMemberToken = signToken(otherMember);

  singleCopyBook = await Book.create({
    title: 'Atomic Habits Limited',
    author: 'James Clear',
    isbn: '9780735211292',
    category: 'Self-Help',
    totalCopies: 1,
    availableCopies: 1,
    shelfLocation: 'SH-01-A',
  });

  multiCopyBook = await Book.create({
    title: 'Clean Code Archival',
    author: 'Robert C. Martin',
    isbn: '9780132350884',
    category: 'Computer Science',
    totalCopies: 5,
    availableCopies: 5,
    shelfLocation: 'CS-02-B',
  });
});

afterAll(async () => {
  await User.deleteMany({});
  await Book.deleteMany({});
  await IssueRecord.deleteMany({});
  await disconnectDB();
});

describe('Issue & Circulation API Test Suite', () => {
  let createdIssueId;

  it('POST /api/issues should reject unauthenticated requests with 401', async () => {
    const res = await request(app)
      .post('/api/issues')
      .send({ bookId: multiCopyBook._id, userId: memberUser._id });

    expect(res.status).toBe(401);
  });

  it('POST /api/issues should reject member role with 403 (RBAC)', async () => {
    const res = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ bookId: multiCopyBook._id, userId: memberUser._id });

    expect(res.status).toBe(403);
  });

  it('POST /api/issues should allow librarian to issue book and atomically decrement availableCopies', async () => {
    const res = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({
        bookId: multiCopyBook._id.toString(),
        userId: memberUser._id.toString(),
        dueDays: 14,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('active');
    expect(res.body.data.bookId.title).toBe('Clean Code Archival');
    expect(res.body.data.userId.email).toBe('member_circ@booknest.edu');

    createdIssueId = res.body.data._id;

    // Verify atomic decrement on Book
    const updatedBook = await Book.findById(multiCopyBook._id);
    expect(updatedBook.availableCopies).toBe(4);
  });

  it('POST /api/issues should reject duplicate active loan of the same book to the same member', async () => {
    const res = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({
        bookId: multiCopyBook._id.toString(),
        userId: memberUser._id.toString(),
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('DUPLICATE_LOAN');
  });

  it('POST /api/issues should issue single-copy book and prevent concurrent over-checkout (409 Conflict)', async () => {
    // 1. Issue the sole available copy
    const firstIssue = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        bookId: singleCopyBook._id.toString(),
        memberId: 'BN-MEM-002',
      });

    expect(firstIssue.status).toBe(201);

    const checkedBook = await Book.findById(singleCopyBook._id);
    expect(checkedBook.availableCopies).toBe(0);

    // 2. Attempt to issue when availableCopies is 0
    const secondIssue = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        bookId: singleCopyBook._id.toString(),
        memberId: 'BN-MEM-001',
      });

    expect(secondIssue.status).toBe(409);
    expect(secondIssue.body.error.code).toBe('OUT_OF_STOCK');
  });

  it('GET /api/issues/my should allow member to view their active loans', async () => {
    const res = await request(app)
      .get('/api/issues/my')
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.active.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.active[0].bookId.title).toBe('Clean Code Archival');
  });

  it('PATCH /api/issues/:id/renew should extend due date and increment renewCount', async () => {
    const res = await request(app)
      .patch(`/api/issues/${createdIssueId}/renew`)
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.renewCount).toBe(1);
  });

  it('PATCH /api/issues/:id/renew should forbid another member from renewing someone elses loan', async () => {
    const res = await request(app)
      .patch(`/api/issues/${createdIssueId}/renew`)
      .set('Authorization', `Bearer ${otherMemberToken}`);

    expect(res.status).toBe(403);
  });

  it('PATCH /api/issues/:id/return should return book, increment inventory, and mark returned', async () => {
    const res = await request(app)
      .patch(`/api/issues/${createdIssueId}/return`)
      .set('Authorization', `Bearer ${librarianToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.issue.status).toBe('returned');
    expect(res.body.data.issue.returnedAt).toBeDefined();

    // Verify atomic increment on Book
    const updatedBook = await Book.findById(multiCopyBook._id);
    expect(updatedBook.availableCopies).toBe(5);
  });

  it('PATCH /api/issues/:id/return should reject returning an already returned book with 400', async () => {
    const res = await request(app)
      .patch(`/api/issues/${createdIssueId}/return`)
      .set('Authorization', `Bearer ${librarianToken}`);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ALREADY_RETURNED');
  });

  it('POST /api/issues should enforce member borrowing cap (max 3 books)', async () => {
    // Create 3 books for cap test
    const bookA = await Book.create({
      title: 'Cap Book A',
      author: 'Author A',
      category: 'General',
      totalCopies: 2,
      availableCopies: 2,
      shelfLocation: 'CAP-01',
    });
    const bookB = await Book.create({
      title: 'Cap Book B',
      author: 'Author B',
      category: 'General',
      totalCopies: 2,
      availableCopies: 2,
      shelfLocation: 'CAP-02',
    });
    const bookC = await Book.create({
      title: 'Cap Book C',
      author: 'Author C',
      category: 'General',
      totalCopies: 2,
      availableCopies: 2,
      shelfLocation: 'CAP-03',
    });
    const bookD = await Book.create({
      title: 'Cap Book D',
      author: 'Author D',
      category: 'General',
      totalCopies: 2,
      availableCopies: 2,
      shelfLocation: 'CAP-04',
    });

    // Issue 1
    await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({ bookId: bookA._id.toString(), userId: memberUser._id.toString() });

    // Issue 2
    await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({ bookId: bookB._id.toString(), userId: memberUser._id.toString() });

    // Issue 3
    await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({ bookId: bookC._id.toString(), userId: memberUser._id.toString() });

    // Attempt Issue 4 (Must exceed cap)
    const fourthIssue = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({ bookId: bookD._id.toString(), userId: memberUser._id.toString() });

    expect(fourthIssue.status).toBe(400);
    expect(fourthIssue.body.error.code).toBe('BORROW_CAP_EXCEEDED');
  });
});

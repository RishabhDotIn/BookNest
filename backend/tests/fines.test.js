import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Book } from '../models/Book.js';
import { IssueRecord } from '../models/IssueRecord.js';
import { signToken } from '../services/token.service.js';

let librarianToken;
let memberToken;
let memberUser;
let testBook;

beforeAll(async () => {
  await connectDB();
  await User.deleteMany({});
  await Book.deleteMany({});
  await IssueRecord.deleteMany({});

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash('TestPass2026!', salt);

  const librarian = await User.create({
    name: 'Librarian Fines',
    email: 'librarian_fines@booknest.edu',
    passwordHash: hash,
    role: 'librarian',
    memberId: 'BN-LIB-990',
  });
  librarianToken = signToken(librarian);

  memberUser = await User.create({
    name: 'Member Fines',
    email: 'member_fines@booknest.edu',
    passwordHash: hash,
    role: 'member',
    memberId: 'BN-MEM-990',
  });
  memberToken = signToken(memberUser);

  testBook = await Book.create({
    title: 'Fines Architecture Book',
    author: 'Martin Fowler',
    isbn: '9780134757599',
    category: 'Technology',
    totalCopies: 5,
    availableCopies: 5,
    shelfLocation: 'FN-01',
  });
});

afterAll(async () => {
  await User.deleteMany({});
  await Book.deleteMany({});
  await IssueRecord.deleteMany({});
  await disconnectDB();
});

describe('Fines Engine & Overdue Settlement Suite', () => {
  let overdueIssueId;
  let onTimeIssueId;

  it('Server Date Math: should compute correct late fine on return (4 days late = ₹20)', async () => {
    // Issue a book with past due date (simulating 4 days overdue)
    const fourDaysAgo = new Date(Date.now() - 4 * 86400000);
    const eightDaysAgo = new Date(Date.now() - 18 * 86400000);

    const issue = await IssueRecord.create({
      bookId: testBook._id,
      userId: memberUser._id,
      issuedAt: eightDaysAgo,
      dueAt: fourDaysAgo,
      status: 'active',
    });
    overdueIssueId = issue._id.toString();

    // Process return
    const res = await request(app)
      .patch(`/api/issues/${overdueIssueId}/return`)
      .set('Authorization', `Bearer ${librarianToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.isOverdue).toBe(true);
    // 4 days * rate 5 = 20
    expect(res.body.data.fineAmount).toBe(20);

    const record = await IssueRecord.findById(overdueIssueId);
    expect(record.status).toBe('returned');
    expect(record.fineAmount).toBe(20);
    expect(record.finePaid).toBe(false);
  });

  it('GET /api/issues/overdue should list unpaid returned fines and active overdue loans', async () => {
    const res = await request(app)
      .get('/api/issues/overdue')
      .set('Authorization', `Bearer ${librarianToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalOverdue).toBeGreaterThanOrEqual(1);

    const overdueItem = res.body.data.records.find((r) => r._id === overdueIssueId);
    expect(overdueItem).toBeDefined();
    expect(overdueItem.fineAmount).toBe(20);
    expect(overdueItem.finePaid).toBe(false);
  });

  it('PATCH /api/issues/:id/pay-fine should reject member role with 403', async () => {
    const res = await request(app)
      .patch(`/api/issues/${overdueIssueId}/pay-fine`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ paymentMethod: 'upi' });

    expect(res.status).toBe(403);
  });

  it('PATCH /api/issues/:id/pay-fine should allow librarian to settle fine and issue receipt', async () => {
    const res = await request(app)
      .patch(`/api/issues/${overdueIssueId}/pay-fine`)
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({ paymentMethod: 'upi' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.receipt).toBeDefined();
    expect(res.body.data.receipt.amountPaid).toBe(20);
    expect(res.body.data.receipt.paymentMethod).toBe('upi');
    expect(res.body.data.receipt.receiptId).toMatch(/^REC-\d{4}-\d{6}$/);

    const record = await IssueRecord.findById(overdueIssueId);
    expect(record.finePaid).toBe(true);
    expect(record.paidAt).toBeDefined();
    expect(record.receiptId).toBe(res.body.data.receipt.receiptId);
  });

  it('PATCH /api/issues/:id/pay-fine should reject duplicate settlement with 400 ALREADY_PAID', async () => {
    const res = await request(app)
      .patch(`/api/issues/${overdueIssueId}/pay-fine`)
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({ paymentMethod: 'cash' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ALREADY_PAID');
  });

  it('PATCH /api/issues/:id/pay-fine should reject settlement when fine is 0 with 400 NO_FINE_DUE', async () => {
    // Create an on-time returned issue with 0 fine
    const onTimeIssue = await IssueRecord.create({
      bookId: testBook._id,
      userId: memberUser._id,
      issuedAt: new Date(Date.now() - 2 * 86400000),
      dueAt: new Date(Date.now() + 12 * 86400000),
      returnedAt: new Date(),
      status: 'returned',
      fineAmount: 0,
      finePaid: false,
    });

    const res = await request(app)
      .patch(`/api/issues/${onTimeIssue._id}/pay-fine`)
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({ paymentMethod: 'cash' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('NO_FINE_DUE');
  });
});

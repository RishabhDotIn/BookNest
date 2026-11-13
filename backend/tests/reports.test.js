import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Book } from '../models/Book.js';
import { IssueRecord } from '../models/IssueRecord.js';
import { Reservation } from '../models/Reservation.js';
import { signToken } from '../services/token.service.js';

let adminToken;
let librarianToken;
let memberToken;
let bookA;
let bookB;
let memberUser;

beforeAll(async () => {
  await connectDB();
  await User.deleteMany({});
  await Book.deleteMany({});
  await IssueRecord.deleteMany({});
  await Reservation.deleteMany({});

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash('TestPass2026!', salt);

  const admin = await User.create({
    name: 'Admin Reports',
    email: 'admin_reports@booknest.edu',
    passwordHash: hash,
    role: 'admin',
    memberId: 'BN-ADM-888',
  });
  adminToken = signToken(admin);

  const librarian = await User.create({
    name: 'Librarian Reports',
    email: 'librarian_reports@booknest.edu',
    passwordHash: hash,
    role: 'librarian',
    memberId: 'BN-LIB-888',
  });
  librarianToken = signToken(librarian);

  memberUser = await User.create({
    name: 'Member Reader',
    email: 'member_reports@booknest.edu',
    passwordHash: hash,
    role: 'member',
    memberId: 'BN-MEM-888',
  });
  memberToken = signToken(memberUser);

  bookA = await Book.create({
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    isbn: '9781449373320',
    category: 'Engineering',
    totalCopies: 5,
    availableCopies: 2,
    shelfLocation: 'ENG-01',
  });

  bookB = await Book.create({
    title: 'Introduction to Algorithms',
    author: 'Cormen et al.',
    isbn: '9780262033848',
    category: 'Algorithms',
    totalCopies: 4,
    availableCopies: 3,
    shelfLocation: 'ALG-01',
  });

  // Seed sample issue records
  // 2 loans for Book A
  await IssueRecord.create([
    {
      bookId: bookA._id,
      userId: memberUser._id,
      issuedAt: new Date(Date.now() - 20 * 86400000),
      dueAt: new Date(Date.now() - 6 * 86400000), // 6 days overdue
      status: 'active',
    },
    {
      bookId: bookA._id,
      userId: memberUser._id,
      issuedAt: new Date(Date.now() - 30 * 86400000),
      dueAt: new Date(Date.now() - 16 * 86400000),
      returnedAt: new Date(Date.now() - 10 * 86400000),
      fineAmount: 30,
      finePaid: true,
      status: 'returned',
    },
    // 1 loan for Book B
    {
      bookId: bookB._id,
      userId: memberUser._id,
      issuedAt: new Date(Date.now() - 5 * 86400000),
      dueAt: new Date(Date.now() + 9 * 86400000),
      status: 'active',
    },
  ]);
});

afterAll(async () => {
  await disconnectDB();
});

describe('Role-Based Admin Aggregation Analytics Suite', () => {
  it('blocks unauthenticated requests to /api/reports/popular with 401', async () => {
    const res = await request(app).get('/api/reports/popular');
    expect(res.status).toBe(401);
  });

  it('blocks regular member from accessing analytics with 403 Forbidden', async () => {
    const res = await request(app)
      .get('/api/reports/popular')
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('allows librarian/admin to fetch popular books aggregation ranking', async () => {
    const res = await request(app)
      .get('/api/reports/popular')
      .set('Authorization', `Bearer ${librarianToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(2);

    // Book A had 2 loans, Book B had 1 loan => Book A should rank #1
    expect(res.body.data[0].title).toBe(bookA.title);
    expect(res.body.data[0].totalLoans).toBe(2);
    expect(res.body.data[0].activeLoans).toBe(1);
    expect(res.body.data[0].returnedLoans).toBe(1);

    expect(res.body.data[1].title).toBe(bookB.title);
    expect(res.body.data[1].totalLoans).toBe(1);
  });

  it('computes multidimensional facet metrics via GET /api/reports/circulation', async () => {
    const res = await request(app)
      .get('/api/reports/circulation')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBeDefined();
    expect(res.body.data.status.active).toBe(2);
    expect(res.body.data.status.returned).toBe(1);

    expect(res.body.data.fines.totalFinesCollected).toBe(30);
    expect(res.body.data.categories.length).toBeGreaterThanOrEqual(1);
  });

  it('analyzes overdue loan exposure and bands via GET /api/reports/overdue', async () => {
    const res = await request(app)
      .get('/api/reports/overdue')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalOverdue).toBe(1);
    expect(res.body.data.records[0].book.title).toBe(bookA.title);
    expect(res.body.data.records[0].daysOverdue).toBe(6);
    expect(res.body.data.records[0].accruedFine).toBe(30); // 6 * 5
    expect(res.body.data.bands.moderate_4_to_7_days).toBe(1);
  });
});

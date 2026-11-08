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
let member1Token;
let member2Token;
let member3Token;
let member1User;
let member2User;
let member3User;
let zeroStockBook;
let inStockBook;

beforeAll(async () => {
  await connectDB();
  await User.deleteMany({});
  await Book.deleteMany({});
  await IssueRecord.deleteMany({});
  await Reservation.deleteMany({});

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash('TestPass2026!', salt);

  const admin = await User.create({
    name: 'Admin Queue',
    email: 'admin_queue@booknest.edu',
    passwordHash: hash,
    role: 'admin',
    memberId: 'BN-ADM-999',
  });
  adminToken = signToken(admin);

  const librarian = await User.create({
    name: 'Librarian Queue',
    email: 'librarian_queue@booknest.edu',
    passwordHash: hash,
    role: 'librarian',
    memberId: 'BN-LIB-999',
  });
  librarianToken = signToken(librarian);

  member1User = await User.create({
    name: 'Alice Reader',
    email: 'alice@booknest.edu',
    passwordHash: hash,
    role: 'member',
    memberId: 'BN-MEM-101',
  });
  member1Token = signToken(member1User);

  member2User = await User.create({
    name: 'Bob Reader',
    email: 'bob@booknest.edu',
    passwordHash: hash,
    role: 'member',
    memberId: 'BN-MEM-102',
  });
  member2Token = signToken(member2User);

  member3User = await User.create({
    name: 'Charlie Reader',
    email: 'charlie@booknest.edu',
    passwordHash: hash,
    role: 'member',
    memberId: 'BN-MEM-103',
  });
  member3Token = signToken(member3User);

  inStockBook = await Book.create({
    title: 'Operating System Concepts',
    author: 'Silberschatz',
    isbn: '9781119800361',
    category: 'Computer Science',
    totalCopies: 5,
    availableCopies: 5,
    shelfLocation: 'CS-01',
  });

  zeroStockBook = await Book.create({
    title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
    author: 'Robert C. Martin',
    isbn: '9780132350884',
    category: 'Computer Science',
    totalCopies: 1,
    availableCopies: 0,
    shelfLocation: 'CS-02',
  });
});

afterAll(async () => {
  await disconnectDB();
});

describe('Reservation System - FIFO Queue & Invariant Controls', () => {
  it('rejects reservation if book copies are currently available on shelf', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${member1Token}`)
      .send({ bookId: inStockBook._id });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('COPIES_AVAILABLE');
  });

  it('allows reservation when availableCopies is 0 and assigns position #1', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${member1Token}`)
      .send({ bookId: zeroStockBook._id });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.position).toBe(1);
    expect(res.body.data.status).toBe('waiting');
    expect(res.body.data.bookId.title).toBe(zeroStockBook.title);
  });

  it('assigns position #2 to the next member in FIFO queue', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${member2Token}`)
      .send({ bookId: zeroStockBook._id });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.position).toBe(2);
    expect(res.body.data.status).toBe('waiting');
  });

  it('assigns position #3 to a third member in FIFO queue', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${member3Token}`)
      .send({ bookId: zeroStockBook._id });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.position).toBe(3);
  });

  it('rejects duplicate active reservation by the same member for the same book', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${member1Token}`)
      .send({ bookId: zeroStockBook._id });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('DUPLICATE_RESERVATION');
  });

  it('allows a member to view their active reservations via GET /api/reservations/my', async () => {
    const res = await request(app)
      .get('/api/reservations/my')
      .set('Authorization', `Bearer ${member2Token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].position).toBe(2);
  });

  it('allows staff to view the queue for a book via GET /api/reservations/book/:bookId', async () => {
    const res = await request(app)
      .get(`/api/reservations/book/${zeroStockBook._id}`)
      .set('Authorization', `Bearer ${librarianToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(3);
    expect(res.body.data[0].position).toBe(1);
    expect(res.body.data[1].position).toBe(2);
    expect(res.body.data[2].position).toBe(3);
  });

  it('cancels a reservation and re-indexes subsequent queue positions', async () => {
    // Find member 2's reservation (currently position 2)
    const myRes = await request(app)
      .get('/api/reservations/my')
      .set('Authorization', `Bearer ${member2Token}`);

    const resId = myRes.body.data[0]._id;

    // Member 2 cancels
    const cancelRes = await request(app)
      .delete(`/api/reservations/${resId}`)
      .set('Authorization', `Bearer ${member2Token}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.success).toBe(true);

    // Now member 3 should have moved from position 3 to position 2
    const member3Check = await request(app)
      .get('/api/reservations/my')
      .set('Authorization', `Bearer ${member3Token}`);

    expect(member3Check.body.data[0].position).toBe(2);

    // Member 1 should still be at position 1
    const member1Check = await request(app)
      .get('/api/reservations/my')
      .set('Authorization', `Bearer ${member1Token}`);

    expect(member1Check.body.data[0].position).toBe(1);
  });

  it('notifies the top reservation (#1) when an issued copy is returned', async () => {
    // Create an active loan for zeroStockBook to simulate a return
    const activeIssue = await IssueRecord.create({
      bookId: zeroStockBook._id,
      userId: adminToken ? member2User._id : member1User._id,
      issuedAt: new Date(Date.now() - 3 * 86400000),
      dueAt: new Date(Date.now() + 11 * 86400000),
      status: 'active',
    });

    const returnRes = await request(app)
      .patch(`/api/issues/${activeIssue._id}/return`)
      .set('Authorization', `Bearer ${librarianToken}`);

    expect(returnRes.status).toBe(200);
    expect(returnRes.body.success).toBe(true);
    expect(returnRes.body.data.reservationNotified).toBeDefined();

    // Verify member 1 reservation is now status 'notified'
    const member1Check = await request(app)
      .get('/api/reservations/my')
      .set('Authorization', `Bearer ${member1Token}`);

    expect(member1Check.body.data[0].status).toBe('notified');
    expect(member1Check.body.data[0].notifiedAt).toBeDefined();
    expect(member1Check.body.data[0].expiresAt).toBeDefined();
  });

  it('marks reservation as fulfilled when notified member checks out the book', async () => {
    // Checkout the returned book to member 1 (who was notified)
    const issueRes = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${librarianToken}`)
      .send({
        bookId: zeroStockBook._id,
        userId: member1User._id,
        dueDays: 14,
      });

    expect(issueRes.status).toBe(201);
    expect(issueRes.body.success).toBe(true);

    // Check member 1's reservation status is now 'fulfilled'
    const member1Check = await request(app)
      .get('/api/reservations/my')
      .set('Authorization', `Bearer ${member1Token}`);

    const resRecord = member1Check.body.data.find(
      (r) => r.bookId._id.toString() === zeroStockBook._id.toString()
    );
    expect(resRecord.status).toBe('fulfilled');

    // Member 3 (who was at position 2) should now be promoted to position 1
    const member3Check = await request(app)
      .get('/api/reservations/my')
      .set('Authorization', `Bearer ${member3Token}`);

    expect(member3Check.body.data[0].position).toBe(1);
  });
});

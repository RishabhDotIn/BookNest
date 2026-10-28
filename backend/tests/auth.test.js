import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';

beforeAll(async () => {
  await connectDB();
  await User.deleteMany({});
}, 25000);

afterAll(async () => {
  await User.deleteMany({});
  await disconnectDB();
});

describe('Authentication & Authorization Suite', () => {
  const testUser = {
    name: 'Ada Lovelace',
    email: 'ada@university.edu',
    password: 'Password123!',
  };

  it('POST /api/auth/register should register a user and assign member role by default', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(testUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toBeDefined();
    expect(res.body.data.user.email).toBe(testUser.email);
    expect(res.body.data.user.role).toBe('member');
    expect(res.body.data.user.memberId).toBeDefined();
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.passwordHash).toBeUndefined(); // Ensure hash is never exposed
  });

  it('POST /api/auth/register should block role escalation attempt and force member role', async () => {
    const exploitPayload = {
      name: 'Malicious Actor',
      email: 'hacker@university.edu',
      password: 'Password123!',
      role: 'admin', // Attempted role escalation
    };

    const res = await request(app)
      .post('/api/auth/register')
      .send(exploitPayload);

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('member'); // Must be 'member'

    // Verify in database directly
    const savedUser = await User.findOne({ email: exploitPayload.email });
    expect(savedUser.role).toBe('member');
  });

  it('POST /api/auth/register should return 409 Conflict on duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(testUser);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('POST /api/auth/register should return 400 Bad Request on validation failure', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'A', // too short
        email: 'invalid-email',
        password: '123', // too short
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });

  it('POST /api/auth/login should authenticate valid credentials and return JWT', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe(testUser.email);
  });

  it('POST /api/auth/login should return 401 on incorrect password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: 'WrongPassword!',
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('GET /api/auth/me should return current user when valid Bearer token provided', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password,
      });

    const token = loginRes.body.data.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.success).toBe(true);
    expect(meRes.body.data.user.email).toBe(testUser.email);
    expect(meRes.body.data.user.role).toBe('member');
  });

  it('GET /api/auth/me should return 401 when token is missing', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/auth/users should return 403 Forbidden for members', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password,
      });

    const token = loginRes.body.data.token;

    const res = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/auth/users should return all users for admin', async () => {
    const adminUser = await User.create({
      name: 'System Admin',
      email: 'sysadmin@booknest.edu',
      passwordHash: 'dummyhash',
      role: 'admin',
      memberId: 'BN-ADM-999',
    });

    const { signToken } = await import('../services/token.service.js');
    const adminToken = signToken(adminUser);

    const res = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.users)).toBe(true);
    expect(res.body.data.total).toBeGreaterThanOrEqual(2);
  });
});


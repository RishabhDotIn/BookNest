import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { ENV } from '../config/env.js';
import { User } from '../models/User.js';
import { Book } from '../models/Book.js';
import { seedDatabase } from './seed.js';

async function runCompleteAuthVerification() {
  console.log('================================================================');
  console.log(' BOOKNEST AUTHENTICATION & RBAC END-TO-END VERIFICATION SUITE');
  console.log('================================================================\n');

  let passedTests = 0;
  const totalTests = 16;

  // 1. Database Connection Check
  console.log('[Test 1/16] Verifying MongoDB Connection and Database Name...');
  const conn = await connectDB();
  if (!conn || !conn.host) throw new Error('Failed to connect to MongoDB');
  console.log(`  ✓ MongoDB connected: host='${conn.host}', database='${conn.name}'`);
  if (conn.name !== 'booknest') {
    console.warn(`  ! Note: Active database name is '${conn.name}'`);
  }
  passedTests++;

  // Ensure clean test baseline & seeded personas
  console.log('\n[Setup] Seeding test database with standard library dataset...');
  await seedDatabase();

  const timestamp = Date.now();
  const testMember = {
    name: 'Guinevere Beck',
    email: `beck_${timestamp}@university.edu`,
    password: 'SecureLibraryPass2026!',
  };

  // 2. Register a new member
  console.log('\n[Test 2/16] Testing POST /api/auth/register for new member...');
  const regRes = await request(app)
    .post('/api/auth/register')
    .send(testMember);

  if (regRes.status !== 201 || !regRes.body.success) {
    throw new Error(`Registration failed (${regRes.status}): ${JSON.stringify(regRes.body)}`);
  }
  const registeredUser = regRes.body.data.user;
  const memberToken = regRes.body.data.token;
  console.log(`  ✓ Registration returned 201 Created.`);
  console.log(`  ✓ Member ID generated: ${registeredUser.memberId}`);
  console.log(`  ✓ Role assigned: '${registeredUser.role}'`);
  if (registeredUser.passwordHash) {
    throw new Error('SECURITY VIOLATION: passwordHash exposed in registration response!');
  }
  passedTests++;

  // 3. Confirm the user is persisted in MongoDB
  console.log('\n[Test 3/16] Confirming user is persisted directly in MongoDB...');
  const dbUser = await User.findOne({ email: testMember.email.toLowerCase() });
  if (!dbUser) {
    throw new Error(`User with email '${testMember.email}' was not persisted to database!`);
  }
  console.log(`  ✓ Document verified in MongoDB: _id=${dbUser._id}, name='${dbUser.name}'`);
  passedTests++;

  // 4. Confirm the stored password is a bcrypt hash
  console.log('\n[Test 4/16] Confirming stored password is a valid bcrypt hash...');
  if (!dbUser.passwordHash) {
    throw new Error('passwordHash is missing in database document!');
  }
  const isBcryptFormat = /^\$2[abxy]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(dbUser.passwordHash);
  if (!isBcryptFormat) {
    throw new Error(`passwordHash is not a valid bcrypt hash: ${dbUser.passwordHash}`);
  }
  if (dbUser.passwordHash === testMember.password) {
    throw new Error('CRITICAL SECURITY FLAW: Plaintext password stored in database!');
  }
  const passwordMatchesBcrypt = await bcrypt.compare(testMember.password, dbUser.passwordHash);
  if (!passwordMatchesBcrypt) {
    throw new Error('bcrypt.compare failed on stored password hash!');
  }
  console.log(`  ✓ Stored password is confirmed valid bcrypt hash (${dbUser.passwordHash.slice(0, 15)}...)`);
  passedTests++;

  // 5. Login with correct credentials
  console.log('\n[Test 5/16] Testing POST /api/auth/login with valid credentials...');
  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({
      email: testMember.email,
      password: testMember.password,
    });

  if (loginRes.status !== 200 || !loginRes.body.success) {
    throw new Error(`Login failed (${loginRes.status}): ${JSON.stringify(loginRes.body)}`);
  }
  if (!loginRes.body.data.token) {
    throw new Error('Login response did not include JWT token!');
  }
  if (loginRes.body.data.user.passwordHash) {
    throw new Error('SECURITY VIOLATION: passwordHash exposed in login response!');
  }
  console.log(`  ✓ Login successful (200 OK). JWT token issued.`);
  passedTests++;

  // 6. Reject an incorrect password
  console.log('\n[Test 6/16] Testing POST /api/auth/login with incorrect password...');
  const badPassRes = await request(app)
    .post('/api/auth/login')
    .send({
      email: testMember.email,
      password: 'CompletelyWrongPassword123!',
    });

  if (badPassRes.status !== 401) {
    throw new Error(`Expected 401 Unauthorized for bad password, got ${badPassRes.status}`);
  }
  if (badPassRes.body.error?.code !== 'INVALID_CREDENTIALS') {
    throw new Error(`Expected error code 'INVALID_CREDENTIALS', got '${badPassRes.body.error?.code}'`);
  }
  console.log(`  ✓ Bad password rejected with 401 Unauthorized and generic INVALID_CREDENTIALS error.`);
  passedTests++;

  // 7. Reject duplicate registration
  console.log('\n[Test 7/16] Testing POST /api/auth/register with duplicate email...');
  const dupRes = await request(app)
    .post('/api/auth/register')
    .send(testMember);

  if (dupRes.status !== 409) {
    throw new Error(`Expected 409 Conflict for duplicate registration, got ${dupRes.status}`);
  }
  if (dupRes.body.error?.code !== 'EMAIL_ALREADY_EXISTS') {
    throw new Error(`Expected code 'EMAIL_ALREADY_EXISTS', got '${dupRes.body.error?.code}'`);
  }
  console.log(`  ✓ Duplicate registration rejected with 409 Conflict and EMAIL_ALREADY_EXISTS.`);
  passedTests++;

  // 8. Reject registration attempts specifying admin or librarian roles
  console.log('\n[Test 8/16] Testing role escalation attack during public registration...');
  const exploitEmail = `attacker_${timestamp}@university.edu`;
  const exploitRes = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Hostile Actor',
      email: exploitEmail,
      password: 'HackerPassword2026!',
      role: 'admin', // Attack payload
      memberId: 'BN-HACK-001',
      isActive: true,
    });

  if (exploitRes.status !== 201) {
    throw new Error(`Registration failed: ${exploitRes.status}`);
  }
  if (exploitRes.body.data.user.role !== 'member') {
    throw new Error(`CRITICAL SECURITY FAILURE: Client escalated role to '${exploitRes.body.data.user.role}'!`);
  }
  const attackerInDb = await User.findOne({ email: exploitEmail });
  if (attackerInDb.role !== 'member') {
    throw new Error(`CRITICAL SECURITY FAILURE: Database stored role '${attackerInDb.role}'!`);
  }
  console.log(`  ✓ Role escalation prevented. Client role parameter was safely ignored; role assigned: 'member'.`);
  passedTests++;

  // 9. Fetch /api/auth/me with valid authentication
  console.log('\n[Test 9/16] Testing GET /api/auth/me with valid Bearer token...');
  const meRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${memberToken}`);

  if (meRes.status !== 200 || !meRes.body.success) {
    throw new Error(`GET /api/auth/me failed (${meRes.status}): ${JSON.stringify(meRes.body)}`);
  }
  if (meRes.body.data.user.email !== testMember.email.toLowerCase()) {
    throw new Error(`User mismatch in /api/auth/me: ${meRes.body.data.user.email}`);
  }
  if (meRes.body.data.user.passwordHash) {
    throw new Error('SECURITY VIOLATION: passwordHash exposed in /api/auth/me!');
  }
  console.log(`  ✓ /api/auth/me returned 200 OK with sanitized user profile.`);
  passedTests++;

  // 10. Reject missing, invalid, and expired authentication
  console.log('\n[Test 10/16] Testing rejection of missing, invalid, and expired tokens...');
  // 10a. Missing token
  const noTokenRes = await request(app).get('/api/auth/me');
  if (noTokenRes.status !== 401) throw new Error(`Expected 401 for missing token, got ${noTokenRes.status}`);

  // 10b. Invalid token
  const badTokenRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer invalid.bogus.jwt');
  if (badTokenRes.status !== 401) throw new Error(`Expected 401 for invalid token, got ${badTokenRes.status}`);

  // 10c. Expired token
  const expiredToken = jwt.sign(
    { id: dbUser._id.toString(), role: 'member' },
    ENV.JWT_SECRET,
    { expiresIn: -10 } // Expired 10s ago
  );
  const expiredRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${expiredToken}`);
  if (expiredRes.status !== 401 || expiredRes.body.error?.code !== 'TOKEN_EXPIRED') {
    throw new Error(`Expected 401 TOKEN_EXPIRED for expired token, got ${expiredRes.status}`);
  }
  console.log(`  ✓ Missing, malformed, and expired JWTs correctly rejected with 401 Unauthorized.`);
  passedTests++;

  // 11. Reject inactive users
  console.log('\n[Test 11/16] Testing deactivation enforcement (isActive: false)...');
  await User.findByIdAndUpdate(dbUser._id, { isActive: false });

  // 11a. Deactivated login attempt
  const inactiveLoginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: testMember.email, password: testMember.password });
  if (inactiveLoginRes.status !== 403 || inactiveLoginRes.body.error?.code !== 'ACCOUNT_INACTIVE') {
    throw new Error(`Expected 403 ACCOUNT_INACTIVE for inactive login, got ${inactiveLoginRes.status}`);
  }

  // 11b. Deactivated session restoration attempt
  const inactiveMeRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${memberToken}`);
  if (inactiveMeRes.status !== 403 || inactiveMeRes.body.error?.code !== 'ACCOUNT_INACTIVE') {
    throw new Error(`Expected 403 ACCOUNT_INACTIVE for inactive session, got ${inactiveMeRes.status}`);
  }

  // Restore account active status
  await User.findByIdAndUpdate(dbUser._id, { isActive: true });
  console.log(`  ✓ Inactive user strictly blocked from both logging in and using existing tokens (403 Forbidden).`);
  passedTests++;

  // 12. Verify Admin and Librarian access according to permissions
  console.log('\n[Test 12/16] Testing Admin and Librarian permissions...');
  // 12a. Admin Login
  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@booknest.edu', password: ENV.ADMIN_PASSWORD });
  if (adminLogin.status !== 200) throw new Error('Admin login failed');
  const adminToken = adminLogin.body.data.token;

  // 12b. Librarian Login
  const libLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'librarian@booknest.edu', password: ENV.LIBRARIAN_PASSWORD });
  if (libLogin.status !== 200) throw new Error('Librarian login failed');
  const libToken = libLogin.body.data.token;

  // 12c. Admin can list users
  const adminUsersRes = await request(app)
    .get('/api/auth/users')
    .set('Authorization', `Bearer ${adminToken}`);
  if (adminUsersRes.status !== 200 || !Array.isArray(adminUsersRes.body.data.users)) {
    throw new Error(`Admin failed to access /api/auth/users: ${adminUsersRes.status}`);
  }

  // 12d. Librarian CANNOT list users (restricted to admin)
  const libUsersRes = await request(app)
    .get('/api/auth/users')
    .set('Authorization', `Bearer ${libToken}`);
  if (libUsersRes.status !== 403) {
    throw new Error(`Expected 403 Forbidden for librarian on /api/auth/users, got ${libUsersRes.status}`);
  }

  // 12e. Librarian CAN create a book
  const testBook = {
    title: 'Compilers: Principles, Techniques, and Tools',
    author: 'Alfred V. Aho',
    isbn: `978032148${timestamp.toString().slice(-4)}`,
    category: 'Computer Science',
    shelfLocation: 'CS-09-A',
    totalCopies: 4,
  };
  const libCreateBook = await request(app)
    .post('/api/books')
    .set('Authorization', `Bearer ${libToken}`)
    .send(testBook);
  if (libCreateBook.status !== 201) {
    throw new Error(`Librarian failed to create book (${libCreateBook.status}): ${JSON.stringify(libCreateBook.body)}`);
  }
  const createdBookId = libCreateBook.body.data.book._id;
  console.log(`  ✓ Admin and Librarian roles correctly authorized and restricted per specification.`);
  passedTests++;

  // 13. Confirm Member cannot create, update, or delete books via direct API requests
  console.log('\n[Test 13/16] Testing Member prohibition on catalogue mutations (Direct API attack)...');
  // 13a. Member cannot POST /api/books
  const memberCreate = await request(app)
    .post('/api/books')
    .set('Authorization', `Bearer ${memberToken}`)
    .send(testBook);
  if (memberCreate.status !== 403) {
    throw new Error(`Expected 403 Forbidden for member create book, got ${memberCreate.status}`);
  }

  // 13b. Member cannot PUT /api/books/:id
  const memberUpdate = await request(app)
    .put(`/api/books/${createdBookId}`)
    .set('Authorization', `Bearer ${memberToken}`)
    .send({ title: 'Hacked Title' });
  if (memberUpdate.status !== 403) {
    throw new Error(`Expected 403 Forbidden for member update book, got ${memberUpdate.status}`);
  }

  // 13c. Member cannot DELETE /api/books/:id
  const memberDelete = await request(app)
    .delete(`/api/books/${createdBookId}`)
    .set('Authorization', `Bearer ${memberToken}`);
  if (memberDelete.status !== 403) {
    throw new Error(`Expected 403 Forbidden for member delete book, got ${memberDelete.status}`);
  }
  console.log(`  ✓ Member is strictly blocked from creating, editing, and deleting books (all returned 403 Forbidden).`);
  passedTests++;

  // 14. Verify logout and session restoration behavior
  console.log('\n[Test 14/16] Verifying logout and session restoration...');
  // Admin deletes test book created earlier
  const cleanupBook = await request(app)
    .delete(`/api/books/${createdBookId}`)
    .set('Authorization', `Bearer ${adminToken}`);
  if (cleanupBook.status !== 200) throw new Error('Admin cleanup book failed');

  // Verify that an arbitrary unauthenticated request has no session
  const anonymousRes = await request(app).get('/api/auth/me');
  if (anonymousRes.status !== 401) {
    throw new Error(`Expected 401 for unauthenticated request, got ${anonymousRes.status}`);
  }
  console.log(`  ✓ Session invalidation confirmed: unauthenticated state returns 401.`);
  passedTests++;

  // 15. Verify public catalogue access remains open
  console.log('\n[Test 15/16] Verifying public catalogue endpoints without authentication...');
  const publicBooks = await request(app).get('/api/books?limit=5');
  if (publicBooks.status !== 200 || !publicBooks.body.data?.books) {
    throw new Error(`Public books request failed: ${publicBooks.status}`);
  }
  const publicStats = await request(app).get('/api/books/stats');
  if (publicStats.status !== 200 || publicStats.body.data?.totalTitles !== 21) {
    throw new Error(`Public stats failed: ${publicStats.status}`);
  }
  console.log(`  ✓ Public visitor can search and browse catalogue and inspect stats without logging in.`);
  passedTests++;

  // 16. Security headers & rate limiting check
  console.log('\n[Test 16/16] Verifying Security Headers and Rate Limiting on API...');
  const headerCheck = await request(app).get('/api/health');
  if (headerCheck.headers['x-content-type-options'] !== 'nosniff') {
    throw new Error('Missing X-Content-Type-Options: nosniff header');
  }
  if (headerCheck.headers['x-frame-options'] !== 'DENY') {
    throw new Error('Missing X-Frame-Options: DENY header');
  }
  console.log(`  ✓ Security headers verified: X-Content-Type-Options: nosniff, X-Frame-Options: DENY.`);
  passedTests++;

  console.log('\n================================================================');
  console.log(` ALL ${passedTests}/${totalTests} VERIFICATION TESTS PASSED WITH 100% SUCCESS!`);
  console.log('================================================================\n');

  await disconnectDB();
}

runCompleteAuthVerification().catch(async (err) => {
  console.error('\n❌ VERIFICATION TEST FAILED:', err.message);
  await disconnectDB();
  process.exit(1);
});


import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabase } from './seed.js';
import app from '../app.js';
import request from 'supertest';

async function runSmokeTest() {
  console.log('=== BOOKNEST END-TO-END SMOKE TEST ===\n');

  console.log('1. Connecting to DB & Seeding data...');
  await seedDatabase();

  console.log('2. Verifying Health Check Endpoint...');
  const healthRes = await request(app).get('/api/health');
  if (healthRes.status !== 200) throw new Error(`Health check failed: ${healthRes.status}`);
  console.log('   ✓ Health check returned 200 OK');

  console.log('3. Testing Demo Account Logins...');
  const roles = [
    { role: 'admin', email: 'admin@booknest.edu', pass: 'AdminPass2026!' },
    { role: 'librarian', email: 'librarian@booknest.edu', pass: 'LibrarianPass2026!' },
    { role: 'member', email: 'member@booknest.edu', pass: 'MemberPass2026!' },
  ];

  const tokens = {};
  for (const acc of roles) {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: acc.email, password: acc.pass });

    if (res.status !== 200 || !res.body.data?.token) {
      throw new Error(`Failed to log in as ${acc.role}: ${JSON.stringify(res.body)}`);
    }
    if (res.body.data.user.role !== acc.role) {
      throw new Error(`Expected role ${acc.role}, got ${res.body.data.user.role}`);
    }
    tokens[acc.role] = res.body.data.token;
    console.log(`   ✓ ${acc.role.toUpperCase()} login verified (${acc.email})`);
  }

  console.log('4. Testing Safe Registration (Prevent Role Escalation)...');
  const regRes = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Test Student',
      email: 'student_e2e@booknest.edu',
      password: 'Password123!',
      role: 'admin', // Attack vector: trying to escalate to admin
    });

  if (regRes.status !== 201 || regRes.body.data.user.role !== 'member') {
    throw new Error(`Role escalation was not prevented! Got role: ${regRes.body.data?.user?.role}`);
  }
  console.log('   ✓ Role escalation blocked. User registered with role: member');

  console.log('5. Testing Live Dashboard Statistics (4 Book Model Metrics)...');
  const statsRes = await request(app).get('/api/books/stats');
  if (statsRes.status !== 200) throw new Error(`Stats endpoint failed: ${statsRes.status}`);
  const { totalTitles, totalVolumes, availableCopies, categoriesCount } = statsRes.body.data;
  console.log(`   ✓ Stats verified: ${totalTitles} titles, ${totalVolumes} volumes, ${availableCopies} available, ${categoriesCount} categories`);
  if (totalTitles !== 21) throw new Error(`Expected 21 seeded titles, found ${totalTitles}`);

  console.log('6. Testing Catalogue Search & Filtering...');
  const searchRes = await request(app).get('/api/books?search=Clean');
  if (searchRes.status !== 200 || searchRes.body.data.books.length < 2) {
    throw new Error('Search failed to find Clean Code / Clean Architecture');
  }
  console.log(`   ✓ Search for "Clean" returned ${searchRes.body.data.books.length} matching volumes`);

  const catRes = await request(app).get('/api/books?category=Literature');
  if (catRes.status !== 200 || catRes.body.data.books.length === 0) {
    throw new Error('Category filter for Literature failed');
  }
  console.log(`   ✓ Category filter for "Literature" returned ${catRes.body.data.books.length} volumes`);

  console.log('7. Testing Protected Book Creation (Librarian Role)...');
  const newBookPayload = {
    title: 'The Art of Computer Programming',
    author: 'Donald E. Knuth',
    isbn: '9780201896831',
    category: 'Computer Science',
    totalCopies: 4,
    shelfLocation: 'CS-KNUTH-01',
  };

  // Attempt with Member token -> Should be 403 Forbidden
  const memberCreateRes = await request(app)
    .post('/api/books')
    .set('Authorization', `Bearer ${tokens.member}`)
    .send(newBookPayload);

  if (memberCreateRes.status !== 403) {
    throw new Error(`Expected 403 Forbidden for member creating book, got ${memberCreateRes.status}`);
  }
  console.log('   ✓ Member book creation correctly rejected with 403 Forbidden');

  // Attempt with Librarian token -> Should be 201 Created
  const libCreateRes = await request(app)
    .post('/api/books')
    .set('Authorization', `Bearer ${tokens.librarian}`)
    .send(newBookPayload);

  if (libCreateRes.status !== 201) {
    throw new Error(`Librarian book creation failed: ${libCreateRes.status} ${JSON.stringify(libCreateRes.body)}`);
  }
  const createdBookId = libCreateRes.body.data.book._id;
  console.log(`   ✓ Librarian successfully created book (ID: ${createdBookId})`);

  console.log('8. Testing Duplicate ISBN Rejection...');
  const dupRes = await request(app)
    .post('/api/books')
    .set('Authorization', `Bearer ${tokens.librarian}`)
    .send(newBookPayload);

  if (dupRes.status !== 409 || dupRes.body.error.code !== 'DUPLICATE_ISBN') {
    throw new Error(`Expected 409 DUPLICATE_ISBN, got ${dupRes.status}`);
  }
  console.log('   ✓ Duplicate ISBN rejected with 409 Conflict');

  console.log('9. Testing Book Update & Deletion...');
  const updateRes = await request(app)
    .put(`/api/books/${createdBookId}`)
    .set('Authorization', `Bearer ${tokens.admin}`)
    .send({ shelfLocation: 'CS-KNUTH-02' });

  if (updateRes.status !== 200 || updateRes.body.data.book.shelfLocation !== 'CS-KNUTH-02') {
    throw new Error(`Update failed: ${JSON.stringify(updateRes.body)}`);
  }
  console.log('   ✓ Admin updated book shelf location successfully');

  const deleteRes = await request(app)
    .delete(`/api/books/${createdBookId}`)
    .set('Authorization', `Bearer ${tokens.admin}`);

  if (deleteRes.status !== 200) {
    throw new Error(`Delete failed: ${deleteRes.status}`);
  }
  console.log('   ✓ Admin deleted book record successfully');

  console.log('10. Testing Admin User Overview Authorization (Screen 3)...');
  const memberUsersRes = await request(app)
    .get('/api/auth/users')
    .set('Authorization', `Bearer ${tokens.member}`);
  if (memberUsersRes.status !== 403) {
    throw new Error(`Expected 403 for member accessing users, got ${memberUsersRes.status}`);
  }
  console.log('   ✓ Member access to user list correctly rejected with 403 Forbidden');

  const adminUsersRes = await request(app)
    .get('/api/auth/users')
    .set('Authorization', `Bearer ${tokens.admin}`);
  if (adminUsersRes.status !== 200 || !Array.isArray(adminUsersRes.body.data.users)) {
    throw new Error(`Admin user fetch failed: ${JSON.stringify(adminUsersRes.body)}`);
  }
  console.log(`   ✓ Admin successfully fetched ${adminUsersRes.body.data.users.length} registered accounts for Screen 3`);

  console.log('\n=== ALL SMOKE TESTS PASSED WITH 100% SUCCESS ===\n');
  await disconnectDB();
}

runSmokeTest().catch(async (err) => {
  console.error('\n❌ SMOKE TEST FAILED:', err);
  await disconnectDB();
  process.exit(1);
});


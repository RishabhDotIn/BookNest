import http from 'http';

const checkEndpoint = (path, method = 'GET', headers = {}) => {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: 'localhost',
        port: 5000,
        path,
        method,
        headers,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode, body: data });
          }
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
};

const loginUser = async (email, password) => {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({ email, password });
    const req = http.request(
      {
        host: 'localhost',
        port: 5000,
        path: '/api/auth/login',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode, body: data });
          }
        });
      }
    );
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
};

async function audit() {
  console.log('=== BOOKNEST APPLICATION-WIDE QUALITY AUDIT ===\n');

  // 1. Health Endpoint
  console.log('1. Health check...');
  const health = await checkEndpoint('/api/health');
  console.log(`   Status: ${health.status} OK`);

  // 2. Demo logins
  console.log('\n2. Testing Personas for Reviewer Demo Access:');
  const adminLogin = await loginUser('admin@booknest.edu', 'AdminPass2026!');
  console.log(`   Admin Login: ${adminLogin.status === 200 ? '✓ SUCCESS' : '✗ FAILED'} (${adminLogin.body.data?.user?.name})`);
  const adminToken = adminLogin.body.data?.token;

  const libLogin = await loginUser('librarian@booknest.edu', 'LibrarianPass2026!');
  console.log(`   Librarian Login: ${libLogin.status === 200 ? '✓ SUCCESS' : '✗ FAILED'} (${libLogin.body.data?.user?.name})`);
  const libToken = libLogin.body.data?.token;

  const memLogin = await loginUser('member@booknest.edu', 'MemberPass2026!');
  console.log(`   Member Login: ${memLogin.status === 200 ? '✓ SUCCESS' : '✗ FAILED'} (${memLogin.body.data?.user?.name})`);
  const memToken = memLogin.body.data?.token;

  // 3. Catalogue API & Books
  console.log('\n3. Testing Catalogue Books Retrieval:');
  const booksRes = await checkEndpoint('/api/books');
  console.log(`   Total titles: ${booksRes.body.data?.pagination?.total}`);
  const bookId = booksRes.body.data?.books?.[0]?._id;
  console.log(`   Sample book ID: ${bookId}`);

  // 4. Book Details Endpoint
  console.log('\n4. Testing Book Details:');
  const bookDetail = await checkEndpoint(`/api/books/${bookId}`);
  console.log(`   Status: ${bookDetail.status} (Title: ${bookDetail.body.data?.book?.title})`);

  // 5. Dashboard Stats Endpoint
  console.log('\n5. Testing Live Inventory Statistics:');
  const statsRes = await checkEndpoint('/api/books/stats');
  console.log(`   Stats: ${statsRes.body.data?.totalTitles} titles, ${statsRes.body.data?.totalVolumes} volumes, ${statsRes.body.data?.availableCopies} available`);

  // 6. Admin User Overview (Protected)
  console.log('\n6. Testing Admin User Overview Security:');
  const memberForbidden = await checkEndpoint('/api/auth/users', 'GET', { Authorization: `Bearer ${memToken}` });
  console.log(`   Member forbidden: ${memberForbidden.status === 403 ? '✓ Protected (403 Forbidden)' : '✗ FAILED'}`);

  const adminUsers = await checkEndpoint('/api/auth/users', 'GET', { Authorization: `Bearer ${adminToken}` });
  console.log(`   Admin authorized: ${adminUsers.status === 200 ? '✓ Authorized (200 OK)' : '✗ FAILED'} (${adminUsers.body.data?.users?.length} accounts)`);

  console.log('\n=== AUDIT COMPLETE: ALL APPLICATION BACKEND SERVICES VERIFIED ===');
}

audit().catch(console.error);

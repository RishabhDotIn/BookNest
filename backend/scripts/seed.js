import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { ENV } from '../config/env.js';
import { User } from '../models/User.js';
import { Book } from '../models/Book.js';

const getDemoUsers = () => [
  {
    name: 'Dr. Arthur Pendelton',
    email: 'admin@booknest.edu',
    password: ENV.ADMIN_PASSWORD,
    role: 'admin',
    memberId: 'BN-ADM-001',
  },
  {
    name: 'Eleanor Vance',
    email: 'librarian@booknest.edu',
    password: ENV.LIBRARIAN_PASSWORD,
    role: 'librarian',
    memberId: 'BN-LIB-001',
  },
  {
    name: 'Sarah Miller',
    email: 'member@booknest.edu',
    password: ENV.MEMBER_PASSWORD,
    role: 'member',
    memberId: 'BN-MEM-001',
  },
  {
    name: 'Marcus Chen',
    email: 'marcus.chen@booknest.edu',
    password: ENV.MEMBER_PASSWORD,
    role: 'member',
    memberId: 'BN-MEM-002',
  },
  {
    name: 'Elena Rostova',
    email: 'elena.rostova@booknest.edu',
    password: ENV.MEMBER_PASSWORD,
    role: 'member',
    memberId: 'BN-MEM-003',
  },
  {
    name: 'David Okafor',
    email: 'david.okafor@booknest.edu',
    password: ENV.MEMBER_PASSWORD,
    role: 'member',
    memberId: 'BN-MEM-004',
  },
];

const INITIAL_BOOKS = [
  {
    title: 'Clean Code',
    author: 'Robert C. Martin',
    isbn: '9780132350884',
    category: 'Computer Science',
    coverUrl: '/covers/clean-code.svg',
    totalCopies: 8,
    availableCopies: 8,
    shelfLocation: 'CS-01-A',
    publisher: 'Prentice Hall',
    publishedYear: '2008',
  },
  {
    title: 'The Design of Everyday Things',
    author: 'Don Norman',
    isbn: '9780465050659',
    category: 'Design',
    coverUrl: '/covers/the-design-of-everyday-things.svg',
    totalCopies: 5,
    availableCopies: 5,
    shelfLocation: 'DES-01-A',
    publisher: 'Basic Books',
    publishedYear: '2013',
  },
  {
    title: 'Atomic Habits',
    author: 'James Clear',
    isbn: '9780735211292',
    category: 'Self Help',
    coverUrl: '/covers/atomic-habits.svg',
    totalCopies: 6,
    availableCopies: 6,
    shelfLocation: 'SLF-02-B',
    publisher: 'Avery',
    publishedYear: '2018',
  },
  {
    title: 'Thinking, Fast and Slow',
    author: 'Daniel Kahneman',
    isbn: '9780374533557',
    category: 'Psychology',
    coverUrl: '/covers/thinking-fast-and-slow.svg',
    totalCopies: 5,
    availableCopies: 4,
    shelfLocation: 'PSY-01-A',
    publisher: 'Farrar, Straus and Giroux',
    publishedYear: '2011',
  },
  {
    title: 'Dune',
    author: 'Frank Herbert',
    isbn: '9780441013593',
    category: 'Science Fiction',
    coverUrl: '/covers/dune.svg',
    totalCopies: 5,
    availableCopies: 3,
    shelfLocation: 'SF-01-A',
    publisher: 'Chilton Books',
    publishedYear: '1965',
  },
  {
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    isbn: '9781449373320',
    category: 'Technology',
    coverUrl: '/covers/designing-data-intensive.svg',
    totalCopies: 5,
    availableCopies: 5,
    shelfLocation: 'TECH-02-A',
    publisher: "O'Reilly Media",
    publishedYear: '2017',
  },
  {
    title: 'Clean Architecture: A Craftsman\'s Guide',
    author: 'Robert C. Martin',
    isbn: '9780134494166',
    category: 'Technology',
    coverUrl: '/covers/clean-architecture.svg',
    totalCopies: 4,
    availableCopies: 4,
    shelfLocation: 'TECH-02-B',
    publisher: 'Prentice Hall',
    publishedYear: '2017',
  },

  {
    title: 'Structure and Interpretation of Computer Programs',
    author: 'Harold Abelson, Gerald Jay Sussman',
    isbn: '9780262510875',
    category: 'Technology',
    coverUrl: '/covers/sicp.svg',
    totalCopies: 3,
    availableCopies: 3,
    shelfLocation: 'TECH-01-A',
  },
  {
    title: 'Introduction to Algorithms (CLRS)',
    author: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein',
    isbn: '9780262033848',
    category: 'Computer Science',
    coverUrl: '/covers/clrs.svg',
    totalCopies: 6,
    availableCopies: 6,
    shelfLocation: 'CS-01-A',
  },
  {
    title: 'To Kill a Mockingbird',
    author: 'Harper Lee',
    isbn: '9780061120084',
    category: 'Literature',
    coverUrl: '/covers/to-kill-a-mockingbird.svg',
    totalCopies: 5,
    availableCopies: 5,
    shelfLocation: 'LIT-01-A',
  },
  {
    title: '1984',
    author: 'George Orwell',
    isbn: '9780451524935',
    category: 'Literature',
    coverUrl: '/covers/1984.svg',
    totalCopies: 8,
    availableCopies: 8,
    shelfLocation: 'LIT-01-B',
  },
  {
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    isbn: '9780743273565',
    category: 'Literature',
    coverUrl: '/covers/the-great-gatsby.svg',
    totalCopies: 4,
    availableCopies: 4,
    shelfLocation: 'LIT-02-A',
  },
  {
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    isbn: '9780141439518',
    category: 'Literature',
    coverUrl: '/covers/pride-and-prejudice.svg',
    totalCopies: 6,
    availableCopies: 6,
    shelfLocation: 'LIT-02-B',
  },
  {
    title: 'A Brief History of Time',
    author: 'Stephen Hawking',
    isbn: '9780553380163',
    category: 'Science',
    coverUrl: '/covers/brief-history-of-time.svg',
    totalCopies: 5,
    availableCopies: 5,
    shelfLocation: 'SCI-01-A',
  },
  {
    title: 'Cosmos',
    author: 'Carl Sagan',
    isbn: '9780345331359',
    category: 'Science',
    coverUrl: '/covers/cosmos.svg',
    totalCopies: 4,
    availableCopies: 4,
    shelfLocation: 'SCI-01-B',
  },
  {
    title: 'The Selfish Gene',
    author: 'Richard Dawkins',
    isbn: '9780199291151',
    category: 'Science',
    coverUrl: '/covers/the-selfish-gene.svg',
    totalCopies: 3,
    availableCopies: 3,
    shelfLocation: 'SCI-02-A',
  },
  {
    title: 'Meditations',
    author: 'Marcus Aurelius',
    isbn: '9780140449334',
    category: 'Philosophy',
    coverUrl: '/covers/meditations.svg',
    totalCopies: 5,
    availableCopies: 5,
    shelfLocation: 'PHIL-01-A',
  },
  {
    title: 'Beyond Good and Evil',
    author: 'Friedrich Nietzsche',
    isbn: '9780140449235',
    category: 'Philosophy',
    coverUrl: '/covers/beyond-good-and-evil.svg',
    totalCopies: 4,
    availableCopies: 4,
    shelfLocation: 'PHIL-01-B',
  },
  {
    title: 'The Republic',
    author: 'Plato',
    isbn: '9780140455113',
    category: 'Philosophy',
    coverUrl: '/covers/the-republic.svg',
    totalCopies: 4,
    availableCopies: 4,
    shelfLocation: 'PHIL-02-A',
  },
  {
    title: 'Linear Algebra and Its Applications',
    author: 'Gilbert Strang',
    isbn: '9780030105678',
    category: 'Mathematics',
    coverUrl: '/covers/linear-algebra.svg',
    totalCopies: 6,
    availableCopies: 6,
    shelfLocation: 'MATH-01-A',
  },
  {
    title: 'Calculus: Early Transcendentals',
    author: 'James Stewart',
    isbn: '9781285741550',
    category: 'Mathematics',
    coverUrl: '/covers/calculus.svg',
    totalCopies: 5,
    availableCopies: 5,
    shelfLocation: 'MATH-01-B',
  },
];

export const seedDatabase = async () => {
  if (ENV.NODE_ENV === 'production' && !process.env.FORCE_SEED) {
    console.warn('[Seed] Refusing to run development demo seeding in production environment.');
    return;
  }

  const demoUsers = getDemoUsers();
  console.log('[Seed] Connecting to database...');
  await connectDB();

  console.log('[Seed] Purging existing demo users and book records...');
  await User.deleteMany({ email: { $in: demoUsers.map((u) => u.email) } });
  await Book.deleteMany({});

  console.log('[Seed] Seeding development demo accounts...');
  for (const userDef of demoUsers) {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(userDef.password, salt);
    await User.create({
      name: userDef.name,
      email: userDef.email,
      passwordHash,
      role: userDef.role,
      memberId: userDef.memberId,
      isActive: true,
    });
    console.log(`  + Created demo account: [${userDef.role.toUpperCase()}] ${userDef.email}`);
  }

  console.log(`[Seed] Seeding ${INITIAL_BOOKS.length} realistic book records...`);
  const insertedBooks = await Book.insertMany(INITIAL_BOOKS);
  console.log(`  + Successfully inserted ${insertedBooks.length} book records.`);

  console.log('\n======================================================');
  console.log('BookNest Seed Completed Successfully!');
  console.log('Demo Credentials for Reviewers:');
  demoUsers.forEach((u) => {
    console.log(` - Role: ${u.role.padEnd(10)} | Email: ${u.email.padEnd(25)} | Pass: ${u.password}`);
  });
  console.log('======================================================\n');
};

// If run directly via CLI: node scripts/seed.js
if (process.argv[1]?.includes('seed.js')) {
  seedDatabase()
    .then(async () => {
      await disconnectDB();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[Seed] Fatal seeding error:', err);
      await disconnectDB();
      process.exit(1);
    });
}


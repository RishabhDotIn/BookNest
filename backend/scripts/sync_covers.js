import { connectDB, disconnectDB } from '../config/db.js';
import { Book } from '../models/Book.js';

const mapping = {
  '/covers/atomic-habits.svg': 'https://res.cloudinary.com/zi5mxsnu/image/upload/v1795508490/booknest/covers/atomic-habits.svg',
  '/covers/clean-code.svg': 'https://res.cloudinary.com/zi5mxsnu/image/upload/v1795508493/booknest/covers/clean-code.svg',
  '/covers/dune.svg': 'https://res.cloudinary.com/zi5mxsnu/image/upload/v1795508498/booknest/covers/dune.svg',
  '/covers/the-design-of-everyday-things.svg': 'https://res.cloudinary.com/zi5mxsnu/image/upload/v1795508503/booknest/covers/the-design-of-everyday-things.svg',
  '/covers/thinking-fast-and-slow.svg': 'https://res.cloudinary.com/zi5mxsnu/image/upload/v1795508507/booknest/covers/thinking-fast-and-slow.svg',
};

async function sync() {
  await connectDB();
  for (const [oldUrl, newUrl] of Object.entries(mapping)) {
    const res = await Book.updateMany({ coverUrl: oldUrl }, { $set: { coverUrl: newUrl } });
    console.log(`Updated ${oldUrl} -> ${newUrl}: Matched ${res.matchedCount}, Modified ${res.modifiedCount}`);
  }

  const updatedBooks = await Book.find({ coverUrl: { $regex: 'cloudinary' } }).select('title coverUrl isbn');
  console.log(`\nVerified ${updatedBooks.length} titles in MongoDB Atlas with live Cloudinary URLs:`);
  updatedBooks.forEach((b) => console.log(` - ${b.title} (${b.isbn}) -> ${b.coverUrl}`));

  await disconnectDB();
  process.exit(0);
}

sync().catch((err) => {
  console.error('Sync failed:', err);
  process.exit(1);
});

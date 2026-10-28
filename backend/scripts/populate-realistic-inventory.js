import { connectDB, disconnectDB } from '../config/db.js';
import { Book } from '../models/Book.js';
import { generateRealisticInventory } from './import-kaggle-books.js';

async function run() {
  console.log('================================================================');
  console.log(' BOOKNEST — REALISTIC LIBRARY INVENTORY RE-BALANCER');
  console.log('================================================================');

  await connectDB();

  console.log('[Inventory] Fetching all books from MongoDB...');
  const books = await Book.find({}, '_id asin isbn title author totalCopies availableCopies');
  console.log(`[Inventory] Found ${books.length} books in catalogue.`);

  const bulkOps = [];
  let updatedCount = 0;
  let totalVols = 0;
  let totalAvail = 0;
  let zeroAvailCount = 0;
  let fullAvailCount = 0;
  let partialAvailCount = 0;

  for (const book of books) {
    const seed = book.asin || book.isbn || book._id.toString();
    const inv = generateRealisticInventory(seed);

    bulkOps.push({
      updateOne: {
        filter: { _id: book._id },
        update: {
          $set: {
            totalCopies: inv.totalCopies,
            availableCopies: inv.availableCopies,
          },
        },
      },
    });

    totalVols += inv.totalCopies;
    totalAvail += inv.availableCopies;
    if (inv.availableCopies === 0) {
      zeroAvailCount++;
    } else if (inv.availableCopies === inv.totalCopies) {
      fullAvailCount++;
    } else {
      partialAvailCount++;
    }

    updatedCount++;
  }

  console.log(`[Inventory] Writing updates in bulk batches of 1,000...`);
  const BATCH_SIZE = 1000;
  for (let i = 0; i < bulkOps.length; i += BATCH_SIZE) {
    const batch = bulkOps.slice(i, i + BATCH_SIZE);
    await Book.bulkWrite(batch, { ordered: false });
    process.stdout.write(`\r[Progress] Committed ${Math.min(i + BATCH_SIZE, bulkOps.length)} / ${bulkOps.length} book records...`);
  }
  console.log('\n[Inventory] Bulk update complete!');

  console.log('================================================================');
  console.log(' REALISTIC INVENTORY REPORT');
  console.log('================================================================');
  console.log(`Total Titles Updated:       ${updatedCount.toLocaleString()}`);
  console.log(`Total Physical Volumes:     ${totalVols.toLocaleString()} (avg ${(totalVols / updatedCount).toFixed(1)} per title)`);
  console.log(`Total Available on Shelves: ${totalAvail.toLocaleString()} (avg ${(totalAvail / updatedCount).toFixed(1)} per title)`);
  console.log(`Circulation Status:`);
  console.log(`  - Active Loans (Partial): ${partialAvailCount.toLocaleString()} (${((partialAvailCount / updatedCount) * 100).toFixed(1)}%)`);
  console.log(`  - Fully In-Stock:         ${fullAvailCount.toLocaleString()} (${((fullAvailCount / updatedCount) * 100).toFixed(1)}%)`);
  console.log(`  - Fully Checked Out (0):  ${zeroAvailCount.toLocaleString()} (${((zeroAvailCount / updatedCount) * 100).toFixed(1)}%)`);
  console.log('================================================================');

  await disconnectDB();
  console.log('[Inventory] Disconnected cleanly.');
}

run().catch((err) => {
  console.error('[Error] Inventory population failed:', err);
  process.exit(1);
});


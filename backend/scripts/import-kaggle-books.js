#!/usr/bin/env node

/**
 * BookNest — Kaggle Book Dataset Streaming Importer
 *
 * Imports bibliographic records from the 'mexwell/book-cover-dataset' (Amazon Book32 Listing)
 * into MongoDB with high throughput, batched bulk writes, zero memory blowup, and full idempotency.
 *
 * Usage:
 *   node backend/scripts/import-kaggle-books.js [options]
 *
 * Options:
 *   --file <path>        Path to dataset CSV (default: data/book32-listing.csv)
 *   --limit <n>          Process only the first n valid records (e.g. --limit 1000)
 *   --batch-size <n>     Bulk write batch size (default: 500)
 *   --copies <n>         Default physical copies to assign (default: 1)
 *   --dry-run            Simulate import, validate records, report metrics without writing to DB
 *   --help               Show this help message
 */

import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import { Book } from '../models/Book.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Standard Category Code Mapping for Institutional Call Numbers
const CATEGORY_PREFIXES = {
  'Arts & Photography': 'ART',
  'Biographies & Memoirs': 'BIO',
  'Business & Money': 'BUS',
  'Calendars': 'CAL',
  "Children's Books": 'CHI',
  'Christian Books & Bibles': 'CHR',
  'Comics & Graphic Novels': 'COM',
  'Computers & Technology': 'TEC',
  'Cookbooks, Food & Wine': 'CKB',
  'Crafts, Hobbies & Home': 'CRF',
  'Education & Teaching': 'EDU',
  'Engineering & Transportation': 'ENG',
  'Health, Fitness & Dieting': 'HLT',
  'History': 'HIS',
  'Humor & Entertainment': 'HUM',
  'Law': 'LAW',
  'Literature & Fiction': 'LIT',
  'Medical Books': 'MED',
  'Mystery, Thriller & Suspense': 'MYS',
  'Parenting & Relationships': 'PAR',
  'Politics & Social Sciences': 'POL',
  'Reference': 'REF',
  'Religion & Spirituality': 'REL',
  'Romance': 'ROM',
  'Science & Math': 'SCI',
  'Science Fiction & Fantasy': 'SFF',
  'Self-Help': 'SLF',
  'Sports & Outdoors': 'SPT',
  'Teen & Young Adult': 'TEEN',
  'Test Preparation': 'TST',
  'Travel': 'TRV',
  'Gay & Lesbian': 'GLB',
};

/**
 * Validate 10-digit ISBN using modulo-11 checksum
 */
export function isValidIsbn10(isbn) {
  if (typeof isbn !== 'string' || isbn.length !== 10) return false;
  let total = 0;
  for (let i = 0; i < 9; i++) {
    const digit = parseInt(isbn[i], 10);
    if (isNaN(digit)) return false;
    total += digit * (10 - i);
  }
  const check = isbn[9].toUpperCase();
  if (check === 'X') {
    total += 10;
  } else {
    const digit = parseInt(check, 10);
    if (isNaN(digit)) return false;
    total += digit;
  }
  return total % 11 === 0;
}

/**
 * Fast CSV line parser supporting embedded quotes and commas
 */
export function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

/**
 * Generate stable realistic institutional library copies based on record identity.
 * Produces realistic total holdings (2 to 10 copies) and circulation status (0 to totalCopies).
 */
export function generateRealisticInventory(seedKey) {
  let h = 2166136261;
  const str = String(seedKey || 'booknest');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h = (h ^ (h >>> 16)) >>> 0;

  // Distribution for total physical volumes:
  // 15% niche: 2-3 copies
  // 55% standard catalogue: 4-6 copies
  // 25% popular titles: 7-9 copies
  // 5% high-volume texts: 10-12 copies
  const selector = h % 100;
  let totalCopies;
  if (selector < 15) {
    totalCopies = 2 + (h % 2);
  } else if (selector < 70) {
    totalCopies = 4 + (h % 3);
  } else if (selector < 95) {
    totalCopies = 7 + (h % 3);
  } else {
    totalCopies = 10 + (h % 3);
  }

  // Active circulation loan state:
  // ~10% completely loaned out (0 available) -> amber/red indicator
  // ~25% all copies on shelf (totalCopies available) -> emerald indicator
  // ~65% active loans (1 to totalCopies - 1 available) -> authentic library feel
  const h2 = (h ^ Math.imul(h, 0x85ebca6b)) >>> 0;
  const circSelector = h2 % 100;
  let availableCopies;
  if (circSelector < 10) {
    availableCopies = 0;
  } else if (circSelector < 35) {
    availableCopies = totalCopies;
  } else {
    const onLoan = 1 + ((h2 >>> 8) % (totalCopies - 1));
    availableCopies = Math.max(1, totalCopies - onLoan);
  }

  return { totalCopies, availableCopies };
}

/**
 * Clean & normalize record into BookNest schema
 */
export function transformRecord(row, defaultCopies = null) {
  if (!row || row.length < 7) {
    return { valid: false, reason: 'MALFORMED_ROW_LENGTH' };
  }

  const rawAsin = (row[0] || '').trim();
  const filename = (row[1] || '').trim();
  const rawUrl = (row[2] || '').trim();
  const rawTitle = (row[3] || '').trim();
  const rawAuthor = (row[4] || '').trim();
  const catId = (row[5] || '').trim();
  const rawCategory = (row[6] || '').trim();

  // 1. Mandatory bibliographic fields
  if (!rawTitle) {
    return { valid: false, reason: 'MISSING_TITLE' };
  }
  if (!rawAuthor) {
    return { valid: false, reason: 'MISSING_AUTHOR' };
  }

  // 2. Canonical 10-char ASIN / ISBN from filename
  // The filename without '.jpg' retains preserved leading zeros (e.g. 0761183272)
  const canonicalId = filename.replace(/\.jpg$/i, '').trim().toUpperCase();
  if (!canonicalId || canonicalId.length !== 10) {
    return { valid: false, reason: 'INVALID_CANONICAL_ID' };
  }

  // 3. Determine ISBN-10 vs ASIN
  let isbn = null;
  if (isValidIsbn10(canonicalId)) {
    isbn = canonicalId;
  }

  // 4. Secure HTTPS Image URL
  let coverUrl = '/covers/clean-code.svg';
  if (rawUrl) {
    if (rawUrl.startsWith('http://')) {
      coverUrl = 'https://' + rawUrl.slice(7);
    } else if (rawUrl.startsWith('https://')) {
      coverUrl = rawUrl;
    }
  }

  // 5. Generate Institutional Shelf Location (e.g. TEC-07-3272)
  const prefix = CATEGORY_PREFIXES[rawCategory] || 'GEN';
  const paddedCat = (catId || '0').padStart(2, '0');
  const last4 = canonicalId.slice(-4);
  const shelfLocation = `${prefix}-${paddedCat}-${last4}`;

  // 6. Realistic Institutional Inventory Count
  let totalCopies;
  let availableCopies;
  if (typeof defaultCopies === 'number' && defaultCopies >= 1) {
    totalCopies = defaultCopies;
    availableCopies = defaultCopies;
  } else {
    const inv = generateRealisticInventory(canonicalId);
    totalCopies = inv.totalCopies;
    availableCopies = inv.availableCopies;
  }

  return {
    valid: true,
    data: {
      title: rawTitle.slice(0, 250),
      author: rawAuthor.slice(0, 200),
      ...(isbn ? { isbn } : {}),
      asin: canonicalId,
      category: rawCategory || 'General',
      coverUrl,
      totalCopies,
      availableCopies,
      shelfLocation,
      publisher: '',
      publishedYear: '',
      importSource: 'kaggle-book-cover-dataset',
    },
  };
}

/**
 * Parse CLI Arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    filePath: null,
    limit: Infinity,
    batchSize: 500,
    copies: null, // null triggers realistic library distribution (2-12 copies with active loans)
    dryRun: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      console.log(`
BookNest Kaggle Book Dataset Importer
Options:
  --file <path>        Path to dataset CSV file
  --limit <number>     Stop after importing <number> records
  --batch-size <number>Batch size for bulk write operations (default: 500)
  --copies <number>    Default physical copies to assign (default: 1)
  --dry-run            Simulate import without modifying database
  --help               Show this help message
      `);
      process.exit(0);
    } else if (arg === '--file' && args[i + 1]) {
      options.filePath = args[++i];
    } else if (arg === '--limit' && args[i + 1]) {
      options.limit = parseInt(args[++i], 10);
    } else if (arg === '--batch-size' && args[i + 1]) {
      options.batchSize = parseInt(args[++i], 10);
    } else if (arg === '--copies' && args[i + 1]) {
      options.copies = Math.max(1, parseInt(args[++i], 10) || 1);
    } else if (arg === '--dry-run') {
      options.dryRun = true;
    }
  }

  // Resolve default input path if not explicitly passed
  if (!options.filePath) {
    const candidates = [
      path.resolve(process.cwd(), 'data/book32-listing.csv'),
      path.resolve(process.cwd(), 'backend/data/book32-listing.csv'),
      path.resolve(__dirname, '../../data/book32-listing.csv'),
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) {
        options.filePath = c;
        break;
      }
    }
  }

  return options;
}

/**
 * Main Importer Process
 */
export async function runImporter(customOptions = {}) {
  const options = { ...parseArgs(), ...customOptions };

  console.log('================================================================');
  console.log(' BOOKNEST — KAGGLE BOOK DATASET STREAMING IMPORTER');
  console.log('================================================================');
  console.log(`Mode:            ${options.dryRun ? 'DRY-RUN (Simulation only, no DB writes)' : 'LIVE DATABASE WRITE'}`);
  console.log(`Dataset File:    ${options.filePath || 'Not found'}`);
  console.log(`Record Limit:    ${options.limit === Infinity ? 'All available' : options.limit}`);
  console.log(`Batch Size:      ${options.batchSize}`);
  console.log(`Default Copies:  ${options.copies}\n`);

  if (!options.filePath || !fs.existsSync(options.filePath)) {
    console.error(`[Error] Dataset CSV file not found at: '${options.filePath}'`);
    console.error(`Please download book32-listing.csv into 'data/book32-listing.csv' or pass --file <path>`);
    return { success: false, error: 'FILE_NOT_FOUND' };
  }

  let dbConnection = null;
  if (!options.dryRun) {
    console.log('[Database] Connecting to MongoDB...');
    dbConnection = await connectDB();
    console.log(`[Database] Connected successfully to: host='${dbConnection.host}', db='${dbConnection.name}'`);
  }

  const metrics = {
    totalRowsRead: 0,
    eligibleRecords: 0,
    skippedMissingTitle: 0,
    skippedMissingAuthor: 0,
    skippedInvalidId: 0,
    recordsWithIsbn: 0,
    recordsWithAsinOnly: 0,
    batchesCommitted: 0,
    insertedCount: 0,
    updatedCount: 0,
    startTime: Date.now(),
  };

  const fileStream = fs.createReadStream(options.filePath, { encoding: 'latin1' });
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity,
  });

  let currentBatch = [];

  const flushBatch = async (batch) => {
    if (batch.length === 0 || options.dryRun) return;

    const bulkOps = batch.map((item) => ({
      updateOne: {
        filter: { asin: item.asin },
        update: {
          $setOnInsert: item,
        },
        upsert: true,
      },
    }));

    try {
      const result = await Book.bulkWrite(bulkOps, { ordered: false });
      metrics.insertedCount += result.upsertedCount || 0;
      metrics.batchesCommitted++;
    } catch (err) {
      console.error(`[Batch Error] Bulk write error in batch: ${err.message}`);
    }
  };

  try {
    for await (const line of rl) {
      if (!line || !line.trim()) continue;
      metrics.totalRowsRead++;

      const cols = parseCsvLine(line);
      const transformed = transformRecord(cols, options.copies);

      if (!transformed.valid) {
        if (transformed.reason === 'MISSING_TITLE') metrics.skippedMissingTitle++;
        else if (transformed.reason === 'MISSING_AUTHOR') metrics.skippedMissingAuthor++;
        else metrics.skippedInvalidId++;
        continue;
      }

      metrics.eligibleRecords++;
      if (transformed.data.isbn) metrics.recordsWithIsbn++;
      else metrics.recordsWithAsinOnly++;

      currentBatch.push(transformed.data);

      if (currentBatch.length >= options.batchSize) {
        await flushBatch(currentBatch);
        currentBatch = [];
        if (metrics.eligibleRecords % 10000 === 0) {
          console.log(`[Progress] Processed ${metrics.totalRowsRead} rows (${metrics.eligibleRecords} eligible)...`);
        }
      }

      if (metrics.eligibleRecords >= options.limit) {
        console.log(`[Limit Reached] Reached requested limit of ${options.limit} eligible records.`);
        break;
      }
    }

    // Flush any remaining records in final batch
    if (currentBatch.length > 0) {
      await flushBatch(currentBatch);
      currentBatch = [];
    }

    const elapsedSeconds = ((Date.now() - metrics.startTime) / 1000).toFixed(2);

    console.log('\n================================================================');
    console.log(' IMPORT SUMMARY & METRICS REPORT');
    console.log('================================================================');
    console.log(`Total CSV Rows Read:       ${metrics.totalRowsRead.toLocaleString()}`);
    console.log(`Eligible for Import:       ${metrics.eligibleRecords.toLocaleString()}`);
    console.log(`  - With Valid ISBN-10:    ${metrics.recordsWithIsbn.toLocaleString()}`);
    console.log(`  - With ASIN Only:        ${metrics.recordsWithAsinOnly.toLocaleString()}`);
    console.log(`Skipped Records:`);
    console.log(`  - Missing Author:        ${metrics.skippedMissingAuthor.toLocaleString()}`);
    console.log(`  - Missing Title:         ${metrics.skippedMissingTitle.toLocaleString()}`);
    console.log(`  - Invalid/Malformed ID:  ${metrics.skippedInvalidId.toLocaleString()}`);
    if (!options.dryRun) {
      console.log(`Database Writes:`);
      console.log(`  - Documents Inserted:    ${metrics.insertedCount.toLocaleString()}`);
      console.log(`  - Batches Committed:     ${metrics.batchesCommitted.toLocaleString()}`);
    } else {
      console.log(`Dry-Run Status:            Completed simulation without modifying database.`);
    }
    console.log(`Execution Time:            ${elapsedSeconds}s`);
    console.log('================================================================\n');

    return { success: true, metrics };
  } finally {
    if (!options.dryRun && mongoose.connection.readyState !== 0) {
      await disconnectDB();
      console.log('[Database] Disconnected cleanly.');
    }
  }
}

// Execute directly if run via CLI
const isDirectCli = process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('import-kaggle-books.js');
if (isDirectCli) {
  runImporter().catch((err) => {
    console.error('Fatal import error:', err);
    process.exit(1);
  });
}


import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Explicitly load backend/.env, falling back to process.cwd() .env
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

export const ENV = {
  PORT: parseInt(process.env.PORT, 10) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  MONGODB_URI: (process.env.MONGODB_URI || '').trim(),
  JWT_SECRET: process.env.JWT_SECRET || '23776c37315c3c64c13abbecde6785eb5b959081f1c3665f04a826601e409c4e',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1d',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'AdminPass2026!',
  LIBRARIAN_PASSWORD: process.env.LIBRARIAN_PASSWORD || 'LibrarianPass2026!',
  MEMBER_PASSWORD: process.env.MEMBER_PASSWORD || 'MemberPass2026!',
};

import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDatabase } from './config/db.js';
import Admin from './models/Admin.js';

if (!email || (!password && !process.env.ADMIN_PASSWORD_HASH)) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (or ADMIN_PASSWORD_HASH) in backend/.env first.');
  process.exit(1);
}
await connectDatabase();
const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || '';
const passwordHash = process.env.ADMIN_PASSWORD_HASH || await bcrypt.hash(password, 12);

await Admin.findOneAndUpdate({ email }, { email, password: passwordHash }, { upsert: true, new: true });
console.log(`Admin user synchronized: ${email}`);
process.exit(0);

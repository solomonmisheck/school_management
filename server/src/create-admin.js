// Creates (or resets) a single admin account without touching any other data.
// Run with:  npm run create-admin
import bcrypt from 'bcryptjs';
import { db, initSchema } from './db.js';

initSchema();

const FULL_NAME = 'Administrator';
const EMAIL = 'administrator';     // what you type in the login "Email" field
const PASSWORD = '1234';
const ROLE = 'admin';              // highest role in this system

const hash = bcrypt.hashSync(PASSWORD, 10);
const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(EMAIL);

if (existing) {
  db.prepare('UPDATE users SET full_name = ?, password_hash = ?, role = ? WHERE email = ?')
    .run(FULL_NAME, hash, ROLE, EMAIL);
  console.log(`Updated existing admin "${EMAIL}".`);
} else {
  db.prepare('INSERT INTO users (full_name, email, password_hash, role) VALUES (?,?,?,?)')
    .run(FULL_NAME, EMAIL, hash, ROLE);
  console.log(`Created admin "${EMAIL}".`);
}

console.log(`\nLog in with:\n  Email:    ${EMAIL}\n  Password: ${PASSWORD}\n  Role:     ${ROLE}`);

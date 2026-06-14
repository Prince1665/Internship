import dotenv from 'dotenv';
import postgres from 'postgres';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

dotenv.config({ path: '.env.local' });

const sql = postgres(process.env.DATABASE_URL);

async function run() {
  const email = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
  const password = process.env.SEED_ADMIN_PASSWORD || 'password123';
  const role = process.env.SEED_ADMIN_ROLE || 'ADMIN';

  const existing = await sql`SELECT id FROM users WHERE email = ${email}`;
  if (existing.length) {
    console.log('Admin user already exists:', email);
    process.exit(0);
  }

  const id = crypto.randomUUID();
  const hash = bcrypt.hashSync(password, 10);

  await sql`INSERT INTO users (id, email, password, role) VALUES (${id}, ${email}, ${hash}, ${role})`;
  console.log('Created admin user:', email);
  console.log('Password:', password);
  process.exit(0);
}

run().catch((err) => {
  console.error('Error creating admin user', err);
  process.exit(1);
});

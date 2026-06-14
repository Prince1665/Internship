import dotenv from 'dotenv';
import postgres from 'postgres';

dotenv.config({ path: '.env.local' });

const sql = postgres(process.env.DATABASE_URL);

async function run() {
  await sql`CREATE TABLE IF NOT EXISTS documents (
    id text PRIMARY KEY,
    account_name text NOT NULL,
    specifier text NOT NULL,
    sku text NOT NULL,
    date text NOT NULL,
    status text NOT NULL,
    icon text NOT NULL,
    file_name text,
    mime_type text
  );`;

  await sql`CREATE TABLE IF NOT EXISTS modification_requests (
    id text PRIMARY KEY,
    date text NOT NULL,
    employee text NOT NULL,
    account text NOT NULL,
    request_details text NOT NULL,
    status text NOT NULL
  );`;

  await sql`CREATE TABLE IF NOT EXISTS users (
    id text PRIMARY KEY,
    email text NOT NULL UNIQUE,
    password text NOT NULL,
    role text NOT NULL
  );`;

  console.log('Ensured tables exist');
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

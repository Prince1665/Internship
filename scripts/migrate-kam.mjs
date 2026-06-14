import postgres from 'postgres';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const sql = postgres(process.env.DATABASE_URL);

async function migrate() {
  console.log('Running KAM migration...');

  // Add uploaded_by and notes columns to documents
  try {
    await sql`ALTER TABLE documents ADD COLUMN IF NOT EXISTS uploaded_by text`;
    console.log('✓ Added uploaded_by column');
  } catch (e) { console.log('uploaded_by:', e.message); }

  try {
    await sql`ALTER TABLE documents ADD COLUMN IF NOT EXISTS notes text`;
    console.log('✓ Added notes column');
  } catch (e) { console.log('notes:', e.message); }

  // Create read_access_requests table
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS read_access_requests (
        id text PRIMARY KEY,
        document_id text NOT NULL,
        requested_by text NOT NULL,
        requested_at text NOT NULL,
        status text NOT NULL DEFAULT 'pending'
      )
    `;
    console.log('✓ Created read_access_requests table');
  } catch (e) { console.log('read_access_requests:', e.message); }

  console.log('Migration complete.');
  process.exit(0);
}

migrate().catch((e) => { console.error(e); process.exit(1); });

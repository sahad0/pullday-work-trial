// Deletes the users the tests created. Their days, cards and sessions go with them.
import { connectToDatabase } from './helpers.mjs';

const TEST_EMAIL = '^t-[0-9a-f-]+@test\\.pullday\\.dev$';

const sql = connectToDatabase();
try {
  const users = await sql`delete from users where email ~ ${TEST_EMAIL}`;
  console.log(`deleted ${users.count} test users`);
} finally {
  await sql.end();
}

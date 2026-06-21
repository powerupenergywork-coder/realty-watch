import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { env } from '../config/env.js';

async function main() {
  console.log('🔄 Применяю миграции...');
  const migrationClient = postgres(env.DATABASE_URL, { max: 1 });
  const db = drizzle(migrationClient);

  await migrate(db, { migrationsFolder: './src/db/migrations' });

  console.log('✅ Миграции применены');
  await migrationClient.end();
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Ошибка применения миграций:', err);
  process.exit(1);
});

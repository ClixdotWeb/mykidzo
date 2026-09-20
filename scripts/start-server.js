import { execSync } from 'child_process';

async function start() {
  console.log('🚀 Starting Mykidzo Application Server...');

  const dbUrl = process.env.DATABASE_URL;

  if (dbUrl) {
    console.log('📦 DATABASE_URL detected. Synchronizing PostgreSQL schema...');
    try {
      execSync('npx prisma db push --accept-data-loss', { stdio: 'inherit' });
      console.log('🌱 Running PostgreSQL Seeder...');
      execSync('node ./scripts/seed-postgres.js', { stdio: 'inherit' });
    } catch (err) {
      console.warn('⚠️ Database sync/seed encountered an issue:', err.message);
      console.log('Continuing server boot...');
    }
  } else {
    console.warn('⚠️ No DATABASE_URL found in environment variables. Starting server in fallback mode.');
    console.warn('👉 Please add DATABASE_URL in Coolify Environment Variables settings.');
  }

  console.log('🌐 Starting Next.js production server...');
  execSync('next start', { stdio: 'inherit' });
}

start().catch(err => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});

import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { createApp } from './app.js';
import { ilkKurulum } from './kurulum.js';

// HOST: Varsayılan yalnızca bu bilgisayardır; yayın ortamında 0.0.0.0 verilir.
const { DATABASE_URL, PORT = '3000', HOST = '127.0.0.1', FRONTEND_ORIGIN, ILK_KURULUM } = process.env;
if (!DATABASE_URL) {
  console.error('DATABASE_URL gerekli. Ayar örneği: backend/.env.example');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: DATABASE_URL, connectionTimeoutMillis: 5000 });
pool.on('error', (error: Error) => console.error('Boştaki PostgreSQL bağlantısı kesildi:', error.name));

try {
  await pool.query('SELECT 1');
} catch (error) {
  const code = error instanceof Error && 'code' in error ? error.code : undefined;
  console.error('PostgreSQL bağlantısı kurulamadı:', code ?? 'bağlantıyı kontrol edin');
  await pool.end();
  process.exit(1);
}

if (ILK_KURULUM === 'true') {
  try {
    await ilkKurulum(pool);
  } catch (error) {
    console.error('İlk kurulum tamamlanamadı:', error instanceof Error ? error.message : error);
    await pool.end();
    process.exit(1);
  }
}

// The compiled entry point lives at backend/dist/server.js.
const frontendDirectory = fileURLToPath(new URL('../../frontend/', import.meta.url));
const server = createApp(pool, frontendDirectory, FRONTEND_ORIGIN).listen(Number(PORT), HOST, () => {
  console.log(`Uygulama: http://${HOST}:${PORT}/ · API: /api/saglik`);
});

function shutdown() {
  server.close(async () => { await pool.end(); });
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

// Vercel'de sunucusuz çalışma: Sunucu dinlemez, uygulamayı dışa verir.
// Yerel çalıştırma server.ts ile yapılır; ikisi de aynı app.ts'yi kullanır.
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { createApp } from './app.js';

// Tarih alanları yereldeki gibi Türkiye saatine göre üretilsin.
process.env.TZ = 'Europe/Istanbul';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL, max: 3, connectionTimeoutMillis: 10000, idleTimeoutMillis: 5000,
});
pool.on('error', (error: Error) => console.error('Boştaki PostgreSQL bağlantısı kesildi:', error.name));

export default createApp(pool, fileURLToPath(new URL('../../frontend/', import.meta.url)));

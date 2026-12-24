// Yayın ortamı için ilk kurulum (npm run veri-kur): Boş veri tabanında şemayı
// ve sentetik örnek veriyi yükler. Tablolar varsa dokunmaz; bu yüzden her
// yayında çalışsa da eklenen kayıtlar korunur (schema.sql tabloları siler).
import { readFile } from 'node:fs/promises';
import pg from 'pg';

const databaseFile = (name: string) => readFile(new URL(`../../database/${name}`, import.meta.url), 'utf8');
const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

if (!connectionString) {
  console.log('DATABASE_URL tanımlı değil; veri tabanı kurulumu atlandı.');
} else {
  const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 15000 });
  try {
    // Bulut veri tabanı UTC çalışır; kayıt saatleri yereldeki gibi Türkiye saatiyle tutulsun.
    await pool.query(`DO $$ BEGIN
      EXECUTE format('ALTER DATABASE %I SET timezone TO %L', current_database(), 'Europe/Istanbul');
    END $$`);
    await pool.query("SET timezone TO 'Europe/Istanbul'");
    const { rows: [sema] } = await pool.query(`SELECT to_regclass('public.sektor') IS NOT NULL AS var`);
    if (!sema.var) {
      await pool.query(await databaseFile('schema.sql'));
      console.log('Şema kuruldu.');
    }
    const { rows: [veri] } = await pool.query(
      'SELECT EXISTS (SELECT 1 FROM sektor) OR EXISTS (SELECT 1 FROM ogrenci) AS var');
    if (!veri.var) {
      await pool.query(await databaseFile('seed.sql'));
      console.log('Örnek veri yüklendi.');
    }
    console.log('Veri tabanı hazır.');
  } catch (error) {
    console.error('Veri tabanı kurulamadı:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

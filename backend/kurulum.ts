// Yayın ortamı için ilk kurulum: Boş veri tabanında şemayı ve sentetik örnek
// veriyi yükler. Tablolar varsa dokunmaz; bu yüzden yeniden başlatmada
// kullanıcıların eklediği kayıtlar korunur (schema.sql tabloları siler).
import { readFile } from 'node:fs/promises';
import type { Pool } from 'pg';

const databaseFile = (name: string) => readFile(new URL(`../../database/${name}`, import.meta.url), 'utf8');

export async function ilkKurulum(pool: Pool) {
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
}

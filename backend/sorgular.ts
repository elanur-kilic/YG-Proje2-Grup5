import { readFileSync } from 'node:fs';
import type { Express, Request } from 'express';
import type { Pool } from 'pg';

const sql = readFileSync(new URL('../../database/sorgular.sql', import.meta.url), 'utf8');
const queries = new Map(
  Array.from(sql.matchAll(/^PREPARE (\w+)\([^\n]*\) AS\r?\n([\s\S]*?);[ \t]*$/gm),
    ([, name, statement]) => [name, statement]),
);

export function querySource(name: string) {
  const statement = queries.get(name);
  if (!statement) throw new Error(`SQL sorgusu bulunamadı: ${name}`);
  return statement;
}

class InvalidFilter extends Error {
  constructor(readonly field: string) {
    super('Geçerli bir değer girin.');
  }
}

function value(req: Request, field: string) {
  const raw = req.query[field];
  if (raw === undefined) return null;
  if (typeof raw !== 'string') throw new InvalidFilter(field);
  return raw.trim() || null;
}

function numberFilter(req: Request, field: string, { required = false, max = 2147483647 } = {}) {
  const raw = value(req, field);
  if (!required && raw === null) return null;
  if (raw === null || !/^[0-9]+$/.test(raw) || Number(raw) < 1 || Number(raw) > max) {
    throw new InvalidFilter(field);
  }
  return Number(raw);
}

export function registerQueryRoutes(app: Express, db: Pick<Pool, 'query'>) {
  app.get('/api/stajlar', async (req, res, next) => {
    const calismaSekli = value(req, 'calisma_sekli');
    if (calismaSekli && !['Yerinde', 'Uzaktan', 'Hibrit'].includes(calismaSekli)) {
      throw new InvalidFilter('calisma_sekli');
    }
    const params = [
      numberFilter(req, 'sektor_id'),
      numberFilter(req, 'firma_id'),
      value(req, 'sehir'),
      calismaSekli,
      numberFilter(req, 'kategori_id'),
      numberFilter(req, 'yetkinlik_id'),
      numberFilter(req, 'duzey', { max: 5 }),
    ];
    const showInactive = value(req, 'pasifleri_goster');
    if (showInactive !== null && !['true', 'false'].includes(showInactive)) {
      throw new InvalidFilter('pasifleri_goster');
    }
    if (params.every((param) => param === null)) return next();
    const { rows } = await db.query(
      `SELECT s.*, secim.firma, secim.sektor
       FROM (${querySource('staj_filtrele')}) secim
       JOIN staj s USING (staj_id)
       ORDER BY s.son_basvuru_tarihi NULLS LAST, s.staj_id`,
      [...params, showInactive === 'true'],
    );
    res.json(rows);
  });

  const studentNumber = (req: Request) => {
    const number = value(req, 'ogrenci_no');
    if (number === null || !/^[0-9]{1,12}$/.test(number)) throw new InvalidFilter('ogrenci_no');
    return number;
  };

  app.get('/api/karsilastirma', async (req, res) => {
    const student = studentNumber(req);
    const internship = numberFilter(req, 'staj_id', { required: true });
    const { rows: [exists] } = await db.query(
      `SELECT EXISTS(SELECT 1 FROM ogrenci WHERE ogrenci_no = $1) AS ogrenci,
              EXISTS(SELECT 1 FROM staj WHERE staj_id = $2) AS staj`,
      [student, internship],
    );
    if (!exists.ogrenci || !exists.staj) {
      return res.status(404).json({ hata: exists.ogrenci ? 'Staj bulunamadı.' : 'Öğrenci bulunamadı.' });
    }
    const { rows } = await db.query(querySource('staj_karsilastir'), [student, internship]);
    const { rows: [ozet] } = await db.query(querySource('staj_uyum_ozeti'), [student, internship]);
    res.json({
      yetkinlikler: rows,
      ozet,
      mesaj: rows.length ? null : 'Bu staj için beklenen yetkinlik tanımlanmamış',
    });
  });

  app.get('/api/karsilastirma/sektor', async (req, res) => {
    const student = studentNumber(req);
    const sector = numberFilter(req, 'sektor_id', { required: true });
    const { rows: [exists] } = await db.query(
      `SELECT EXISTS(SELECT 1 FROM ogrenci WHERE ogrenci_no = $1) AS ogrenci,
              EXISTS(SELECT 1 FROM sektor WHERE sektor_id = $2) AS sektor`,
      [student, sector],
    );
    if (!exists.ogrenci || !exists.sektor) {
      return res.status(404).json({ hata: exists.ogrenci ? 'Sektör bulunamadı.' : 'Öğrenci bulunamadı.' });
    }
    const { rows } = await db.query(querySource('sektor_karsilastir'), [student, sector]);
    res.json({ yetkinlikler: rows });
  });

  app.get('/api/raporlar/en-cok-talep', async (req, res) => {
    res.json((await db.query(querySource('rapor_en_cok_talep'), [
      numberFilter(req, 'sektor_id'),
    ])).rows);
  });

  app.get('/api/raporlar/sektor-boslugu', async (req, res) => {
    res.json((await db.query(querySource('rapor_sektor_boslugu'), [
      numberFilter(req, 'sektor_id', { required: true }),
    ])).rows);
  });

  // FR-10 · AC-10.1–10.2: Yetkinlik ve en düşük düzeye göre öğrenciler (S-05)
  app.get('/api/ogrenci-filtresi', async (req, res) => {
    const bolum = value(req, 'bolum');
    if (bolum !== null && bolum.length > 80) throw new InvalidFilter('bolum');
    res.json((await db.query(querySource('ogrenci_filtrele'), [
      numberFilter(req, 'yetkinlik_id', { required: true }),
      numberFilter(req, 'duzey', { max: 5 }) ?? 1,
      bolum,
      numberFilter(req, 'sinif', { max: 4 }),
    ])).rows);
  });

  // AC-12.3: Boşluk raporunda seçilen yetkinlikte eksik olan öğrenciler (S-08)
  app.get('/api/raporlar/sektor-boslugu/eksik-ogrenciler', async (req, res) => {
    res.json((await db.query(querySource('rapor_eksik_ogrenciler'), [
      numberFilter(req, 'sektor_id', { required: true }),
      numberFilter(req, 'yetkinlik_id', { required: true }),
    ])).rows);
  });

  app.use(((error, _req, res, next) => {
    if (error instanceof InvalidFilter) {
      return res.status(400).json({ hata: 'Geçersiz veri', alanlar: { [error.field]: error.message } });
    }
    next(error);
  }) satisfies import('express').ErrorRequestHandler);
}

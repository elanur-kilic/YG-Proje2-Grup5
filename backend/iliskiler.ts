// =====================================================================
// Çoktan çoğa ilişkilerin düzeyli kayıtları
//   /api/ogrenciler/:ogrenciNo/yetkinlikler   → ogrenci_yetkinlik (FR-02)
//   /api/stajlar/:stajId/yetkinlikler         → staj_yetkinlik    (FR-07)
//
// İki ara tablo da aynı kalıbı izler: Bir üst kayıt (öğrenci veya staj),
// bir yetkinlik ve ikisine birlikte ait bir düzey. Birincil anahtar
// (ust_id, yetkinlik_id) olduğu için aynı yetkinlik ikinci kez eklenemez
// (AC-02.2, AC-07.2); düzey 1–5 dışındaysa CHECK kısıtı reddeder
// (AC-02.3, AC-07.3). Hatalar app.ts'deki ortak hata işleyicisine gider.
// =====================================================================
import express from 'express';
import type { Request, Response } from 'express';
import type { Pool } from 'pg';

type Database = Pick<Pool, 'query'>;
type Validator = (value: unknown) => boolean;

const positiveInt: Validator = (value) => typeof value === 'number'
  && Number.isInteger(value) && value > 0 && value <= 2147483647;
const level: Validator = (value) => typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
const bool: Validator = (value) => typeof value === 'boolean';

type Relation = {
  table: string; parentColumn: string;
  fields: Record<string, Validator>; required: string[];
  // Adresteki üst kaydı (öğrenci no veya staj id) tablodaki kimliğe çevirir.
  findParent: (db: Database, raw: string) => Promise<number | null>;
  list: string; // $1 = üst kimlik
};

function validate(body: unknown, fields: Record<string, Validator>, required: string[]) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { values: {} as Record<string, unknown>, errors: { veri: 'Bir JSON nesnesi gönderin.' } as Record<string, string> };
  }
  const errors: Record<string, string> = {};
  const values: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
    if (!Object.hasOwn(fields, key)) errors[key] = 'Bu alan değiştirilemez.';
    else if (!fields[key](value)) {
      errors[key] = key.includes('duzey') ? 'Düzey 1 ile 5 arasında bir tam sayı olmalıdır.' : 'Geçerli bir değer girin.';
    } else values[key] = value;
  }
  for (const key of required) if (!Object.hasOwn(body, key)) errors[key] = 'Bu alan zorunludur.';
  if (!Object.keys(values).length && !Object.keys(errors).length) errors.veri = 'En az bir alan gönderin.';
  return { values, errors };
}

function relationRouter(db: Database, relation: Relation) {
  const { table, parentColumn } = relation;
  const router = express.Router({ mergeParams: true });

  // Üst kaydı bulur; yoksa 404 yazar ve null döner.
  async function parent(req: Request, res: Response) {
    const raw = String(Object.values(req.params)[0]);
    const parentId = await relation.findParent(db, raw);
    if (parentId === null) res.status(404).json({ hata: 'Kayıt bulunamadı.' });
    return parentId;
  }
  function competencyId(req: Request, res: Response) {
    const raw = String(req.params.yetkinlikId);
    if (!/^\d{1,10}$/.test(raw) || !positiveInt(Number(raw))) {
      res.status(400).json({ hata: 'Geçersiz kayıt numarası.' });
      return null;
    }
    return Number(raw);
  }

  router.get('/', async (req, res) => {
    const parentId = await parent(req, res);
    if (parentId === null) return;
    res.json((await db.query(relation.list, [parentId])).rows);
  });

  router.post('/', async (req, res) => {
    const { values, errors } = validate(req.body, relation.fields, relation.required);
    if (Object.keys(errors).length) return res.status(400).json({ hata: 'Geçersiz veri', alanlar: errors });
    const parentId = await parent(req, res);
    if (parentId === null) return;
    const columns = Object.keys(values);
    const { rows } = await db.query(
      `INSERT INTO ${table} (${parentColumn}, ${columns.join(', ')})
       VALUES ($1, ${columns.map((_, i) => `$${i + 2}`).join(', ')}) RETURNING *`,
      [parentId, ...Object.values(values)],
    );
    res.status(201).json(rows[0]);
  });

  router.patch('/:yetkinlikId', async (req, res) => {
    const fields = { ...relation.fields };
    delete fields.yetkinlik_id; // hangi yetkinlik olduğu adresten gelir
    const { values, errors } = validate(req.body, fields, []);
    if (Object.keys(errors).length) return res.status(400).json({ hata: 'Geçersiz veri', alanlar: errors });
    const id = competencyId(req, res);
    if (id === null) return;
    const parentId = await parent(req, res);
    if (parentId === null) return;
    const columns = Object.keys(values);
    const { rows } = await db.query(
      `UPDATE ${table} SET ${columns.map((c, i) => `${c} = $${i + 3}`).join(', ')}
       WHERE ${parentColumn} = $1 AND yetkinlik_id = $2 RETURNING *`,
      [parentId, id, ...Object.values(values)],
    );
    if (!rows.length) return res.status(404).json({ hata: 'Bu yetkinlik kayıtlı değil.' });
    res.json(rows[0]);
  });

  router.delete('/:yetkinlikId', async (req, res) => {
    const id = competencyId(req, res);
    if (id === null) return;
    const parentId = await parent(req, res);
    if (parentId === null) return;
    const { rowCount } = await db.query(
      `DELETE FROM ${table} WHERE ${parentColumn} = $1 AND yetkinlik_id = $2`, [parentId, id]);
    if (!rowCount) return res.status(404).json({ hata: 'Bu yetkinlik kayıtlı değil.' });
    res.status(204).end();
  });
  return router;
}

// FR-02 · Öğrencinin yetkinlikleri ve düzeyleri. Düzey güncellenince
// guncelleme_tarihi veritabanındaki tetikleyiciyle yenilenir (AC-02.4).
export function ogrenciYetkinlikRouter(db: Database) {
  return relationRouter(db, {
    table: 'ogrenci_yetkinlik', parentColumn: 'ogrenci_id',
    fields: { yetkinlik_id: positiveInt, duzey: level }, required: ['yetkinlik_id', 'duzey'],
    async findParent(database, raw) {
      if (!/^[0-9]{1,12}$/.test(raw)) return null;
      const { rows } = await database.query('SELECT ogrenci_id FROM ogrenci WHERE ogrenci_no = $1', [raw]);
      return rows[0]?.ogrenci_id ?? null;
    },
    list: `SELECT oy.yetkinlik_id, y.ad, k.ad AS kategori, oy.duzey, oy.guncelleme_tarihi
           FROM ogrenci_yetkinlik oy
           JOIN yetkinlik y ON y.yetkinlik_id = oy.yetkinlik_id
           JOIN kategori  k ON k.kategori_id  = y.kategori_id
           WHERE oy.ogrenci_id = $1 ORDER BY y.ad`,
  });
}

// FR-07 · Stajın beklediği yetkinlikler, en düşük düzey ve zorunluluk.
export function stajYetkinlikRouter(db: Database) {
  return relationRouter(db, {
    table: 'staj_yetkinlik', parentColumn: 'staj_id',
    fields: { yetkinlik_id: positiveInt, min_duzey: level, zorunlu_mu: bool }, required: ['yetkinlik_id', 'min_duzey'],
    async findParent(database, raw) {
      if (!/^\d{1,10}$/.test(raw) || !positiveInt(Number(raw))) return null;
      const { rows } = await database.query('SELECT staj_id FROM staj WHERE staj_id = $1', [Number(raw)]);
      return rows[0]?.staj_id ?? null;
    },
    list: `SELECT sy.yetkinlik_id, y.ad, k.ad AS kategori, sy.min_duzey, sy.zorunlu_mu
           FROM staj_yetkinlik sy
           JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
           JOIN kategori  k ON k.kategori_id  = y.kategori_id
           WHERE sy.staj_id = $1 ORDER BY sy.zorunlu_mu DESC, y.ad`,
  });
}

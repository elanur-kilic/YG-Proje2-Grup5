import express from 'express';
import type { ErrorRequestHandler } from 'express';
import type { Pool } from 'pg';
import { registerQueryRoutes } from './sorgular.js';

type Database = Pick<Pool, 'query'>;
type Validator = (value: unknown) => boolean;
type Resource = { path: string; table: string; id: string; required: string[]; fields: Record<string, Validator> };
type ErrorDetails = Error & { type?: string; code?: string; constraint?: string; column?: string };

function errorDetails(error: unknown): ErrorDetails {
  return error instanceof Error ? error : new Error('Bilinmeyen hata');
}

const text: Validator = (value) => typeof value === 'string' && value.trim().length > 0;
const positiveInt: Validator = (value) => typeof value === 'number'
  && Number.isInteger(value) && value > 0 && value <= 2147483647;
const choice = (...values: string[]): Validator => (value) => typeof value === 'string' && values.includes(value);
const date: Validator = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const nullable = (validate: Validator): Validator => (value) => value === null || validate(value);
const optionalText = nullable((value) => typeof value === 'string');

const resources: Resource[] = [
  {
    path: 'firmalar', table: 'firma', id: 'firma_id', required: ['sektor_id', 'ad', 'sehir'],
    fields: { sektor_id: positiveInt, ad: text, sehir: text, web_sitesi: optionalText,
      eposta: nullable((value) => typeof value === 'string' && (value.trim() === '' || value.includes('@'))) },
  },
  {
    path: 'stajlar', table: 'staj', id: 'staj_id', required: ['firma_id', 'baslik', 'calisma_sekli'],
    fields: { firma_id: positiveInt, baslik: text, aciklama: optionalText, sehir: optionalText,
      calisma_sekli: choice('Yerinde', 'Uzaktan', 'Hibrit'), kontenjan: positiveInt,
      baslangic_tarihi: nullable(date), bitis_tarihi: nullable(date), son_basvuru_tarihi: nullable(date),
      aktif_mi: (value) => typeof value === 'boolean' },
  },
  {
    path: 'yetkinlikler', table: 'yetkinlik', id: 'yetkinlik_id', required: ['kategori_id', 'ad'],
    fields: { kategori_id: positiveInt, ad: text, aciklama: optionalText },
  },
];

const constraintFields: Record<string, string> = {
  fk_firma_sektor: 'sektor_id', fk_staj_firma: 'firma_id', fk_yetkinlik_kategori: 'kategori_id',
  ck_firma_eposta: 'eposta', ck_staj_calisma_sekli: 'calisma_sekli', ck_staj_kontenjan: 'kontenjan',
  ck_staj_sehir: 'sehir', ck_staj_tarih: 'bitis_tarihi', ck_staj_basvuru: 'son_basvuru_tarihi', ck_yetkinlik_ad: 'ad',
};

function isDeleteRestriction(code?: string) {
  return code === '23503' || code === '23001';
}

function validatePayload(body: unknown, resource: Resource, create: boolean): {
  values: [string, unknown][]; errors: Record<string, string>;
} {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { values: [], errors: { veri: 'Bir JSON nesnesi gönderin.' } };
  }
  const errors = new Map<string, string>();
  const values = Object.entries(body as Record<string, unknown>).filter(([key, value]) => {
    if (!Object.hasOwn(resource.fields, key)) errors.set(key, 'Bu alan değiştirilemez.');
    else if (!resource.fields[key](value)) errors.set(key, 'Geçerli bir değer girin.');
    return !errors.has(key);
  }).map(([key, value]): [string, unknown] => [key, typeof value === 'string' ? value.trim() : value]);
  if (create) {
    for (const field of resource.required) {
      if (!Object.hasOwn(body, field)) errors.set(field, 'Bu alan zorunludur.');
    }
  }
  if (values.length === 0 && errors.size === 0) errors.set('veri', 'En az bir alan gönderin.');
  return { values, errors: Object.fromEntries(errors) };
}

function crudRouter(db: Database, resource: Resource) {
  const { table, id } = resource;
  const router = express.Router();
  router.param('id', (req, res, next, raw) => {
    if (!/^\d+$/.test(raw) || !positiveInt(Number(raw))) {
      return res.status(400).json({ hata: 'Geçersiz kayıt numarası.' });
    }
    next();
  });

  router.get('/', async (req, res) => {
    const onlyActive = table === 'staj' && req.query.pasifleri_goster !== 'true';
    const filter = onlyActive ? ' WHERE aktif_mi = TRUE' : '';
    const { rows } = await db.query(`SELECT * FROM ${table}${filter} ORDER BY ${id}`);
    res.json(rows);
  });
  router.get('/:id', async (req, res) => {
    const { rows } = await db.query(`SELECT * FROM ${table} WHERE ${id} = $1`, [Number(req.params.id)]);
    if (!rows.length) return res.status(404).json({ hata: 'Kayıt bulunamadı.' });
    res.json(rows[0]);
  });
  router.post('/', async (req, res) => {
    const { values, errors } = validatePayload(req.body, resource, true);
    if (Object.keys(errors).length) return res.status(400).json({ hata: 'Geçersiz veri', alanlar: errors });
    const columns = values.map(([key]) => key).join(', ');
    const placeholders = values.map((_, index) => `$${index + 1}`).join(', ');
    const { rows } = await db.query(`INSERT INTO ${table} (${columns}) VALUES (${placeholders}) RETURNING *`,
      values.map(([, value]) => value));
    res.location(`/api/${resource.path}/${rows[0][id]}`).status(201).json(rows[0]);
  });
  router.patch('/:id', async (req, res) => {
    const { values, errors } = validatePayload(req.body, resource, false);
    if (Object.keys(errors).length) return res.status(400).json({ hata: 'Geçersiz veri', alanlar: errors });
    const changes = values.map(([key], index) => `${key} = $${index + 1}`).join(', ');
    const { rows } = await db.query(`UPDATE ${table} SET ${changes} WHERE ${id} = $${values.length + 1} RETURNING *`,
      [...values.map(([, value]) => value), Number(req.params.id)]);
    if (!rows.length) return res.status(404).json({ hata: 'Kayıt bulunamadı.' });
    res.json(rows[0]);
  });
  router.delete('/:id', async (req, res) => {
    const recordId = Number(req.params.id);
    try {
      const { rowCount } = await db.query(`DELETE FROM ${table} WHERE ${id} = $1`, [recordId]);
      if (!rowCount) return res.status(404).json({ hata: 'Kayıt bulunamadı.' });
      res.status(204).end();
    } catch (error) {
      const { code, constraint } = errorDetails(error);
      if (!isDeleteRestriction(code)) throw error;
      if (table === 'firma' && constraint === 'fk_staj_firma') {
        const { rows } = await db.query<{ adet: string }>('SELECT count(*) AS adet FROM staj WHERE firma_id = $1', [recordId]);
        return res.status(409).json({ hata: `Bu firmaya bağlı ${rows[0].adet} staj var.` });
      }
      if (table === 'yetkinlik' && (constraint === 'fk_oy_yetkinlik' || constraint === 'fk_sy_yetkinlik')) {
        const { rows } = await db.query<{ adet: string }>(`SELECT
          (SELECT count(*) FROM ogrenci_yetkinlik WHERE yetkinlik_id = $1) +
          (SELECT count(*) FROM staj_yetkinlik WHERE yetkinlik_id = $1) AS adet`, [recordId]);
        return res.status(409).json({ hata: `Bu yetkinlik ${rows[0].adet} kayıtta kullanılıyor.` });
      }
      throw error;
    }
  });
  return router;
}

export function createApp(db: Database, frontendDirectory: string, frontendOrigin?: string) {
  const app = express();
  app.disable('x-powered-by');
  if (frontendOrigin) {
    app.use('/api', (req, res, next) => {
      res.vary('Origin');
      if (req.get('Origin') !== frontendOrigin) return next();
      res.set('Access-Control-Allow-Origin', frontendOrigin);
      res.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      res.set('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') return res.status(204).end();
      next();
    });
  }
  app.use(express.json({ limit: '64kb' }));
  app.get('/api/saglik', async (_req, res) => {
    try {
      await db.query('SELECT 1');
      res.json({ durum: 'hazır' });
    } catch {
      res.status(503).json({ hata: 'Veritabanına ulaşılamıyor.' });
    }
  });
  app.get('/api/sektorler', async (_req, res) => {
    res.json((await db.query('SELECT sektor_id, ad FROM sektor ORDER BY ad')).rows);
  });
  app.get('/api/kategoriler', async (_req, res) => {
    res.json((await db.query('SELECT kategori_id, ad FROM kategori ORDER BY ad')).rows);
  });
  app.get('/api/ogrenciler/:ogrenciNo', async (req, res) => {
    const { ogrenciNo } = req.params;
    if (!/^[0-9]{1,12}$/.test(ogrenciNo)) {
      return res.status(400).json({ hata: 'Öğrenci numarası 1–12 rakamdan oluşmalıdır.' });
    }
    const { rows } = await db.query(`SELECT o.ogrenci_no, o.ad, o.soyad, o.bolum, o.sinif,
      COALESCE(json_agg(json_build_object('ad', y.ad, 'duzey', oy.duzey) ORDER BY y.ad)
        FILTER (WHERE y.yetkinlik_id IS NOT NULL), '[]'::json) AS yetkinlikler
      FROM ogrenci o
      LEFT JOIN ogrenci_yetkinlik oy ON oy.ogrenci_id = o.ogrenci_id
      LEFT JOIN yetkinlik y ON y.yetkinlik_id = oy.yetkinlik_id
      WHERE o.ogrenci_no = $1
      GROUP BY o.ogrenci_id`, [ogrenciNo]);
    if (!rows.length) return res.status(404).json({ hata: 'Öğrenci bulunamadı.' });
    res.json(rows[0]);
  });
  registerQueryRoutes(app, db);
  for (const resource of resources) app.use(`/api/${resource.path}`, crudRouter(db, resource));
  app.use('/api', (_req, res) => res.status(404).json({ hata: 'Uç nokta bulunamadı.' }));
  app.use(express.static(frontendDirectory, { index: 'index.html' }));
  app.use((_req, res) => res.status(404).send('Sayfa bulunamadı.'));
  const handleError: ErrorRequestHandler = (cause: unknown, req, res, next) => {
    if (res.headersSent) return next(cause);
    const error = errorDetails(cause);
    if (error.type === 'entity.parse.failed') return res.status(400).json({ hata: 'Geçersiz JSON.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ hata: 'İstek boyutu sınırı aşıldı.' });
    if (error.code === '23505') return res.status(409).json({ hata: 'Bu değerle bir kayıt zaten var.' });
    if (isDeleteRestriction(error.code) && req.method === 'DELETE') {
      return res.status(409).json({ hata: 'Bağlı kayıtlar bulunduğu için bu kayıt silinemez.' });
    }
    if (error.code && ['23503', '23514', '23502', '22001', '22007', '22008', '22P02'].includes(error.code)) {
      const field = (error.constraint && constraintFields[error.constraint]) || error.column || 'veri';
      return res.status(400).json({ hata: 'Geçersiz veri', alanlar: { [field]: 'Veritabanı kuralına uygun bir değer girin.' } });
    }
    console.error('API isteği başarısız:', error.code ?? error.name);
    res.status(500).json({ hata: 'İşlem tamamlanamadı.' });
  };
  app.use(handleError);
  return app;
}

import express from 'express';
import type { ErrorRequestHandler } from 'express';
import type { Pool } from 'pg';
import { querySource, registerQueryRoutes } from './sorgular.js';
import { ogrenciYetkinlikRouter, stajYetkinlikRouter } from './iliskiler.js';

type Database = Pick<Pool, 'query'>;
type Validator = (value: unknown) => boolean;
// links: Kaydın çoktan çoğa bağlantıları (ör. firmanın sektörleri). API'de bir
// kimlik dizisi olarak gelir ve döner; veritabanında ara tabloda tutulur.
type Links = { field: string; table: string; column: string };
// key: Adresteki kayıt anahtarı. Varsayılan, tablonun sayısal kimliğidir;
// öğrencide ise öğrenci numarasıdır (/api/ogrenciler/900001).
type Key = { column: string; pattern: RegExp; toValue: (raw: string) => unknown };
type Resource = {
  path: string; table: string; id: string; required: string[]; fields: Record<string, Validator>; links?: Links;
  key?: Key; order?: string;
};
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
// Boş olmayan, tekrarsız pozitif tam sayı dizisi (ör. [1, 4]).
const idList: Validator = (value) => Array.isArray(value) && value.length > 0 && value.length <= 20
  && value.every(positiveInt) && new Set(value).size === value.length;

const ogrenciNo: Validator = (value) => typeof value === 'string' && /^[0-9]{1,12}$/.test(value.trim());
const eposta: Validator = (value) => typeof value === 'string' && /^[^\s@]+@[^\s@]+$/.test(value.trim());
const duzey: Validator = (value) => typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
const sinif: Validator = (value) => typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 4;

const resources: Resource[] = [
  {
    // FR-01 · Öğrenci profili yönetimi. Kayıt öğrenci numarasıyla adreslenir.
    path: 'ogrenciler', table: 'ogrenci', id: 'ogrenci_id',
    required: ['ogrenci_no', 'ad', 'soyad', 'eposta', 'bolum', 'sinif'],
    fields: { ogrenci_no: ogrenciNo, ad: text, soyad: text, eposta, bolum: text, sinif },
    key: { column: 'ogrenci_no', pattern: /^[0-9]{1,12}$/, toValue: (raw) => raw },
    order: 'ogrenci_no',
  },
  {
    // FR-04 · Sektör yönetimi
    path: 'sektorler', table: 'sektor', id: 'sektor_id', required: ['ad'],
    fields: { ad: text, aciklama: optionalText }, order: 'ad',
  },
  {
    // FR-03 · Yetkinlik kategorileri
    path: 'kategoriler', table: 'kategori', id: 'kategori_id', required: ['ad'],
    fields: { ad: text }, order: 'ad',
  },
  {
    path: 'firmalar', table: 'firma', id: 'firma_id', required: ['sektorler', 'ad', 'sehir'],
    fields: { sektorler: idList, ad: text, sehir: text, web_sitesi: optionalText,
      eposta: nullable((value) => typeof value === 'string' && (value.trim() === '' || value.includes('@'))) },
    links: { field: 'sektorler', table: 'firma_sektor', column: 'sektor_id' },
  },
  {
    path: 'stajlar', table: 'staj', id: 'staj_id', required: ['firma_id', 'sektor_id', 'baslik', 'calisma_sekli'],
    fields: { firma_id: positiveInt, sektor_id: positiveInt, baslik: text, aciklama: optionalText, sehir: optionalText,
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
  fk_firma_sektor: 'sektorler', fk_staj_firma: 'firma_id', fk_staj_firma_sektor: 'sektor_id', fk_yetkinlik_kategori: 'kategori_id',
  ck_firma_eposta: 'eposta', ck_staj_calisma_sekli: 'calisma_sekli', ck_staj_kontenjan: 'kontenjan',
  ck_staj_sehir: 'sehir', ck_staj_tarih: 'bitis_tarihi', ck_staj_basvuru: 'son_basvuru_tarihi', ck_yetkinlik_ad: 'ad',
  ck_ogrenci_no: 'ogrenci_no', ck_ogrenci_ad: 'ad', ck_ogrenci_soyad: 'soyad', ck_ogrenci_bolum: 'bolum',
  ck_ogrenci_sinif: 'sinif', ck_ogrenci_eposta: 'eposta', ck_sektor_ad: 'ad', ck_kategori_ad: 'ad',
  ck_oy_duzey: 'duzey', ck_sy_min_duzey: 'min_duzey', fk_oy_yetkinlik: 'yetkinlik_id', fk_sy_yetkinlik: 'yetkinlik_id',
};

// Tekrarlanan değer (23505): hangi alanın tekrarlandığı söylenir (AC-01.2, AC-03.2, AC-04.2, AC-02.2, AC-07.2).
const duplicateFields: Record<string, [string, string]> = {
  uq_ogrenci_no: ['ogrenci_no', 'Bu öğrenci numarası zaten kayıtlı.'],
  uq_ogrenci_eposta: ['eposta', 'Bu e-posta zaten kayıtlı.'],
  uq_sektor_ad: ['ad', 'Bu adla bir sektör zaten var.'],
  uq_kategori_ad: ['ad', 'Bu adla bir kategori zaten var.'],
  uq_yetkinlik_ad: ['ad', 'Bu adla bir yetkinlik zaten var.'],
  uq_firma_ad: ['ad', 'Bu adla bir firma zaten var.'],
  pk_ogrenci_yetkinlik: ['yetkinlik_id', 'Bu yetkinlik öğrencide zaten var; düzeyini güncelleyin.'],
  pk_staj_yetkinlik: ['yetkinlik_id', 'Bu yetkinlik staja zaten eklenmiş; düzeyini güncelleyin.'],
};

// Varsayılan "Veritabanı kuralına uygun bir değer girin." yerine daha açık mesaj.
const constraintMessages: Record<string, string> = {
  fk_firma_sektor: 'Seçilen sektörlerden biri bulunamadı.',
  fk_staj_firma_sektor: 'Stajın sektörü, firmanın faaliyet gösterdiği sektörlerden biri olmalıdır.',
};

function isDeleteRestriction(code?: string) {
  return code === '23503' || code === '23001';
}

// Liste ve tek kayıt sorgusu. Bağlantılı kaynakta (firma) ara tablodaki
// kimlikler bir dizi olarak eklenir: { firma_id: 1, ..., sektorler: [1, 4] }.
function selectSql({ table, id, links, order }: Resource, where = '') {
  if (!links) return `SELECT t.* FROM ${table} t${where} ORDER BY t.${order ?? id}`;
  return `SELECT t.*, COALESCE(array_agg(l.${links.column} ORDER BY l.${links.column})
      FILTER (WHERE l.${links.column} IS NOT NULL), '{}') AS ${links.field}
    FROM ${table} t LEFT JOIN ${links.table} l ON l.${id} = t.${id}${where}
    GROUP BY t.${id} ORDER BY t.${id}`;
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

// Gelen alanları tablo sütunları ve bağlantı kimlikleri (ör. sektorler) olarak ayırır.
function splitLinks(values: [string, unknown][], { links }: Resource) {
  return {
    columns: values.filter(([key]) => key !== links?.field),
    linkIds: values.find(([key]) => key === links?.field)?.[1] as number[] | undefined,
  };
}

function crudRouter(db: Database, resource: Resource) {
  const { table, id, links } = resource;
  const key = resource.key ?? { column: id, pattern: /^\d{1,10}$/, toValue: Number };
  const router = express.Router();
  router.param('id', (req, res, next, raw) => {
    if (!key.pattern.test(raw) || (!resource.key && !positiveInt(Number(raw)))) {
      return res.status(400).json({ hata: 'Geçersiz kayıt numarası.' });
    }
    next();
  });

  router.get('/', async (req, res) => {
    const onlyActive = table === 'staj' && req.query.pasifleri_goster !== 'true';
    const { rows } = await db.query(selectSql(resource, onlyActive ? ' WHERE t.aktif_mi = TRUE' : ''));
    res.json(rows);
  });
  router.get('/:id', async (req, res) => {
    const { rows } = await db.query(selectSql(resource, ` WHERE t.${key.column} = $1`), [key.toValue(req.params.id)]);
    if (!rows.length) return res.status(404).json({ hata: 'Kayıt bulunamadı.' });
    res.json(rows[0]);
  });
  router.post('/', async (req, res) => {
    const { values, errors } = validatePayload(req.body, resource, true);
    if (Object.keys(errors).length) return res.status(400).json({ hata: 'Geçersiz veri', alanlar: errors });
    const { columns: cols, linkIds } = splitLinks(values, resource);
    const columns = cols.map(([key]) => key).join(', ');
    const placeholders = cols.map((_, index) => `$${index + 1}`).join(', ');
    const params: unknown[] = cols.map(([, value]) => value);
    let sql = `INSERT INTO ${table} (${columns}) VALUES (${placeholders}) RETURNING *`;
    if (links) {
      // Kayıt ve bağlantıları tek SQL deyiminde eklenir: Biri başarısız
      // olursa (ör. var olmayan sektör) hiçbiri kalmaz.
      params.push(linkIds);
      sql = `WITH t AS (${sql})
        INSERT INTO ${links.table} (${id}, ${links.column})
        SELECT t.${id}, x FROM t, unnest($${params.length}::int[]) AS x RETURNING ${id}`;
    }
    const { rows: [created] } = await db.query(sql, params);
    const { rows } = await db.query(selectSql(resource, ` WHERE t.${id} = $1`), [created[id]]);
    res.location(`/api/${resource.path}/${rows[0][key.column]}`).status(201).json(rows[0]);
  });
  router.patch('/:id', async (req, res) => {
    const { values, errors } = validatePayload(req.body, resource, false);
    if (Object.keys(errors).length) return res.status(400).json({ hata: 'Geçersiz veri', alanlar: errors });
    const recordKey = key.toValue(req.params.id);
    const { columns: cols, linkIds } = splitLinks(values, resource);
    const params: unknown[] = [...cols.map(([, value]) => value), recordKey];
    let sql = cols.length
      ? `UPDATE ${table} SET ${cols.map(([column], index) => `${column} = $${index + 1}`).join(', ')}
         WHERE ${key.column} = $${params.length} RETURNING ${id}`
      : `SELECT ${id} FROM ${table} WHERE ${key.column} = $${params.length}`;
    if (links && linkIds) {
      // Bağlantılar gönderilen listeyle değiştirilir: listede olmayanlar
      // silinir, yeniler eklenir. Kullanılan bir sektör (stajı varsa)
      // silinemez; veritabanı fk_staj_firma_sektor ile engeller.
      params.push(linkIds);
      const list = `$${params.length}::int[]`;
      sql = `WITH t AS (${sql}),
        sil AS (DELETE FROM ${links.table} l USING t
                WHERE l.${id} = t.${id} AND NOT (l.${links.column} = ANY(${list}))),
        ekle AS (INSERT INTO ${links.table} (${id}, ${links.column})
                 SELECT t.${id}, x FROM t, unnest(${list}) AS x ON CONFLICT DO NOTHING)
        SELECT ${id} FROM t`;
    }
    let recordId: number;
    try {
      const { rows: changed } = await db.query(sql, params);
      if (!changed.length) return res.status(404).json({ hata: 'Kayıt bulunamadı.' });
      recordId = changed[0][id];
    } catch (error) {
      const { code, constraint } = errorDetails(error);
      if (!links || !isDeleteRestriction(code) || constraint !== 'fk_staj_firma_sektor') throw error;
      const { rows: [kullanan] } = await db.query<{ adet: string; sektorler: string }>(
        `SELECT count(*) AS adet, string_agg(DISTINCT sek.ad, ', ') AS sektorler
         FROM staj s JOIN sektor sek ON sek.sektor_id = s.sektor_id
         WHERE s.firma_id = $1 AND NOT (s.sektor_id = ANY($2::int[]))`, [recordKey, linkIds]);
      return res.status(409).json({
        hata: `Firmanın ${kullanan.sektorler} sektöründe ${kullanan.adet} stajı var. `
          + 'Bu sektörü çıkarmadan önce stajların sektörünü değiştirin.',
      });
    }
    const { rows } = await db.query(selectSql(resource, ` WHERE t.${id} = $1`), [recordId]);
    res.json(rows[0]);
  });
  router.delete('/:id', async (req, res) => {
    const recordId = key.toValue(req.params.id);
    try {
      const { rowCount } = await db.query(`DELETE FROM ${table} WHERE ${key.column} = $1`, [recordId]);
      if (!rowCount) return res.status(404).json({ hata: 'Kayıt bulunamadı.' });
      res.status(204).end();
    } catch (error) {
      const { code, constraint } = errorDetails(error);
      if (!isDeleteRestriction(code)) throw error;
      if (table === 'firma' && (constraint === 'fk_staj_firma' || constraint === 'fk_staj_firma_sektor')) {
        const { rows } = await db.query<{ adet: string }>('SELECT count(*) AS adet FROM staj WHERE firma_id = $1', [recordId]);
        return res.status(409).json({ hata: `Bu firmaya bağlı ${rows[0].adet} staj var.` });
      }
      if (table === 'yetkinlik' && (constraint === 'fk_oy_yetkinlik' || constraint === 'fk_sy_yetkinlik')) {
        const { rows } = await db.query<{ adet: string }>(`SELECT
          (SELECT count(*) FROM ogrenci_yetkinlik WHERE yetkinlik_id = $1) +
          (SELECT count(*) FROM staj_yetkinlik WHERE yetkinlik_id = $1) AS adet`, [recordId]);
        return res.status(409).json({ hata: `Bu yetkinlik ${rows[0].adet} kayıtta kullanılıyor.` });
      }
      // AC-04.3: Bağlı firması olan sektör silinemez.
      if (table === 'sektor' && constraint === 'fk_firma_sektor') {
        const { rows } = await db.query<{ adet: string }>('SELECT count(*) AS adet FROM firma_sektor WHERE sektor_id = $1', [recordId]);
        return res.status(409).json({ hata: `Bu sektöre bağlı ${rows[0].adet} firma var.` });
      }
      // AC-03.3: Yetkinliği olan kategori silinemez.
      if (table === 'kategori' && constraint === 'fk_yetkinlik_kategori') {
        const { rows } = await db.query<{ adet: string }>('SELECT count(*) AS adet FROM yetkinlik WHERE kategori_id = $1', [recordId]);
        return res.status(409).json({ hata: `Bu kategoride ${rows[0].adet} yetkinlik var.` });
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
  // FR-13 · AC-13.1: Profil özeti ayrı uç olarak da alınabilir (S-09).
  app.get('/api/ogrenciler/:ogrenciNo/ozet', async (req, res) => {
    const { ogrenciNo } = req.params;
    if (!/^[0-9]{1,12}$/.test(ogrenciNo)) {
      return res.status(400).json({ hata: 'Öğrenci numarası 1–12 rakamdan oluşmalıdır.' });
    }
    const { rowCount } = await db.query('SELECT 1 FROM ogrenci WHERE ogrenci_no = $1', [ogrenciNo]);
    if (!rowCount) return res.status(404).json({ hata: 'Öğrenci bulunamadı.' });
    res.json((await db.query(querySource('profil_ozeti'), [ogrenciNo])).rows);
  });
  app.get('/api/ogrenciler/:ogrenciNo', async (req, res) => {
    const { ogrenciNo } = req.params;
    if (!/^[0-9]{1,12}$/.test(ogrenciNo)) {
      return res.status(400).json({ hata: 'Öğrenci numarası 1–12 rakamdan oluşmalıdır.' });
    }
    const { rows } = await db.query(`SELECT o.ogrenci_no, o.ad, o.soyad, o.bolum, o.sinif,
      COALESCE(json_agg(json_build_object('yetkinlik_id', y.yetkinlik_id, 'ad', y.ad, 'kategori', k.ad,
        'duzey', oy.duzey, 'guncelleme_tarihi', oy.guncelleme_tarihi) ORDER BY y.ad)
        FILTER (WHERE y.yetkinlik_id IS NOT NULL), '[]'::json) AS yetkinlikler
      FROM ogrenci o
      LEFT JOIN ogrenci_yetkinlik oy ON oy.ogrenci_id = o.ogrenci_id
      LEFT JOIN yetkinlik y ON y.yetkinlik_id = oy.yetkinlik_id
      LEFT JOIN kategori k ON k.kategori_id = y.kategori_id
      WHERE o.ogrenci_no = $1
      GROUP BY o.ogrenci_id`, [ogrenciNo]);
    if (!rows.length) return res.status(404).json({ hata: 'Öğrenci bulunamadı.' });
    // FR-13 · AC-13.1: Kategori başına yetkinlik sayısı ve ortalama düzey (S-09)
    const { rows: ozet } = await db.query(querySource('profil_ozeti'), [ogrenciNo]);
    res.json({ ...rows[0], ozet });
  });
  app.use('/api/ogrenciler/:ogrenciNo/yetkinlikler', ogrenciYetkinlikRouter(db));
  app.use('/api/stajlar/:stajId/yetkinlikler', stajYetkinlikRouter(db));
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
    if (error.code === '23505') {
      const duplicate = error.constraint ? duplicateFields[error.constraint] : undefined;
      return res.status(409).json(duplicate
        ? { hata: duplicate[1], alanlar: { [duplicate[0]]: duplicate[1] } }
        : { hata: 'Bu değerle bir kayıt zaten var.' });
    }
    if (isDeleteRestriction(error.code) && req.method === 'DELETE') {
      return res.status(409).json({ hata: 'Bağlı kayıtlar bulunduğu için bu kayıt silinemez.' });
    }
    if (error.code && ['23503', '23514', '23502', '22001', '22007', '22008', '22P02'].includes(error.code)) {
      const field = (error.constraint && constraintFields[error.constraint]) || error.column || 'veri';
      const message = (error.constraint && constraintMessages[error.constraint]) || 'Veritabanı kuralına uygun bir değer girin.';
      return res.status(400).json({ hata: 'Geçersiz veri', alanlar: { [field]: message } });
    }
    console.error('API isteği başarısız:', error.code ?? error.name);
    res.status(500).json({ hata: 'İşlem tamamlanamadı.' });
  };
  app.use(handleError);
  return app;
}

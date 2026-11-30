-- =====================================================================
-- Staj ve Sektör Yetkinlik Haritası · PostgreSQL şeması
-- P2-08 · Issue #4 ve #6
--
-- Kaynak belgeler:
--   docs/03-varliklar-ve-veri-sozlugu.md  (alanlar ve veri türleri)
--   docs/04-iliskisel-sema.md             (anahtarlar, kısıtlar, indeksler)
--
-- Kısıt adları belgeyle birebir aynı tutulmalıdır. Backend (backend/app.ts)
-- hata yanıtlarını bu adlara göre üretir (ör. fk_staj_firma → 409).
--
-- Çalıştırma (boş veri tabanında):
--   psql -v ON_ERROR_STOP=1 -d <veritabani> -f database/schema.sql
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- 0. Temizlik: Betik tekrar çalıştırılabilsin diye tablolar bağımlılık
--    sırasının tersiyle silinir (önce ara tablolar, en son sözlükler).
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS staj_yetkinlik;
DROP TABLE IF EXISTS ogrenci_yetkinlik;
DROP TABLE IF EXISTS staj;
DROP TABLE IF EXISTS ogrenci;
DROP TABLE IF EXISTS firma;
DROP TABLE IF EXISTS yetkinlik;
DROP TABLE IF EXISTS kategori;
DROP TABLE IF EXISTS sektor;

-- =====================================================================
-- 1. BÖLÜM · Bağımsız ve sözlük tabloları (Muhammet Cihan Bayram)
--    sektor, kategori, yetkinlik, firma, ogrenci
-- =====================================================================

-- Sektör sözlüğü (FR-04)
CREATE TABLE sektor (
    sektor_id  INTEGER      GENERATED ALWAYS AS IDENTITY,
    ad         VARCHAR(80)  NOT NULL,
    aciklama   VARCHAR(255),
    CONSTRAINT pk_sektor     PRIMARY KEY (sektor_id),
    CONSTRAINT uq_sektor_ad  UNIQUE (ad),
    CONSTRAINT ck_sektor_ad  CHECK (btrim(ad) <> '')
);

-- Yetkinlik kategorisi / alanı (FR-03)
CREATE TABLE kategori (
    kategori_id  INTEGER      GENERATED ALWAYS AS IDENTITY,
    ad           VARCHAR(60)  NOT NULL,
    CONSTRAINT pk_kategori     PRIMARY KEY (kategori_id),
    CONSTRAINT ck_kategori_ad  CHECK (btrim(ad) <> '')
);
-- Büyük/küçük harf duyarsız benzersizlik: "SQL" ile "sql" aynı sayılır (AC-03.2).
-- İfade içeren benzersizlik UNIQUE kısıtıyla yazılamadığı için benzersiz indeks kullanılır.
CREATE UNIQUE INDEX uq_kategori_ad ON kategori (lower(ad));

-- Yetkinlik / teknoloji sözlüğü (FR-03)
CREATE TABLE yetkinlik (
    yetkinlik_id  INTEGER      GENERATED ALWAYS AS IDENTITY,
    kategori_id   INTEGER      NOT NULL,
    ad            VARCHAR(80)  NOT NULL,
    aciklama      VARCHAR(255),
    CONSTRAINT pk_yetkinlik           PRIMARY KEY (yetkinlik_id),
    CONSTRAINT fk_yetkinlik_kategori  FOREIGN KEY (kategori_id)
        REFERENCES kategori (kategori_id) ON DELETE RESTRICT,
    CONSTRAINT ck_yetkinlik_ad        CHECK (btrim(ad) <> '')
);
CREATE UNIQUE INDEX uq_yetkinlik_ad ON yetkinlik (lower(ad));
CREATE INDEX ix_yetkinlik_kategori  ON yetkinlik (kategori_id);

-- Firma profili (FR-05). Her firma tek bir sektöre bağlıdır.
CREATE TABLE firma (
    firma_id          INTEGER       GENERATED ALWAYS AS IDENTITY,
    sektor_id         INTEGER       NOT NULL,
    ad                VARCHAR(120)  NOT NULL,
    sehir             VARCHAR(60)   NOT NULL,
    web_sitesi        VARCHAR(200),
    eposta            VARCHAR(120),
    olusturma_tarihi  TIMESTAMP     NOT NULL DEFAULT now(),
    CONSTRAINT pk_firma         PRIMARY KEY (firma_id),
    CONSTRAINT fk_firma_sektor  FOREIGN KEY (sektor_id)
        REFERENCES sektor (sektor_id) ON DELETE RESTRICT,
    CONSTRAINT uq_firma_ad      UNIQUE (ad),
    -- E-posta isteğe bağlıdır. Boş bırakılabilir, doluysa "x@y" biçiminde olmalıdır.
    CONSTRAINT ck_firma_eposta  CHECK (eposta IS NULL OR btrim(eposta) = '' OR eposta LIKE '%_@_%')
);
CREATE INDEX ix_firma_sektor ON firma (sektor_id);

-- Öğrenci profili (FR-01)
CREATE TABLE ogrenci (
    ogrenci_id        INTEGER       GENERATED ALWAYS AS IDENTITY,
    ogrenci_no        VARCHAR(12)   NOT NULL,
    ad                VARCHAR(50)   NOT NULL,
    soyad             VARCHAR(50)   NOT NULL,
    eposta            VARCHAR(120)  NOT NULL,
    bolum             VARCHAR(80)   NOT NULL,
    sinif             SMALLINT      NOT NULL,
    olusturma_tarihi  TIMESTAMP     NOT NULL DEFAULT now(),
    CONSTRAINT pk_ogrenci         PRIMARY KEY (ogrenci_id),
    CONSTRAINT uq_ogrenci_no      UNIQUE (ogrenci_no),
    CONSTRAINT uq_ogrenci_eposta  UNIQUE (eposta),
    CONSTRAINT ck_ogrenci_no      CHECK (ogrenci_no ~ '^[0-9]+$'),
    CONSTRAINT ck_ogrenci_sinif   CHECK (sinif BETWEEN 1 AND 4),
    CONSTRAINT ck_ogrenci_eposta  CHECK (eposta LIKE '%_@_%')
);

-- =====================================================================
-- 2. BÖLÜM · Staj ve ilişki tabloları (Yunus Emre Demirci)
--    staj, ogrenci_yetkinlik, staj_yetkinlik
--    + ix_staj_firma, ix_oy_yetkinlik, ix_sy_yetkinlik
--    Kısıt adları ve kurallar: docs/04-iliskisel-sema.md, 2.1–2.3
-- =====================================================================


COMMIT;

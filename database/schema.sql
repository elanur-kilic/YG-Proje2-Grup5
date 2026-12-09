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
DROP TABLE IF EXISTS firma_sektor;
DROP TABLE IF EXISTS firma;
DROP TABLE IF EXISTS yetkinlik;
DROP TABLE IF EXISTS kategori;
DROP TABLE IF EXISTS sektor;
DROP FUNCTION IF EXISTS fn_guncelleme_tarihi();

-- =====================================================================
-- 1. BÖLÜM · Bağımsız ve sözlük tabloları (Muhammet Cihan Bayram)
--    sektor, kategori, yetkinlik, firma, firma_sektor, ogrenci
--    + ortak fonksiyon fn_guncelleme_tarihi
-- =====================================================================

-- ---------------------------------------------------------------------
-- BU BÖLÜMDE NE YAPILIYOR?
--
-- Diğer tablolara başvurulan "sözlük" ve ana kayıtlar burada:
--
--   sektor     Firmaların sektörü (Finans, Sağlık ...).
--   kategori   Yetkinliklerin alanı (Backend, Veri Tabanı ...).
--   yetkinlik  Teknoloji sözlüğü (Java, SQL, Git ...). Her biri bir kategoride.
--   firma      Staj veren kurum. Her firma tek bir sektörde.
--   ogrenci    Öğrenci profili.
--
-- 2. bölümdeki staj ve ara tablolar bu tablolara yabancı anahtarla bağlanır.
-- Bu yüzden önce bu bölüm oluşturulur.
--
-- TASARIM KARARLARI (sorulması muhtemel olanlar):
--
-- 1. Neden her tabloda otomatik artan bir *_id var?
--    Ad veya okul numarası gibi doğal anahtarlar değişebilir. PK olsalardı
--    değiştiklerinde onlara bağlı bütün yabancı anahtarların da
--    güncellenmesi gerekirdi. Yabancı anahtarlar anlamsız ve hiç
--    değişmeyen bir tamsayıya bağlanır. Doğal anahtarlar yine de UNIQUE ile
--    korunur, yani aynı kayıt iki kez girilemez (docs/04, 1. bölüm).
--    GENERATED ALWAYS AS IDENTITY: Bu sütuna elle değer verilemez, değeri
--    her zaman veri tabanı üretir.
--
-- 2. Neden NOT NULL'a ek olarak btrim(...) <> '' CHECK'i var?
--    NOT NULL yalnızca değerin hiç girilmemesini engeller. '' ve '   '
--    NULL değildir, NOT NULL'dan geçer. btrim baştaki ve sondaki boşlukları
--    siler. Sonuç boş metinse kayıt reddedilir.
--
-- 3. Benzersizlik neden UNIQUE kısıtıyla değil, indeksle?
--    "Finans" ile "finans" aynı sektör sayılmalı. Bunun için lower(ad)
--    üzerinde benzersizlik gerekir. PostgreSQL'de UNIQUE kısıtı ifade
--    (lower(...)) alamaz, benzersiz indeks alabilir. İndeks, belgedeki
--    kısıt adıyla (uq_...) aynı adı taşır. Backend hata mesajını bu addan
--    üretir (409).
--
-- 4. Neden ayrı bir kategori tablosu var?
--    3NF bunu zorunlu kılmıyor, bu bir tasarım kararı. Kategori adı
--    yetkinliğe metin olarak yazılsaydı "Backend" ile "backend" iki ayrı
--    kategori olabilirdi. Ayrı tablo ve yabancı anahtar, her yetkinliğin
--    var olan bir kategoriye bağlanmasını garanti eder. Staj filtresindeki
--    "alan" seçimi de bu tabloyla yapılır.
--
-- 5. Silme kuralları neden RESTRICT?
--    Bu bölümdeki yabancı anahtarlar başvuru ilişkisidir. Firması olan
--    sektör, yetkinliği olan kategori silinemez. Silinseydi bağlı kayıtlar
--    sahipsiz kalırdı. CASCADE yalnızca bir kaydın başka bir kayda ait
--    olduğu yerde kullanılır (2. bölüm, ara tablolar). Kural: NFR-02.
--
-- 6. FK sütunlarına neden ayrıca indeks (ix_...) eklendi?
--    PostgreSQL PK ve UNIQUE sütunlarını kendiliğinden indeksler, FK
--    sütunlarını indekslemez. Sektöre ve kategoriye göre filtre ve rapor
--    sorguları bu sütunlar üzerinden birleştirme yaptığı için indeks
--    eklendi (docs/04, 2.3).
-- ---------------------------------------------------------------------

-- Kayıt güncellenirken guncelleme_tarihi alanını yeniler (AC-02.4).
-- 2. bölümde ogrenci_yetkinlik tablosuna BEFORE UPDATE tetikleyicisiyle bağlanır.
-- Neden tetikleyici? Tarihi uygulamanın göndermesine güvenilseydi bir
-- güncellemede unutulabilirdi. Tetikleyici, güncelleme nereden gelirse
-- gelsin tarihi veri tabanında yeniler.
CREATE FUNCTION fn_guncelleme_tarihi() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    NEW.guncelleme_tarihi := now();
    RETURN NEW;
END;
$$;

-- Sektör sözlüğü (FR-04)
CREATE TABLE sektor (
    sektor_id  INTEGER      GENERATED ALWAYS AS IDENTITY,
    ad         VARCHAR(80)  NOT NULL,
    aciklama   VARCHAR(255),
    CONSTRAINT pk_sektor     PRIMARY KEY (sektor_id),
    CONSTRAINT ck_sektor_ad  CHECK (btrim(ad) <> '')
);
CREATE UNIQUE INDEX uq_sektor_ad ON sektor (lower(ad));

-- Yetkinlik kategorisi / alanı (FR-03)
CREATE TABLE kategori (
    kategori_id  INTEGER      GENERATED ALWAYS AS IDENTITY,
    ad           VARCHAR(60)  NOT NULL,
    CONSTRAINT pk_kategori     PRIMARY KEY (kategori_id),
    CONSTRAINT ck_kategori_ad  CHECK (btrim(ad) <> '')
);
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

-- Firma profili (FR-05). Bir firma birden fazla sektörde faaliyet
-- gösterebilir; sektörler firma_sektor ara tablosunda tutulur (aşağıda).
CREATE TABLE firma (
    firma_id          INTEGER       GENERATED ALWAYS AS IDENTITY,
    ad                VARCHAR(120)  NOT NULL,
    sehir             VARCHAR(60)   NOT NULL,
    web_sitesi        VARCHAR(200),
    eposta            VARCHAR(120),
    olusturma_tarihi  TIMESTAMP     NOT NULL DEFAULT now(),
    CONSTRAINT pk_firma         PRIMARY KEY (firma_id),
    CONSTRAINT ck_firma_ad      CHECK (btrim(ad) <> ''),
    CONSTRAINT ck_firma_sehir   CHECK (btrim(sehir) <> ''),
    -- E-posta isteğe bağlıdır. Boş bırakılabilir, doluysa "x@y" biçiminde olmalıdır.
    -- Boş metin ('') de kabul edilir, çünkü formda boş bırakılan alan
    -- NULL yerine '' olarak gelebilir. Biçim denetimi yalnızca dolu
    -- değere uygulanır. '%_@_%': @ işaretinin iki yanında en az bir
    -- karakter olmalıdır.
    CONSTRAINT ck_firma_eposta  CHECK (eposta IS NULL OR btrim(eposta) = '' OR eposta LIKE '%_@_%')
);
CREATE UNIQUE INDEX uq_firma_ad ON firma (lower(ad));

-- Firmanın faaliyet gösterdiği sektörler (FR-05). Çoktan çoğa: firma ↔ sektor.
-- Bileşik PK, aynı sektörün bir firmaya iki kez eklenmesini engeller.
-- Firma silinince sektör bağlantıları da silinir (bağlantı firmaya aittir).
-- Firması olan sektör silinemez (AC-04.3); kısıt adı bu yüzden korunmuştur.
CREATE TABLE firma_sektor (
    firma_id   INTEGER  NOT NULL,
    sektor_id  INTEGER  NOT NULL,
    CONSTRAINT pk_firma_sektor  PRIMARY KEY (firma_id, sektor_id),
    CONSTRAINT fk_fs_firma      FOREIGN KEY (firma_id)
        REFERENCES firma (firma_id) ON DELETE CASCADE,
    CONSTRAINT fk_firma_sektor  FOREIGN KEY (sektor_id)
        REFERENCES sektor (sektor_id) ON DELETE RESTRICT
);
CREATE INDEX ix_firma_sektor ON firma_sektor (sektor_id);

-- Öğrenci profili (FR-01)
-- ogrenci_no neden sayı değil metin (VARCHAR)? Numara rakamlardan oluşur ama
-- üzerinde hesap yapılmaz, bir kimliktir. Metin olarak tutulunca baştaki
-- sıfırlar kaybolmaz. ck_ogrenci_no yalnızca rakam girilmesini sağlar.
-- ogrenci_no benzersiz olduğu halde PK olarak ogrenci_id kullanılır.
-- Okul numarası değişebilir veya biçimi farklı olabilir (1. karar).
-- sinif SMALLINT: 1–4 arası küçük bir sayı, ck_ogrenci_sinif aralığı denetler.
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
    CONSTRAINT ck_ogrenci_no      CHECK (ogrenci_no ~ '^[0-9]+$'),
    CONSTRAINT ck_ogrenci_ad      CHECK (btrim(ad) <> ''),
    CONSTRAINT ck_ogrenci_soyad   CHECK (btrim(soyad) <> ''),
    CONSTRAINT ck_ogrenci_bolum   CHECK (btrim(bolum) <> ''),
    CONSTRAINT ck_ogrenci_sinif   CHECK (sinif BETWEEN 1 AND 4),
    CONSTRAINT ck_ogrenci_eposta  CHECK (eposta LIKE '%_@_%')
);
-- E-posta benzersizliğinde COLLATE "C" ZORUNLUDUR (bkz. docs/08-test-sonuclari.md, 5).
-- Türkçe yerel ayarda lower('I') = 'ı' (noktasız) olur. Bu yüzden
-- lower('...@OGRENCI.EXAMPLE') = '...@ogrencı.example' çıkar ve
-- '...@ogrenci.example' ile çakışmaz; AC-01.2 sessizce ihlal edilir.
-- E-posta adresi ASCII olduğu için ASCII katlaması (COLLATE "C") doğrudur.
-- DİKKAT: Aynı değişiklik ad alanlarına (uq_sektor_ad, uq_kategori_ad,
-- uq_yetkinlik_ad, uq_firma_ad) UYGULANMAMALIDIR. Orada C yerel ayarı
-- Türkçe harfleri hiç küçültmez ve benzersizliği bozar.
CREATE UNIQUE INDEX uq_ogrenci_eposta ON ogrenci (lower(eposta COLLATE "C"));

-- =====================================================================
-- 2. BÖLÜM · Staj ve ilişki tabloları (Yunus Emre Demirci)
--    staj, ogrenci_yetkinlik, staj_yetkinlik
--    + ix_staj_firma, ix_staj_sektor, ix_oy_yetkinlik, ix_sy_yetkinlik
--    + tg_oy_guncelleme: BEFORE UPDATE ON ogrenci_yetkinlik
--        FOR EACH ROW EXECUTE FUNCTION fn_guncelleme_tarihi()
--    Kısıt adları ve kurallar: docs/04-iliskisel-sema.md, 2.1–2.3
-- =====================================================================

-- ---------------------------------------------------------------------
-- BU BÖLÜMDE NE YAPILIYOR?
--
-- Projenin ana işlevi "öğrencinin yetkinlikleri ile stajın beklentilerini
-- karşılaştırmak" (FR-08). Bu karşılaştırmayı mümkün kılan üç tablo burada:
--
--   staj               Pozisyon kaydı. Her staj bir firmaya bağlıdır.
--   ogrenci_yetkinlik  Öğrencinin hangi yetkinlikte kaçıncı düzeyde olduğu.
--   staj_yetkinlik     Stajın hangi yetkinlikten en az kaç düzey beklediği.
--
-- Karşılaştırma, son iki tablonun aynı yetkinlik_id üzerinden birleştirilmesiyle
-- yapılır. Yani bu iki ara tablo olmadan projenin ana işlevi yazılamaz.
--
-- TASARIM KARARLARI (sorulması muhtemel olanlar):
--
-- 1. Ara tablolarda neden ayrı bir id yok, anahtar neden iki sütundan oluşuyor?
--    (ogrenci_id, yetkinlik_id) ikilisi birincil anahtar yapıldığında "bir
--    öğrenciye aynı yetkinlik iki kez eklenemez" kuralını (AC-02.2) veri
--    tabanı kendiliğinden uygular. Ayrı bir id konsaydı aynı ikili iki kez
--    girebilirdi ve bunu engellemek için ayrıca UNIQUE yazmak gerekirdi.
--    Aynı mantık staj_yetkinlik için de geçerli (AC-07.2).
--
-- 2. Neden bazı ilişkiler CASCADE, bazıları RESTRICT?
--    Kural şu: Bir kayıt başka bir kayda AİTSE, sahibiyle birlikte silinir
--    (CASCADE). Örnek: Öğrenci silinince onun yetkinlik kayıtları da gider,
--    çünkü o kayıtlar öğrenciye aittir ve tek başlarına anlamsızdır.
--    Bir kayda yalnızca BAŞVURULUYORSA silme engellenir (RESTRICT). Örnek:
--    Bir yetkinlik 40 öğrencide kullanılıyorsa sözlükten silinemez, yoksa o
--    öğrencilerin kayıtları boşa düşer. Bu ayrım NFR-02'nin karşılığıdır.
--
-- 3. Staj tablosunda neden sektor_id var ve neden bileşik FK ile bağlı?
--    Bir firma birden fazla sektörde faaliyet gösterebilir (firma_sektor).
--    Bu yüzden stajın sektörü artık firmasından tek başına çıkarılamaz:
--    Finans ve E-ticaret'te çalışan bir firmanın ilanı bunlardan birine
--    aittir. Sektör raporlarının bir ilanı tek sektörde sayması için
--    stajın sektörü stajda tutulur. Geçişli bağımlılık oluşmaz, çünkü
--    firma_id sektor_id'yi belirlemez (docs/05, 5. bölüm).
--    fk_staj_firma_sektor (firma_id, sektor_id) ikilisini firma_sektor'e
--    bağlar: Staj, firmasının faaliyet göstermediği bir sektöre açılamaz.
--
-- 4. Tarih kısıtları neden "IS NULL OR ..." biçiminde?
--    Tarihler isteğe bağlı. İkisinden biri boşsa karşılaştırma anlamsızdır;
--    kısıt yalnızca iki tarih de doluysa devreye girer (docs/04, 2.2).
-- ---------------------------------------------------------------------

-- Staj pozisyonu (FR-06). Her staj tek bir firmaya ve o firmanın
-- sektörlerinden birine bağlıdır (bkz. 3. tasarım kararı).
CREATE TABLE staj (
    staj_id             INTEGER       GENERATED ALWAYS AS IDENTITY,
    firma_id            INTEGER       NOT NULL,
    sektor_id           INTEGER       NOT NULL,
    baslik              VARCHAR(120)  NOT NULL,
    aciklama            TEXT,
    sehir               VARCHAR(60),
    calisma_sekli       VARCHAR(10)   NOT NULL,
    kontenjan           INTEGER       NOT NULL DEFAULT 1,
    baslangic_tarihi    DATE,
    bitis_tarihi        DATE,
    son_basvuru_tarihi  DATE,
    aktif_mi            BOOLEAN       NOT NULL DEFAULT true,
    olusturma_tarihi    TIMESTAMP     NOT NULL DEFAULT now(),
    CONSTRAINT pk_staj                PRIMARY KEY (staj_id),
    CONSTRAINT fk_staj_firma          FOREIGN KEY (firma_id)
        REFERENCES firma (firma_id) ON DELETE RESTRICT,
    -- Stajın sektörü, firmanın faaliyet gösterdiği sektörlerden biri olmalı.
    -- Firmadan bir sektör çıkarılırken o sektörde stajı varsa engellenir.
    CONSTRAINT fk_staj_firma_sektor   FOREIGN KEY (firma_id, sektor_id)
        REFERENCES firma_sektor (firma_id, sektor_id) ON DELETE RESTRICT,
    CONSTRAINT ck_staj_baslik         CHECK (btrim(baslik) <> ''),
    -- sehir isteğe bağlıdır (uzaktan stajda NULL olabilir) ama doluysa
    -- yalnızca boşluktan oluşamaz (docs/03 3.3, docs/04 2.2).
    CONSTRAINT ck_staj_sehir          CHECK (sehir IS NULL OR btrim(sehir) <> ''),
    CONSTRAINT ck_staj_calisma_sekli  CHECK (calisma_sekli IN ('Yerinde', 'Uzaktan', 'Hibrit')),
    CONSTRAINT ck_staj_kontenjan      CHECK (kontenjan >= 1),
    -- AC-06.2: Bitiş, başlangıçtan önce olamaz.
    CONSTRAINT ck_staj_tarih          CHECK (bitis_tarihi IS NULL
                                             OR baslangic_tarihi IS NULL
                                             OR bitis_tarihi >= baslangic_tarihi),
    -- AC-06.2: Son başvuru, başlangıçtan sonra olamaz.
    CONSTRAINT ck_staj_basvuru        CHECK (son_basvuru_tarihi IS NULL
                                             OR baslangic_tarihi IS NULL
                                             OR son_basvuru_tarihi <= baslangic_tarihi)
);
CREATE INDEX ix_staj_firma ON staj (firma_id);
CREATE INDEX ix_staj_sektor ON staj (sektor_id);

-- Öğrencinin bir yetkinlikteki düzeyi (FR-02). Çoktan çoğa: ogrenci ↔ yetkinlik.
CREATE TABLE ogrenci_yetkinlik (
    ogrenci_id         INTEGER    NOT NULL,
    yetkinlik_id       INTEGER    NOT NULL,
    duzey              SMALLINT   NOT NULL,
    guncelleme_tarihi  TIMESTAMP  NOT NULL DEFAULT now(),
    CONSTRAINT pk_ogrenci_yetkinlik  PRIMARY KEY (ogrenci_id, yetkinlik_id),
    -- AC-01.4: Öğrenci silinince yetkinlik kayıtları da silinir.
    CONSTRAINT fk_oy_ogrenci         FOREIGN KEY (ogrenci_id)
        REFERENCES ogrenci (ogrenci_id) ON DELETE CASCADE,
    -- AC-03.3: Kullanılan yetkinlik sözlükten silinemez.
    CONSTRAINT fk_oy_yetkinlik       FOREIGN KEY (yetkinlik_id)
        REFERENCES yetkinlik (yetkinlik_id) ON DELETE RESTRICT,
    CONSTRAINT ck_oy_duzey           CHECK (duzey BETWEEN 1 AND 5)
);
CREATE INDEX ix_oy_yetkinlik ON ogrenci_yetkinlik (yetkinlik_id);

-- AC-02.4: Düzey güncellenince guncelleme_tarihi uygulama unutsa bile yenilenir.
CREATE TRIGGER tg_oy_guncelleme
    BEFORE UPDATE ON ogrenci_yetkinlik
    FOR EACH ROW EXECUTE FUNCTION fn_guncelleme_tarihi();

-- Stajın bir yetkinlik için beklediği en düşük düzey (FR-07).
-- Çoktan çoğa: staj ↔ yetkinlik.
CREATE TABLE staj_yetkinlik (
    staj_id       INTEGER   NOT NULL,
    yetkinlik_id  INTEGER   NOT NULL,
    min_duzey     SMALLINT  NOT NULL,
    zorunlu_mu    BOOLEAN   NOT NULL DEFAULT true,
    CONSTRAINT pk_staj_yetkinlik  PRIMARY KEY (staj_id, yetkinlik_id),
    -- AC-06.4: Staj silinince beklenti kayıtları da silinir.
    CONSTRAINT fk_sy_staj         FOREIGN KEY (staj_id)
        REFERENCES staj (staj_id) ON DELETE CASCADE,
    -- AC-03.3: Kullanılan yetkinlik sözlükten silinemez.
    CONSTRAINT fk_sy_yetkinlik    FOREIGN KEY (yetkinlik_id)
        REFERENCES yetkinlik (yetkinlik_id) ON DELETE RESTRICT,
    CONSTRAINT ck_sy_min_duzey    CHECK (min_duzey BETWEEN 1 AND 5)
);
CREATE INDEX ix_sy_yetkinlik ON staj_yetkinlik (yetkinlik_id);

COMMIT;

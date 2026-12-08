-- =====================================================================
-- Staj ve Sektör Yetkinlik Haritası · Sentetik örnek veri
-- P2-08 · Issue #6
--
-- Hazırlayan: Yunus Emre Demirci (Test/Kalite)
--
-- Kaynak belgeler:
--   docs/02-gereksinimler.md   (AC-08.1 örneği, NFR-03 veri hacmi, NFR-06)
--   docs/03-varliklar-ve-veri-sozlugu.md
--   docs/05-normalizasyon.md   (örnek firma, staj ve öğrenci adları)
--
-- Çalıştırma (schema.sql'den SONRA):
--   psql -v ON_ERROR_STOP=1 -d <veritabani> -f database/schema.sql
--   psql -v ON_ERROR_STOP=1 -d <veritabani> -f database/seed.sql
--
-- Tasarım kuralları:
--   * NFR-06: Tüm veriler sentetiktir. Gerçek öğrenci, kişi veya firma yoktur.
--     Alan adları uydurmadır, e-posta ve web adresleri ayrılmış `.example`
--     alan adını kullanır (RFC 2606), yani hiçbiri gerçek bir adrese gitmez.
--   * random() KULLANILMAZ. Üretim tamamen kimlik numaralarına dayalı modüler
--     aritmetikle yapılır. Böylece betik her çalıştırıldığında aynı veriyi
--     üretir ve rapor sayıları elle yazılan SQL ile birebir tutar (AC-11.3).
--   * Betik yeniden çalıştırılabilir: Başta TRUNCATE ... RESTART IDENTITY ile
--     tablolar boşaltılır ve kimlik sayaçları 1'e döner.
--   * NFR-03 hedef hacmi: >= 100 öğrenci, >= 30 firma, >= 60 staj,
--     >= 1.000 öğrenci-yetkinlik kaydı. Son bölümdeki özet bunu doğrular.
--
-- Çapa (anchor) kayıtlar: 1. bölümdeki elle yazılmış kayıtlar kabul
-- kriterlerinin doğrudan sınanması içindir. Bunlar toplu üretimin dışında
-- tutulur, çünkü değerleri belgelerde sabittir:
--   * 900001 Zeynep Arslan + "Backend Stajyeri"  -> AC-08.1, AC-08.3, AC-08.4
--   * 900003 Deniz Yıldız  (hiç yetkinliği yok)  -> AC-13.2
--
-- ---------------------------------------------------------------------
-- BU DOSYA NEDEN VAR, NASIL TASARLANDI?
--
-- Boş bir veri tabanında hiçbir şey test edilemez. Filtre doğru mu, rapor
-- doğru sayıyor mu, karşılaştırma üç durumu da ayırıyor mu — hepsi için
-- gerçekçi hacimde veri gerekir. Bu dosya o veriyi üretir.
--
-- Üç tasarım kararı var ve üçü de sonuçları belirliyor:
--
-- 1. RASTGELELİK YOK.
--    random() kullanılsaydı her kurulumda farklı veri çıkardı. O zaman
--    "Finans sektöründe 10 staj var" gibi bir test yazılamazdı; sayı her
--    seferinde değişirdi. Bunun yerine üretim tamamen kimlik numaralarına
--    dayalı modüler aritmetikle yapılıyor. Sonuç: Betik nerede, kaç kez
--    çalıştırılırsa çalıştırılsın AYNI veriyi üretir. Bu yüzden testler
--    kesin sayılar bekleyebiliyor ve raporlar elle sayımla doğrulanabiliyor
--    (AC-11.3). Sunumda ekranda çıkan sayı provadakiyle aynı olur.
--
-- 2. İKİ KATMANLI VERİ: çapa kayıtlar + toplu üretim.
--    Kabul kriterlerinde geçen örnekler (Zeynep'in Java 4 / SQL 2 olması,
--    stajın Java 3 / SQL 3 / Git 2 beklemesi) elle yazılır; çünkü bu değerler
--    gereksinim belgesinde sabittir ve rastgele üretilirse AC-08.1'deki %33
--    sonucu tutmaz. Geri kalan 120 öğrenci, 30 firma, 60 staj ise hacim için
--    toplu üretilir. Çapa kayıtlar NOT EXISTS ile toplu üretimin dışında
--    tutulur, yoksa üzerlerine fazladan yetkinlik eklenir ve örnek bozulurdu.
--
-- 3. VERİ SENTETİK VE AÇIKÇA SAHTE (NFR-06).
--    Adlar uydurma, öğrenci numaraları 900000'den başlıyor, bütün e-posta ve
--    web adresleri .example ile bitiyor. .example, RFC 2606 ile örnek/belge
--    amaçlı AYRILMIŞ bir alan adıdır; kimseye ait olamaz, yani hiçbir adres
--    gerçek bir yere gitmez. API testindeki TC-API-11d bunu her çalıştırmada
--    denetliyor: .example ile bitmeyen tek bir adres bile olsa test kalıyor.
-- ---------------------------------------------------------------------
-- =====================================================================

BEGIN;

-- Bağımlılık sırasının tersi gerekmez; CASCADE tüm bağlı tabloları birlikte
-- boşaltır. RESTART IDENTITY, kimlik sayaçlarını 1'e döndürür.
TRUNCATE staj_yetkinlik, ogrenci_yetkinlik, staj, ogrenci, firma_sektor,
         firma, yetkinlik, kategori, sektor
    RESTART IDENTITY CASCADE;

-- ---------------------------------------------------------------------
-- 1. Sözlük tabloları
-- ---------------------------------------------------------------------

-- Sektörler (FR-04)
INSERT INTO sektor (ad, aciklama) VALUES
    ('Finans',             'Bankacılık ve ödeme sistemleri'),
    ('Sağlık',             'Hastane bilgi sistemleri ve sağlık teknolojileri'),
    ('Oyun',               'Oyun geliştirme stüdyoları'),
    ('E-ticaret',          'Çevrim içi satış ve pazar yeri platformları'),
    ('Eğitim',             'Eğitim teknolojileri ve uzaktan öğrenme'),
    ('Lojistik',           'Taşımacılık, depo ve filo yönetimi'),
    ('Savunma Sanayi',     'Gömülü sistemler ve simülasyon'),
    ('Telekomünikasyon',   'Operatör altyapısı ve abone sistemleri'),
    -- Firma ↔ sektör çoktan çoğa olduktan sonra eklenen sektörler. Firmalara
    -- ikinci/üçüncü sektör olarak dağıtılır (bkz. 4. bölüm).
    ('Perakende',          'Mağaza zincirleri, stok ve satış noktası sistemleri'),
    ('Otomotiv',           'Araç yazılımları, üretim hattı ve bayi sistemleri'),
    ('Enerji',             'Elektrik dağıtımı, akıllı sayaç ve yenilenebilir enerji'),
    ('Turizm',             'Rezervasyon, otel ve seyahat platformları'),
    ('Medya ve Reklam',    'Dijital yayıncılık, içerik ve reklam teknolojileri'),
    ('Sigorta',            'Poliçe, hasar ve risk yönetimi sistemleri'),
    ('Kamu',               'E-devlet hizmetleri ve belediye uygulamaları'),
    ('Üretim ve Sanayi',   'Fabrika otomasyonu, ERP ve kalite kontrol');

-- Yetkinlik kategorileri / alanları (FR-03)
INSERT INTO kategori (ad) VALUES
    ('Backend'),
    ('Frontend'),
    ('Veri Tabanı'),
    ('Mobil'),
    ('Veri Bilimi'),
    ('Araçlar ve DevOps'),
    ('Test'),
    ('Kişisel Beceri');

-- Yetkinlik sözlüğü (FR-03). "Teknoloji" ve "kişisel beceri" aynı sözlükte
-- tutulur, ayrımı kategori sağlar (docs/02-gereksinimler.md, 4. bölüm).
-- ORDER BY v.sira: Kimliklerin belgedeki sırayla atanmasını garanti eder.
INSERT INTO yetkinlik (kategori_id, ad, aciklama)
SELECT k.kategori_id, v.ad, v.aciklama
FROM (VALUES
    ( 1, 'Backend',           'Java',                 'Nesne tabanlı backend geliştirme'),
    ( 2, 'Backend',           'C#',                   '.NET tarafında servis geliştirme'),
    ( 3, 'Backend',           'Node.js',              'JavaScript ile sunucu tarafı geliştirme'),
    ( 4, 'Backend',           'Spring Boot',          'Java tabanlı uygulama çatısı'),
    ( 5, 'Backend',           '.NET',                 'Microsoft uygulama geliştirme platformu'),
    ( 6, 'Backend',           'REST API',             'HTTP üzerinden servis tasarımı'),
    ( 7, 'Frontend',          'JavaScript',           'Tarayıcı tarafı programlama'),
    ( 8, 'Frontend',          'TypeScript',           'Tür denetimli JavaScript'),
    ( 9, 'Frontend',          'React',                'Bileşen tabanlı arayüz kütüphanesi'),
    (10, 'Frontend',          'Angular',              'Bütünleşik arayüz çatısı'),
    (11, 'Frontend',          'HTML',                 'Sayfa yapısı ve anlamsal etiketleme'),
    (12, 'Frontend',          'CSS',                  'Sayfa biçimlendirme ve yerleşim'),
    (13, 'Veri Tabanı',       'SQL',                  'İlişkisel veri tabanı sorgulama'),
    (14, 'Veri Tabanı',       'PostgreSQL',           'Açık kaynak ilişkisel veri tabanı'),
    (15, 'Veri Tabanı',       'MongoDB',              'Belge tabanlı veri tabanı'),
    (16, 'Veri Tabanı',       'Veri Modelleme',       'ER tasarımı ve normalizasyon'),
    (17, 'Mobil',             'Kotlin',               'Android uygulama geliştirme'),
    (18, 'Mobil',             'Swift',                'iOS uygulama geliştirme'),
    (19, 'Mobil',             'Flutter',              'Çoklu platform mobil geliştirme'),
    (20, 'Veri Bilimi',       'Python',               'Genel amaçlı betik ve veri analizi dili'),
    (21, 'Veri Bilimi',       'Pandas',               'Tablo biçiminde veri işleme'),
    (22, 'Veri Bilimi',       'Makine Öğrenmesi',     'Model eğitimi ve değerlendirme'),
    (23, 'Veri Bilimi',       'Veri Görselleştirme',  'Grafik ve gösterge paneli hazırlama'),
    (24, 'Araçlar ve DevOps', 'Git',                  'Sürüm kontrolü ve dal yönetimi'),
    (25, 'Araçlar ve DevOps', 'Docker',               'Kapsayıcı hazırlama ve çalıştırma'),
    (26, 'Araçlar ve DevOps', 'Kubernetes',           'Kapsayıcı orkestrasyonu'),
    (27, 'Araçlar ve DevOps', 'Linux',                'Komut satırı ve sunucu yönetimi'),
    (28, 'Araçlar ve DevOps', 'CI/CD',                'Sürekli tümleştirme ve dağıtım'),
    (29, 'Test',              'Birim Testi',          'Kod seviyesinde otomatik test'),
    (30, 'Test',              'Selenium',             'Tarayıcı tabanlı arayüz testi'),
    (31, 'Test',              'Test Otomasyonu',      'Test senaryolarının betiklenmesi'),
    (32, 'Kişisel Beceri',    'İletişim',             'Yazılı ve sözlü anlatım'),
    (33, 'Kişisel Beceri',    'Takım Çalışması',      'Ortak hedefe birlikte ilerleme'),
    (34, 'Kişisel Beceri',    'Problem Çözme',        'Sorunu parçalara ayırma ve çözme')
) AS v(sira, kategori_ad, ad, aciklama)
JOIN kategori k ON k.ad = v.kategori_ad
ORDER BY v.sira;

-- ---------------------------------------------------------------------
-- 2. Çapa firmalar ve çapa stajlar
--    docs/05-normalizasyon.md 1. bölümdeki örnek tablolarla aynı kayıtlar.
-- ---------------------------------------------------------------------

INSERT INTO firma (ad, sehir, web_sitesi, eposta)
SELECT v.ad, v.sehir, v.web_sitesi, v.eposta
FROM (VALUES
    (1, 'Örnek Yazılım A.Ş.', 'Trabzon',  'ornekyazilim.example', 'ik@ornekyazilim.example'),
    (2, 'Mavi Sağlık A.Ş.',   'İstanbul', 'mavisaglik.example',   'ik@mavisaglik.example')
) AS v(sira, ad, sehir, web_sitesi, eposta)
ORDER BY v.sira;

-- Çapa firmaların sektörleri (FR-05, firma ↔ sektor çoktan çoğa).
-- İki çapa firma da birden fazla sektörde faaliyet gösterir. Çapa stajlar
-- ana sektörlerinde (Finans, Sağlık) kalır; AC-08.1 örneği değişmez.
INSERT INTO firma_sektor (firma_id, sektor_id)
SELECT f.firma_id, s.sektor_id
FROM (VALUES
    ('Örnek Yazılım A.Ş.', 'Finans'),
    ('Örnek Yazılım A.Ş.', 'E-ticaret'),
    ('Mavi Sağlık A.Ş.',   'Sağlık'),
    ('Mavi Sağlık A.Ş.',   'Sigorta')
) AS v(firma_ad, sektor_ad)
JOIN firma  f ON f.ad = v.firma_ad
JOIN sektor s ON s.ad = v.sektor_ad;

INSERT INTO staj (firma_id, sektor_id, baslik, aciklama, sehir, calisma_sekli, kontenjan,
                  baslangic_tarihi, bitis_tarihi, son_basvuru_tarihi, aktif_mi)
SELECT f.firma_id, sek.sektor_id, v.baslik, v.aciklama, v.sehir, v.calisma_sekli, v.kontenjan,
       v.baslangic, v.bitis, v.son_basvuru, v.aktif_mi
FROM (VALUES
    (1, 'Örnek Yazılım A.Ş.', 'Finans', 'Backend Stajyeri',
        'Java ile REST API geliştirme. AC-08.1 senaryosunun staj tarafı.',
        'Trabzon',  'Hibrit',  2, DATE '2027-07-01', DATE '2027-08-15', DATE '2027-05-31', true),
    (2, 'Mavi Sağlık A.Ş.',   'Sağlık', 'Mobil Stajyeri',
        'Android tarafında hasta takip uygulaması.',
        NULL,       'Uzaktan', 1, DATE '2027-07-01', DATE '2027-08-29', DATE '2027-06-15', true)
) AS v(sira, firma_ad, sektor_ad, baslik, aciklama, sehir, calisma_sekli, kontenjan,
       baslangic, bitis, son_basvuru, aktif_mi)
JOIN firma  f   ON f.ad   = v.firma_ad
JOIN sektor sek ON sek.ad = v.sektor_ad
ORDER BY v.sira;

-- Çapa stajların beklentileri (FR-07).
-- "Backend Stajyeri" için Java 3, SQL 3, Git 2 -> AC-08.1'deki ilan.
INSERT INTO staj_yetkinlik (staj_id, yetkinlik_id, min_duzey, zorunlu_mu)
SELECT s.staj_id, y.yetkinlik_id, v.min_duzey, v.zorunlu_mu
FROM (VALUES
    ('Backend Stajyeri', 'Java',   3::smallint, true),
    ('Backend Stajyeri', 'SQL',    3::smallint, true),
    ('Backend Stajyeri', 'Git',    2::smallint, false),
    ('Mobil Stajyeri',   'Kotlin', 3::smallint, true),
    ('Mobil Stajyeri',   'Git',    2::smallint, false)
) AS v(staj_baslik, yetkinlik_ad, min_duzey, zorunlu_mu)
JOIN staj s      ON s.baslik = v.staj_baslik
JOIN yetkinlik y ON y.ad     = v.yetkinlik_ad;

-- ---------------------------------------------------------------------
-- 3. Çapa öğrenciler ve yetkinlikleri
-- ---------------------------------------------------------------------

INSERT INTO ogrenci (ogrenci_no, ad, soyad, eposta, bolum, sinif)
SELECT v.ogrenci_no, v.ad, v.soyad, v.eposta, v.bolum, v.sinif
FROM (VALUES
    (1, '900001', 'Zeynep', 'Arslan', 'zeynep.arslan@ogrenci.example',
        'Bilgisayar Mühendisliği', 3::smallint),
    (2, '900002', 'Emre',   'Kaya',   'emre.kaya@ogrenci.example',
        'Yazılım Mühendisliği',    2::smallint),
    (3, '900003', 'Deniz',  'Yıldız', 'deniz.yildiz@ogrenci.example',
        'Bilgisayar Mühendisliği', 1::smallint)
) AS v(sira, ogrenci_no, ad, soyad, eposta, bolum, sinif)
ORDER BY v.sira;

-- 900001 Zeynep: Java 4, SQL 2, Git YOK -> "Backend Stajyeri" ile
-- karşılaştırıldığında Java karşılanan, SQL düzeyi yetersiz, Git eksik.
-- Uyum oranı 1/3 = %33 (AC-08.1, AC-08.3). Zorunlu SQL karşılanmadığı için
-- AC-08.4 uyarısı da tetiklenir.
-- 900002 Emre: Python 3, SQL 3, Git 3 (docs/05-normalizasyon.md örneği).
-- 900003 Deniz: Hiç kaydı yok -> AC-13.2 ("Henüz yetkinlik eklenmedi").
INSERT INTO ogrenci_yetkinlik (ogrenci_id, yetkinlik_id, duzey)
SELECT o.ogrenci_id, y.yetkinlik_id, v.duzey
FROM (VALUES
    ('900001', 'Java',   4::smallint),
    ('900001', 'SQL',    2::smallint),
    ('900002', 'Python', 3::smallint),
    ('900002', 'SQL',    3::smallint),
    ('900002', 'Git',    3::smallint)
) AS v(ogrenci_no, yetkinlik_ad, duzey)
JOIN ogrenci o   ON o.ogrenci_no = v.ogrenci_no
JOIN yetkinlik y ON y.ad         = v.yetkinlik_ad;

-- ---------------------------------------------------------------------
-- 4. Toplu üretim: 30 firma
--    6 ön ek x 5 son ek = 30 benzersiz ad. Sayaç eklemeye gerek kalmaz.
--    Ana sektörler ilk 8 sektörden sırayla dağıtılır; her birine en az 3
--    firma düşer. Firmaların sektörleri firma_sektor'e aşağıda yazılır
--    (firma ↔ sektor çoktan çoğa).
-- ---------------------------------------------------------------------
WITH sabit AS (
    SELECT ARRAY['Mavi','Yeşil','Kuzey','Anadolu','Deniz','Ege']                        AS onek,
           ARRAY['Yazılım','Teknoloji','Bilişim','Veri','Dijital']                      AS sonek,
           ARRAY['Trabzon','İstanbul','Ankara','İzmir','Bursa',
                 'Antalya','Kocaeli','Eskişehir','Rize','Samsun']                       AS sehirler
),
sektor_sirali AS (
    SELECT sektor_id,
           (row_number() OVER (ORDER BY sektor_id) - 1) AS n,
           count(*) OVER ()                             AS adet
    FROM sektor
)
INSERT INTO firma (ad, sehir, web_sitesi, eposta)
SELECT sb.onek[1 + (g.i - 1) / 5] || ' ' || sb.sonek[1 + (g.i - 1) % 5] || ' A.Ş.',
       sb.sehirler[1 + (g.i - 1) % 10],
       'firma' || to_char(g.i, 'FM00') || '.example',
       -- Her 4. firmanın e-postası boş: ck_firma_eposta'nın NULL'u kabul
       -- ettiğini örnek veriyle de göstermek için (AC-05.1 isteğe bağlı alan).
       CASE WHEN g.i % 4 = 0 THEN NULL
            ELSE 'ik@firma' || to_char(g.i, 'FM00') || '.example' END
FROM generate_series(1, 30) AS g(i)
CROSS JOIN sabit sb
ORDER BY g.i;

-- Toplu firmaların sektörleri. g.i, 4. bölümdeki sıra numarasıdır; firma
-- web adresinden (firmaNN.example) bulunur. Sektörler kimlik sırasına göre
-- 0'dan numaralanır (n): 0–7 ilk sekiz sektör, 8–15 sonradan eklenenler.
--   Ana sektör:      (g.i - 1) % 8           → her firmanın bir ana sektörü var
--   İkinci sektör:   8 + (g.i / 2) % 8       → her 2. firmaya, yeni sektörlerden biri
--   Üçüncü sektör:   (g.i + 3) % 8           → her 5. firmaya, ilk sekizden biri
-- Sonuç: 30 firmanın 18'i birden fazla sektörde, 16 sektörün hepsinin firması var.
CREATE TEMP TABLE sektor_sirali ON COMMIT DROP AS
SELECT sektor_id, (row_number() OVER (ORDER BY sektor_id) - 1) AS n
FROM sektor;

CREATE TEMP TABLE firma_sira ON COMMIT DROP AS
SELECT f.firma_id,
       substring(f.web_sitesi FROM '^firma([0-9]+)[.]example$')::int AS i
FROM firma f
WHERE f.web_sitesi ~ '^firma[0-9]+[.]example$';

INSERT INTO firma_sektor (firma_id, sektor_id)
SELECT fs.firma_id, ss.sektor_id
FROM (
    SELECT i, (i - 1) % 8          AS n FROM generate_series(1, 30) AS g(i)
    UNION
    SELECT i, 8 + (i / 2) % 8           FROM generate_series(1, 30) AS g(i) WHERE i % 2 = 0
    UNION
    SELECT i, (i + 3) % 8               FROM generate_series(1, 30) AS g(i) WHERE i % 5 = 0
) AS secim
JOIN firma_sira    fs ON fs.i = secim.i
JOIN sektor_sirali ss ON ss.n = secim.n;

-- Her firmanın ana sektörü (yalnızca bu betik içinde kullanılan geçici
-- tablo). 6. bölümde stajların çoğu ana sektöre, her 4. staj firmanın
-- diğer sektörlerinden birine açılır.
CREATE TEMP TABLE ana_sektor ON COMMIT DROP AS
SELECT fs.firma_id, ss.sektor_id
FROM firma_sira fs
JOIN sektor_sirali ss ON ss.n = (fs.i - 1) % 8
UNION ALL
SELECT f.firma_id, s.sektor_id
FROM (VALUES ('Örnek Yazılım A.Ş.', 'Finans'),
             ('Mavi Sağlık A.Ş.',   'Sağlık')) AS v(firma_ad, sektor_ad)
JOIN firma  f ON f.ad = v.firma_ad
JOIN sektor s ON s.ad = v.sektor_ad;

-- ---------------------------------------------------------------------
-- 5. Toplu üretim: 120 öğrenci
--    15 ad x 8 soyad = 120 benzersiz ad-soyad ikilisi.
--    Öğrenci no 900101-900220 aralığı; çapa kayıtlarla (900001-900003)
--    çakışmaz. E-posta ad.soyad@ogrenci.example biçimindedir; Türkçe
--    karakterler translate() ile ASCII karşılıklarına çevrilir.
-- ---------------------------------------------------------------------
WITH sabit AS (
    SELECT ARRAY['Ahmet','Mehmet','Ayşe','Fatma','Mert','Elif','Burak','Deniz',
                 'Kerem','Selin','Berk','Ceren','Onur','Gizem','Tolga']    AS adlar,
           ARRAY['Yılmaz','Demir','Çelik','Şahin','Aydın','Öztürk',
                 'Koç','Doğan']                                            AS soyadlar,
           ARRAY['Bilgisayar Mühendisliği','Yazılım Mühendisliği',
                 'Elektrik-Elektronik Mühendisliği','İstatistik']          AS bolumler
)
INSERT INTO ogrenci (ogrenci_no, ad, soyad, eposta, bolum, sinif)
SELECT '900' || to_char(100 + g.i, 'FM000'),
       k.ad,
       k.soyad,
       lower(translate(k.ad || '.' || k.soyad,
                       'ÇĞİÖŞÜçğıöşü',
                       'CGIOSUcgiosu')) || '@ogrenci.example',
       sb.bolumler[1 + (g.i - 1) % 4],
       (1 + (g.i - 1) % 4)::smallint
FROM generate_series(1, 120) AS g(i)
CROSS JOIN sabit sb
CROSS JOIN LATERAL (
    SELECT sb.adlar[1 + (g.i - 1) % 15]    AS ad,
           sb.soyadlar[1 + (g.i - 1) / 15] AS soyad
) AS k
ORDER BY g.i;

-- ---------------------------------------------------------------------
-- 6. Toplu üretim: 60 staj
--    Stajın sektörü firmanın sektörlerinden biridir: Çoğu ilan firmanın ana
--    sektörüne açılır; her 4. ilan, firmanın başka bir sektörü varsa oraya
--    (ör. Finans + Perakende'deki bir firmanın Perakende ilanı).
--    Her 7. ilan pasif (aktif_mi = false) -> AC-09.6 ve FR-11'in
--    "yalnızca yayındaki stajlar sayılır" kuralı sınanabilsin.
--    Uzaktan ilanlarda sehir NULL bırakılır (veri sözlüğü 3.3).
-- ---------------------------------------------------------------------
WITH sabit AS (
    SELECT ARRAY['Backend Stajyeri','Frontend Stajyeri','Veri Stajyeri',
                 'Mobil Stajyeri','Test Stajyeri','DevOps Stajyeri',
                 'Yazılım Stajyeri','Veri Tabanı Stajyeri',
                 'Oyun Geliştirme Stajyeri','Siber Güvenlik Stajyeri'] AS basliklar,
           ARRAY['Yerinde','Uzaktan','Hibrit']                         AS sekiller
),
firma_sirali AS (
    SELECT firma_id, sehir,
           (row_number() OVER (ORDER BY firma_id) - 1) AS n,
           count(*) OVER ()                            AS adet
    FROM firma
)
INSERT INTO staj (firma_id, sektor_id, baslik, aciklama, sehir, calisma_sekli, kontenjan,
                  baslangic_tarihi, bitis_tarihi, son_basvuru_tarihi, aktif_mi)
SELECT fs.firma_id,
       sek.sektor_id,
       sb.basliklar[1 + (g.i - 1) % 10],
       'Sentetik ilan metni. Beklenen yetkinlikler staj_yetkinlik tablosundadır.',
       CASE WHEN d.sekil = 'Uzaktan' THEN NULL ELSE fs.sehir END,
       d.sekil,
       1 + (g.i % 4),
       d.baslangic,
       d.baslangic + 45,
       d.baslangic - 30,
       (g.i % 7) <> 0
FROM generate_series(1, 60) AS g(i)
CROSS JOIN sabit sb
JOIN firma_sirali fs ON fs.n = (g.i - 1) % fs.adet
CROSS JOIN LATERAL (
    SELECT sb.sekiller[1 + (g.i - 1) % 3]            AS sekil,
           DATE '2027-07-01' + ((g.i % 3) * 15)      AS baslangic
) AS d
JOIN ana_sektor ana ON ana.firma_id = fs.firma_id
CROSS JOIN LATERAL (
    -- Sıralama: Her 4. ilanda ana sektör DIŞINDAKİLER önce gelir (false < true);
    -- diğer ilanlarda ana sektör önce gelir. Firmanın tek sektörü varsa o seçilir.
    SELECT fsek.sektor_id
    FROM firma_sektor fsek
    WHERE fsek.firma_id = fs.firma_id
    ORDER BY CASE WHEN g.i % 4 = 0 THEN fsek.sektor_id = ana.sektor_id
                  ELSE fsek.sektor_id <> ana.sektor_id END,
             fsek.sektor_id
    LIMIT 1
) AS sek
ORDER BY g.i;

-- ---------------------------------------------------------------------
-- 7. Toplu üretim: öğrenci yetkinlikleri (>= 1.000 kayıt)
--
--    Seçim kuralı: (ogrenci_id * 13 + yetkinlik_id * 29) % 97 < 32
--    97 asal olduğu için çarpanlar iyi karışır; her öğrenci farklı bir
--    yetkinlik kümesi alır. Yoğunluk 32/97 ~ %33, yani öğrenci başına
--    ortalama ~11 yetkinlik (34 yetkinlik x 0,33).
--
--    NEDEN BU KADAR DOLAMBAÇLI? Akla ilk gelen "her 3 yetkinlikten birini
--    ver" kuralı (yetkinlik_id % 3 = 0) işe yaramaz: O kural öğrenciden
--    bağımsızdır, yani BÜTÜN öğrencilere tıpatıp aynı 11 yetkinlik verilir.
--    O veriyle "Python düzeyi 3 ve üstü öğrencileri listele" gibi bir filtre
--    ya herkesi ya da hiç kimseyi döndürür; filtrenin çalışıp çalışmadığı
--    anlaşılmaz. (ogrenci_id * 13 + ...) biçimi öğrenci numarasını da hesaba
--    kattığı için her öğrenciye farklı bir küme düşer ve filtreler gerçek
--    anlamda sınanabilir hale gelir.
--
--    NOT EXISTS: Çapa öğrencilerin (900001, 900002) kayıtları 3. bölümde
--    elle girildiği için toplu üretimin dışında kalır. 900003 ise AC-13.2
--    için bilerek boş bırakılır.
--    Bileşik PK (ogrenci_id, yetkinlik_id) çakışması oluşamaz: her ikili
--    kümede en fazla bir kez üretilir.
-- ---------------------------------------------------------------------
INSERT INTO ogrenci_yetkinlik (ogrenci_id, yetkinlik_id, duzey)
SELECT o.ogrenci_id,
       y.yetkinlik_id,
       (1 + (o.ogrenci_id * 7 + y.yetkinlik_id * 3) % 5)::smallint
FROM ogrenci o
CROSS JOIN yetkinlik y
WHERE o.ogrenci_no <> '900003'
  AND NOT EXISTS (SELECT 1 FROM ogrenci_yetkinlik oy WHERE oy.ogrenci_id = o.ogrenci_id)
  AND (o.ogrenci_id * 13 + y.yetkinlik_id * 29) % 97 < 32;

-- ---------------------------------------------------------------------
-- 8. Toplu üretim: staj beklentileri
--
--    Seçim kuralı: (staj_id * 17 + yetkinlik_id * 41) % 97 < 13
--    Yoğunluk 13/97 ~ %13, staj başına ortalama ~4-5 beklenen yetkinlik.
--    min_duzey 2-4 arasında tutulur; 1 ve 5 uç değerleri çapa kayıtlarda
--    ve negatif testlerde ayrıca sınanır.
--    Her 3 kayıttan 1'i "tercih edilen" (zorunlu_mu = false).
-- ---------------------------------------------------------------------
INSERT INTO staj_yetkinlik (staj_id, yetkinlik_id, min_duzey, zorunlu_mu)
SELECT s.staj_id,
       y.yetkinlik_id,
       (2 + (s.staj_id * 5 + y.yetkinlik_id * 3) % 3)::smallint,
       ((s.staj_id + y.yetkinlik_id) % 3) <> 0
FROM staj s
CROSS JOIN yetkinlik y
WHERE NOT EXISTS (SELECT 1 FROM staj_yetkinlik sy WHERE sy.staj_id = s.staj_id)
  AND (s.staj_id * 17 + y.yetkinlik_id * 41) % 97 < 13;

COMMIT;

-- =====================================================================
-- 9. Özet: NFR-03 veri hacmi kontrolü
--    "gercek" sütunu "hedef" sütununu karşılamalıdır.
-- =====================================================================
SELECT v.tablo, v.gercek, v.hedef,
       CASE WHEN v.gercek >= v.hedef THEN 'TAMAM' ELSE 'YETERSIZ' END AS durum
FROM (VALUES
    ('sektor',            (SELECT count(*) FROM sektor),            1),
    ('kategori',          (SELECT count(*) FROM kategori),          1),
    ('yetkinlik',         (SELECT count(*) FROM yetkinlik),         1),
    ('firma',             (SELECT count(*) FROM firma),            30),
    ('firma_sektor',      (SELECT count(*) FROM firma_sektor),     30),
    ('ogrenci',           (SELECT count(*) FROM ogrenci),         100),
    ('staj',              (SELECT count(*) FROM staj),             60),
    ('ogrenci_yetkinlik', (SELECT count(*) FROM ogrenci_yetkinlik), 1000),
    ('staj_yetkinlik',    (SELECT count(*) FROM staj_yetkinlik),    1)
) AS v(tablo, gercek, hedef);

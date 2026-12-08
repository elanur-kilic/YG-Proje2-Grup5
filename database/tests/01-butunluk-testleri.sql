-- =====================================================================
-- Veri bütünlüğü (negatif) testleri · NFR-01 ve NFR-02
-- P2-08 · Issue #6 · Issue #5 (veri bütünlüğü kontrol listesi)
--
-- Hazırlayan: Yunus Emre Demirci (Test/Kalite)
-- Kontrol listesi: docs/07-veri-butunlugu-kontrol-listesi.md
--
-- Amaç: Hatalı kaydın UYGULAMADAN BAĞIMSIZ olarak, doğrudan SQL ile bile
-- veri tabanına giremediğini göstermek (NFR-01) ve silme davranışının
-- RESTRICT/CASCADE kurallarına uyduğunu doğrulamak (NFR-02).
--
-- Çalıştırma (schema.sql + seed.sql'den SONRA):
--   psql -v ON_ERROR_STOP=1 -d <veritabani> -f database/tests/01-butunluk-testleri.sql
--
-- Betik tüm işi tek bir işlem (transaction) içinde yapar ve sonunda
-- ROLLBACK eder. Örnek veri bozulmaz, betik defalarca çalıştırılabilir.
--
-- Bir testin GECTI sayılması için veri tabanının kaydı reddetmesi YETMEZ;
-- reddin DOĞRU KISITTAN gelmesi de gerekir. Beklenen kısıt adı her satırda
-- yazılıdır ve docs/04-iliskisel-sema.md ile birebir aynıdır.
--
-- ---------------------------------------------------------------------
-- BU DOSYA NE YAPIYOR? (NEGATİF TEST NEDİR)
--
-- Çoğu test "doğru veri girince doğru sonuç çıkıyor mu?" diye bakar. Bu
-- dosya tam tersini yapar: HATALI veriyi bilerek girmeye çalışır ve veri
-- tabanının onu REDDETMESİNİ bekler. Buna negatif test denir.
--
-- Neden gerekli? Çünkü asıl risk, formda engellenen bir şeyin veri tabanında
-- engellenmemesidir. Formu atlayan ilk istek (başka bir ekran, bir betik,
-- doğrudan psql) veriyi bozar. Bu yüzden testler uygulamayı hiç kullanmaz,
-- doğrudan SQL yazar. Veri tabanı tek başına ayakta durabiliyor mu, ona bakar.
--
-- Örnek: "Öğrenci sınıfı 1-4 arasında olmalı" kuralı. Form bunu engelliyor
-- olabilir, ama TC-01.3b doğrudan SQL ile sinif=5 yazmayı dener. Veri tabanı
-- ck_ogrenci_sinif ile reddediyorsa kural gerçekten uygulanıyor demektir.
--
-- DOSYANIN BÖLÜMLERİ, her biri bir kısıt türünü sınar:
--   A  NOT NULL         Zorunlu alan hiç gönderilmezse
--   B  Boş metin        '' veya '   ' gönderilirse (NOT NULL bunu yakalamaz)
--   C  UNIQUE           Aynı değer ikinci kez, büyük/küçük harf farkıyla
--   D  CHECK            Aralık dışı düzey, geçersiz liste değeri, tutarsız tarih
--   E  FOREIGN KEY      Var olmayan bir kayda bağlanma
--   F  Bileşik PK       Aynı (öğrenci, yetkinlik) ikilisi iki kez
--   G  Tetikleyici      guncelleme_tarihi gerçekten yenileniyor mu
--   H  RESTRICT         Bağlı kaydı olan ana kayıt silinemiyor mu
--   I  CASCADE          Sahibi silinince alt kayıtlar da gidiyor mu
--
-- BU TESTLER BİR HATA YAKALADI: TC-01.2b, e-posta benzersizliğinin Türkçe
-- yerel ayarda çalışmadığını ortaya çıkardı (lower('I') = 'ı' olduğu için
-- ZEYNEP@OGRENCI.EXAMPLE ile zeynep@ogrenci.example farklı sayılıyordu).
-- Kısıt vardı, adı doğruydu, belgede yazıyordu — ama çalışmıyordu. Gözle
-- bulunabilecek bir hata değildi. Düzeltme: lower(eposta COLLATE "C").
-- ---------------------------------------------------------------------
-- =====================================================================

\set ON_ERROR_STOP on
SET client_min_messages = warning;

-- Büyük/küçük harf duyarsız benzersizlik lower() ile kurulduğu için
-- sonuçlar veri tabanının yerel ayarına bağlıdır. Ortam her çalıştırmada
-- raporun başına yazılır ki sonuçlar doğru yorumlanabilsin.
\echo ''
\echo '=== ORTAM ==='
SELECT current_setting('server_version') AS surum,
       datcollate, datctype, datlocprovider
FROM pg_database WHERE datname = current_database();

BEGIN;

-- Yardımcı fonksiyonlar ve sonuç tablosu ortak dosyadadır.
-- \ir, yolu bu betiğin bulunduğu klasöre göre çözer.
\ir 00-yardimcilar.sql

-- Testlerde kullanılacak geçerli kimlikler (sabit sayı yazmamak için).
CREATE TEMP VIEW kimlik AS
SELECT (SELECT sektor_id    FROM sektor    WHERE ad = 'Finans')             AS sektor_finans,
       (SELECT kategori_id  FROM kategori  WHERE ad = 'Backend')            AS kategori_backend,
       (SELECT yetkinlik_id FROM yetkinlik WHERE ad = 'Java')               AS y_java,
       (SELECT yetkinlik_id FROM yetkinlik WHERE ad = 'SQL')                AS y_sql,
       (SELECT firma_id     FROM firma     WHERE ad = 'Örnek Yazılım A.Ş.') AS firma_ornek,
       (SELECT ogrenci_id   FROM ogrenci   WHERE ogrenci_no = '900001')     AS o_zeynep,
       (SELECT ogrenci_id   FROM ogrenci   WHERE ogrenci_no = '900002')     AS o_emre,
       (SELECT min(staj_id) FROM staj      WHERE baslik = 'Backend Stajyeri') AS staj_backend;

-- =====================================================================
-- A · NOT NULL: Zorunlu alan boş bırakılamaz  (AC-01.3, NFR-01)
-- =====================================================================
SELECT pg_temp.hata_bekle('TC-N01.1', 'A · NOT NULL',
    'sektor.ad NULL olamaz',
    $$INSERT INTO sektor (ad) VALUES (NULL)$$,
    'NOT NULL: sektor.ad');

SELECT pg_temp.hata_bekle('TC-N01.2', 'A · NOT NULL',
    'ogrenci.bolum NULL olamaz (zorunlu alan eksik)',
    $$INSERT INTO ogrenci (ogrenci_no, ad, soyad, eposta, bolum, sinif)
      VALUES ('901001', 'Test', 'Ogrenci', 'test1@ogrenci.example', NULL, 2)$$,
    'NOT NULL: ogrenci.bolum');

SELECT pg_temp.hata_bekle('TC-N01.3', 'A · NOT NULL',
    'staj.calisma_sekli NULL olamaz',
    format($$INSERT INTO staj (firma_id, sektor_id, baslik, calisma_sekli)
             VALUES (%s, (SELECT sektor_id FROM sektor WHERE ad = 'Finans'), 'Test Stajyeri', NULL)$$, (SELECT firma_ornek FROM kimlik)),
    'NOT NULL: staj.calisma_sekli');

SELECT pg_temp.hata_bekle('TC-N01.4', 'A · NOT NULL',
    'ogrenci_yetkinlik.duzey NULL olamaz',
    format($$INSERT INTO ogrenci_yetkinlik (ogrenci_id, yetkinlik_id, duzey)
             VALUES (%s, %s, NULL)$$,
           (SELECT o_emre FROM kimlik), (SELECT y_java FROM kimlik)),
    'NOT NULL: ogrenci_yetkinlik.duzey');

SELECT pg_temp.hata_bekle('TC-N01.5', 'A · NOT NULL',
    'staj_yetkinlik.min_duzey NULL olamaz',
    format($$INSERT INTO staj_yetkinlik (staj_id, yetkinlik_id, min_duzey)
             VALUES (%s, %s, NULL)$$,
           (SELECT staj_backend FROM kimlik), (SELECT y_sql FROM kimlik)),
    'NOT NULL: staj_yetkinlik.min_duzey');

-- =====================================================================
-- B · Boş metin: NOT NULL'un yakalamadığı '' ve '   ' değerleri
--     (AC-01.3, AC-05.1 · docs/04-iliskisel-sema.md 2.2)
-- =====================================================================
SELECT pg_temp.hata_bekle('TC-N01.6', 'B · Boş metin',
    'sektor.ad boş metin olamaz',
    $$INSERT INTO sektor (ad) VALUES ('')$$, 'ck_sektor_ad');

SELECT pg_temp.hata_bekle('TC-N01.7', 'B · Boş metin',
    'kategori.ad yalnızca boşluk olamaz',
    $$INSERT INTO kategori (ad) VALUES ('   ')$$, 'ck_kategori_ad');

SELECT pg_temp.hata_bekle('TC-N01.8', 'B · Boş metin',
    'yetkinlik.ad boş metin olamaz',
    format($$INSERT INTO yetkinlik (kategori_id, ad) VALUES (%s, '')$$,
           (SELECT kategori_backend FROM kimlik)),
    'ck_yetkinlik_ad');

SELECT pg_temp.hata_bekle('TC-05.1a', 'B · Boş metin',
    'firma.ad yalnızca boşluk olamaz (AC-05.1)',
    format($$INSERT INTO firma (ad, sehir) VALUES ('   ', 'Trabzon')$$,
           (SELECT sektor_finans FROM kimlik)),
    'ck_firma_ad');

SELECT pg_temp.hata_bekle('TC-05.1b', 'B · Boş metin',
    'firma.sehir boş metin olamaz (AC-05.1)',
    format($$INSERT INTO firma (ad, sehir) VALUES ('Bos Sehir Test A.Ş.', '')$$,
           (SELECT sektor_finans FROM kimlik)),
    'ck_firma_sehir');

SELECT pg_temp.hata_bekle('TC-01.3a', 'B · Boş metin',
    'ogrenci.ad boş metin olamaz (AC-01.3)',
    $$INSERT INTO ogrenci (ogrenci_no, ad, soyad, eposta, bolum, sinif)
      VALUES ('901002', '', 'Ogrenci', 'test2@ogrenci.example', 'Bilgisayar Mühendisliği', 2)$$,
    'ck_ogrenci_ad');

SELECT pg_temp.hata_bekle('TC-06.1a', 'B · Boş metin',
    'staj.baslik yalnızca boşluk olamaz (AC-06.1)',
    format($$INSERT INTO staj (firma_id, sektor_id, baslik, calisma_sekli)
             VALUES (%s, (SELECT sektor_id FROM sektor WHERE ad = 'Finans'), '   ', 'Yerinde')$$, (SELECT firma_ornek FROM kimlik)),
    'ck_staj_baslik');

-- staj.sehir isteğe bağlıdır; NULL serbesttir ama boş metin değildir.
-- İsteğe bağlı alanlarda "NULL olabilir" ile "boş metin olabilir" ayrı
-- kurallardır; ikisi de ayrı sınanır (TC-N01.15 ve TC-N01.16).
SELECT pg_temp.hata_bekle('TC-N01.15', 'B · Boş metin',
    'staj.sehir doluysa yalnızca boşluk olamaz',
    format($$INSERT INTO staj (firma_id, sektor_id, baslik, calisma_sekli, sehir)
             VALUES (%s, (SELECT sektor_id FROM sektor WHERE ad = 'Finans'), 'Sehir Testi Stajyeri', 'Yerinde', '   ')$$,
           (SELECT firma_ornek FROM kimlik)),
    'ck_staj_sehir');

SELECT pg_temp.basari_bekle('TC-N01.16', 'B · Boş metin',
    'staj.sehir NULL bırakılabilir (uzaktan staj)',
    format($$INSERT INTO staj (firma_id, sektor_id, baslik, calisma_sekli, sehir)
             VALUES (%s, (SELECT sektor_id FROM sektor WHERE ad = 'Finans'), 'Uzaktan Testi Stajyeri', 'Uzaktan', NULL)$$,
           (SELECT firma_ornek FROM kimlik)));

-- =====================================================================
-- C · UNIQUE: Tekrarlanan kayıt  (AC-01.2, AC-03.2, AC-04.2, AC-05.1)
-- =====================================================================
SELECT pg_temp.hata_bekle('TC-01.2a', 'C · UNIQUE',
    'Aynı öğrenci numarasıyla ikinci kayıt açılamaz (AC-01.2)',
    $$INSERT INTO ogrenci (ogrenci_no, ad, soyad, eposta, bolum, sinif)
      VALUES ('900001', 'Baska', 'Ogrenci', 'baska@ogrenci.example',
              'Bilgisayar Mühendisliği', 2)$$,
    'uq_ogrenci_no');

SELECT pg_temp.hata_bekle('TC-01.2b', 'C · UNIQUE',
    'E-postada büyük/küçük harf farkı aynı adres sayılır (AC-01.2)',
    $$INSERT INTO ogrenci (ogrenci_no, ad, soyad, eposta, bolum, sinif)
      VALUES ('901003', 'Baska', 'Ogrenci', 'ZEYNEP.ARSLAN@OGRENCI.EXAMPLE',
              'Bilgisayar Mühendisliği', 2)$$,
    'uq_ogrenci_eposta');

SELECT pg_temp.hata_bekle('TC-04.2', 'C · UNIQUE',
    'Sektör adı büyük/küçük harf duyarsız benzersizdir (AC-04.2)',
    $$INSERT INTO sektor (ad) VALUES ('finans')$$, 'uq_sektor_ad');

SELECT pg_temp.hata_bekle('TC-03.2a', 'C · UNIQUE',
    'Yetkinlik adı büyük/küçük harf duyarsız benzersizdir (AC-03.2)',
    format($$INSERT INTO yetkinlik (kategori_id, ad) VALUES (%s, 'sql')$$,
           (SELECT kategori_backend FROM kimlik)),
    'uq_yetkinlik_ad');

SELECT pg_temp.hata_bekle('TC-03.2b', 'C · UNIQUE',
    'Kategori adı büyük/küçük harf duyarsız benzersizdir (AC-03.2)',
    $$INSERT INTO kategori (ad) VALUES ('backend')$$, 'uq_kategori_ad');

SELECT pg_temp.hata_bekle('TC-05.1c', 'C · UNIQUE',
    'Firma adı büyük/küçük harf duyarsız benzersizdir (AC-05.1)',
    format($$INSERT INTO firma (ad, sehir)
             VALUES ('örnek yazılım a.ş.', 'Trabzon')$$,
           (SELECT sektor_finans FROM kimlik)),
    'uq_firma_ad');

-- Türkçe "I/ı" sınırı (docs/04-iliskisel-sema.md 2.2). Bu testin sonucu
-- VERİ TABANININ YEREL AYARINA bağlıdır:
--   * Türkçe/Unicode yerel ayar (ör. ICU tr-TR): lower('YAZILIM') = 'yazılım',
--     ad aynı sayılır, test GECER.
--   * C yerel ayarı: lower() Türkçe harfleri hiç küçültmez, ad farklı sayılır,
--     test KALIR. Bu durumda kurulum yerel ayarı düzeltilmelidir.
-- Çalıştırma ortamının yerel ayarı betiğin başındaki "ORTAM" çıktısındadır.
SELECT pg_temp.hata_bekle('TC-05.1d', 'C · UNIQUE',
    'Türkçe I/ı: "ÖRNEK YAZILIM A.Ş." aynı firma sayılmalı (yerel ayara bağlı)',
    format($$INSERT INTO firma (ad, sehir)
             VALUES ('ÖRNEK YAZILIM A.Ş.', 'Trabzon')$$,
           (SELECT sektor_finans FROM kimlik)),
    'uq_firma_ad');

-- =====================================================================
-- D · CHECK: Aralık, biçim ve liste kısıtları
--     (AC-01.3, AC-02.3, AC-06.2, AC-06.3, AC-07.3)
-- =====================================================================
SELECT pg_temp.hata_bekle('TC-01.3b', 'D · CHECK',
    'ogrenci.sinif 4''ten büyük olamaz (AC-01.3)',
    $$INSERT INTO ogrenci (ogrenci_no, ad, soyad, eposta, bolum, sinif)
      VALUES ('901004', 'Test', 'Ogrenci', 'test4@ogrenci.example',
              'Bilgisayar Mühendisliği', 5)$$,
    'ck_ogrenci_sinif');

SELECT pg_temp.hata_bekle('TC-01.3c', 'D · CHECK',
    'ogrenci.sinif 1''den küçük olamaz (AC-01.3)',
    $$INSERT INTO ogrenci (ogrenci_no, ad, soyad, eposta, bolum, sinif)
      VALUES ('901005', 'Test', 'Ogrenci', 'test5@ogrenci.example',
              'Bilgisayar Mühendisliği', 0)$$,
    'ck_ogrenci_sinif');

SELECT pg_temp.hata_bekle('TC-01.3d', 'D · CHECK',
    'ogrenci.eposta "@" içermelidir',
    $$INSERT INTO ogrenci (ogrenci_no, ad, soyad, eposta, bolum, sinif)
      VALUES ('901006', 'Test', 'Ogrenci', 'noktaliposta.example',
              'Bilgisayar Mühendisliği', 2)$$,
    'ck_ogrenci_eposta');

SELECT pg_temp.hata_bekle('TC-01.3e', 'D · CHECK',
    'ogrenci_no yalnızca rakam içerebilir',
    $$INSERT INTO ogrenci (ogrenci_no, ad, soyad, eposta, bolum, sinif)
      VALUES ('90A001', 'Test', 'Ogrenci', 'test6@ogrenci.example',
              'Bilgisayar Mühendisliği', 2)$$,
    'ck_ogrenci_no');

SELECT pg_temp.hata_bekle('TC-02.3a', 'D · CHECK',
    'Öğrenci yetkinlik düzeyi 0 olamaz (AC-02.3)',
    format($$INSERT INTO ogrenci_yetkinlik (ogrenci_id, yetkinlik_id, duzey)
             VALUES (%s, %s, 0)$$,
           (SELECT o_emre FROM kimlik), (SELECT y_java FROM kimlik)),
    'ck_oy_duzey');

SELECT pg_temp.hata_bekle('TC-02.3b', 'D · CHECK',
    'Öğrenci yetkinlik düzeyi 5''ten büyük olamaz (AC-02.3)',
    format($$INSERT INTO ogrenci_yetkinlik (ogrenci_id, yetkinlik_id, duzey)
             VALUES (%s, %s, 6)$$,
           (SELECT o_emre FROM kimlik), (SELECT y_java FROM kimlik)),
    'ck_oy_duzey');

SELECT pg_temp.hata_bekle('TC-07.3', 'D · CHECK',
    'Beklenen minimum düzey 1-5 dışında olamaz (AC-07.3)',
    format($$INSERT INTO staj_yetkinlik (staj_id, yetkinlik_id, min_duzey)
             VALUES (%s, %s, 6)$$,
           (SELECT staj_backend FROM kimlik),
           (SELECT yetkinlik_id FROM yetkinlik WHERE ad = 'Docker')),
    'ck_sy_min_duzey');

SELECT pg_temp.hata_bekle('TC-06.3', 'D · CHECK',
    'Çalışma şekli yalnızca Yerinde/Uzaktan/Hibrit olabilir (AC-06.3)',
    format($$INSERT INTO staj (firma_id, sektor_id, baslik, calisma_sekli)
             VALUES (%s, (SELECT sektor_id FROM sektor WHERE ad = 'Finans'), 'Test Stajyeri', 'Karma')$$,
           (SELECT firma_ornek FROM kimlik)),
    'ck_staj_calisma_sekli');

SELECT pg_temp.hata_bekle('TC-06.2a', 'D · CHECK',
    'Kontenjan 1''den küçük olamaz (AC-06.2)',
    format($$INSERT INTO staj (firma_id, sektor_id, baslik, calisma_sekli, kontenjan)
             VALUES (%s, (SELECT sektor_id FROM sektor WHERE ad = 'Finans'), 'Test Stajyeri', 'Yerinde', 0)$$,
           (SELECT firma_ornek FROM kimlik)),
    'ck_staj_kontenjan');

SELECT pg_temp.hata_bekle('TC-06.2b', 'D · CHECK',
    'Bitiş tarihi başlangıçtan önce olamaz (AC-06.2)',
    format($$INSERT INTO staj (firma_id, sektor_id, baslik, calisma_sekli,
                               baslangic_tarihi, bitis_tarihi)
             VALUES (%s, (SELECT sektor_id FROM sektor WHERE ad = 'Finans'), 'Test Stajyeri', 'Yerinde',
                     DATE '2027-07-01', DATE '2027-06-01')$$,
           (SELECT firma_ornek FROM kimlik)),
    'ck_staj_tarih');

SELECT pg_temp.hata_bekle('TC-06.2c', 'D · CHECK',
    'Son başvuru tarihi başlangıçtan sonra olamaz (AC-06.2)',
    format($$INSERT INTO staj (firma_id, sektor_id, baslik, calisma_sekli,
                               baslangic_tarihi, son_basvuru_tarihi)
             VALUES (%s, (SELECT sektor_id FROM sektor WHERE ad = 'Finans'), 'Test Stajyeri', 'Yerinde',
                     DATE '2027-07-01', DATE '2027-07-15')$$,
           (SELECT firma_ornek FROM kimlik)),
    'ck_staj_basvuru');

SELECT pg_temp.hata_bekle('TC-05.1e', 'D · CHECK',
    'firma.eposta doluysa "@" içermelidir',
    format($$INSERT INTO firma (ad, sehir, eposta)
             VALUES ('Gecersiz Eposta A.Ş.', 'Trabzon', 'gecersizadres')$$,
           (SELECT sektor_finans FROM kimlik)),
    'ck_firma_eposta');

-- Pozitif karşılıkları: Kısıtlar geçerli kaydı engellememelidir.
SELECT pg_temp.basari_bekle('TC-05.1f', 'D · CHECK',
    'firma.eposta isteğe bağlıdır, NULL kabul edilir',
    format($$INSERT INTO firma (ad, sehir, eposta)
             VALUES ('Epostasiz Firma A.Ş.', 'Trabzon', NULL)$$,
           (SELECT sektor_finans FROM kimlik)));

SELECT pg_temp.basari_bekle('TC-06.2d', 'D · CHECK',
    'Tarih alanları boş bırakılabilir, tarih kısıtı tetiklenmez',
    format($$INSERT INTO staj (firma_id, sektor_id, baslik, calisma_sekli,
                               baslangic_tarihi, bitis_tarihi, son_basvuru_tarihi)
             VALUES (%s, (SELECT sektor_id FROM sektor WHERE ad = 'Finans'), 'Tarihsiz Stajyeri', 'Uzaktan', NULL, NULL, NULL)$$,
           (SELECT firma_ornek FROM kimlik)));

SELECT pg_temp.basari_bekle('TC-02.3c', 'D · CHECK',
    'Düzey sınır değerleri 1 ve 5 kabul edilir',
    format($$INSERT INTO ogrenci_yetkinlik (ogrenci_id, yetkinlik_id, duzey)
             VALUES (%s, (SELECT yetkinlik_id FROM yetkinlik WHERE ad = 'Linux'), 1),
                    (%s, (SELECT yetkinlik_id FROM yetkinlik WHERE ad = 'Docker'), 5)$$,
           (SELECT o_zeynep FROM kimlik), (SELECT o_zeynep FROM kimlik)));

-- =====================================================================
-- E · FOREIGN KEY: Var olmayan ebeveyn kaydına bağlanamaz
--     (AC-05.2, NFR-01)
-- =====================================================================
SELECT pg_temp.hata_bekle('TC-05.2', 'E · FK',
    'Firmaya var olmayan bir sektör bağlanamaz (AC-05.2)',
    format($$INSERT INTO firma_sektor (firma_id, sektor_id) VALUES (%s, 999999)$$,
           (SELECT firma_ornek FROM kimlik)),
    'fk_firma_sektor');

SELECT pg_temp.hata_bekle('TC-N01.9', 'E · FK',
    'Var olmayan firma kimliğiyle staj eklenemez',
    $$INSERT INTO staj (firma_id, sektor_id, baslik, calisma_sekli)
      VALUES (999999, (SELECT sektor_id FROM sektor WHERE ad = 'Finans'), 'Hayalet Stajyeri', 'Yerinde')$$,
    'fk_staj_firma');

SELECT pg_temp.hata_bekle('TC-N01.10', 'E · FK',
    'Var olmayan kategori kimliğiyle yetkinlik eklenemez (AC-03.1)',
    $$INSERT INTO yetkinlik (kategori_id, ad) VALUES (999999, 'Hayalet Yetkinlik')$$,
    'fk_yetkinlik_kategori');

SELECT pg_temp.hata_bekle('TC-N01.11', 'E · FK',
    'Var olmayan öğrenciye yetkinlik eklenemez',
    format($$INSERT INTO ogrenci_yetkinlik (ogrenci_id, yetkinlik_id, duzey)
             VALUES (999999, %s, 3)$$, (SELECT y_java FROM kimlik)),
    'fk_oy_ogrenci');

SELECT pg_temp.hata_bekle('TC-N01.12', 'E · FK',
    'Var olmayan yetkinlik öğrenciye eklenemez',
    format($$INSERT INTO ogrenci_yetkinlik (ogrenci_id, yetkinlik_id, duzey)
             VALUES (%s, 999999, 3)$$, (SELECT o_emre FROM kimlik)),
    'fk_oy_yetkinlik');

SELECT pg_temp.hata_bekle('TC-N01.13', 'E · FK',
    'Var olmayan staja beklenen yetkinlik eklenemez',
    format($$INSERT INTO staj_yetkinlik (staj_id, yetkinlik_id, min_duzey)
             VALUES (999999, %s, 3)$$, (SELECT y_java FROM kimlik)),
    'fk_sy_staj');

SELECT pg_temp.hata_bekle('TC-N01.14', 'E · FK',
    'Var olmayan yetkinlik staja eklenemez',
    format($$INSERT INTO staj_yetkinlik (staj_id, yetkinlik_id, min_duzey)
             VALUES (%s, 999999, 3)$$, (SELECT staj_backend FROM kimlik)),
    'fk_sy_yetkinlik');

-- =====================================================================
-- F · Bileşik birincil anahtar: Aynı ikili iki kez eklenemez
--     (AC-02.2, AC-07.2)
-- =====================================================================
SELECT pg_temp.hata_bekle('TC-02.2', 'F · Bileşik PK',
    'Aynı öğrenciye aynı yetkinlik ikinci kez eklenemez (AC-02.2)',
    format($$INSERT INTO ogrenci_yetkinlik (ogrenci_id, yetkinlik_id, duzey)
             VALUES (%s, %s, 5)$$,
           (SELECT o_zeynep FROM kimlik), (SELECT y_java FROM kimlik)),
    'pk_ogrenci_yetkinlik');

SELECT pg_temp.hata_bekle('TC-07.2', 'F · Bileşik PK',
    'Aynı staja aynı yetkinlik ikinci kez eklenemez (AC-07.2)',
    format($$INSERT INTO staj_yetkinlik (staj_id, yetkinlik_id, min_duzey)
             VALUES (%s, %s, 4)$$,
           (SELECT staj_backend FROM kimlik), (SELECT y_java FROM kimlik)),
    'pk_staj_yetkinlik');

-- =====================================================================
-- G · Tetikleyici: guncelleme_tarihi yenilenir  (AC-02.4)
-- =====================================================================
DO $$
DECLARE
    v_ogrenci  int;
    v_yetkinlik int;
    v_once     timestamp;
    v_sonra    timestamp;
BEGIN
    SELECT o_emre, y_sql INTO v_ogrenci, v_yetkinlik FROM kimlik;
    SELECT guncelleme_tarihi INTO v_once
      FROM ogrenci_yetkinlik
     WHERE ogrenci_id = v_ogrenci AND yetkinlik_id = v_yetkinlik;

    -- Uygulama yanlışlıkla eski bir tarih göndermiş gibi davranılır.
    -- tg_oy_guncelleme bunu ezip now() yazmalıdır.
    UPDATE ogrenci_yetkinlik
       SET duzey = 4, guncelleme_tarihi = TIMESTAMP '2000-01-01 00:00:00'
     WHERE ogrenci_id = v_ogrenci AND yetkinlik_id = v_yetkinlik;

    SELECT guncelleme_tarihi INTO v_sonra
      FROM ogrenci_yetkinlik
     WHERE ogrenci_id = v_ogrenci AND yetkinlik_id = v_yetkinlik;

    PERFORM pg_temp.esit('TC-02.4', 'G · Tetikleyici',
        'Düzey güncellenince guncelleme_tarihi yenilenir (AC-02.4)',
        'yenilendi', CASE WHEN v_sonra > v_once THEN 'yenilendi'
                          ELSE 'degismedi: ' || v_sonra END);

    PERFORM pg_temp.esit('TC-02.4b', 'G · Tetikleyici',
        'Uygulamadan gelen yanlış guncelleme_tarihi tetikleyiciyle ezilir',
        'ezildi', CASE WHEN v_sonra <> TIMESTAMP '2000-01-01 00:00:00'
                       THEN 'ezildi' ELSE 'ezilmedi' END);
END;
$$;

-- =====================================================================
-- H · Silme davranışı · RESTRICT  (NFR-02, AC-03.3, AC-04.3, AC-05.3)
-- =====================================================================
SELECT pg_temp.hata_bekle('TC-04.3', 'H · RESTRICT',
    'Bağlı firması olan sektör silinemez (AC-04.3)',
    format($$DELETE FROM sektor WHERE sektor_id = %s$$,
           (SELECT sektor_finans FROM kimlik)),
    'fk_firma_sektor');

SELECT pg_temp.hata_bekle('TC-05.3', 'H · RESTRICT',
    'Bağlı stajı olan firma silinemez (AC-05.3, API 409)',
    format($$DELETE FROM firma WHERE firma_id = %s$$,
           (SELECT firma_ornek FROM kimlik)),
    'fk_staj_firma');

-- TC-03.3a ve TC-03.3b için amaca özel iki yetkinlik üretilir.
--
-- Neden: Örnek verideki Java, Kotlin gibi yetkinlikler HEM öğrencilerde HEM
-- stajlarda kullanılıyor. Böyle bir yetkinlik silinmeye çalışıldığında iki FK
-- de ihlal edilir ve hatayı hangisinin ürettiği PostgreSQL'in kısıt denetleme
-- sırasına kalır. Testin hangi kuralı doğruladığı belirsizleşir.
-- Bu yüzden her FK ayrı ayrı, tek kullanıcısı olan bir yetkinlikle sınanır.
INSERT INTO yetkinlik (kategori_id, ad)
SELECT kategori_backend, 'ZZ Yalnizca Ogrencide' FROM kimlik;

INSERT INTO yetkinlik (kategori_id, ad)
SELECT kategori_backend, 'ZZ Yalnizca Stajda' FROM kimlik;

INSERT INTO ogrenci_yetkinlik (ogrenci_id, yetkinlik_id, duzey)
SELECT k.o_emre, y.yetkinlik_id, 3
FROM kimlik k, yetkinlik y WHERE y.ad = 'ZZ Yalnizca Ogrencide';

INSERT INTO staj_yetkinlik (staj_id, yetkinlik_id, min_duzey)
SELECT k.staj_backend, y.yetkinlik_id, 3
FROM kimlik k, yetkinlik y WHERE y.ad = 'ZZ Yalnizca Stajda';

SELECT pg_temp.hata_bekle('TC-03.3a', 'H · RESTRICT',
    'Yalnızca bir öğrencide kullanılan yetkinlik silinemez (AC-03.3)',
    $$DELETE FROM yetkinlik WHERE ad = 'ZZ Yalnizca Ogrencide'$$,
    'fk_oy_yetkinlik');

SELECT pg_temp.hata_bekle('TC-03.3b', 'H · RESTRICT',
    'Yalnızca bir stajda kullanılan yetkinlik de silinemez (AC-03.3)',
    $$DELETE FROM yetkinlik WHERE ad = 'ZZ Yalnizca Stajda'$$,
    'fk_sy_yetkinlik');

SELECT pg_temp.basari_bekle('TC-03.3d', 'H · RESTRICT',
    'Hiç kullanılmayan yetkinlik sözlükten silinebilir',
    $$INSERT INTO yetkinlik (kategori_id, ad)
      SELECT kategori_backend, 'ZZ Kullanilmayan' FROM kimlik;
      DELETE FROM yetkinlik WHERE ad = 'ZZ Kullanilmayan'$$);

SELECT pg_temp.hata_bekle('TC-03.3c', 'H · RESTRICT',
    'Yetkinliği olan kategori silinemez (AC-03.3)',
    format($$DELETE FROM kategori WHERE kategori_id = %s$$,
           (SELECT kategori_backend FROM kimlik)),
    'fk_yetkinlik_kategori');

-- =====================================================================
-- K · Firma ↔ sektör çoktan çoğa  (FR-05, AC-05.4, AC-05.5)
--     Bir firma birden fazla sektörde olabilir; stajın sektörü firmanın
--     sektörlerinden biri olmak zorundadır (fk_staj_firma_sektor).
--     Örnek veri: Örnek Yazılım A.Ş. = Finans + E-ticaret, Backend
--     Stajyeri Finans'ta; E-ticaret'te stajı yok.
-- =====================================================================
SELECT pg_temp.hata_bekle('TC-05.5', 'K · Firma–sektör',
    'Aynı sektör bir firmaya ikinci kez bağlanamaz',
    format($$INSERT INTO firma_sektor (firma_id, sektor_id) VALUES (%s, %s)$$,
           (SELECT firma_ornek FROM kimlik), (SELECT sektor_finans FROM kimlik)),
    'pk_firma_sektor');

SELECT pg_temp.hata_bekle('TC-05.6', 'K · Firma–sektör',
    'Staj, firmanın faaliyet göstermediği bir sektöre açılamaz (AC-05.4)',
    format($$INSERT INTO staj (firma_id, sektor_id, baslik, calisma_sekli)
             VALUES (%s, (SELECT sektor_id FROM sektor WHERE ad = 'Sağlık'),
                     'Yanlis Sektor Stajyeri', 'Uzaktan')$$,
           (SELECT firma_ornek FROM kimlik)),
    'fk_staj_firma_sektor');

SELECT pg_temp.hata_bekle('TC-05.7', 'K · Firma–sektör',
    'Stajı bulunan sektör firmadan çıkarılamaz (AC-05.5)',
    format($$DELETE FROM firma_sektor WHERE firma_id = %s AND sektor_id = %s$$,
           (SELECT firma_ornek FROM kimlik), (SELECT sektor_finans FROM kimlik)),
    'fk_staj_firma_sektor');

SELECT pg_temp.basari_bekle('TC-05.8', 'K · Firma–sektör',
    'Firmanın ikinci sektöründe staj açılabilir (AC-05.4)',
    format($$INSERT INTO staj (firma_id, sektor_id, baslik, calisma_sekli)
             VALUES (%s, (SELECT sektor_id FROM sektor WHERE ad = 'E-ticaret'),
                     'Ikinci Sektor Stajyeri', 'Uzaktan')$$,
           (SELECT firma_ornek FROM kimlik)));

-- Önce bağlantı eklenir, sonra silinir. Yalnızca silmek yetmezdi: Var
-- olmayan bir bağlantıyı silmek de hatasız biter ve test hiçbir şey sınamazdı.
DO $$
DECLARE
    v_firma  int;
    v_sektor int;
    v_once   int;
    v_sonra  int;
BEGIN
    SELECT firma_ornek INTO v_firma FROM kimlik;
    SELECT sektor_id INTO v_sektor FROM sektor WHERE ad = 'Lojistik';
    INSERT INTO firma_sektor (firma_id, sektor_id) VALUES (v_firma, v_sektor);
    SELECT count(*) INTO v_once FROM firma_sektor WHERE firma_id = v_firma AND sektor_id = v_sektor;
    DELETE FROM firma_sektor WHERE firma_id = v_firma AND sektor_id = v_sektor;
    SELECT count(*) INTO v_sonra FROM firma_sektor WHERE firma_id = v_firma AND sektor_id = v_sektor;

    PERFORM pg_temp.esit('TC-05.8b', 'K · Firma–sektör',
        'Stajı olmayan sektör firmaya eklenip çıkarılabilir',
        'once=1, sonra=0', format('once=%s, sonra=%s', v_once, v_sonra));
END;
$$;

-- =====================================================================
-- I · Silme davranışı · CASCADE  (NFR-02, AC-01.4, AC-06.4)
--     Bu bölüm gerçek silme yapar; en sona bırakılmıştır.
--     Betiğin sonundaki ROLLBACK ile her şey geri alınır.
-- =====================================================================
DO $$
DECLARE
    v_ogrenci int;
    v_once    int;
    v_sonra   int;
BEGIN
    SELECT o_zeynep INTO v_ogrenci FROM kimlik;
    SELECT count(*) INTO v_once FROM ogrenci_yetkinlik WHERE ogrenci_id = v_ogrenci;
    DELETE FROM ogrenci WHERE ogrenci_id = v_ogrenci;
    SELECT count(*) INTO v_sonra FROM ogrenci_yetkinlik WHERE ogrenci_id = v_ogrenci;

    PERFORM pg_temp.esit('TC-01.4', 'I · CASCADE',
        'Öğrenci silinince yetkinlik kayıtları da silinir (AC-01.4)',
        'once>0, sonra=0',
        CASE WHEN v_once > 0 AND v_sonra = 0 THEN 'once>0, sonra=0'
             ELSE format('once=%s, sonra=%s', v_once, v_sonra) END);
END;
$$;

DO $$
DECLARE
    v_staj  int;
    v_once  int;
    v_sonra int;
BEGIN
    SELECT staj_backend INTO v_staj FROM kimlik;
    SELECT count(*) INTO v_once FROM staj_yetkinlik WHERE staj_id = v_staj;
    DELETE FROM staj WHERE staj_id = v_staj;
    SELECT count(*) INTO v_sonra FROM staj_yetkinlik WHERE staj_id = v_staj;

    PERFORM pg_temp.esit('TC-06.4', 'I · CASCADE',
        'Staj silinince beklenen yetkinlik kayıtları da silinir (AC-06.4)',
        'once>0, sonra=0',
        CASE WHEN v_once > 0 AND v_sonra = 0 THEN 'once>0, sonra=0'
             ELSE format('once=%s, sonra=%s', v_once, v_sonra) END);
END;
$$;

-- Stajı olmayan, iki sektörlü bir firma silinince sektör bağlantıları da
-- silinir (fk_fs_firma CASCADE). Sektörlerin kendisi silinmez.
DO $$
DECLARE
    v_firma  int;
    v_once   int;
    v_sonra  int;
    v_sektor int := (SELECT count(*) FROM sektor);
BEGIN
    INSERT INTO firma (ad, sehir) VALUES ('ZZ Iki Sektorlu A.Ş.', 'Rize')
    RETURNING firma_id INTO v_firma;
    INSERT INTO firma_sektor (firma_id, sektor_id)
    SELECT v_firma, sektor_id FROM sektor WHERE ad IN ('Oyun', 'Eğitim');
    SELECT count(*) INTO v_once FROM firma_sektor WHERE firma_id = v_firma;
    DELETE FROM firma WHERE firma_id = v_firma;
    SELECT count(*) INTO v_sonra FROM firma_sektor WHERE firma_id = v_firma;

    PERFORM pg_temp.esit('TC-05.9', 'I · CASCADE',
        'Firma silinince sektör bağlantıları da silinir, sektörler kalır',
        'once=2, sonra=0, sektorler korundu',
        format('once=%s, sonra=%s, %s', v_once, v_sonra,
               CASE WHEN (SELECT count(*) FROM sektor) = v_sektor
                    THEN 'sektorler korundu' ELSE 'sektor silindi' END));
END;
$$;

-- =====================================================================
-- Sonuçlar
-- =====================================================================
\echo ''
\echo '=== BUTUNLUK TESTLERI · AYRINTI ==='
SELECT no, grup, aciklama, beklenen, gerceklesen, sonuc
FROM test_sonuc ORDER BY sira;

\echo ''
\echo '=== BUTUNLUK TESTLERI · OZET ==='
SELECT sonuc, count(*) AS adet FROM test_sonuc GROUP BY sonuc ORDER BY sonuc;

\echo ''
\echo '=== BASARISIZ OLANLAR (bos ise tum testler gecti) ==='
SELECT no, aciklama, beklenen, gerceklesen
FROM test_sonuc WHERE sonuc <> 'GECTI' ORDER BY sira;

-- Örnek veri bozulmasın diye tüm değişiklikler geri alınır.
ROLLBACK;

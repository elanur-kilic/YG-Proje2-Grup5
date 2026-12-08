-- =====================================================================
-- CRUD ve kabul kriteri testleri
-- P2-08 · Issue #6 ("Firma, staj ve yetkinlik CRUD işlemlerini test et")
--         Issue #5 ("İkinci haftanın SQL testlerini planla")
--
-- Hazırlayan: Yunus Emre Demirci (Test/Kalite)
-- Test planı: docs/06-test-plani.md
--
-- 01-butunluk-testleri.sql hatalı kaydın GİREMEDİĞİNİ gösterir (negatif).
-- Bu betik ise doğru kaydın GİRDİĞİNİ ve gereksinimlerin beklenen sonucu
-- ürettiğini gösterir (pozitif).
--
-- Kapsam:
--   A-C  Firma / staj / yetkinlik CRUD                      FR-03, FR-05, FR-06
--   D    Öğrenci-staj yetkinlik karşılaştırması             FR-08
--   E    Staj filtreleme                                    FR-09
--   F    Yetkinliğe göre öğrenci filtreleme                 FR-10
--   G    Rapor: en çok talep edilen yetkinlikler            FR-11
--   H    Rapor: sektöre göre yetkinlik boşluğu              FR-12
--   I    Öğrenci profil özeti                               FR-13
--   J    Süre ölçümü                                        NFR-03
--
-- Çalıştırma (schema.sql + seed.sql'den SONRA):
--   psql -v ON_ERROR_STOP=1 -d <veritabani> -f database/tests/02-crud-ve-kabul-testleri.sql
--
-- Betik sonunda ROLLBACK eder; örnek veri bozulmaz.
--
-- ---------------------------------------------------------------------
-- BU DOSYA NE YAPIYOR?
--
-- 01 numaralı dosya "hatalı veri giremiyor" der. Bu dosya ise "doğru veri
-- giriyor ve gereksinimler beklenen sonucu üretiyor" der. İkisi birlikte
-- resmin tamamını verir: Biri olmadan diğeri yanıltıcı olur. (Hiçbir şeyi
-- kabul etmeyen bir veri tabanı da 01'in bütün testlerini geçerdi.)
--
-- Burada kabul kriterleri (AC) doğrudan SQL'e çevriliyor. Örnek, AC-08.1
-- şöyle yazılmış:
--
--   "Java min 3, SQL min 3, Git min 2 isteyen staj ile Java 4, SQL 2
--    düzeyindeki öğrenci karşılaştırıldığında Java karşılanan, SQL düzeyi
--    yetersiz, Git eksik olarak listelenir."
--
-- D bölümündeki TC-08.1a/b/c tam olarak bunu sorguluyor ve üç durumu da
-- karşılaştırıyor. Yani kriter metni ile test arasında birebir karşılık var;
-- bir kriter değişirse hangi testin güncelleneceği bellidir.
--
-- TESTLERİN YAZIMINDA UYULAN İKİ KURAL:
--
-- 1. Beklenen değer, gerçekleşen değerden BAĞIMSIZ hesaplanır.
--    Aynı sorguyu iki kez çalıştırıp birbiriyle karşılaştırmak hiçbir şey
--    kanıtlamaz; kod bozuk olsa bile iki taraf aynı çıkar. Bu dosyada bir
--    test tam olarak bu hataya düşmüştü: TC-09.6a koşulu
--    "aktif_mi AND aktif_mi IS NOT TRUE" idi — mantık çelişkisi olduğu için
--    veriden bağımsız her zaman 0 dönüyordu, yani filtre tamamen kaldırılsa
--    bile test geçerdi. PR #17 incelemesinde yakalandı ve yeniden yazıldı
--    (E bölümüne bakınız). Testin geçmesi yetmez, doğru şeyi sınaması gerekir.
--
-- 2. Sabit kimlik numarası yazılmaz.
--    Testler kayıtları "ogrenci_no = 900001" gibi iş anahtarlarıyla bulur,
--    "ogrenci_id = 1" gibi iç kimliklerle değil. Baştaki `kimlik` görünümü
--    bu çevirmeyi tek yerde yapar. Böylece örnek veri değişse de testler
--    çalışmaya devam eder.
-- ---------------------------------------------------------------------
-- =====================================================================

\set ON_ERROR_STOP on
SET client_min_messages = warning;

\echo ''
\echo '=== ORTAM ==='
SELECT current_setting('server_version') AS surum,
       datcollate, datctype, datlocprovider
FROM pg_database WHERE datname = current_database();

BEGIN;

\ir 00-yardimcilar.sql

CREATE TEMP VIEW kimlik AS
SELECT (SELECT sektor_id    FROM sektor    WHERE ad = 'Finans')             AS sektor_finans,
       (SELECT sektor_id    FROM sektor    WHERE ad = 'Sağlık')             AS sektor_saglik,
       (SELECT kategori_id  FROM kategori  WHERE ad = 'Backend')            AS kategori_backend,
       (SELECT yetkinlik_id FROM yetkinlik WHERE ad = 'Java')               AS y_java,
       (SELECT yetkinlik_id FROM yetkinlik WHERE ad = 'SQL')                AS y_sql,
       (SELECT yetkinlik_id FROM yetkinlik WHERE ad = 'Python')             AS y_python,
       (SELECT firma_id     FROM firma     WHERE ad = 'Örnek Yazılım A.Ş.') AS firma_ornek,
       (SELECT ogrenci_id   FROM ogrenci   WHERE ogrenci_no = '900001')     AS o_zeynep,
       (SELECT ogrenci_id   FROM ogrenci   WHERE ogrenci_no = '900003')     AS o_deniz,
       (SELECT min(staj_id) FROM staj      WHERE baslik = 'Backend Stajyeri') AS staj_backend;

-- =====================================================================
-- A · FİRMA CRUD  (FR-05)
-- =====================================================================
INSERT INTO firma (ad, sehir, web_sitesi, eposta)
VALUES ('CRUD Test Yazılım A.Ş.', 'Trabzon', 'crudtest.example', 'ik@crudtest.example');

INSERT INTO firma_sektor (firma_id, sektor_id)
SELECT f.firma_id, k.sektor_finans
FROM firma f, kimlik k
WHERE f.ad = 'CRUD Test Yazılım A.Ş.';

SELECT pg_temp.esit('TC-05.1g', 'A · Firma CRUD',
    'Oluşturulan firma listede görünür (AC-05.1)',
    'Trabzon',
    (SELECT sehir FROM firma WHERE ad = 'CRUD Test Yazılım A.Ş.'));

SELECT pg_temp.esit('TC-05.1h', 'A · Firma CRUD',
    'Firma sektör adıyla birlikte okunabilir (JOIN)',
    'Finans',
    (SELECT string_agg(s.ad, ', ' ORDER BY s.ad)
       FROM firma f
       JOIN firma_sektor fs USING (firma_id)
       JOIN sektor s        USING (sektor_id)
      WHERE f.ad = 'CRUD Test Yazılım A.Ş.'));

UPDATE firma SET sehir = 'Rize' WHERE ad = 'CRUD Test Yazılım A.Ş.';
SELECT pg_temp.esit('TC-05.1i', 'A · Firma CRUD',
    'Firma güncellenir',
    'Rize',
    (SELECT sehir FROM firma WHERE ad = 'CRUD Test Yazılım A.Ş.'));

DELETE FROM firma WHERE ad = 'CRUD Test Yazılım A.Ş.';
SELECT pg_temp.esit('TC-05.1j', 'A · Firma CRUD',
    'Bağlı stajı olmayan firma silinir ve listeden kalkar',
    '0',
    (SELECT count(*)::text FROM firma WHERE ad = 'CRUD Test Yazılım A.Ş.'));

-- AC-05.3: Silme engellendiğinde kullanıcıya gösterilecek sayı.
-- API bu sayıyı 409 yanıtında "Bu firmaya bağlı N staj var" olarak döndürür.
SELECT pg_temp.esit('TC-05.3b', 'A · Firma CRUD',
    'Bağlı staj sayısı mesaj için sayılabiliyor (AC-05.3)',
    'evet',
    (SELECT CASE WHEN count(*) > 0 THEN 'evet' ELSE 'hayir' END
       FROM staj WHERE firma_id = (SELECT firma_ornek FROM kimlik)));

-- AC-05.4: Bir firma birden fazla sektörde faaliyet gösterebilir. Firmaya
-- sektör eklemek, firmanın mevcut stajlarının sektörünü DEĞİŞTİRMEZ: Stajın
-- sektörü stajda tutulur (firma ↔ sektor çoktan çoğa, docs/05 5. bölüm).
INSERT INTO firma_sektor (firma_id, sektor_id)
SELECT firma_ornek, sektor_saglik FROM kimlik;

SELECT pg_temp.esit('TC-05.4', 'A · Firma CRUD',
    'Firma birden fazla sektöre bağlanabilir, her birinde listelenir (AC-05.4)',
    'E-ticaret, Finans, Sağlık',
    (SELECT string_agg(sek.ad, ', ' ORDER BY sek.ad)
       FROM firma_sektor fs
       JOIN sektor sek ON sek.sektor_id = fs.sektor_id
      WHERE fs.firma_id = (SELECT firma_ornek FROM kimlik)));

SELECT pg_temp.esit('TC-05.4b', 'A · Firma CRUD',
    'Firmaya sektör eklemek mevcut stajın sektörünü değiştirmez (AC-05.4)',
    'Finans',
    (SELECT sek.ad
       FROM staj s
       JOIN sektor sek ON sek.sektor_id = s.sektor_id
      WHERE s.staj_id = (SELECT staj_backend FROM kimlik)));

-- Sonraki testler örnek verideki sektörleri beklediği için geri alınır.
DELETE FROM firma_sektor
 WHERE firma_id  = (SELECT firma_ornek FROM kimlik)
   AND sektor_id = (SELECT sektor_saglik FROM kimlik);

-- =====================================================================
-- B · STAJ CRUD  (FR-06)
-- =====================================================================
INSERT INTO staj (firma_id, sektor_id, baslik, aciklama, sehir, calisma_sekli, kontenjan,
                  baslangic_tarihi, bitis_tarihi, son_basvuru_tarihi)
SELECT firma_ornek, sektor_finans, 'CRUD Test Stajyeri', 'Sentetik test ilanı', 'Trabzon',
       'Hibrit', 3, DATE '2027-07-01', DATE '2027-08-15', DATE '2027-05-31'
FROM kimlik;

SELECT pg_temp.esit('TC-06.1b', 'B · Staj CRUD',
    'Oluşturulan staj firma adıyla birlikte listelenir (AC-06.1)',
    'Örnek Yazılım A.Ş.',
    (SELECT f.ad FROM staj s JOIN firma f USING (firma_id)
      WHERE s.baslik = 'CRUD Test Stajyeri'));

SELECT pg_temp.esit('TC-06.1c', 'B · Staj CRUD',
    'Kontenjan varsayılanı yerine girilen değer saklanır',
    '3',
    (SELECT kontenjan::text FROM staj WHERE baslik = 'CRUD Test Stajyeri'));

SELECT pg_temp.esit('TC-06.1d', 'B · Staj CRUD',
    'aktif_mi varsayılanı "doğru" olur (AC-09.6 için gerekli)',
    'true',
    (SELECT aktif_mi::text FROM staj WHERE baslik = 'CRUD Test Stajyeri'));

UPDATE staj SET kontenjan = 5, aktif_mi = false WHERE baslik = 'CRUD Test Stajyeri';
SELECT pg_temp.esit('TC-06.1e', 'B · Staj CRUD',
    'Staj güncellenir',
    '5/false',
    (SELECT kontenjan || '/' || aktif_mi FROM staj WHERE baslik = 'CRUD Test Stajyeri'));

-- FR-07: Stajın beklenen yetkinliği eklenir, güncellenir, silinir.
INSERT INTO staj_yetkinlik (staj_id, yetkinlik_id, min_duzey, zorunlu_mu)
SELECT (SELECT staj_id FROM staj WHERE baslik = 'CRUD Test Stajyeri'), y_java, 3, true
FROM kimlik;

SELECT pg_temp.esit('TC-07.1', 'B · Staj CRUD',
    'Beklenen yetkinlik minimum düzey ve zorunluluk bilgisiyle listelenir (AC-07.1)',
    'Java/3/true',
    (SELECT y.ad || '/' || sy.min_duzey || '/' || sy.zorunlu_mu
       FROM staj_yetkinlik sy
       JOIN yetkinlik y USING (yetkinlik_id)
       JOIN staj s USING (staj_id)
      WHERE s.baslik = 'CRUD Test Stajyeri'));

UPDATE staj_yetkinlik SET min_duzey = 4, zorunlu_mu = false
 WHERE staj_id = (SELECT staj_id FROM staj WHERE baslik = 'CRUD Test Stajyeri');

SELECT pg_temp.esit('TC-07.4a', 'B · Staj CRUD',
    'Beklentinin düzeyi ve zorunluluğu güncellenir (AC-07.4)',
    '4/false',
    (SELECT sy.min_duzey || '/' || sy.zorunlu_mu
       FROM staj_yetkinlik sy JOIN staj s USING (staj_id)
      WHERE s.baslik = 'CRUD Test Stajyeri'));

SELECT pg_temp.esit('TC-07.4b', 'B · Staj CRUD',
    'Beklenti güncellenirken staj ve yetkinlik sözlüğü etkilenmez (AC-07.4)',
    'Java',
    (SELECT ad FROM yetkinlik WHERE yetkinlik_id = (SELECT y_java FROM kimlik)));

DELETE FROM staj WHERE baslik = 'CRUD Test Stajyeri';
SELECT pg_temp.esit('TC-06.1f', 'B · Staj CRUD',
    'Staj silinir ve listeden kalkar',
    '0',
    (SELECT count(*)::text FROM staj WHERE baslik = 'CRUD Test Stajyeri'));

-- =====================================================================
-- C · YETKİNLİK CRUD  (FR-03)
-- =====================================================================
INSERT INTO yetkinlik (kategori_id, ad, aciklama)
SELECT kategori_backend, 'CRUD Test Yetkinligi', 'Sentetik test kaydı' FROM kimlik;

SELECT pg_temp.esit('TC-03.1', 'C · Yetkinlik CRUD',
    'Her yetkinlik tam olarak bir kategoriye bağlı kaydedilir (AC-03.1)',
    'Backend',
    (SELECT k.ad FROM yetkinlik y JOIN kategori k USING (kategori_id)
      WHERE y.ad = 'CRUD Test Yetkinligi'));

UPDATE yetkinlik SET aciklama = 'Güncellendi' WHERE ad = 'CRUD Test Yetkinligi';
SELECT pg_temp.esit('TC-03.1b', 'C · Yetkinlik CRUD',
    'Yetkinlik güncellenir',
    'Güncellendi',
    (SELECT aciklama FROM yetkinlik WHERE ad = 'CRUD Test Yetkinligi'));

DELETE FROM yetkinlik WHERE ad = 'CRUD Test Yetkinligi';
SELECT pg_temp.esit('TC-03.1c', 'C · Yetkinlik CRUD',
    'Kullanılmayan yetkinlik silinir',
    '0',
    (SELECT count(*)::text FROM yetkinlik WHERE ad = 'CRUD Test Yetkinligi'));

-- =====================================================================
-- D · ÖĞRENCİ-STAJ KARŞILAŞTIRMASI  (FR-08)
--     Sorgu docs/04-iliskisel-sema.md 4. bölümdeki sorgunun aynısıdır.
-- =====================================================================
CREATE TEMP TABLE t_karsilastirma AS
SELECT y.ad            AS yetkinlik,
       sy.min_duzey,
       sy.zorunlu_mu,
       oy.duzey        AS ogrenci_duzeyi,
       CASE
         WHEN oy.duzey IS NULL        THEN 'Eksik'
         WHEN oy.duzey < sy.min_duzey THEN 'Düzeyi yetersiz'
         ELSE 'Karşılanan'
       END AS durum
FROM staj_yetkinlik sy
JOIN yetkinlik y               ON y.yetkinlik_id  = sy.yetkinlik_id
LEFT JOIN ogrenci_yetkinlik oy ON oy.yetkinlik_id = sy.yetkinlik_id
                              AND oy.ogrenci_id   = (SELECT o_zeynep FROM kimlik)
WHERE sy.staj_id = (SELECT staj_backend FROM kimlik);

SELECT pg_temp.esit('TC-08.1a', 'D · FR-08',
    'Java 4 >= min 3 ise "Karşılanan" (AC-08.1)',
    'Karşılanan', (SELECT durum FROM t_karsilastirma WHERE yetkinlik = 'Java'));

SELECT pg_temp.esit('TC-08.1b', 'D · FR-08',
    'SQL 2 < min 3 ise "Düzeyi yetersiz" (AC-08.1)',
    'Düzeyi yetersiz', (SELECT durum FROM t_karsilastirma WHERE yetkinlik = 'SQL'));

SELECT pg_temp.esit('TC-08.1c', 'D · FR-08',
    'Öğrencide hiç olmayan Git "Eksik" (AC-08.1)',
    'Eksik', (SELECT durum FROM t_karsilastirma WHERE yetkinlik = 'Git'));

SELECT pg_temp.esit('TC-08.3', 'D · FR-08',
    'Uyum oranı = karşılanan / beklenen x 100 = %33 (AC-08.3)',
    '33',
    (SELECT round(100.0 * count(*) FILTER (WHERE durum = 'Karşılanan') / count(*))::text
       FROM t_karsilastirma));

SELECT pg_temp.esit('TC-08.4', 'D · FR-08',
    'Zorunlu yetkinlik karşılanmıyorsa uyarı verilir (AC-08.4)',
    'uyari var',
    (SELECT CASE WHEN bool_or(zorunlu_mu AND durum <> 'Karşılanan')
                 THEN 'uyari var' ELSE 'uyari yok' END
       FROM t_karsilastirma));

-- AC-08.2: Birden çok eksik yetkinlik ayrı satırlarda listelenir.
-- 900003 Deniz'in hiç yetkinliği yok; stajın beklediği her yetkinlik eksiktir.
CREATE TEMP TABLE t_karsilastirma_bos AS
SELECT y.ad AS yetkinlik,
       CASE WHEN oy.duzey IS NULL THEN 'Eksik' ELSE 'Diger' END AS durum
FROM staj_yetkinlik sy
JOIN yetkinlik y               ON y.yetkinlik_id  = sy.yetkinlik_id
LEFT JOIN ogrenci_yetkinlik oy ON oy.yetkinlik_id = sy.yetkinlik_id
                              AND oy.ogrenci_id   = (SELECT o_deniz FROM kimlik)
WHERE sy.staj_id = (SELECT staj_backend FROM kimlik);

SELECT pg_temp.esit('TC-08.2', 'D · FR-08',
    'Eksik yetkinliklerin her biri ayrı satırda listelenir (AC-08.2)',
    '3 satir / 3 eksik',
    (SELECT count(*) || ' satir / ' || count(*) FILTER (WHERE durum = 'Eksik') || ' eksik'
       FROM t_karsilastirma_bos));

-- AC-08.3 uç durumu: Stajın hiç beklenen yetkinliği yoksa uyum oranı
-- hesaplanmaz; sıfıra bölme hatası verilmez, NULL döner.
--
-- Örnek veride beklenen yetkinliği olmayan staj YOKTUR (her stajın en az
-- bir beklentisi vardır). Bu yüzden test kendi kaydını üretir. Betik sonunda
-- ROLLBACK edildiği için örnek veri bozulmaz.
INSERT INTO staj (firma_id, sektor_id, baslik, calisma_sekli)
SELECT firma_ornek, sektor_finans, 'Beklentisiz Test Stajyeri', 'Uzaktan' FROM kimlik;

SELECT pg_temp.esit('TC-08.3b', 'D · FR-08',
    'Beklenen yetkinliği olmayan stajda oran hesaplanmaz, hata verilmez (AC-08.3)',
    'beklenen=0, oran=NULL',
    (SELECT 'beklenen=' || count(*) || ', oran=' ||
            coalesce(round(100.0 * count(*) FILTER (WHERE oy.duzey >= sy.min_duzey)
                           / NULLIF(count(*), 0))::text, 'NULL')
       FROM staj_yetkinlik sy
       LEFT JOIN ogrenci_yetkinlik oy
              ON oy.yetkinlik_id = sy.yetkinlik_id
             AND oy.ogrenci_id   = (SELECT o_zeynep FROM kimlik)
      WHERE sy.staj_id = (SELECT staj_id FROM staj
                           WHERE baslik = 'Beklentisiz Test Stajyeri')));

-- AC-08.5 · Öğrenci–sektör karşılaştırması.
-- Sektörün beklentisi, o sektördeki yayındaki ilanların bu yetkinlik için
-- istediği EN DÜŞÜK minimum düzeydir (FR-12 ile aynı tanım).
-- Beklenen sayılar docs/09-sorgular.md 5. bölümdeki örnekten alınmıştır.
CREATE TEMP TABLE t_sektor_karsilastirma AS
WITH beklenti AS (
    SELECT sy.yetkinlik_id,
           count(*)          AS talep_eden_staj,
           min(sy.min_duzey) AS en_dusuk_min
    FROM staj_yetkinlik sy
    JOIN staj  s ON s.staj_id  = sy.staj_id AND s.aktif_mi
    JOIN firma f ON f.firma_id = s.firma_id
    WHERE s.sektor_id = (SELECT sektor_finans FROM kimlik)
    GROUP BY sy.yetkinlik_id
)
SELECT y.ad AS yetkinlik,
       b.talep_eden_staj,
       b.en_dusuk_min,
       oy.duzey AS ogrenci_duzeyi,
       CASE
         WHEN oy.duzey IS NULL          THEN 'Eksik'
         WHEN oy.duzey < b.en_dusuk_min THEN 'Düzeyi yetersiz'
         ELSE 'Karşılanan'
       END AS durum
FROM beklenti b
JOIN yetkinlik y ON y.yetkinlik_id = b.yetkinlik_id
LEFT JOIN ogrenci_yetkinlik oy
       ON oy.yetkinlik_id = b.yetkinlik_id
      AND oy.ogrenci_id   = (SELECT ogrenci_id FROM ogrenci WHERE ogrenci_no = '900136');

SELECT pg_temp.esit('TC-08.5a', 'D · FR-08',
    '900136 x Finans: 24 yetkinlik, 8 karşılanan, 2 yetersiz, 14 eksik (AC-08.5)',
    '24/8/2/14',
    (SELECT count(*) || '/' ||
            count(*) FILTER (WHERE durum = 'Karşılanan')      || '/' ||
            count(*) FILTER (WHERE durum = 'Düzeyi yetersiz') || '/' ||
            count(*) FILTER (WHERE durum = 'Eksik')
       FROM t_sektor_karsilastirma));

SELECT pg_temp.esit('TC-08.5b', 'D · FR-08',
    'Üç durumun toplamı yetkinlik sayısına eşittir, satır kaybolmaz (AC-08.5)',
    'esit',
    (SELECT CASE WHEN count(*) = count(*) FILTER (WHERE durum IN
                      ('Karşılanan', 'Düzeyi yetersiz', 'Eksik'))
                 THEN 'esit' ELSE 'kayip satir var' END
       FROM t_sektor_karsilastirma));

SELECT pg_temp.esit('TC-08.5c', 'D · FR-08',
    'Her satırda yetkinliği isteyen staj sayısı gösterilir (AC-08.5)',
    '0',
    (SELECT count(*)::text FROM t_sektor_karsilastirma
      WHERE talep_eden_staj IS NULL OR talep_eden_staj < 1));

-- =====================================================================
-- E · STAJ FİLTRELEME  (FR-09)
-- =====================================================================
-- AC-09.1 · Sektöre göre
SELECT pg_temp.esit('TC-09.1', 'E · FR-09',
    'Sektör = Finans seçilince yalnızca Finans firmalarının stajları gelir (AC-09.1)',
    'hepsi Finans',
    (SELECT CASE WHEN count(*) > 0 AND count(*) FILTER (WHERE sek.ad <> 'Finans') = 0
                 THEN 'hepsi Finans' ELSE 'karisik: ' || count(*) END
       FROM staj s
       JOIN firma f    ON f.firma_id   = s.firma_id
       JOIN sektor sek ON sek.sektor_id = s.sektor_id
      WHERE sek.ad = 'Finans' AND s.aktif_mi));

-- AC-09.2 · Yetkinliğe göre
SELECT pg_temp.esit('TC-09.2', 'E · FR-09',
    'Yetkinlik = SQL seçilince yalnızca SQL bekleyen stajlar gelir (AC-09.2)',
    'hepsi SQL bekliyor',
    (SELECT CASE WHEN count(*) > 0 THEN 'hepsi SQL bekliyor' ELSE 'sonuc yok' END
       FROM staj s
      WHERE s.aktif_mi
        AND EXISTS (SELECT 1 FROM staj_yetkinlik sy
                     WHERE sy.staj_id = s.staj_id
                       AND sy.yetkinlik_id = (SELECT y_sql FROM kimlik))));

-- AC-09.3 · Birden fazla filtre VE ile birleşir
SELECT pg_temp.esit('TC-09.3', 'E · FR-09',
    'Çoklu filtre sonucu tek tek filtrelerin sonucundan büyük olamaz (AC-09.3)',
    'alt kume',
    (SELECT CASE WHEN coalesce(c.coklu, 0) <= coalesce(t.tekli, 0) THEN 'alt kume' ELSE 'hatali' END
       FROM (SELECT count(*) AS tekli FROM staj s
              JOIN firma f ON f.firma_id = s.firma_id
              JOIN sektor sek ON sek.sektor_id = s.sektor_id
             WHERE sek.ad = 'Finans' AND s.aktif_mi) t,
            (SELECT count(*) AS coklu FROM staj s
              JOIN firma f ON f.firma_id = s.firma_id
              JOIN sektor sek ON sek.sektor_id = s.sektor_id
             WHERE sek.ad = 'Finans' AND s.aktif_mi AND s.calisma_sekli = 'Uzaktan') c));

-- AC-09.4 · Sonuç yoksa boş küme döner (uygulama mesajı gösterir)
SELECT pg_temp.esit('TC-09.4', 'E · FR-09',
    'Hiçbir kaydın uymadığı filtre boş sonuç döndürür (AC-09.4)',
    '0',
    (SELECT count(*)::text FROM staj s
      JOIN firma f ON f.firma_id = s.firma_id
      JOIN sektor sek ON sek.sektor_id = s.sektor_id
     WHERE sek.ad = 'Finans' AND s.sehir = 'Olmayan Sehir'));

-- AC-09.5 · Yetkinlik + öğrencinin düzeyi
SELECT pg_temp.esit('TC-09.5', 'E · FR-09',
    'SQL ve düzey 3 seçilince min_duzey <= 3 olan stajlar gelir (AC-09.5)',
    'hepsi min<=3',
    (SELECT CASE WHEN count(*) > 0 AND count(*) FILTER (WHERE sy.min_duzey > 3) = 0
                 THEN 'hepsi min<=3' ELSE 'hatali' END
       FROM staj s
       JOIN staj_yetkinlik sy ON sy.staj_id = s.staj_id
      WHERE s.aktif_mi
        AND sy.yetkinlik_id = (SELECT y_sql FROM kimlik)
        AND sy.min_duzey <= 3));

-- AC-09.6 · Varsayılan yalnızca yayındaki ilanlar
--
-- DÜZELTME (PR #17 incelemesi, bulgu G-06): Bu testin önceki sürümü
--     WHERE aktif_mi AND aktif_mi IS NOT TRUE
-- koşulunu sayıyordu. Bu bir mantık çelişkisidir; veriden bağımsız olarak
-- her zaman 0 satır döner. Yani listeleme sorgusundaki aktiflik filtresi
-- tamamen kaldırılsa bile test GEÇERDİ, hiçbir şey sınamıyordu.
--
-- Yeni biçimde beklenen değer bağımsız hesaplanıyor (toplam − pasif),
-- gerçekleşen değer ise üretimdeki listeleme koşulundan (`aktif_mi = TRUE`)
-- geliyor. Filtre bozulursa iki taraf tutmaz.
SELECT pg_temp.esit('TC-09.6a', 'E · FR-09',
    'Varsayılan liste, pasif ilan sayısı kadar daralır (AC-09.6)',
    (SELECT (count(*) - count(*) FILTER (WHERE NOT aktif_mi))::text FROM staj),
    (SELECT count(*)::text FROM staj WHERE aktif_mi = TRUE));

SELECT pg_temp.esit('TC-09.6b', 'E · FR-09',
    'Örnek veride hem aktif hem pasif ilan vardır (AC-09.6 test edilebilir)',
    'ikisi de var',
    (SELECT CASE WHEN count(*) FILTER (WHERE aktif_mi) > 0
                  AND count(*) FILTER (WHERE NOT aktif_mi) > 0
                 THEN 'ikisi de var' ELSE 'eksik' END FROM staj));

-- =====================================================================
-- F · YETKİNLİĞE GÖRE ÖĞRENCİ FİLTRELEME  (FR-10)
-- =====================================================================
CREATE TEMP TABLE t_fr10 AS
SELECT o.ogrenci_no, o.ad, o.soyad, o.bolum, o.sinif, oy.duzey
FROM ogrenci o
JOIN ogrenci_yetkinlik oy ON oy.ogrenci_id = o.ogrenci_id
WHERE oy.yetkinlik_id = (SELECT y_python FROM kimlik)
  AND oy.duzey >= 3
ORDER BY oy.duzey DESC;

SELECT pg_temp.esit('TC-10.1', 'F · FR-10',
    'Python düzey >= 3 seçilince yalnızca 3-4-5 düzeyindekiler gelir (AC-10.1)',
    'hepsi >=3',
    (SELECT CASE WHEN count(*) > 0 AND count(*) FILTER (WHERE duzey < 3) = 0
                 THEN 'hepsi >=3' ELSE 'hatali' END FROM t_fr10));

SELECT pg_temp.esit('TC-10.2', 'F · FR-10',
    'Liste düzeye göre büyükten küçüğe sıralanır (AC-10.2)',
    'sirali',
    (SELECT CASE WHEN bool_and(duzey <= onceki) THEN 'sirali' ELSE 'sirasiz' END
       FROM (SELECT duzey, lag(duzey, 1, 5::smallint) OVER () AS onceki FROM t_fr10) q));

-- =====================================================================
-- G · RAPOR: EN ÇOK TALEP EDİLEN YETKİNLİKLER  (FR-11)
-- =====================================================================
CREATE TEMP TABLE t_fr11 AS
SELECT y.ad                                 AS yetkinlik,
       count(DISTINCT sy.staj_id)           AS talep_eden_staj,
       round(avg(sy.min_duzey), 2)          AS ortalama_min_duzey,
       (SELECT count(*) FROM ogrenci_yetkinlik oy
         WHERE oy.yetkinlik_id = y.yetkinlik_id) AS sahip_ogrenci
FROM staj_yetkinlik sy
JOIN staj s      ON s.staj_id      = sy.staj_id AND s.aktif_mi
JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
GROUP BY y.yetkinlik_id, y.ad
ORDER BY talep_eden_staj DESC, y.ad;

SELECT pg_temp.esit('TC-11.1', 'G · FR-11',
    'Rapor talep sayısı, ortalama düzey ve sahip öğrenci sayısını içerir (AC-11.1)',
    'eksiksiz',
    (SELECT CASE WHEN count(*) > 0
                  AND count(*) FILTER (WHERE talep_eden_staj IS NULL
                                          OR ortalama_min_duzey IS NULL
                                          OR sahip_ogrenci IS NULL) = 0
                 THEN 'eksiksiz' ELSE 'eksik sutun' END FROM t_fr11));

SELECT pg_temp.esit('TC-11.1b', 'G · FR-11',
    'Yalnızca yayındaki stajlar sayılır (FR-11)',
    'evet',
    (SELECT CASE WHEN (SELECT sum(talep_eden_staj) FROM t_fr11)
                    < (SELECT count(*) FROM staj_yetkinlik)
                 THEN 'evet' ELSE 'pasifler de sayilmis' END));

-- AC-11.2 · Sektöre göre daraltma
SELECT pg_temp.esit('TC-11.2', 'G · FR-11',
    'Sektöre daraltılan rapor, genel rapordan büyük olamaz (AC-11.2)',
    'alt kume',
    (SELECT CASE WHEN s.sektorlu <= g.genel THEN 'alt kume' ELSE 'hatali' END
       FROM (SELECT count(*) AS genel FROM t_fr11) g,
            (SELECT count(DISTINCT sy.yetkinlik_id) AS sektorlu
               FROM staj_yetkinlik sy
               JOIN staj s   ON s.staj_id   = sy.staj_id AND s.aktif_mi
               JOIN firma f  ON f.firma_id  = s.firma_id
              WHERE s.sektor_id = (SELECT sektor_finans FROM kimlik)) s));

-- AC-11.3 · Rapordaki sayı elle yazılan sorguyla birebir aynı olmalı.
SELECT pg_temp.esit('TC-11.3', 'G · FR-11',
    'Java talep sayısı, elle yazılan sayım sorgusuyla birebir aynı (AC-11.3)',
    (SELECT count(DISTINCT sy.staj_id)::text
       FROM staj_yetkinlik sy
       JOIN staj s ON s.staj_id = sy.staj_id
      WHERE sy.yetkinlik_id = (SELECT y_java FROM kimlik) AND s.aktif_mi),
    (SELECT talep_eden_staj::text FROM t_fr11 WHERE yetkinlik = 'Java'));

-- =====================================================================
-- H · RAPOR: SEKTÖRE GÖRE YETKİNLİK BOŞLUĞU  (FR-12)
--     "Eksik" tanımı: Öğrenci yetkinliğe hiç sahip değilse VEYA düzeyi, o
--     sektördeki ilanların istediği EN DÜŞÜK minimum düzeyin altındaysa
--     (docs/02-gereksinimler.md, 5. bölüm, 4. karar).
-- =====================================================================
CREATE TEMP TABLE t_fr12 AS
WITH beklenti AS (
    SELECT sy.yetkinlik_id, min(sy.min_duzey) AS en_dusuk_min
    FROM staj_yetkinlik sy
    JOIN staj s  ON s.staj_id  = sy.staj_id AND s.aktif_mi
    JOIN firma f ON f.firma_id = s.firma_id
    WHERE s.sektor_id = (SELECT sektor_finans FROM kimlik)
    GROUP BY sy.yetkinlik_id
),
toplam AS (SELECT count(*) AS adet FROM ogrenci)
SELECT y.ad                                          AS yetkinlik,
       b.en_dusuk_min,
       t.adet                                        AS toplam_ogrenci,
       t.adet - count(oy.ogrenci_id)                 AS eksik_ogrenci,
       round(100.0 * (t.adet - count(oy.ogrenci_id)) / t.adet, 1) AS eksik_orani
FROM beklenti b
JOIN yetkinlik y ON y.yetkinlik_id = b.yetkinlik_id
CROSS JOIN toplam t
LEFT JOIN ogrenci_yetkinlik oy ON oy.yetkinlik_id = b.yetkinlik_id
                              AND oy.duzey >= b.en_dusuk_min
GROUP BY y.ad, b.en_dusuk_min, t.adet
ORDER BY eksik_orani DESC;

SELECT pg_temp.esit('TC-12.1', 'H · FR-12',
    'Rapor toplam, eksik ve oran sütunlarını içerir (AC-12.1)',
    'eksiksiz',
    (SELECT CASE WHEN count(*) > 0
                  AND count(*) FILTER (WHERE toplam_ogrenci IS NULL
                                          OR eksik_ogrenci IS NULL
                                          OR eksik_orani IS NULL) = 0
                 THEN 'eksiksiz' ELSE 'eksik sutun' END FROM t_fr12));

SELECT pg_temp.esit('TC-12.1b', 'H · FR-12',
    'Eksik oranı 0-100 aralığındadır (AC-12.1)',
    '0',
    (SELECT count(*)::text FROM t_fr12 WHERE eksik_orani < 0 OR eksik_orani > 100));

SELECT pg_temp.esit('TC-12.2', 'H · FR-12',
    'Satırlar eksik oranına göre büyükten küçüğe sıralanır (AC-12.2)',
    'sirali',
    (SELECT CASE WHEN bool_and(eksik_orani <= onceki) THEN 'sirali' ELSE 'sirasiz' END
       FROM (SELECT eksik_orani, lag(eksik_orani, 1, 100::numeric) OVER () AS onceki
               FROM t_fr12) q));

-- AC-08.5 ile FR-12 aynı "eksik" tanımını kullanmalıdır
-- (02-gereksinimler.md, 5. bölüm, 4. karar). İki sorgu aynı eşiği üretmezse
-- öğrencinin gördüğü karşılaştırma ile koordinatörün raporu çelişir.
-- Bu test D bölümündeki t_sektor_karsilastirma ile buradaki t_fr12'yi
-- yetkinlik bazında eşleştirip eşikleri karşılaştırır.
SELECT pg_temp.esit('TC-08.5d', 'H · FR-12',
    'Sektör karşılaştırmasındaki eşik, FR-12 raporundaki eşikle aynıdır',
    '0 fark / 24 eslesme',
    (SELECT count(*) FILTER (WHERE f.en_dusuk_min IS DISTINCT FROM sk.en_dusuk_min)
            || ' fark / ' || count(*) || ' eslesme'
       FROM t_sektor_karsilastirma sk
       JOIN t_fr12 f ON f.yetkinlik = sk.yetkinlik));

SELECT pg_temp.esit('TC-12.3', 'H · FR-12',
    'Bir satır seçilince o yetkinlikte eksik öğrenciler listelenebilir (AC-12.3)',
    'listelenebilir',
    -- Java'da en az 3 düzeyine sahip olmayan öğrenciler. Sayı, FR-12
    -- raporundaki "eksik_ogrenci" değeriyle aynı mantıkla hesaplanır.
    (SELECT CASE WHEN count(*) > 0 THEN 'listelenebilir'
                 ELSE 'eksik ogrenci yok' END
       FROM ogrenci o
      WHERE NOT EXISTS (
            SELECT 1 FROM ogrenci_yetkinlik oy
             WHERE oy.ogrenci_id = o.ogrenci_id
               AND oy.yetkinlik_id = (SELECT y_java FROM kimlik)
               AND oy.duzey >= 3)));

-- =====================================================================
-- I · ÖĞRENCİ PROFİL ÖZETİ  (FR-13)
-- =====================================================================
SELECT pg_temp.esit('TC-13.1', 'I · FR-13',
    'Özet her kategori için adet ve ortalama düzey verir (AC-13.1)',
    'Backend:1/4.00 Veri Tabanı:1/2.00',
    -- Kategori bazında gruplama ayrı bir alt sorguda yapılır; string_agg
    -- içinde count()/avg() çağrılamaz (iç içe toplama fonksiyonu).
    (SELECT string_agg(q.ozet, ' ' ORDER BY q.kategori)
       FROM (SELECT k.ad AS kategori,
                    k.ad || ':' || count(*) || '/' || to_char(avg(oy.duzey), 'FM0.00') AS ozet
               FROM ogrenci_yetkinlik oy
               JOIN yetkinlik y ON y.yetkinlik_id = oy.yetkinlik_id
               JOIN kategori k  ON k.kategori_id  = y.kategori_id
              WHERE oy.ogrenci_id = (SELECT o_zeynep FROM kimlik)
              GROUP BY k.ad) q));

SELECT pg_temp.esit('TC-13.2', 'I · FR-13',
    'Hiç yetkinliği olmayan öğrencide özet boştur (AC-13.2 mesajı gösterilir)',
    '0',
    (SELECT count(*)::text FROM ogrenci_yetkinlik
      WHERE ogrenci_id = (SELECT o_deniz FROM kimlik)));

-- =====================================================================
-- J · SÜRE ÖLÇÜMÜ  (NFR-03: rapor ve filtreler 2 saniyeden kısa sürmeli)
--     Ölçüm, NFR-03'ün istediği veri hacminde yapılır.
-- =====================================================================
DO $$
DECLARE
    t0 timestamptz; t1 timestamptz; v_ms numeric; v_adet bigint;
BEGIN
    -- FR-11 raporu
    t0 := clock_timestamp();
    PERFORM count(*) FROM (
        SELECT y.yetkinlik_id, count(DISTINCT sy.staj_id)
        FROM staj_yetkinlik sy
        JOIN staj s      ON s.staj_id      = sy.staj_id AND s.aktif_mi
        JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
        GROUP BY y.yetkinlik_id) q;
    t1 := clock_timestamp();
    PERFORM pg_temp.sure_kaydet('TC-N03.1', 'J · NFR-03',
        'FR-11 raporu 2 saniyenin altında döner',
        round(extract(epoch FROM (t1 - t0)) * 1000, 1), 2000);

    -- FR-12 raporu. Önceden hesaplanmış t_fr12 geçici tablosu DEĞİL, sorgunun
    -- kendisi ölçülür; aksi hâlde ölçüm yalnızca tablo okumayı gösterirdi.
    t0 := clock_timestamp();
    PERFORM count(*) FROM (
        WITH beklenti AS (
            SELECT sy.yetkinlik_id, min(sy.min_duzey) AS en_dusuk_min
            FROM staj_yetkinlik sy
            JOIN staj s  ON s.staj_id  = sy.staj_id AND s.aktif_mi
            JOIN firma f ON f.firma_id = s.firma_id
            WHERE s.sektor_id = (SELECT sektor_finans FROM kimlik)
            GROUP BY sy.yetkinlik_id
        ),
        toplam AS (SELECT count(*) AS adet FROM ogrenci)
        SELECT y.ad, t.adet - count(oy.ogrenci_id) AS eksik
        FROM beklenti b
        JOIN yetkinlik y ON y.yetkinlik_id = b.yetkinlik_id
        CROSS JOIN toplam t
        LEFT JOIN ogrenci_yetkinlik oy ON oy.yetkinlik_id = b.yetkinlik_id
                                      AND oy.duzey >= b.en_dusuk_min
        GROUP BY y.ad, t.adet) q;
    t1 := clock_timestamp();
    PERFORM pg_temp.sure_kaydet('TC-N03.2', 'J · NFR-03',
        'FR-12 raporu 2 saniyenin altında döner',
        round(extract(epoch FROM (t1 - t0)) * 1000, 1), 2000);

    -- FR-09 filtresi
    t0 := clock_timestamp();
    PERFORM count(*) FROM staj s
      JOIN firma f    ON f.firma_id   = s.firma_id
      JOIN sektor sek ON sek.sektor_id = s.sektor_id
      JOIN staj_yetkinlik sy ON sy.staj_id = s.staj_id
     WHERE s.aktif_mi AND sek.ad = 'Finans' AND sy.min_duzey <= 3;
    t1 := clock_timestamp();
    PERFORM pg_temp.sure_kaydet('TC-N03.3', 'J · NFR-03',
        'FR-09 çoklu filtresi 2 saniyenin altında döner',
        round(extract(epoch FROM (t1 - t0)) * 1000, 1), 2000);

    -- FR-10 filtresi
    t0 := clock_timestamp();
    PERFORM count(*) FROM ogrenci o
      JOIN ogrenci_yetkinlik oy ON oy.ogrenci_id = o.ogrenci_id
     WHERE oy.yetkinlik_id = (SELECT y_python FROM kimlik) AND oy.duzey >= 3;
    t1 := clock_timestamp();
    PERFORM pg_temp.sure_kaydet('TC-N03.4', 'J · NFR-03',
        'FR-10 öğrenci filtresi 2 saniyenin altında döner',
        round(extract(epoch FROM (t1 - t0)) * 1000, 1), 2000);

    -- Veri hacmi NFR-03 ölçüm şartını sağlıyor mu
    SELECT count(*) INTO v_adet FROM ogrenci_yetkinlik;
    PERFORM pg_temp.esit('TC-N03.5', 'J · NFR-03',
        'Ölçüm en az 1.000 öğrenci-yetkinlik kaydıyla yapıldı',
        'evet', CASE WHEN v_adet >= 1000 THEN 'evet' ELSE 'hayir (' || v_adet || ')' END);
END;
$$;

-- =====================================================================
-- Sonuçlar
-- =====================================================================
\echo ''
\echo '=== FR-08 KARSILASTIRMA CIKTISI (900001 Zeynep x Backend Stajyeri) ==='
SELECT yetkinlik, min_duzey, zorunlu_mu, ogrenci_duzeyi, durum
FROM t_karsilastirma ORDER BY yetkinlik;

\echo ''
\echo '=== FR-11 RAPORU · EN COK TALEP EDILEN 10 YETKINLIK ==='
SELECT yetkinlik, talep_eden_staj, ortalama_min_duzey, sahip_ogrenci
FROM t_fr11 ORDER BY talep_eden_staj DESC, yetkinlik LIMIT 10;

\echo ''
\echo '=== FR-12 RAPORU · FINANS SEKTORU YETKINLIK BOSLUGU (ilk 10) ==='
SELECT yetkinlik, en_dusuk_min, toplam_ogrenci, eksik_ogrenci, eksik_orani
FROM t_fr12 ORDER BY eksik_orani DESC LIMIT 10;

\echo ''
\echo '=== CRUD VE KABUL TESTLERI · AYRINTI ==='
SELECT no, grup, aciklama, beklenen, gerceklesen, sonuc
FROM test_sonuc ORDER BY sira;

\echo ''
\echo '=== OZET ==='
SELECT sonuc, count(*) AS adet FROM test_sonuc GROUP BY sonuc ORDER BY sonuc;

\echo ''
\echo '=== BASARISIZ OLANLAR (bos ise tum testler gecti) ==='
SELECT no, aciklama, beklenen, gerceklesen
FROM test_sonuc WHERE sonuc <> 'GECTI' ORDER BY sira;

ROLLBACK;

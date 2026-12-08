-- =====================================================================
-- Staj ve Sektör Yetkinlik Haritası · Çoklu tablo sorguları
-- P2-11 (Issue #12) ve P2-12 (Issue #13) · Muhammet Cihan Bayram
--
-- Her sorgu bir gereksinime bağlıdır (docs/02-gereksinimler.md).
-- Açıklamalar ve örnek çıktılar: docs/09-sorgular.md
--
-- Kullanım:
--   * Backend: backend/sorgular.ts bu dosyayı açılışta okur, her
--     "PREPARE ad(...) AS" satırının altındaki SELECT'i sorgu adıyla saklar
--     ve node-pg'ye olduğu gibi verir. Kullanıcı girdileri SQL metnine
--     eklenmez, yalnızca $1, $2 ... parametreleriyle gönderilir (NFR-05, P2-14).
--     Ör.: db.query(sorgu, [sektorId ?? null, firmaId ?? null, ...])
--   * psql: Şema ve örnek veri yüklendikten sonra çalıştırılır. Dosyanın
--     sonundaki EXECUTE satırları örnek veriyle sonuç üretir.
--       psql -v ON_ERROR_STOP=1 -d <veritabani> -f database/sorgular.sql
--     Canlı demoda tek tek EXECUTE çalıştırılacaksa psql etkileşimli açılır
--     ve dosya o oturumda \i ile yüklenir. PREPARE oturuma bağlıdır, oturum
--     kapanınca hazırlanan sorgular silinir.
--
-- DÜZENLERKEN DİKKAT (backend bu dosyayı ayrıştırıyor):
--   * "PREPARE ad(türler) AS" tek satırda kalmalı, sorgu bir alt satırdan
--     başlamalı ve satır sonundaki noktalı virgülle bitmelidir.
--   * Sorgu gövdesinin içinde noktalı virgülle biten bir satır olmamalı
--     (yorum satırı dahil). Ayrıştırıcı sorguyu ilk satır sonu noktalı
--     virgülde keser.
--   * Sorgu adları API uçlarında kullanılıyor (staj_filtrele,
--     staj_karsilastir, staj_uyum_ozeti, sektor_karsilastir,
--     rapor_en_cok_talep, rapor_sektor_boslugu). Ad değişirse ilgili uç
--     ilk istekte hata verir.
--
-- NEDEN PREPARE VE TEK DOSYA?
--   * Aynı sorgu metni hem psql'de (demo, elle doğrulama) hem backend'de
--     çalışır. Ekrandaki sonuçla terminaldeki sonuç aynı koddan gelir.
--   * PREPARE, parametre türlerini baştan sabitler. Değer, sorgu metninden
--     ayrı gönderildiği için SQL enjeksiyonu yapılamaz.
--   * Bir sorguyu düzeltmek için tek bir yeri değiştirmek yeter.
--
-- İsteğe bağlı filtre kalıbı:  ($1::int IS NULL OR f.sektor_id = $1)
--   Parametre NULL gönderilirse o filtre uygulanmaz. Böylece tek sorgu,
--   filtrelerin her birleşimini karşılar (AC-09.3: seçilen filtreler VE
--   ile birleşir). $n::tür dönüşümü, node-pg'nin parametre türünü
--   çıkarabilmesi için gereklidir.
-- =====================================================================

-- Dosya aynı oturumda yeniden çalıştırılabilsin diye önceki tanımlar silinir.
DEALLOCATE ALL;

-- ---------------------------------------------------------------------
-- S-01 · Staj filtreleme (FR-09, AC-09.1–AC-09.6)
--   JOIN: staj → firma → sektor
--   $1 sektor_id   $2 firma_id   $3 sehir   $4 calisma_sekli
--   $5 kategori_id $6 yetkinlik_id  $7 düzeyim  $8 pasifleri_goster
--
--   Yetkinlik ve kategori filtresi JOIN yerine EXISTS ile yazıldı: Bir staj
--   aynı kategoriden birkaç yetkinlik bekleyebilir. JOIN kullanılsaydı o
--   staj sonuçta birden çok kez görünürdü.
--   $7 (düzeyim) yalnızca yetkinlikle birlikte anlamlıdır (AC-09.5).
--   Yetkinlik seçilmeden gönderilirse yok sayılır.
--
--   coalesce($8, false): Parametre hiç gönderilmezse varsayılan "yalnızca
--   yayındaki ilanlar" olur (AC-09.6). Pasif ilanlar ancak açıkça
--   istenirse listelenir.
--   ORDER BY son_basvuru_tarihi NULLS LAST: Başvurusu en yakında kapanan
--   ilan en üstte, tarihi belirtilmemiş ilanlar en sonda görünür.
--   Sektör stajda değil firmada tutulduğu için (3NF) sektör filtresi
--   firma üzerinden yapılır: staj → firma → sektor.
-- ---------------------------------------------------------------------
PREPARE staj_filtrele(int, int, text, text, int, int, smallint, boolean) AS
SELECT s.staj_id,
       s.baslik,
       f.ad                  AS firma,
       sek.ad                AS sektor,
       s.sehir,
       s.calisma_sekli,
       s.kontenjan,
       s.son_basvuru_tarihi,
       s.aktif_mi
FROM staj s
JOIN firma  f   ON f.firma_id    = s.firma_id
JOIN sektor sek ON sek.sektor_id = f.sektor_id
WHERE (coalesce($8::boolean, false) OR s.aktif_mi)                 -- AC-09.6
  AND ($1::int  IS NULL OR f.sektor_id     = $1)                   -- AC-09.1
  AND ($2::int  IS NULL OR s.firma_id      = $2)
  AND ($3::text IS NULL OR s.sehir         = $3)
  AND ($4::text IS NULL OR s.calisma_sekli = $4)
  AND ($5::int  IS NULL OR EXISTS (                                -- alan
        SELECT 1
        FROM staj_yetkinlik sy
        JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
        WHERE sy.staj_id = s.staj_id
          AND y.kategori_id = $5))
  AND ($6::int  IS NULL OR EXISTS (                                -- AC-09.2
        SELECT 1
        FROM staj_yetkinlik sy
        WHERE sy.staj_id = s.staj_id
          AND sy.yetkinlik_id = $6
          AND ($7::smallint IS NULL OR sy.min_duzey <= $7)))       -- AC-09.5
ORDER BY s.son_basvuru_tarihi NULLS LAST, s.staj_id;

-- ---------------------------------------------------------------------
-- S-02 · Öğrenci–staj karşılaştırması, satır satır (FR-08, AC-08.1–08.2)
--   JOIN: staj_yetkinlik → yetkinlik → kategori, LEFT JOIN ogrenci_yetkinlik
--   $1 ogrenci_no   $2 staj_id
--
--   LEFT JOIN: Öğrencide olmayan yetkinlik de satır olarak gelir
--   (oy.duzey NULL → "Eksik"). Öğrenci koşulu WHERE'e değil ON'a yazılır.
--   WHERE'e yazılsaydı NULL satırlar elenir, eksik yetkinlikler kaybolurdu.
--   Öğrenci no bulunamazsa her satır "Eksik" görünür. Bu yüzden backend
--   önce öğrencinin varlığını denetleyip 404 döndürmelidir.
--
--   CASE'te sıra önemlidir: Önce "oy.duzey IS NULL" denetlenir. NULL ile
--   yapılan karşılaştırma (NULL < 3) doğru da yanlış da değil, bilinmeyen
--   sonuç verir. NULL denetimi sona bırakılsaydı eksik yetkinlik ELSE'e
--   düşer ve "Karşılanan" görünürdü.
--   Öğrenci, numarasıyla alt sorgudan bulunur. Kullanıcı okul numarasını
--   bilir, iç kimliği (ogrenci_id) bilmez.
--   Sıralama: Önce zorunlu yetkinlikler, sonra ada göre.
-- ---------------------------------------------------------------------
PREPARE staj_karsilastir(text, int) AS
SELECT y.ad          AS yetkinlik,
       k.ad          AS kategori,
       sy.min_duzey,
       sy.zorunlu_mu,
       oy.duzey      AS ogrenci_duzeyi,
       CASE
         WHEN oy.duzey IS NULL        THEN 'Eksik'
         WHEN oy.duzey < sy.min_duzey THEN 'Düzeyi yetersiz'
         ELSE 'Karşılanan'
       END           AS durum
FROM staj_yetkinlik sy
JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
JOIN kategori  k ON k.kategori_id  = y.kategori_id
LEFT JOIN ogrenci_yetkinlik oy
       ON oy.yetkinlik_id = sy.yetkinlik_id
      AND oy.ogrenci_id   = (SELECT ogrenci_id FROM ogrenci WHERE ogrenci_no = $1::text)
WHERE sy.staj_id = $2::int
ORDER BY sy.zorunlu_mu DESC, y.ad;

-- ---------------------------------------------------------------------
-- S-03 · Öğrenci–staj uyum özeti, tek satır (FR-08, AC-08.3–08.4)
--   $1 ogrenci_no   $2 staj_id
--   Uyum oranı tam sayıya yuvarlanır (1/3 = %33,3 → 33). Stajın hiç
--   beklenen yetkinliği yoksa oran NULL döner (sıfıra bölme olmaz).
--
--   count(*) FILTER (WHERE ...): Tek geçişte hem tüm beklentiler hem
--   karşılananlar sayılır. Öğrencide olmayan yetkinlikte oy.duzey NULL
--   olduğu için koşul sağlanmaz ve karşılanan sayılmaz.
--   100.0 ile çarpma: Tam sayı bölmesinde 1 / 3 = 0 çıkar. Ondalıklı
--   sayıyla başlamak sonucu doğru hesaplatır.
--   NULLIF(count(*), 0): Payda 0 ise NULL yapar, bölme hata vermez.
--   bool_or(...): Zorunlu yetkinliklerden en az biri eksik ya da yetersizse
--   true döner (AC-08.4). Hiç satır yoksa bool_or NULL verir, coalesce
--   bunu false yapar.
-- ---------------------------------------------------------------------
PREPARE staj_uyum_ozeti(text, int) AS
SELECT count(*)                                              AS beklenen,
       count(*) FILTER (WHERE oy.duzey >= sy.min_duzey)      AS karsilanan,
       round(100.0 * count(*) FILTER (WHERE oy.duzey >= sy.min_duzey)
             / NULLIF(count(*), 0))                          AS uyum_orani,
       coalesce(bool_or(sy.zorunlu_mu
                        AND (oy.duzey IS NULL OR oy.duzey < sy.min_duzey)),
                false)                                       AS zorunlu_eksik_var
FROM staj_yetkinlik sy
LEFT JOIN ogrenci_yetkinlik oy
       ON oy.yetkinlik_id = sy.yetkinlik_id
      AND oy.ogrenci_id   = (SELECT ogrenci_id FROM ogrenci WHERE ogrenci_no = $1::text)
WHERE sy.staj_id = $2::int;

-- ---------------------------------------------------------------------
-- S-04 · Öğrenci–sektör karşılaştırması (FR-08, AC-08.5 · P2-12)
--   JOIN: staj_yetkinlik → staj → firma, yetkinlik, LEFT JOIN ogrenci_yetkinlik
--   $1 ogrenci_no   $2 sektor_id
--   Sektör beklentisi, o sektörün yayındaki ilanlarının bu yetkinlik için
--   istediği en düşük minimum düzeydir. FR-12'deki "eksik" tanımıyla
--   aynıdır (02-gereksinimler.md, 5. bölüm, 4. karar).
--
--   Neden en düşük? Öğrenci bu düzeye ulaştığında sektörde en az bir
--   ilanın beklentisini karşılar. Ortalama alınsaydı hiçbir ilanın
--   istemediği bir ara düzey (ör. 2,7) beklenti gibi görünürdü.
--   Bu kural AC-08.5 eklenirken konuldu. Hocanın P2-12 ölçütündeki
--   "örnek öğrenci ile sektör gereksinimleri" karşılaştırması başlangıçta
--   hiçbir kabul kriterinde yoktu (docs/09, 8. bölüm, G-01).
--   beklenti CTE'si önce sektörün beklentilerini yetkinlik başına tek
--   satıra indirir, öğrenci bu tek satırla karşılaştırılır. Böylece bir
--   yetkinliği birden çok ilan istese de sonuçta bir kez görünür.
-- ---------------------------------------------------------------------
PREPARE sektor_karsilastir(text, int) AS
WITH beklenti AS (
    SELECT sy.yetkinlik_id,
           count(*)          AS talep_eden_staj,
           min(sy.min_duzey) AS en_dusuk_min
    FROM staj_yetkinlik sy
    JOIN staj  s ON s.staj_id  = sy.staj_id AND s.aktif_mi
    JOIN firma f ON f.firma_id = s.firma_id
    WHERE f.sektor_id = $2::int
    GROUP BY sy.yetkinlik_id
)
SELECT y.ad              AS yetkinlik,
       b.talep_eden_staj,
       b.en_dusuk_min,
       oy.duzey          AS ogrenci_duzeyi,
       CASE
         WHEN oy.duzey IS NULL         THEN 'Eksik'
         WHEN oy.duzey < b.en_dusuk_min THEN 'Düzeyi yetersiz'
         ELSE 'Karşılanan'
       END               AS durum
FROM beklenti b
JOIN yetkinlik y ON y.yetkinlik_id = b.yetkinlik_id
LEFT JOIN ogrenci_yetkinlik oy
       ON oy.yetkinlik_id = b.yetkinlik_id
      AND oy.ogrenci_id   = (SELECT ogrenci_id FROM ogrenci WHERE ogrenci_no = $1::text)
ORDER BY b.talep_eden_staj DESC, y.ad;

-- ---------------------------------------------------------------------
-- S-05 · Yetkinlik ve düzeye göre öğrenci filtreleme (FR-10, AC-10.1–10.2)
--   JOIN: ogrenci_yetkinlik → ogrenci, yetkinlik
--   $1 yetkinlik_id   $2 en düşük düzey   $3 bolum   $4 sinif
--   Veri minimizasyonu (P2-14): E-posta listede gösterilmez.
--
--   Burada LEFT JOIN değil normal JOIN kullanılır: Yalnızca bu yetkinliğe
--   sahip öğrenciler listelenmek isteniyor. Yetkinlik ve düzey zorunlu
--   parametredir (AC-10.1), bölüm ve sınıf isteğe bağlıdır.
--   Sıralama: Düzeyi en yüksek öğrenci en üstte (AC-10.2).
-- ---------------------------------------------------------------------
PREPARE ogrenci_filtrele(int, smallint, text, smallint) AS
SELECT o.ogrenci_no,
       o.ad || ' ' || o.soyad AS ad_soyad,
       o.bolum,
       o.sinif,
       y.ad                   AS yetkinlik,
       oy.duzey
FROM ogrenci_yetkinlik oy
JOIN ogrenci   o ON o.ogrenci_id   = oy.ogrenci_id
JOIN yetkinlik y ON y.yetkinlik_id = oy.yetkinlik_id
WHERE oy.yetkinlik_id = $1::int
  AND oy.duzey >= $2::smallint
  AND ($3::text     IS NULL OR o.bolum = $3)
  AND ($4::smallint IS NULL OR o.sinif = $4)
ORDER BY oy.duzey DESC, o.ogrenci_no;

-- ---------------------------------------------------------------------
-- S-06 · Rapor: En çok talep edilen yetkinlikler (FR-11, AC-11.1–11.3)
--   JOIN: staj_yetkinlik → staj → firma, yetkinlik → kategori
--   $1 sektor_id (NULL = tüm sektörler, AC-11.2)
--
--   Sahip öğrenci sayısı alt sorguyla bulunur. ogrenci_yetkinlik tabloya
--   JOIN ile eklenseydi her staj satırı öğrenci sayısı kadar çoğalır,
--   talep sayısı ve ortalama yanlış çıkardı.
--
--   Yalnızca yayındaki ilanlar sayılır (s.aktif_mi). Kapanmış ilanlar
--   bugünkü talebi göstermez.
--   count(DISTINCT sy.staj_id): Bileşik PK aynı staja aynı yetkinliğin
--   iki kez yazılmasını zaten engeller. DISTINCT, sorguya ileride başka
--   bir JOIN eklenirse sayımın bozulmaması için güvencedir.
--   sahip_ogrenci, düzeyden bağımsız olarak yetkinliğe sahip öğrenci
--   sayısıdır. Düzey karşılaştırması FR-12 raporunda yapılır.
-- ---------------------------------------------------------------------
PREPARE rapor_en_cok_talep(int) AS
SELECT y.ad                             AS yetkinlik,
       k.ad                             AS kategori,
       count(DISTINCT sy.staj_id)       AS talep_eden_staj,
       round(avg(sy.min_duzey), 2)      AS ortalama_min_duzey,
       (SELECT count(*)
          FROM ogrenci_yetkinlik oy
         WHERE oy.yetkinlik_id = y.yetkinlik_id) AS sahip_ogrenci
FROM staj_yetkinlik sy
JOIN staj      s ON s.staj_id      = sy.staj_id AND s.aktif_mi
JOIN firma     f ON f.firma_id     = s.firma_id
JOIN yetkinlik y ON y.yetkinlik_id = sy.yetkinlik_id
JOIN kategori  k ON k.kategori_id  = y.kategori_id
WHERE ($1::int IS NULL OR f.sektor_id = $1)
GROUP BY y.yetkinlik_id, y.ad, k.ad
ORDER BY talep_eden_staj DESC, y.ad;

-- ---------------------------------------------------------------------
-- S-07 · Rapor: Sektöre göre yetkinlik boşluğu (FR-12, AC-12.1–12.2)
--   JOIN: staj_yetkinlik → staj → firma, yetkinlik, LEFT JOIN ogrenci_yetkinlik
--   $1 sektor_id
--   Eksik öğrenci = toplam öğrenci − beklentiyi karşılayan öğrenci.
--   Karşılayan: Yetkinliğe sahip ve düzeyi ≥ sektördeki en düşük min düzey.
--
--   Düzey koşulu WHERE'de değil LEFT JOIN'in ON kısmındadır. Böylece hiç
--   kimsenin karşılamadığı yetkinlik de raporda kalır (eksik oranı %100).
--   count(oy.ogrenci_id) yalnızca eşleşen satırları sayar, NULL'ları
--   saymaz. Bu sayı "karşılayan öğrenci" sayısıdır.
--   toplam CTE'si tek satırdır, CROSS JOIN onu her satıra ekler.
--   Öğrenci sayısı her yetkinlik için yeniden hesaplanmaz.
-- ---------------------------------------------------------------------
PREPARE rapor_sektor_boslugu(int) AS
WITH beklenti AS (
    SELECT sy.yetkinlik_id, min(sy.min_duzey) AS en_dusuk_min
    FROM staj_yetkinlik sy
    JOIN staj  s ON s.staj_id  = sy.staj_id AND s.aktif_mi
    JOIN firma f ON f.firma_id = s.firma_id
    WHERE f.sektor_id = $1::int
    GROUP BY sy.yetkinlik_id
),
toplam AS (SELECT count(*) AS adet FROM ogrenci)
SELECT y.yetkinlik_id,
       y.ad                                   AS yetkinlik,
       b.en_dusuk_min,
       t.adet                                 AS toplam_ogrenci,
       t.adet - count(oy.ogrenci_id)          AS eksik_ogrenci,
       round(100.0 * (t.adet - count(oy.ogrenci_id)) / NULLIF(t.adet, 0), 1)
                                              AS eksik_orani
FROM beklenti b
JOIN yetkinlik y ON y.yetkinlik_id = b.yetkinlik_id
CROSS JOIN toplam t
LEFT JOIN ogrenci_yetkinlik oy
       ON oy.yetkinlik_id = b.yetkinlik_id
      AND oy.duzey       >= b.en_dusuk_min
GROUP BY y.yetkinlik_id, y.ad, b.en_dusuk_min, t.adet
ORDER BY eksik_orani DESC, y.ad;

-- ---------------------------------------------------------------------
-- S-08 · Rapor ayrıntısı: Bir yetkinlikte eksik olan öğrenciler (AC-12.3)
--   $1 sektor_id   $2 yetkinlik_id
--   Yetkinlik o sektörde hiç beklenmiyorsa boş liste döner.
--
--   esik CTE'si her zaman tek satır döner. Sektörde beklenti yoksa
--   min(...) NULL olur, "e.en_dusuk_min IS NOT NULL" koşulu bu durumda
--   listeyi boşaltır.
--   Eşik S-07 ile aynı olduğu için listenin uzunluğu S-07'deki eksik
--   öğrenci sayısına eşittir (docs/09'daki doğrulama).
--   NULLS FIRST: Yetkinliğe hiç sahip olmayanlar önce, düzeyi yetersiz
--   olanlar sonra listelenir.
-- ---------------------------------------------------------------------
PREPARE rapor_eksik_ogrenciler(int, int) AS
WITH esik AS (
    SELECT min(sy.min_duzey) AS en_dusuk_min
    FROM staj_yetkinlik sy
    JOIN staj  s ON s.staj_id  = sy.staj_id AND s.aktif_mi
    JOIN firma f ON f.firma_id = s.firma_id
    WHERE f.sektor_id = $1::int
      AND sy.yetkinlik_id = $2::int
)
SELECT o.ogrenci_no,
       o.ad || ' ' || o.soyad AS ad_soyad,
       o.bolum,
       o.sinif,
       oy.duzey               AS ogrenci_duzeyi,
       e.en_dusuk_min
FROM ogrenci o
CROSS JOIN esik e
LEFT JOIN ogrenci_yetkinlik oy
       ON oy.ogrenci_id   = o.ogrenci_id
      AND oy.yetkinlik_id = $2::int
WHERE e.en_dusuk_min IS NOT NULL
  AND (oy.duzey IS NULL OR oy.duzey < e.en_dusuk_min)
ORDER BY oy.duzey NULLS FIRST, o.ogrenci_no;

-- ---------------------------------------------------------------------
-- S-09 · Öğrenci yetkinlik profili özeti (FR-13, AC-13.1–13.2)
--   JOIN: ogrenci → ogrenci_yetkinlik → yetkinlik → kategori
--   $1 ogrenci_no
--   Öğrencinin hiç yetkinliği yoksa boş küme döner, ekran
--   "Henüz yetkinlik eklenmedi" mesajını gösterir (AC-13.2).
--
--   Normal JOIN bilinçli seçildi: Yetkinliği olmayan öğrencide satır
--   oluşmaz, boş küme mesaj için yeterli işarettir.
--   Gruplama kategori_id ile yapılır. Ad yalnızca görüntü içindir.
-- ---------------------------------------------------------------------
PREPARE profil_ozeti(text) AS
SELECT k.ad                     AS kategori,
       count(*)                 AS yetkinlik_sayisi,
       round(avg(oy.duzey), 2)  AS ortalama_duzey
FROM ogrenci o
JOIN ogrenci_yetkinlik oy ON oy.ogrenci_id   = o.ogrenci_id
JOIN yetkinlik y          ON y.yetkinlik_id  = oy.yetkinlik_id
JOIN kategori  k          ON k.kategori_id   = y.kategori_id
WHERE o.ogrenci_no = $1::text
GROUP BY k.kategori_id, k.ad
ORDER BY k.ad;

-- =====================================================================
-- Örnek çalıştırmalar (database/seed.sql ile)
-- Kimlikler örnek veriden gelir. seed.sql kimlik sayaçlarını sıfırladığı
-- için her kurulumda aynıdır: sektör 1 = Finans, kategori 1 = Backend,
-- yetkinlik 13 = SQL, 20 = Python, staj 1 = "Backend Stajyeri".
-- =====================================================================

-- Filtre senaryosu 1 · Sektör = Finans (AC-09.1)
EXECUTE staj_filtrele(1, NULL, NULL, NULL, NULL, NULL, NULL, false);
-- Filtre senaryosu 2 · Yetkinlik = SQL, düzeyim = 3 (AC-09.5)
EXECUTE staj_filtrele(NULL, NULL, NULL, NULL, NULL, 13, 3, false);
-- Filtre senaryosu 3 · Finans VE Backend alanı VE Uzaktan (AC-09.3)
EXECUTE staj_filtrele(1, NULL, NULL, 'Uzaktan', 1, NULL, NULL, false);

-- Zeynep (900001) ile "Backend Stajyeri" (AC-08.1, AC-08.3, AC-08.4)
EXECUTE staj_karsilastir('900001', 1);
EXECUTE staj_uyum_ozeti('900001', 1);
-- 900136 Elif ile Finans sektörü: Üç durum da görünür (AC-08.5)
EXECUTE sektor_karsilastir('900136', 1);

-- Python düzeyi 3 ve üstü öğrenciler (AC-10.1)
EXECUTE ogrenci_filtrele(20, 3, NULL, NULL);

-- Raporlar: Tüm sektörler ve Finans (FR-11), Finans boşluğu (FR-12)
EXECUTE rapor_en_cok_talep(NULL);
EXECUTE rapor_en_cok_talep(1);
EXECUTE rapor_sektor_boslugu(1);
EXECUTE rapor_eksik_ogrenciler(1, 13);

-- Zeynep'in profil özeti (FR-13)
EXECUTE profil_ozeti('900001');

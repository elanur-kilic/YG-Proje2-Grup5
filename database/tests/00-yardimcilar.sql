-- =====================================================================
-- Test yardımcıları · 01 ve 02 numaralı test betikleri tarafından kullanılır
-- P2-08 · Issue #5, Issue #6
--
-- Hazırlayan: Yunus Emre Demirci (Test/Kalite)
--
-- Bu dosya tek başına çalıştırılmaz. Test betikleri `\ir 00-yardimcilar.sql`
-- ile, açılmış bir işlemin (transaction) içinden çağırır.
--
-- Tanımlananlar:
--   test_sonuc            Sonuç tablosu (geçici)
--   pg_temp.hata_bekle    SQL başarısız olmalı; hata beklenen kısıttan gelmeli
--   pg_temp.basari_bekle  SQL başarılı olmalı
--   pg_temp.esit          Beklenen ve gerçekleşen değeri karşılaştırır
--   pg_temp.sure_kaydet   Ölçülen süreyi bir üst sınırla karşılaştırır (NFR-03)
--
-- ---------------------------------------------------------------------
-- NEDEN BÖYLE BİR DOSYA VAR?
--
-- SQL'de test yazmanın zor tarafı şudur: Bir test "bu kayıt REDDEDİLMELİ"
-- diyorsa ve kayıt gerçekten reddedilirse, hata bütün işlemi (transaction)
-- iptal eder. O noktadan sonra hiçbir komut çalışmaz; ikinci testi
-- çalıştıramazsın. Her negatif test için ayrı bağlantı açmak da hem yavaş
-- hem okunmaz.
--
-- Çözüm: Her testi plpgsql'in BEGIN ... EXCEPTION bloğunun içinde çalıştırmak.
-- PostgreSQL bu blok için bir ALT İŞLEM (savepoint) açar. İçerideki komut
-- hata verirse yalnızca o alt işlem geri alınır, dış işlem ayakta kalır ve
-- sonraki testler çalışmaya devam eder.
--
-- Böylece 100'ün üzerinde test tek bağlantıda, tek işlemde, sırayla
-- çalışabiliyor ve sonunda tek bir ROLLBACK ile hepsi temizleniyor.
--
-- İKİNCİ TASARIM KARARI: "Hata verdi" yeterli sayılmaz.
--
-- Bir testin geçmesi için kaydın reddedilmesi YETMEZ; reddin DOĞRU KURALDAN
-- gelmesi de gerekir. Bu yüzden her test beklediği kısıt adını yazar
-- (ör. ck_oy_duzey) ve yardımcı fonksiyon hatadan gelen gerçek kısıt adıyla
-- karşılaştırır. Aksi hâlde yanlış sebeple reddedilen bir kayıt testi
-- yanlışlıkla geçirirdi.
-- ---------------------------------------------------------------------
-- =====================================================================

CREATE TEMP TABLE test_sonuc (
    sira         SERIAL,
    no           TEXT,
    grup         TEXT,
    aciklama     TEXT,
    beklenen     TEXT,
    gerceklesen  TEXT,
    sonuc        TEXT
);

-- ---------------------------------------------------------------------
-- hata_bekle: Verilen SQL'in BAŞARISIZ olmasını bekler ve hatanın beklenen
-- kısıttan geldiğini doğrular.
--
-- İçteki BEGIN ... EXCEPTION bloğu bir alt işlem (subtransaction) açar.
-- SQL beklenmedik biçimde başarılı olursa bilerek hata fırlatılır; böylece
-- alt işlem geri alınır ve hatalı kayıt tabloda kalmaz. Sonuç satırı, alt
-- işlem geri alındıktan SONRA dış işlemde yazıldığı için korunur.
-- ---------------------------------------------------------------------
CREATE FUNCTION pg_temp.hata_bekle(p_no text, p_grup text, p_aciklama text,
                                   p_sql text, p_beklenen text)
RETURNS void LANGUAGE plpgsql AS $fn$
DECLARE
    v_kisit text;
    v_kod   text;
    v_kolon text;
    v_tablo text;
BEGIN
    -- Bu içteki BEGIN, bir alt işlem (savepoint) açar. Buradaki her hata
    -- yalnızca bu bloğu geri alır; dış işlem ve sonraki testler etkilenmez.
    BEGIN
        EXECUTE p_sql;

        -- Buraya ulaşıldıysa test BAŞARISIZ: Reddedilmesi gereken kayıt
        -- kabul edilmiş demektir. Ama o kayıt şu an tabloda duruyor ve
        -- sonraki testleri bozar. Bilerek hata fırlatarak alt işlemi geri
        -- aldırıyoruz; böylece kayıt silinir, sonuç yine de yazılır.
        -- ZZ001 uydurma bir hata kodudur; aşağıda bu koda özel dal
        -- yakaladığı için gerçek veri tabanı hatalarıyla karışmaz.
        RAISE EXCEPTION 'KAYIT_KABUL_EDILDI' USING ERRCODE = 'ZZ001';
    EXCEPTION
        -- 1. durum: Kayıt kabul edildi (yukarıdaki kendi fırlattığımız hata).
        WHEN sqlstate 'ZZ001' THEN
            INSERT INTO test_sonuc (no, grup, aciklama, beklenen, gerceklesen, sonuc)
            VALUES (p_no, p_grup, p_aciklama, p_beklenen, '(kayit kabul edildi)', 'BASARISIZ');

        -- 2. durum: Kayıt reddedildi. Şimdi DOĞRU kuralın mı reddettiğine
        -- bakılır. GET STACKED DIAGNOSTICS, hatayı üreten kısıtın adını
        -- veri tabanından okur.
        WHEN others THEN
            GET STACKED DIAGNOSTICS v_kisit = CONSTRAINT_NAME,
                                    v_kod   = RETURNED_SQLSTATE,
                                    v_kolon = COLUMN_NAME,
                                    v_tablo = TABLE_NAME;
            -- NOT NULL ihlalinde PostgreSQL kısıt adı vermez, sütun adı verir.
            -- (NOT NULL bir CHECK kısıtı değil, sütunun kendi özelliğidir.)
            -- Bu yüzden rapora "NOT NULL: tablo.sutun" biçiminde yazılır ve
            -- testler beklenen değeri de bu biçimde yazar.
            IF coalesce(v_kisit, '') = '' THEN
                v_kisit := CASE
                    WHEN coalesce(v_kolon, '') <> ''
                        THEN 'NOT NULL: ' || v_tablo || '.' || v_kolon
                    ELSE 'SQLSTATE ' || v_kod
                END;
            END IF;
            INSERT INTO test_sonuc (no, grup, aciklama, beklenen, gerceklesen, sonuc)
            VALUES (p_no, p_grup, p_aciklama, p_beklenen, v_kisit,
                    CASE WHEN v_kisit = p_beklenen THEN 'GECTI' ELSE 'BASARISIZ' END);
    END;
END;
$fn$;

-- basari_bekle: Verilen SQL'in KABUL EDİLMESİNİ bekler. Kısıtların geçerli
-- kayıtları yanlışlıkla engellemediğini gösterir.
CREATE FUNCTION pg_temp.basari_bekle(p_no text, p_grup text, p_aciklama text, p_sql text)
RETURNS void LANGUAGE plpgsql AS $fn$
DECLARE
    v_kod   text;
    v_mesaj text;
BEGIN
    BEGIN
        EXECUTE p_sql;
        INSERT INTO test_sonuc (no, grup, aciklama, beklenen, gerceklesen, sonuc)
        VALUES (p_no, p_grup, p_aciklama, '(kabul edilmeli)', '(kabul edildi)', 'GECTI');
    EXCEPTION WHEN others THEN
        GET STACKED DIAGNOSTICS v_kod = RETURNED_SQLSTATE, v_mesaj = MESSAGE_TEXT;
        INSERT INTO test_sonuc (no, grup, aciklama, beklenen, gerceklesen, sonuc)
        VALUES (p_no, p_grup, p_aciklama, '(kabul edilmeli)', v_kod || ' ' || v_mesaj, 'BASARISIZ');
    END;
END;
$fn$;

-- esit: Beklenen ve gerçekleşen değeri karşılaştırır.
CREATE FUNCTION pg_temp.esit(p_no text, p_grup text, p_aciklama text,
                             p_beklenen text, p_gerceklesen text)
RETURNS void LANGUAGE plpgsql AS $fn$
BEGIN
    INSERT INTO test_sonuc (no, grup, aciklama, beklenen, gerceklesen, sonuc)
    VALUES (p_no, p_grup, p_aciklama, p_beklenen, p_gerceklesen,
            CASE WHEN p_beklenen IS NOT DISTINCT FROM p_gerceklesen
                 THEN 'GECTI' ELSE 'BASARISIZ' END);
END;
$fn$;

-- sure_kaydet: Ölçülen süreyi üst sınırla karşılaştırır (NFR-03).
-- Ölçülen değer sonuç satırında da görünür, böylece rapora yazılabilir.
CREATE FUNCTION pg_temp.sure_kaydet(p_no text, p_grup text, p_aciklama text,
                                    p_ms numeric, p_sinir_ms numeric)
RETURNS void LANGUAGE plpgsql AS $fn$
BEGIN
    INSERT INTO test_sonuc (no, grup, aciklama, beklenen, gerceklesen, sonuc)
    VALUES (p_no, p_grup, p_aciklama,
            '< ' || p_sinir_ms || ' ms',
            p_ms || ' ms',
            CASE WHEN p_ms < p_sinir_ms THEN 'GECTI' ELSE 'BASARISIZ' END);
END;
$fn$;

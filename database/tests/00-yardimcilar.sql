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
    BEGIN
        EXECUTE p_sql;
        RAISE EXCEPTION 'KAYIT_KABUL_EDILDI' USING ERRCODE = 'ZZ001';
    EXCEPTION
        WHEN sqlstate 'ZZ001' THEN
            INSERT INTO test_sonuc (no, grup, aciklama, beklenen, gerceklesen, sonuc)
            VALUES (p_no, p_grup, p_aciklama, p_beklenen, '(kayit kabul edildi)', 'BASARISIZ');
        WHEN others THEN
            GET STACKED DIAGNOSTICS v_kisit = CONSTRAINT_NAME,
                                    v_kod   = RETURNED_SQLSTATE,
                                    v_kolon = COLUMN_NAME,
                                    v_tablo = TABLE_NAME;
            -- NOT NULL ihlalinde PostgreSQL kısıt adı vermez, sütun adı verir.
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

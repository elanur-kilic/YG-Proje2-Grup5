# Mantıksal İlişkisel Şema ve İlişki Matrisi

**Görev:** P2-06 · [Issue #4](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/4)
**Hazırlayan:** Muhammet Cihan Bayram (Analist)
**Sürüm:** Şema v1 · 2. hafta

Bu belge, [veri sözlüğündeki](03-varliklar-ve-veri-sozlugu.md) varlıkları veri tabanında oluşturulacak tablolara çevirir. Her tablonun anahtarlarını ve kısıtlarını tanımlar. `schema.sql` (P2-08) bu belgeye göre yazılır. Normalizasyon gerekçeleri [normalizasyon analizinde](05-normalizasyon.md) yer alır.

## 1. İlişkisel şema (gösterim)

Gösterim: Her tablonun ilk alanı birincil anahtardır (PK). İç içe parantez `((…))` bileşik PK'yi, `→ tablo` yabancı anahtarı (FK), `[UQ]` benzersiz alanı gösterir.

```text
sektor            (sektor_id, ad [UQ], aciklama)
kategori          (kategori_id, ad [UQ])
yetkinlik         (yetkinlik_id, kategori_id → kategori, ad [UQ], aciklama)
firma             (firma_id, ad [UQ], sehir, web_sitesi, eposta, olusturma_tarihi)
firma_sektor      ((firma_id → firma, sektor_id → sektor))
staj              (staj_id, firma_id → firma, (firma_id, sektor_id) → firma_sektor, baslik, aciklama, sehir, calisma_sekli, kontenjan,
                   baslangic_tarihi, bitis_tarihi, son_basvuru_tarihi, aktif_mi, olusturma_tarihi)
ogrenci           (ogrenci_id, ogrenci_no [UQ], ad, soyad, eposta [UQ], bolum, sinif, olusturma_tarihi)
ogrenci_yetkinlik ((ogrenci_id → ogrenci, yetkinlik_id → yetkinlik), duzey, guncelleme_tarihi)
staj_yetkinlik    ((staj_id → staj, yetkinlik_id → yetkinlik), min_duzey, zorunlu_mu)
```

| Tablo | Birincil anahtar | Yabancı anahtar(lar) | Aday anahtarlar |
| --- | --- | --- | --- |
| `sektor` | **sektor_id** | — | `ad` |
| `kategori` | **kategori_id** | — | `ad` |
| `yetkinlik` | **yetkinlik_id** | *kategori_id* | `ad` |
| `firma` | **firma_id** | — | `ad` |
| `firma_sektor` | **(firma_id, sektor_id)** | *firma_id*, *sektor_id* | — |
| `staj` | **staj_id** | *firma_id*, *(firma_id, sektor_id)* | — |
| `ogrenci` | **ogrenci_id** | — | `ogrenci_no`, `eposta` |
| `ogrenci_yetkinlik` | **(ogrenci_id, yetkinlik_id)** | *ogrenci_id*, *yetkinlik_id* | — |
| `staj_yetkinlik` | **(staj_id, yetkinlik_id)** | *staj_id*, *yetkinlik_id* | — |

**Neden yapay (surrogate) anahtar?** Asıl tablolarda PK olarak otomatik artan bir tamsayı (`*_id`) kullanılır. Ad, okul numarası gibi doğal anahtarlar değişebilir. Bunlar değişince bağlı tüm FK'lerin de güncellenmesi gerekir. Doğal anahtarlar yine de `UNIQUE` ile korunur, yani tekrar kayıt engellenir.

**Neden ara tablolarda bileşik anahtar?** `firma_sektor`, `ogrenci_yetkinlik` ve `staj_yetkinlik` tablolarında ayrı bir `id` yerine iki FK'nin birleşimi PK yapılır. Böylece "bir öğrenciye aynı yetkinlik bir kez" kuralını (AC-02.2, AC-07.2) ek bir kısıt yazmadan veri tabanı kendisi uygular.

## 2. Kısıtlar

Kısıt adları `pk_`, `fk_`, `uq_`, `ck_` önekiyle verilir. Böylece bir kayıt reddedildiğinde hata mesajında hangi kuralın çiğnendiği okunabilir. Bu, Test/Kalite'nin negatif testlerini (P2-13) kolaylaştırır.

### 2.1 Yabancı anahtarlar ve silme/güncelleme davranışı

| Kısıt adı | Alan | Başvurduğu | ON DELETE | Gerekçe |
| --- | --- | --- | --- | --- |
| `fk_fs_firma` | `firma_sektor.firma_id` | `firma.firma_id` | CASCADE | Firma silinince sektör bağlantıları da silinir |
| `fk_firma_sektor` | `firma_sektor.sektor_id` | `sektor.sektor_id` | RESTRICT | Firması olan sektör silinemez (AC-04.3) |
| `fk_staj_firma` | `staj.firma_id` | `firma.firma_id` | RESTRICT | Stajı olan firma silinemez (AC-05.3, API `409`) |
| `fk_staj_firma_sektor` | `staj.(firma_id, sektor_id)` | `firma_sektor.(firma_id, sektor_id)` | RESTRICT | Staj yalnızca firmanın sektörlerinden birine açılır (AC-05.4); stajı olan sektör firmadan çıkarılamaz (AC-05.5, API `409`) |
| `fk_yetkinlik_kategori` | `yetkinlik.kategori_id` | `kategori.kategori_id` | RESTRICT | Yetkinlikler kategorisiz kalmaz |
| `fk_oy_ogrenci` | `ogrenci_yetkinlik.ogrenci_id` | `ogrenci.ogrenci_id` | CASCADE | Öğrenci silinince yetkinlik kayıtları da silinir (AC-01.4) |
| `fk_oy_yetkinlik` | `ogrenci_yetkinlik.yetkinlik_id` | `yetkinlik.yetkinlik_id` | RESTRICT | Kullanılan yetkinlik sözlükten silinemez (AC-03.3) |
| `fk_sy_staj` | `staj_yetkinlik.staj_id` | `staj.staj_id` | CASCADE | Staj silinince beklenti kayıtları da silinir (AC-06.4) |
| `fk_sy_yetkinlik` | `staj_yetkinlik.yetkinlik_id` | `yetkinlik.yetkinlik_id` | RESTRICT | Kullanılan yetkinlik sözlükten silinemez (AC-03.3) |

**ON UPDATE:** PK'ler yapay ve değişmez olduğu için hiçbir FK'de güncelleme yayılımına (CASCADE) gerek yoktur. Varsayılan davranış (NO ACTION) kullanılır.

**Kural:** Bir kayıt başka bir kayda *aitse* (öğrencinin yetkinliği, stajın beklentisi) CASCADE kullanılır. Başka kayıtlar ona *başvuruyorsa* (sektör, firma, yetkinlik sözlüğü) RESTRICT kullanılır. Bu kural NFR-02'yi karşılar.

### 2.2 NOT NULL, UNIQUE, CHECK ve DEFAULT

| Tablo | NOT NULL alanlar | UNIQUE | CHECK | DEFAULT |
| --- | --- | --- | --- | --- |
| `sektor` | `ad` | `uq_sektor_ad` (`ad`, büyük/küçük harf duyarsız) | `ck_sektor_ad`: boş metin olamaz | — |
| `kategori` | `ad` | `uq_kategori_ad` (`ad`, büyük/küçük harf duyarsız) | `ck_kategori_ad`: boş metin olamaz | — |
| `yetkinlik` | `kategori_id`, `ad` | `uq_yetkinlik_ad` (`ad`, büyük/küçük harf duyarsız) | `ck_yetkinlik_ad`: boş metin olamaz | — |
| `firma` | `ad`, `sehir`, `olusturma_tarihi` | `uq_firma_ad` (`ad`, büyük/küçük harf duyarsız) | `ck_firma_ad`, `ck_firma_sehir`: boş metin olamaz<br>`ck_firma_eposta`: NULL veya boş metin geçerli, doluysa `x@y` biçiminde | `olusturma_tarihi` = şimdi |
| `staj` | `firma_id`, `sektor_id`, `baslik`, `calisma_sekli`, `kontenjan`, `aktif_mi`, `olusturma_tarihi` | — | `ck_staj_baslik`: boş metin olamaz<br>`ck_staj_sehir`: NULL olabilir, doluysa boş metin olamaz<br>`ck_staj_calisma_sekli`: `Yerinde`, `Uzaktan`, `Hibrit`<br>`ck_staj_kontenjan`: `kontenjan >= 1`<br>`ck_staj_tarih`: `bitis_tarihi >= baslangic_tarihi`<br>`ck_staj_basvuru`: `son_basvuru_tarihi <= baslangic_tarihi` | `kontenjan` = 1, `aktif_mi` = doğru, `olusturma_tarihi` = şimdi |
| `ogrenci` | `ogrenci_no`, `ad`, `soyad`, `eposta`, `bolum`, `sinif`, `olusturma_tarihi` | `uq_ogrenci_no` (`ogrenci_no`)<br>`uq_ogrenci_eposta` (`eposta`, büyük/küçük harf duyarsız, `COLLATE "C"`) | `ck_ogrenci_no`: yalnızca rakam<br>`ck_ogrenci_ad`, `ck_ogrenci_soyad`, `ck_ogrenci_bolum`: boş metin olamaz<br>`ck_ogrenci_sinif`: `sinif` 1–4<br>`ck_ogrenci_eposta`: `x@y` biçiminde | `olusturma_tarihi` = şimdi |
| `ogrenci_yetkinlik` | tüm alanlar | (PK ile sağlanır) | `ck_oy_duzey`: `duzey` 1–5 | `guncelleme_tarihi` = şimdi, her güncellemede `tg_oy_guncelleme` tetikleyicisiyle yenilenir |
| `staj_yetkinlik` | tüm alanlar | (PK ile sağlanır) | `ck_sy_min_duzey`: `min_duzey` 1–5 | `zorunlu_mu` = doğru |

**Boş metin kısıtları:** `NOT NULL` yalnızca değerin hiç girilmemesini (NULL) engeller. `''` veya `'   '` gibi boş metinleri engellemez. Bu yüzden zorunlu metin alanlarına `btrim(alan) <> ''` biçiminde CHECK kısıtı eklenir.

**Büyük/küçük harf duyarsız benzersizlik:** PostgreSQL'de `UNIQUE` kısıtı ifade (`lower(ad)`) alamaz. Bu yüzden `uq_sektor_ad`, `uq_kategori_ad`, `uq_yetkinlik_ad`, `uq_firma_ad` ve `uq_ogrenci_eposta` birer *benzersiz indeks* olarak tanımlanır. Etkisi aynıdır: "SQL" varken "sql", "Finans" varken "finans" eklenemez. Not: Türkçe "İ/ı" harflerinin `lower()` ile dönüşümü veri tabanının yerel ayarına (locale) bağlıdır. Veri tabanı Türkçe yerel ayarla oluşturulmazsa "İstanbul" ile "istanbul" farklı sayılabilir.

**E-posta istisnası (`COLLATE "C"`):** Türkçe yerel ayarda `lower('I')` noktasız `ı` verir. Bu yüzden `ZEYNEP@OGRENCI.EXAMPLE` ile `zeynep@ogrenci.example` farklı sayılıyor ve aynı adres iki kez kaydedilebiliyordu (Test/Kalite bulgusu B-01). E-posta adresleri ASCII karakterlerden oluştuğu için `uq_ogrenci_eposta` indeksi `lower(eposta COLLATE "C")` ile, yani yerel ayardan bağımsız ASCII karşılaştırmayla kurulur. Ad alanlarına bu uygulanmaz, çünkü `C` ayarı Türkçe harfleri (Ş, Ğ, Ü …) hiç küçültmez.

**Güncelleme tarihi (AC-02.4):** `DEFAULT now()` yalnızca kayıt eklenirken çalışır. Düzey güncellendiğinde tarihin de yenilenmesi için `schema.sql`'de ortak bir fonksiyon (`fn_guncelleme_tarihi`) tanımlanır ve `ogrenci_yetkinlik` tablosuna `BEFORE UPDATE` tetikleyicisi (`tg_oy_guncelleme`) bağlanır. Böylece uygulama bu alanı unutsa bile tarih doğru kalır.

**Tarih kısıtları:** Tarihlerden biri boşsa karşılaştırma yapılmaz. Kısıt yalnızca iki tarih de doluysa uygulanır. Örnek: `bitis_tarihi IS NULL OR baslangic_tarihi IS NULL OR bitis_tarihi >= baslangic_tarihi`.

**Veri tabanı seçimi:** Ekip PostgreSQL'i seçti ve `schema.sql` PostgreSQL yazımıyla hazırlandı. Diğer veri tabanlarındaki karşılıklar, seçimin gerekçesini göstermek için tabloda bırakıldı:

| Konu | PostgreSQL | MySQL / MariaDB | SQLite |
| --- | --- | --- | --- |
| Otomatik artan PK | `GENERATED ALWAYS AS IDENTITY` | `AUTO_INCREMENT` | `INTEGER PRIMARY KEY` |
| Büyük/küçük harf duyarsız UNIQUE | `UNIQUE INDEX ... (LOWER(ad))` | Varsayılan karşılaştırma zaten duyarsız | `ad TEXT COLLATE NOCASE UNIQUE` |
| FK'lerin çalışması | Her zaman açık | InnoDB ile açık | Her bağlantıda `PRAGMA foreign_keys = ON` gerekir |
| BOOLEAN | `BOOLEAN` | `TINYINT(1)` | `INTEGER` (0/1) |

### 2.3 İndeksler (NFR-03 için)

PK ve UNIQUE alanlar zaten indekslidir. Filtre ve rapor sorgularında birleştirme yapılan FK alanları için ayrıca indeks oluşturulur:

| İndeks | Alan | Kullanan gereksinim |
| --- | --- | --- |
| `ix_firma_sektor` | `firma_sektor.sektor_id` | FR-04 (sektörün firmaları), AC-04.3 |
| `ix_staj_firma` | `staj.firma_id` | FR-06, FR-09 |
| `ix_staj_sektor` | `staj.sektor_id` | FR-09, FR-11, FR-12 (sektöre göre filtre ve rapor) |
| `ix_yetkinlik_kategori` | `yetkinlik.kategori_id` | FR-09, FR-13 |
| `ix_oy_yetkinlik` | `ogrenci_yetkinlik.yetkinlik_id` | FR-10, FR-11, FR-12 (yetkinliğe göre öğrenci arama) |
| `ix_sy_yetkinlik` | `staj_yetkinlik.yetkinlik_id` | FR-09, FR-11 (yetkinliğe göre staj arama) |

Bileşik PK'nin ilk sütunu (`firma_id`, `ogrenci_id`, `staj_id`) PK indeksiyle zaten kapsandığı için ayrıca indekslenmez.

## 3. İlişki matrisi

Satırdaki tablo ile sütundaki tablo arasındaki ilişkiyi gösterir. Hücredeki ifade, **satırdaki tablonun bir kaydının** sütundaki tabloyla ilişkisidir.

| | sektor | firma | staj | kategori | yetkinlik | ogrenci |
| --- | --- | --- | --- | --- | --- | --- |
| **sektor** | — | **M : N** (`firma_sektor`) | 1 : N | — | — | — |
| **firma** | **M : N** (`firma_sektor`) | — | 1 : N | — | — | — |
| **staj** | N : 1 | N : 1 | — | — | **M : N** (`staj_yetkinlik`) | — |
| **kategori** | — | — | — | — | 1 : N | — |
| **yetkinlik** | — | — | **M : N** (`staj_yetkinlik`) | N : 1 | — | **M : N** (`ogrenci_yetkinlik`) |
| **ogrenci** | — | — | — | — | **M : N** (`ogrenci_yetkinlik`) | — |

**Öğrenci ile staj arasında doğrudan bir ilişki yoktur.** İkisi yalnızca *yetkinlik* üzerinden karşılaştırılır (FR-08). Başvuru süreci kapsam dışı olduğu için bir `basvuru` tablosu yoktur.

### FK–tablo eşlemesi

| FK tutan tablo (çocuk) | FK alanı | Başvurulan tablo (ebeveyn) | Kardinalite | Katılım (çocuk tarafı) |
| --- | --- | --- | --- | --- |
| `firma_sektor` | `firma_id` | `firma` | N : 1 | Zorunlu |
| `firma_sektor` | `sektor_id` | `sektor` | N : 1 | Zorunlu |
| `staj` | `firma_id` | `firma` | N : 1 | Zorunlu |
| `staj` | `(firma_id, sektor_id)` | `firma_sektor` | N : 1 | Zorunlu |
| `yetkinlik` | `kategori_id` | `kategori` | N : 1 | Zorunlu |
| `ogrenci_yetkinlik` | `ogrenci_id` | `ogrenci` | N : 1 | Zorunlu |
| `ogrenci_yetkinlik` | `yetkinlik_id` | `yetkinlik` | N : 1 | Zorunlu |
| `staj_yetkinlik` | `staj_id` | `staj` | N : 1 | Zorunlu |
| `staj_yetkinlik` | `yetkinlik_id` | `yetkinlik` | N : 1 | Zorunlu |

## 4. Şemanın ana işlevi karşıladığının kontrolü

FR-08'deki karşılaştırma, iki ara tablonun aynı `yetkinlik_id` üzerinden birleştirilmesiyle yapılabilir. Aşağıdaki sorgu yalnızca şemanın bu işlevi desteklediğini göstermek içindir. Asıl sorgular 3. haftada yazıldı: [`database/sorgular.sql`](../database/sorgular.sql), açıklamaları [sorgu belgesinde](09-sorgular.md).

```sql
-- Seçilen stajın her beklenen yetkinliği için öğrencinin durumu
SELECT y.ad AS yetkinlik,
       sy.min_duzey,
       oy.duzey AS ogrenci_duzeyi,
       CASE
         WHEN oy.duzey IS NULL        THEN 'Eksik'
         WHEN oy.duzey < sy.min_duzey THEN 'Düzeyi yetersiz'
         ELSE 'Karşılanan'
       END AS durum
FROM staj_yetkinlik sy
JOIN yetkinlik y              ON y.yetkinlik_id = sy.yetkinlik_id
LEFT JOIN ogrenci_yetkinlik oy ON oy.yetkinlik_id = sy.yetkinlik_id
                              AND oy.ogrenci_id  = :ogrenci_id
WHERE sy.staj_id = :staj_id;
```

`LEFT JOIN` kullanılır çünkü öğrencide hiç olmayan yetkinliklerin de ("Eksik") sonuçta görünmesi gerekir. `:ogrenci_id` ve `:staj_id` parametredir. Değerler SQL metnine eklenmez (NFR-05).

# Varlıklar ve Veri Sözlüğü

**Görev:** P2-03 · [Issue #3](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/3) · v2 güncellemesi: [Issue #4](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/4)
**Hazırlayan:** Muhammet Cihan Bayram (Analist)
**Sürüm:** v2.3 · 4. hafta

Bu belge sistemde saklanacak varlıkları, alanlarını, veri türlerini ve kısıtlarını tanımlar. Kavramsal ER diyagramı (P2-04) ve `schema.sql` (P2-08) bu belgeye dayanır. Kısıt adları, indeksler ve ilişki matrisi [ilişkisel şema](04-iliskisel-sema.md) belgesinde, tabloların neden bu şekilde ayrıldığı [normalizasyon analizinde](05-normalizasyon.md) yer alır.

| Sürüm | Tarih | Değişiklik |
| --- | --- | --- |
| v1 | 1. hafta | İlk varlık listesi ve veri sözlüğü |
| v2 | 2. hafta | `staj.son_basvuru_tarihi` için tarih kısıtı eklendi. Firma e-postasının yalnızca doluysa denetleneceği netleştirildi. Şema ve normalizasyon belgelerine bağlantı verildi. Normalizasyon sonrası tablo yapısında değişiklik gerekmedi |
| v2.1 | 2. hafta | Bağımsız inceleme sonrası: Zorunlu metin alanlarına "boş olamaz" kısıtı, sektör/firma adı ve öğrenci e-postasında büyük/küçük harf duyarsız benzersizlik, `guncelleme_tarihi` için güncelleme tetikleyicisi eklendi. PostgreSQL karşılıkları yazıldı |
| v2.2 | 2. hafta | Test/Kalite incelemesi (docs/06, B-01 ve B-10) sonrası: Öğrenci e-postası benzersizliği ASCII karşılaştırmaya (`COLLATE "C"`) alındı, `staj.sehir` için boş metin kısıtı eklendi |
| v2.3 | 4. hafta | Öğretim elemanının geri bildirimiyle firma–sektör ilişkisi çoktan çoğa yapıldı: `firma_sektor` ara tablosu ve `staj.sektor_id` eklendi, `firma.sektor_id` kaldırıldı |

## 1. Adlandırma kuralları

- Tablo ve alan adları **küçük harf, Türkçe karaktersiz ve alt çizgili** yazılır (`ogrenci_yetkinlik`, `son_basvuru_tarihi`). Bazı veri tabanları ve araçlar `ö`, `ç`, `ş` gibi karakterleri tanımlayıcılarda sorunlu işler.
- Her tablonun birincil anahtarı `<tablo>_id` biçimindedir. Yabancı anahtar, başvurduğu alanla aynı adı taşır (`staj.firma_id` → `firma.firma_id`).
- Veri türleri PostgreSQL türleriyle yazılmıştır. "Otomatik artan" alanlar `GENERATED ALWAYS AS IDENTITY` ile tanımlanır. Bu alanlara elle değer verilemez, değeri veri tabanı üretir.

## 2. Varlık listesi

| Varlık (tablo) | Tür | Ne tutar | Hoca belgesindeki karşılığı |
| --- | --- | --- | --- |
| `ogrenci` | Güçlü varlık | Öğrenci profili | Öğrenci |
| `kategori` | Güçlü varlık | Yetkinlik alanı (Backend, Veri Tabanı, Kişisel Beceri …) | "alan" filtresi |
| `yetkinlik` | Güçlü varlık | Yetkinlik/teknoloji sözlüğü | Yetkinlik |
| `sektor` | Güçlü varlık | Sektör sözlüğü | Sektör |
| `firma` | Güçlü varlık | Firma profili | Firma |
| `staj` | Güçlü varlık | Staj pozisyonu | Staj / Pozisyon |
| `firma_sektor` | İlişki (ara) tablosu | Firmanın faaliyet gösterdiği sektörler | Firma/Sektör |
| `ogrenci_yetkinlik` | İlişki (ara) tablosu | Öğrencinin bir yetkinlikteki düzeyi | ÖğrenciYetkinlik |
| `staj_yetkinlik` | İlişki (ara) tablosu | Stajın bir yetkinlik için beklediği minimum düzey | PozisyonYetkinlik |

İsteğe bağlı varlıklar (Proje/Deneyim, Düzey geçmişi) kapsama alınmadı.

## 3. Veri sözlüğü

**Sütunlar:** *Anahtar* PK = birincil anahtar, FK = yabancı anahtar, UQ = benzersiz. *Zorunlu* "Evet" ise alan NOT NULL'dur.

### 3.1 `sektor`

| Alan | Veri türü | Anahtar | Zorunlu | Kısıt / varsayılan | Açıklama | Örnek |
| --- | --- | --- | --- | --- | --- | --- |
| `sektor_id` | INTEGER | PK | Evet | Otomatik artan | Sektör kimliği | 1 |
| `ad` | VARCHAR(80) | UQ | Evet | Boş olamaz, büyük/küçük harf duyarsız benzersiz | Sektör adı | Finans |
| `aciklama` | VARCHAR(255) | | Hayır | | Kısa açıklama | Bankacılık ve ödeme sistemleri |

### 3.2 `firma`

| Alan | Veri türü | Anahtar | Zorunlu | Kısıt / varsayılan | Açıklama | Örnek |
| --- | --- | --- | --- | --- | --- | --- |
| `firma_id` | INTEGER | PK | Evet | Otomatik artan | Firma kimliği | 1 |
| `ad` | VARCHAR(120) | UQ | Evet | Boş olamaz, büyük/küçük harf duyarsız benzersiz | Firma adı (sentetik) | Örnek Yazılım A.Ş. |
| `sehir` | VARCHAR(60) | | Evet | Boş olamaz | Firmanın bulunduğu şehir | Trabzon |
| `web_sitesi` | VARCHAR(200) | | Hayır | | Web adresi | ornekyazilim.example |
| `eposta` | VARCHAR(120) | | Hayır | Boş bırakılabilir, doluysa `x@y` biçiminde | İletişim e-postası | ik@ornekyazilim.example |
| `olusturma_tarihi` | TIMESTAMP | | Evet | Varsayılan: şimdiki zaman | Kaydın oluşturulma anı | 2026-12-01 10:00 |

Firmanın sektörleri `firma` tablosunda değil, `firma_sektor` ara tablosunda tutulur (3.2a).

### 3.2a `firma_sektor`

| Alan | Veri türü | Anahtar | Zorunlu | Kısıt / varsayılan | Açıklama | Örnek |
| --- | --- | --- | --- | --- | --- | --- |
| `firma_id` | INTEGER | PK, FK → `firma` | Evet | ON DELETE CASCADE | Firma | 1 |
| `sektor_id` | INTEGER | PK, FK → `sektor` | Evet | ON DELETE RESTRICT | Firmanın faaliyet gösterdiği sektör | 1 |

Birincil anahtar **bileşiktir**: `(firma_id, sektor_id)`. Aynı sektör bir firmaya iki kez bağlanamaz. Örnek: Örnek Yazılım A.Ş. hem Finans (1) hem E-ticaret (4) sektöründedir.

### 3.3 `staj`

| Alan | Veri türü | Anahtar | Zorunlu | Kısıt / varsayılan | Açıklama | Örnek |
| --- | --- | --- | --- | --- | --- | --- |
| `staj_id` | INTEGER | PK | Evet | Otomatik artan | Staj kimliği | 1 |
| `firma_id` | INTEGER | FK → `firma` | Evet | ON DELETE RESTRICT | Stajı açan firma | 1 |
| `sektor_id` | INTEGER | FK → `firma_sektor` (`firma_id`, `sektor_id`) | Evet | ON DELETE RESTRICT | İlanın ait olduğu sektör; firmanın sektörlerinden biri | 1 |
| `baslik` | VARCHAR(120) | | Evet | Boş olamaz | Pozisyon başlığı | Backend Stajyeri |
| `aciklama` | TEXT | | Hayır | | Pozisyon açıklaması | Java ile REST API geliştirme |
| `sehir` | VARCHAR(60) | | Hayır | Uzaktan stajda boş bırakılabilir (NULL), doluysa yalnızca boşluktan oluşamaz | Stajın yapılacağı şehir | Trabzon |
| `calisma_sekli` | VARCHAR(10) | | Evet | `Yerinde`, `Uzaktan`, `Hibrit` | Çalışma biçimi | Hibrit |
| `kontenjan` | INTEGER | | Evet | ≥ 1, varsayılan 1 | Alınacak stajyer sayısı | 2 |
| `baslangic_tarihi` | DATE | | Hayır | | Staj başlangıcı | 2027-07-01 |
| `bitis_tarihi` | DATE | | Hayır | ≥ `baslangic_tarihi` | Staj bitişi | 2027-08-15 |
| `son_basvuru_tarihi` | DATE | | Hayır | ≤ `baslangic_tarihi` | Son başvuru günü | 2027-05-31 |
| `aktif_mi` | BOOLEAN | | Evet | Varsayılan: doğru | İlan yayında mı | true |
| `olusturma_tarihi` | TIMESTAMP | | Evet | Varsayılan: şimdiki zaman | Kaydın oluşturulma anı | 2026-12-01 10:05 |

> Bir firma birden fazla sektörde olabildiği için stajın sektörü firmasından tek başına çıkarılamaz; bu yüzden `staj.sektor_id` tutulur. Bileşik yabancı anahtar `(firma_id, sektor_id) → firma_sektor`, stajın yalnızca firmanın faaliyet gösterdiği bir sektöre açılabilmesini veri tabanı düzeyinde garanti eder (AC-05.4). Bu bir geçişli bağımlılık değildir, çünkü `firma_id` sektörü belirlemez ([normalizasyon analizi, 5. bölüm](05-normalizasyon.md)).

### 3.4 `kategori`

| Alan | Veri türü | Anahtar | Zorunlu | Kısıt / varsayılan | Açıklama | Örnek |
| --- | --- | --- | --- | --- | --- | --- |
| `kategori_id` | INTEGER | PK | Evet | Otomatik artan | Kategori kimliği | 2 |
| `ad` | VARCHAR(60) | UQ | Evet | Boş olamaz, büyük/küçük harf duyarsız benzersiz | Kategori adı | Veri Tabanı |

### 3.5 `yetkinlik`

| Alan | Veri türü | Anahtar | Zorunlu | Kısıt / varsayılan | Açıklama | Örnek |
| --- | --- | --- | --- | --- | --- | --- |
| `yetkinlik_id` | INTEGER | PK | Evet | Otomatik artan | Yetkinlik kimliği | 5 |
| `kategori_id` | INTEGER | FK → `kategori` | Evet | ON DELETE RESTRICT | Yetkinliğin kategorisi | 2 |
| `ad` | VARCHAR(80) | UQ | Evet | Boş olamaz, büyük/küçük harf duyarsız benzersiz | Yetkinlik/teknoloji adı | SQL |
| `aciklama` | VARCHAR(255) | | Hayır | | Kısa açıklama | İlişkisel veri tabanı sorgulama |

### 3.6 `ogrenci`

| Alan | Veri türü | Anahtar | Zorunlu | Kısıt / varsayılan | Açıklama | Örnek |
| --- | --- | --- | --- | --- | --- | --- |
| `ogrenci_id` | INTEGER | PK | Evet | Otomatik artan | Sistem içi kimlik | 1 |
| `ogrenci_no` | VARCHAR(12) | UQ | Evet | Yalnızca rakam | Okul numarası (sentetik) | 900001 |
| `ad` | VARCHAR(50) | | Evet | Boş olamaz | Ad | Zeynep |
| `soyad` | VARCHAR(50) | | Evet | Boş olamaz | Soyad | Arslan |
| `eposta` | VARCHAR(120) | UQ | Evet | `x@y` biçiminde, büyük/küçük harf duyarsız benzersiz (ASCII karşılaştırma) | E-posta (sentetik) | zeynep.arslan@ogrenci.example |
| `bolum` | VARCHAR(80) | | Evet | Boş olamaz | Bölüm adı | Bilgisayar Mühendisliği |
| `sinif` | SMALLINT | | Evet | 1–4 arası | Sınıf | 3 |
| `olusturma_tarihi` | TIMESTAMP | | Evet | Varsayılan: şimdiki zaman | Kaydın oluşturulma anı | 2026-12-01 09:30 |

> `ogrenci_no` zaten benzersiz olduğu halde ayrıca `ogrenci_id` kullanılır. Okul numarası değişebilir veya biçimi farklı olabilir. Yabancı anahtarların anlamsız, değişmeyen bir tamsayıya bağlanması daha güvenlidir. `ogrenci_no` aday anahtar olarak UNIQUE ile korunur.

### 3.7 `ogrenci_yetkinlik` (çoktan çoğa: öğrenci ↔ yetkinlik)

| Alan | Veri türü | Anahtar | Zorunlu | Kısıt / varsayılan | Açıklama | Örnek |
| --- | --- | --- | --- | --- | --- | --- |
| `ogrenci_id` | INTEGER | PK, FK → `ogrenci` | Evet | ON DELETE CASCADE | Öğrenci | 1 |
| `yetkinlik_id` | INTEGER | PK, FK → `yetkinlik` | Evet | ON DELETE RESTRICT | Yetkinlik | 5 |
| `duzey` | SMALLINT | | Evet | 1–5 arası | Öğrencinin düzeyi | 2 |
| `guncelleme_tarihi` | TIMESTAMP | | Evet | Varsayılan: şimdiki zaman. Her güncellemede tetikleyiciyle yenilenir (AC-02.4) | Düzeyin son güncellendiği an | 2026-12-02 14:00 |

Birincil anahtar **bileşiktir**: `(ogrenci_id, yetkinlik_id)`. Bu sayede bir öğrenciye aynı yetkinlik ikinci kez eklenemez (AC-02.2).

### 3.8 `staj_yetkinlik` (çoktan çoğa: staj ↔ yetkinlik)

| Alan | Veri türü | Anahtar | Zorunlu | Kısıt / varsayılan | Açıklama | Örnek |
| --- | --- | --- | --- | --- | --- | --- |
| `staj_id` | INTEGER | PK, FK → `staj` | Evet | ON DELETE CASCADE | Staj | 1 |
| `yetkinlik_id` | INTEGER | PK, FK → `yetkinlik` | Evet | ON DELETE RESTRICT | Beklenen yetkinlik | 5 |
| `min_duzey` | SMALLINT | | Evet | 1–5 arası | Beklenen en düşük düzey | 3 |
| `zorunlu_mu` | BOOLEAN | | Evet | Varsayılan: doğru | Zorunlu mu, tercih edilen mi | true |

Birincil anahtar **bileşiktir**: `(staj_id, yetkinlik_id)` (AC-07.2).

## 4. İlişkiler (ER diyagramı için girdi)

| İlişki | Kardinalite | Nasıl kurulur | Silme davranışı | Gerekçe |
| --- | --- | --- | --- | --- |
| Sektör – Firma | **M : N** | `firma_sektor` ara tablosu | Firma silinince CASCADE, sektör silinince RESTRICT | Bir firma birden fazla sektörde faaliyet gösterebilir. Bağlantı firmaya aittir; firması olan sektör ise silinemez |
| Sektör – Staj | 1 : N | `staj.sektor_id`, bileşik FK ile `firma_sektor`'e | RESTRICT | Stajın sektörü firmanın sektörlerinden biri olmalı; stajı olan sektör firmadan çıkarılamaz (AC-05.5) |
| Firma – Staj | 1 : N | `staj.firma_id` | RESTRICT | Stajları olan firma yanlışlıkla silinmesin (API'deki `409`) |
| Kategori – Yetkinlik | 1 : N | `yetkinlik.kategori_id` | RESTRICT | Yetkinlikler kategorisiz kalmasın |
| Öğrenci – Yetkinlik | **M : N** | `ogrenci_yetkinlik` ara tablosu | Öğrenci silinince CASCADE, yetkinlik silinince RESTRICT | Öğrencinin yetkinlik kayıtları öğrenciye aittir. Kullanılan yetkinlik ise sözlükten silinmemeli |
| Staj – Yetkinlik | **M : N** | `staj_yetkinlik` ara tablosu | Staj silinince CASCADE, yetkinlik silinince RESTRICT | Beklenti kayıtları staja aittir |

**Katılım:** Her firmanın en az bir sektörü (uygulama ve API düzeyinde zorunlu), her stajın bir firması ve bir sektörü ve her yetkinliğin bir kategorisi olmak zorundadır (zorunlu katılım). Bir sektörün hiç firması, bir firmanın hiç stajı, bir öğrencinin hiç yetkinliği olmayabilir (isteğe bağlı katılım).

Kavramsal ER diyagramı (P2-04) bu tablo esas alınarak çizilir: [Issue #1](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/1).

## 5. Gereksinim–varlık eşlemesi

| Gereksinim | Kullandığı tablolar |
| --- | --- |
| FR-01 | `ogrenci` |
| FR-02, FR-13 | `ogrenci_yetkinlik`, `yetkinlik`, `kategori` |
| FR-03 | `yetkinlik`, `kategori` |
| FR-04 | `sektor` |
| FR-05 | `firma`, `firma_sektor`, `sektor` |
| FR-06 | `staj`, `firma`, `firma_sektor` |
| FR-07 | `staj_yetkinlik`, `yetkinlik` |
| FR-08 | `ogrenci_yetkinlik`, `staj_yetkinlik`, `yetkinlik` |
| FR-09 | `staj`, `firma`, `sektor`, `staj_yetkinlik`, `yetkinlik`, `kategori` |
| FR-10 | `ogrenci`, `ogrenci_yetkinlik`, `yetkinlik` |
| FR-11 | `staj_yetkinlik`, `yetkinlik`, `kategori`, `staj`, `ogrenci_yetkinlik` |
| FR-12 | `staj`, `staj_yetkinlik`, `yetkinlik`, `ogrenci`, `ogrenci_yetkinlik` |

Her tablo en az bir gereksinimde kullanılır. Hocanın "ER'deki ilişkiler uygulamada gerçekten kullanılmalı" şartı üç çoktan çoğa ilişkiyle sağlanır: `ogrenci_yetkinlik` ve `staj_yetkinlik` FR-08, FR-11 ve FR-12'de birlikte, `firma_sektor` ise FR-05 ve FR-06'da kullanılır.

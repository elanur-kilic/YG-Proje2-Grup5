# API Uç Noktaları

P2-09 için 2. haftada taslak olarak yazıldı; 3. ve 4. haftada eklenen uçlarla güncellendi ve son sürümdeki API'yi anlatır. Alan adları ve zorunlu alanlar [veri sözlüğü](03-varliklar-ve-veri-sozlugu.md) ve [ilişkisel şemayla](04-iliskisel-sema.md) aynıdır.

## Frontend bağlantısı

Express `frontend/` klasöründeki sayfaları ve API’yi aynı adresten sunar. Sayfaları `npm start` ile açılan adresten çalıştır ve JavaScript içinde `fetch('/api/firmalar')` gibi göreli yollar kullan. Form gönderirken `Content-Type: application/json` başlığını ekle. Silme işlemi `204` döndürdüğünde yanıt gövdesi okunmaz.

## Uç noktalar

| Kaynak | Listele | Oluştur | Getir | Güncelle | Sil |
| --- | --- | --- | --- | --- | --- |
| Firma | `GET /api/firmalar` | `POST /api/firmalar` | `GET /api/firmalar/{id}` | `PATCH /api/firmalar/{id}` | `DELETE /api/firmalar/{id}` |
| Staj | `GET /api/stajlar` | `POST /api/stajlar` | `GET /api/stajlar/{id}` | `PATCH /api/stajlar/{id}` | `DELETE /api/stajlar/{id}` |
| Yetkinlik | `GET /api/yetkinlikler` | `POST /api/yetkinlikler` | `GET /api/yetkinlikler/{id}` | `PATCH /api/yetkinlikler/{id}` | `DELETE /api/yetkinlikler/{id}` |
| Öğrenci | `GET /api/ogrenciler` | `POST /api/ogrenciler` | `GET /api/ogrenciler/{ogrenciNo}` (profil) | `PATCH /api/ogrenciler/{ogrenciNo}` | `DELETE /api/ogrenciler/{ogrenciNo}` |
| Kategori | `GET /api/kategoriler` | `POST /api/kategoriler` | `GET /api/kategoriler/{id}` | `PATCH /api/kategoriler/{id}` | `DELETE /api/kategoriler/{id}` |
| Sektör | `GET /api/sektorler` | `POST /api/sektorler` | `GET /api/sektorler/{id}` | `PATCH /api/sektorler/{id}` | `DELETE /api/sektorler/{id}` |

## Formlar ve seçim listeleri

- `GET /api/ogrenciler/{ogrenciNo}`, yerel demoda öğrenci profilini ve kayıtlı yetkinlik düzeylerini görüntüler. Yanıt e-posta içermez. Geçersiz numara `400`, bulunmayan numara `404` döndürür.

- Firma oluşturmak için `sektorler` (en az bir sektör kimliği içeren dizi, ör. `[1, 4]`), `ad` ve `sehir` gönder. `GET /api/sektorler`, sektör seçeneklerini döndürür. Firma yanıtlarında `sektorler` dizisi de döner. `PATCH` ile `sektorler` gönderilirse firmanın sektör listesi bu diziyle değiştirilir; stajı bulunan bir sektör çıkarılmak istenirse `409` döner (AC-05.5).
- Staj oluşturmak için `firma_id`, `sektor_id`, `baslik` ve `calisma_sekli` gönder. `sektor_id` firmanın sektörlerinden biri olmalıdır; değilse `400` ve `sektor_id` alanına hata döner (AC-05.4). Çalışma şekli `Yerinde`, `Uzaktan` veya `Hibrit` olabilir. Kontenjanın ve aktif durumunun varsayılanları şemadan gelir.
- `GET /api/stajlar` yayındaki ilanları listeler. `?pasifleri_goster=true` ile pasif ilanlar da listelenir.
- Yetkinlik oluşturmak için `kategori_id` ve `ad` gönder. `GET /api/kategoriler`, kategori seçeneklerini döndürür.
- `PATCH` isteğinde değişen alanları gönder. Kimlik ve oluşturma tarihi güncellenemez.

## Yanıtlar ve doğrulama

- Listeleme, getirme ve güncelleme `200`, oluşturma `201`, başarılı silme `204` döndürür. Kayıt yoksa `404` döner.
- Geçersiz form verileri için `400` ve ilgili alanın mesajı döner. Örnek: `{"hata":"Gecersiz veri","alanlar":{"ad":"Firma adı zorunludur."}}`.
- Bağlı stajı olan bir firma veya kullanılan bir yetkinlik silinmek istendiğinde API `409` döndürür. Yanıtta firmaya bağlı staj sayısı veya yetkinliğin kullanıldığı öğrenci ve staj kayıtlarının toplamı belirtilir.
- Veri erişimi parametreli sorgular veya ORM ile çalışır. İlişkiler ve benzersizlik kuralları veritabanı kısıtlarıyla da korunur.

## İlk uçtan uca kontrol

Firma ekranında sentetik bir firma oluştur. Sayfayı yenile ve kaydın listede göründüğünü doğrula. Kaydı güncelle, ardından sil ve listeden kalktığını kontrol et. Zorunlu bir alan boş bırakıldığında formda ilgili hata mesajını göster.

## 3. hafta filtre, karşılaştırma ve rapor uçları

| Uç | Parametreler | Yanıt |
| --- | --- | --- |
| `GET /api/stajlar` | İsteğe bağlı `sektor_id`, `firma_id`, `sehir`, `calisma_sekli`, `kategori_id`, `yetkinlik_id`, `duzey` (1–5), `pasifleri_goster` (true/false) | Staj kayıtları. Filtreli yanıtta firma ve sektör adı da döner. |
| `GET /api/karsilastirma` | Zorunlu `ogrenci_no`, `staj_id` | `{ yetkinlikler, ozet, mesaj }`. Beklentisiz stajda oran boş ve mesaj doludur. |
| `GET /api/karsilastirma/sektor` | Zorunlu `ogrenci_no`, `sektor_id` | `{ yetkinlikler }`. Her satır sektördeki minimum beklentiyi, durumu ve ilan sayısını içerir. |
| `GET /api/raporlar/en-cok-talep` | İsteğe bağlı `sektor_id` | Talep sırasına göre yetkinlikler. |
| `GET /api/raporlar/sektor-boslugu` | Zorunlu `sektor_id` | Yetkinlik başına eksik öğrenci sayısı ve oranı. |

Filtreler birlikte uygulandığında VE ile birleşir. Düzey, yetkinlik seçildiğinde uygulanır. Varsayılan listede yalnızca aktif ilanlar görünür. Geçersiz parametreler 400, karşılaştırmada bulunamayan öğrenci, staj veya sektör 404 döndürür. Sorguların alanları ve örnek çıktıları [SQL belgesinde](09-sorgular.md) yer alır.

## 4. hafta · Issue #16 ile eklenen uçlar

| Uç nokta | Gövde / parametreler | Yanıt ve kurallar |
| --- | --- | --- |
| `POST /api/ogrenciler/{ogrenciNo}/yetkinlikler` | `{ yetkinlik_id, duzey }` (1–5) | `201`. Aynı yetkinlik tekrar eklenirse `409` ve `alanlar.yetkinlik_id` (AC-02.2). |
| `PATCH /api/ogrenciler/{ogrenciNo}/yetkinlikler/{yetkinlik_id}` | `{ duzey }` | Güncel kayıt; `guncelleme_tarihi` tetikleyiciyle yenilenir (AC-02.4). |
| `DELETE /api/ogrenciler/{ogrenciNo}/yetkinlikler/{yetkinlik_id}` | — | `204`; kayıtlı değilse `404`. |
| `GET /api/ogrenciler/{ogrenciNo}/ozet` | — | Kategori, yetkinlik sayısı, ortalama düzey (S-09, AC-13.1). Profil yanıtında da `ozet` olarak döner. |
| `GET/POST /api/stajlar/{id}/yetkinlikler` | `{ yetkinlik_id, min_duzey, zorunlu_mu }` | Stajın beklentileri (FR-07). Tekrar `409` (AC-07.2), düzey 1–5 dışı `400` (AC-07.3). |
| `PATCH/DELETE /api/stajlar/{id}/yetkinlikler/{yetkinlik_id}` | `{ min_duzey?, zorunlu_mu? }` | Değişiklik hemen listede görünür (AC-07.4). |
| `GET /api/ogrenci-filtresi` | Zorunlu `yetkinlik_id`; isteğe bağlı `duzey` (1–5), `bolum`, `sinif` (1–4) | S-05: öğrenci no, ad soyad, bölüm, sınıf, düzey; düzeye göre azalan; e-posta yok (FR-10). |
| `GET /api/raporlar/sektor-boslugu/eksik-ogrenciler` | Zorunlu `sektor_id`, `yetkinlik_id` | S-08: beklentiyi karşılamayan öğrenciler (AC-12.3). |

Öğrenci kaydı öğrenci numarasıyla adreslenir. `GET /api/ogrenciler` listesi
yönetim ekranı için e-postayı da döndürür (formda düzenlenebilsin diye) ama
tabloda gösterilmez; profil, filtre ve rapor yanıtları e-posta içermez.

Tekrarlanan değerde `409` yanıtı hangi alanın tekrarlandığını da söyler:
`{ "hata": "Bu e-posta zaten kayıtlı.", "alanlar": { "eposta": "Bu e-posta zaten kayıtlı." } }`.
Sektör silme bağlı firma, kategori silme bağlı yetkinlik varsa `409` ve sayıyla
reddedilir (AC-04.3, AC-03.3).


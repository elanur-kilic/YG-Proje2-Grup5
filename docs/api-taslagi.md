# İkinci Hafta API Taslağı

P2-09 için firma, staj ve yetkinlik kayıtlarının backend ile web ekranları arasında nasıl paylaşılacağını tanımlar. Alan adları ve zorunlu alanlar, veri sözlüğü ve ilişkisel şema kesinleşince gözden geçirilecek.

## Frontend bağlantısı

Express `frontend/` klasöründeki sayfaları ve API’yi aynı adresten sunar. Sayfaları `npm start` ile açılan adresten çalıştır ve JavaScript içinde `fetch('/api/firmalar')` gibi göreli yollar kullan. Form gönderirken `Content-Type: application/json` başlığını ekle. Silme işlemi `204` döndürdüğünde yanıt gövdesi okunmaz.

## Uç noktalar

| Kaynak | Listele | Oluştur | Getir | Güncelle | Sil |
| --- | --- | --- | --- | --- | --- |
| Firma | `GET /api/firmalar` | `POST /api/firmalar` | `GET /api/firmalar/{id}` | `PATCH /api/firmalar/{id}` | `DELETE /api/firmalar/{id}` |
| Staj | `GET /api/stajlar` | `POST /api/stajlar` | `GET /api/stajlar/{id}` | `PATCH /api/stajlar/{id}` | `DELETE /api/stajlar/{id}` |
| Yetkinlik | `GET /api/yetkinlikler` | `POST /api/yetkinlikler` | `GET /api/yetkinlikler/{id}` | `PATCH /api/yetkinlikler/{id}` | `DELETE /api/yetkinlikler/{id}` |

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

# İkinci Hafta API Taslağı

P2-09 için firma, staj ve yetkinlik kayıtlarının backend ile web ekranları arasında nasıl paylaşılacağını tanımlar. Alan adları ve zorunlu alanlar, veri sözlüğü ve ilişkisel şema kesinleşince gözden geçirilecek.

## Uç noktalar

| Kaynak | Listele | Oluştur | Getir | Güncelle | Sil |
| --- | --- | --- | --- | --- | --- |
| Firma | `GET /api/firmalar` | `POST /api/firmalar` | `GET /api/firmalar/{id}` | `PATCH /api/firmalar/{id}` | `DELETE /api/firmalar/{id}` |
| Staj | `GET /api/stajlar` | `POST /api/stajlar` | `GET /api/stajlar/{id}` | `PATCH /api/stajlar/{id}` | `DELETE /api/stajlar/{id}` |
| Yetkinlik | `GET /api/yetkinlikler` | `POST /api/yetkinlikler` | `GET /api/yetkinlikler/{id}` | `PATCH /api/yetkinlikler/{id}` | `DELETE /api/yetkinlikler/{id}` |

## Yanıtlar ve doğrulama

- Listeleme, getirme ve güncelleme `200`, oluşturma `201`, başarılı silme `204` döndürür. Kayıt yoksa `404` döner.
- Geçersiz form verileri için `400` ve ilgili alanın mesajı döner. Örnek: `{"hata":"Gecersiz veri","alanlar":{"ad":"Firma adı zorunludur."}}`.
- Bir firma silinmek istendiğinde ona bağlı staj varsa taslak davranış `409` döndürmek ve bağımlı kayıtları korumaktır. Bu kural, şema kesinleşirken ekiple teyit edilecek.
- Veri erişimi parametreli sorgular veya ORM ile çalışır. İlişkiler ve benzersizlik kuralları veritabanı kısıtlarıyla da korunur.

## İlk uçtan uca kontrol

Firma ekranında sentetik bir firma oluştur. Sayfayı yenile ve kaydın listede göründüğünü doğrula. Kaydı güncelle, ardından sil ve listeden kalktığını kontrol et. Zorunlu bir alan boş bırakıldığında formda ilgili hata mesajını göster.

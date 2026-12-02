# Staj ve Sektör Yetkinlik Haritası

Yazılım Geliştirme Dersi · Proje 2 · Grup 5

Bu web uygulaması, öğrencilerin yetkinliklerini kaydetmelerini ve bu yetkinlikleri staj pozisyonları ile sektör beklentileriyle karşılaştırmalarını amaçlar.

## Proje kapsamı

- Öğrenci profilleri ve öğrenci yetkinlikleri
- Firma, sektör ve staj pozisyonları
- Pozisyonlar için istenen yetkinlikler ve düzeyler
- Yetkinlik karşılaştırması, filtreleme ve raporlama

## Klasör yapısı

| Klasör | İçerik |
| --- | --- |
| `backend/` | Uygulama mantığı ve veri erişim katmanı |
| `frontend/` | Web ekranları ve formlar |
| `database/` | İlişkisel şema ve sentetik örnek veriler |
| `docs/` | Gereksinimler, ER diyagramı, teknik kararlar ve test belgeleri |

## İlk iki hafta

**1. hafta · Gereksinim analizi ve kavramsal tasarım.** Kullanıcı ihtiyaçları, kabul ölçütleri ve veri modeli netleştirilir. Kavramsal ER diyagramı için [Issue #1](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/1) kullanılır. Proje görevleri [GitHub Issues](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues) üzerinden izlenir.

**2. hafta · Veri tabanı ve temel web akışı.** İlişkisel şema ile örnek veri betikleri hazırlanır. Backend, firma, staj ve yetkinlik kayıtlarını ekleme, listeleme, güncelleme ve silme işlemlerini sağlar. [Issue #2](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/2) kapsamında geliştirilen web ekranlarıyla en az bir kullanıcı akışı uçtan uca doğrulanır.

- [Issue #3](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/3) · Gereksinimler ve veri sözlüğü (1. hafta)
- [Issue #4](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/4) · İlişkisel şema ve normalizasyon (2. hafta)
- [Issue #5](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/5) · Ön test planı ve veri bütünlüğü kontrol listesi (1. hafta)
- [Issue #6](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/6) · SQL şeması, örnek veri ve bütünlük testleri (2. hafta)
- [API taslağı](docs/api-taslagi.md) · Backend ile web ekranlarının bağlantısı (2. hafta)

## Belgeler

| Belge | İçerik |
| --- | --- |
| [01-paydaslar-ve-kullanici-hikayeleri.md](docs/01-paydaslar-ve-kullanici-hikayeleri.md) | Paydaşlar, personalar, kullanıcı hikâyeleri |
| [02-gereksinimler.md](docs/02-gereksinimler.md) | 13 işlevsel gereksinim, kabul kriterleri, 7 işlevsel olmayan gereksinim |
| [03-varliklar-ve-veri-sozlugu.md](docs/03-varliklar-ve-veri-sozlugu.md) | Varlıklar, alanlar, veri türleri, ilişkiler |
| [04-iliskisel-sema.md](docs/04-iliskisel-sema.md) | Anahtarlar, kısıtlar, indeksler, ilişki matrisi |
| [05-normalizasyon.md](docs/05-normalizasyon.md) | 1NF → 3NF analizi ve işlevsel bağımlılıklar |
| [06-test-plani.md](docs/06-test-plani.md) | Test planı, pozitif/negatif senaryolar, gereksinim incelemesi |
| [07-veri-butunlugu-kontrol-listesi.md](docs/07-veri-butunlugu-kontrol-listesi.md) | 50 maddelik bütünlük kontrol listesi, ilişki denetimi |
| [08-test-sonuclari.md](docs/08-test-sonuclari.md) | Çalıştırma sonuçları ve açık bulgular |

## Veri tabanını kurma ve testleri çalıştırma

Gereken: PostgreSQL 14 veya üstü (17.6 ile test edildi) ve `psql`.

**1. Veri tabanını oluştur.**

```bash
createdb -E UTF8 staj_yetkinlik
```

> **Önemli — yerel ayar (locale).** Sektör, firma, kategori ve yetkinlik
> adlarının büyük/küçük harf duyarsız benzersizliği `lower(ad)` üzerine kurulu
> benzersiz indekslerle sağlanır. Veri tabanı `C` yerel ayarıyla oluşturulursa
> `lower()` Türkçe harfleri küçültmez ve bu kural **hata vermeden** çalışmaz
> hale gelir. Veri tabanı UTF8 ve Türkçe/Unicode farkındalığı olan bir yerel
> ayarla oluşturulmalıdır. Ayrıntı: [06-test-plani.md](docs/06-test-plani.md), 2. bölüm.

**2. Şemayı ve örnek veriyi kur.** Sıra önemlidir; `schema.sql` tabloları silip
yeniden oluşturur, bu yüzden her çalıştırmasından sonra `seed.sql` tekrar
çalıştırılmalıdır.

```bash
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/schema.sql
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/seed.sql
```

`seed.sql` sonunda veri hacmi özeti yazdırır; `durum` sütununun tamamı `TAMAM`
olmalıdır.

**3. Testleri çalıştır.**

```bash
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/tests/01-butunluk-testleri.sql
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/tests/02-crud-ve-kabul-testleri.sql
```

Her betik sonunda bir özet tablo basar. Test betikleri tüm işlerini tek bir
işlem içinde yapıp `ROLLBACK` eder; **örnek veriyi değiştirmezler**, istenildiği
kadar tekrar çalıştırılabilirler.

102 testin tamamı geçmelidir (55 + 47). Özet tablosunda `BASARISIZ` satırı
görünüyorsa [08-test-sonuclari.md](docs/08-test-sonuclari.md) ile karşılaştır;
farklı bir yerel ayar kullanıyor olabilirsin.

| Dosya | İçerik |
| --- | --- |
| `database/schema.sql` | Tablolar, kısıtlar, indeksler, tetikleyici |
| `database/seed.sql` | Sentetik örnek veri (123 öğrenci, 32 firma, 62 staj) |
| `database/tests/00-yardimcilar.sql` | Ortak test yardımcıları (tek başına çalıştırılmaz) |
| `database/tests/01-butunluk-testleri.sql` | Bütünlük (negatif) testleri · 55 test |
| `database/tests/02-crud-ve-kabul-testleri.sql` | CRUD ve kabul kriteri testleri · 47 test |

## Teknoloji

Ekip kararı ([02-gereksinimler.md](docs/02-gereksinimler.md), 5. bölüm):

| Katman | Seçim |
| --- | --- |
| Veri tabanı | PostgreSQL |
| Backend | TypeScript + Node.js + Express |
| Frontend | Düz HTML / CSS / JavaScript |

Backend ve frontend tek sunucudan hizmet verir: Express hem `/api` uç noktalarını
sunar hem de `frontend/` klasöründeki sayfaları. Uygulamanın bağımlılıkları ve
çalıştırma adımları [PR #9](https://github.com/elanur-kilic/YG-Proje2-Grup5/pull/9)
birleştirildiğinde eklenecektir. Veri tabanı tarafı yukarıdaki bölümde
anlatılmıştır ve tek başına kurulabilir.

Geliştirme ve test için yalnızca sentetik örnek veriler kullanılır (NFR-06).

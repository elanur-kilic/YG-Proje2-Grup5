# Staj ve Sektör Yetkinlik Haritası

Yazılım Geliştirme Dersi · Proje 2 · Grup 5

**Canlı uygulama:** https://staj-yetkinlik-haritasi.vercel.app/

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
- [Issue #7](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/7) · Proje kurulumu ve ekip koordinasyonu (1. hafta)
- [Issue #8](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/8) · PostgreSQL erişimi ve temel CRUD (2. hafta)
- [API taslağı](docs/api-taslagi.md) · Backend ile web ekranlarının bağlantısı (2. hafta)

## Son iki hafta

**3. hafta · Sorgulama, bütünlük ve bütünleştirme.** JOIN sorguları, staj filtreleri, yetkinlik karşılaştırması ve raporlar API'ye bağlandı; API ve entegrasyon testleri yazıldı. [#12](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/12), [#13](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/13), [#14](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/14), [#15](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/15), [#16](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/16)

**4. hafta · Doğrulama, dokümantasyon ve teslim.** Firma–sektör ilişkisi öğretim elemanının geri bildirimiyle çoktan çoğa yapıldı, kalan uç noktalar ve ekranlar tamamlandı, belgeler ve sunum hazırlandı. [#18](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/18), [#19](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/19), [#20](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/20), [#21](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/21), [#22](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/22), [#27](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/27)

## Belgeler

**Uygulama demosu:** canlı adres ve denenecek adımlar [docs/demo.md](docs/demo.md)

| Belge | İçerik |
| --- | --- |
| [01-paydaslar-ve-kullanici-hikayeleri.md](docs/01-paydaslar-ve-kullanici-hikayeleri.md) | Paydaşlar, personalar, kullanıcı hikâyeleri |
| [02-gereksinimler.md](docs/02-gereksinimler.md) | 13 işlevsel gereksinim, kabul kriterleri, 7 işlevsel olmayan gereksinim |
| [03-varliklar-ve-veri-sozlugu.md](docs/03-varliklar-ve-veri-sozlugu.md) | Varlıklar, alanlar, veri türleri, ilişkiler |
| [04-iliskisel-sema.md](docs/04-iliskisel-sema.md) | Anahtarlar, kısıtlar, indeksler, ilişki matrisi |
| [Kavramsal ER diyagramı](docs/erdiagram.png) ([draw.io kaynağı](docs/er.drawio)) | Chen gösterimi: varlıklar, ilişkiler, kardinaliteler, anahtarlar |
| [Mantıksal ER diyagramı](docs/er-sema.md) | Dokuz tablo, yabancı anahtarlar (Mermaid) |
| [05-normalizasyon.md](docs/05-normalizasyon.md) | 1NF → 3NF analizi ve işlevsel bağımlılıklar |
| [06-test-plani.md](docs/06-test-plani.md) | Test planı, pozitif/negatif senaryolar, gereksinim incelemesi |
| [07-veri-butunlugu-kontrol-listesi.md](docs/07-veri-butunlugu-kontrol-listesi.md) | 54 maddelik bütünlük kontrol listesi, ilişki denetimi |
| [08-test-sonuclari.md](docs/08-test-sonuclari.md) | Veri tabanı test sonuçları ve açık bulgular |
| [09-sorgular.md](docs/09-sorgular.md) | JOIN sorguları, filtre senaryoları, karşılaştırma ve rapor sorguları (3. hafta) |
| [10-api-test-sonuclari.md](docs/10-api-test-sonuclari.md) | API testleri ve entegrasyon turu sonuçları (3. hafta) |
| [11-parametreli-sorgu-ve-veri-incelemesi.md](docs/11-parametreli-sorgu-ve-veri-incelemesi.md) | SQL enjeksiyonu ve sentetik veri incelemesi (NFR-05, NFR-06) |
| [12-izlenebilirlik-matrisi.md](docs/12-izlenebilirlik-matrisi.md) | Gereksinim – test – sonuç matrisi |
| [13-sunum-ve-demo-akisi.md](docs/13-sunum-ve-demo-akisi.md) | Canlı demo koşu kağıdı ve sunum bölümleri |
| [14-ekran-senaryolari.md](docs/14-ekran-senaryolari.md) | Ekran üzerinden işlevsel senaryolar, filtre ve rapor doğrulaması (ekran = SQL) |
| [Kurulum ve kullanım kılavuzu](docs/kurulum-ve-kullanim-kilavuzu.md) | Web ekranlarını çalıştırma ve kullanma |
| [Teknik rapor (PDF)](docs/teknik-rapor.pdf) ([kaynak](docs/teknik-rapor.md)) | Model, sorgular, mimari, test sonuçları ve sınırlamalar |
| [API uç noktaları](docs/api-taslagi.md) | Uç noktalar, parametreler, yanıtlar ve hata kodları |

## Yayınlama (Vercel + Neon PostgreSQL)

Ekranları (`frontend/`) Vercel doğrudan sunar; `/api/*` istekleri [api/index.mjs](api/index.mjs) üzerinden yereldekiyle aynı Express uygulamasına gider. Ayarlar [vercel.json](vercel.json) dosyasındadır, veri tabanı adresi `DATABASE_URL` ortam değişkeninden okunur.

Her yayında `npm run veri-kur` çalışır: boş veri tabanına şemayı ve sentetik örnek veriyi yükler, tablolar varsa dokunmaz. `main` dalına gelen her değişiklik kendiliğinden yayınlanır.

## Veri tabanını kurma ve testleri çalıştırma

Gereken: PostgreSQL 15 veya üstü ve `psql`. Kurulum PostgreSQL 16, 17.6 ve 18 ile denendi.

**0. PostgreSQL'i kur ve başlat** (bir kez).

| Sistem | Kurulum | Sunucuyu başlatma |
| --- | --- | --- |
| macOS (Homebrew) | `brew install postgresql@18` | `brew services start postgresql@18` |
| macOS (Postgres.app) | [postgresapp.com](https://postgresapp.com/) → Applications'a taşı | Uygulamayı aç → **Initialize** / **Start** |
| Windows | [postgresql.org/download/windows](https://www.postgresql.org/download/windows/) kurulum programı; `bin` klasörünü PATH'e ekle | Kurulumla hizmet olarak başlar |
| Ubuntu / Debian | `sudo apt install postgresql` | `sudo systemctl start postgresql` |

Kontrol: `psql --version` bir sürüm göstermeli, `pg_isready` "accepting connections" yazmalı.

**1. Veri tabanını oluştur.** Türkçe büyük/küçük harf kuralları için ICU `tr-TR` yerel ayarı kullanılır:

```bash
createdb -E UTF8 --locale-provider=icu --icu-locale=tr-TR -T template0 staj_yetkinlik
```

PostgreSQL ICU desteği olmadan derlendiyse (`--locale-provider` hatası verirse) işletim sisteminin Türkçe yerel ayarını kullan: `createdb -E UTF8 --locale=tr_TR.UTF-8 -T template0 staj_yetkinlik`. Windows'ta komutlara `-U postgres` ekle.

> **Önemli — yerel ayar (locale).** Sektör, firma, kategori ve yetkinlik
> adlarının büyük/küçük harf duyarsız benzersizliği `lower(ad)` üzerine kurulu
> benzersiz indekslerle sağlanır. Veri tabanı `C` yerel ayarıyla oluşturulursa
> `lower()` Türkçe harfleri küçültmez ve bu kural **hata vermeden** çalışmaz
> hale gelir. Veri tabanı UTF8 ve Türkçe/Unicode farkındalığı olan bir yerel
> ayarla oluşturulmalıdır. Ayrıntı: [06-test-plani.md](docs/06-test-plani.md), 2. bölüm.

**2. Şemayı ve örnek veriyi kur.** Bu komutları yalnızca yeni veya içeriği silinebilen yerel geliştirme veritabanında çalıştır. `schema.sql` tabloları silip yeniden oluşturur. Ardından `seed.sql` örnek kayıtları ekler.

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

114 testin tamamı geçmelidir (61 + 53). Özet tablosunda `BASARISIZ` satırı
görünüyorsa [08-test-sonuclari.md](docs/08-test-sonuclari.md) ile karşılaştır;
farklı bir yerel ayar kullanıyor olabilirsin.

**4. API testlerini çalıştır.** Uygulama çalışıyor olmalıdır (aşağıdaki
"Uygulamayı çalıştırma" bölümü). Bu betikler bağımlılık istemez; Node 22+
içindeki `fetch` yeterlidir.

```bash
node backend/tests/api-testleri.mjs
node backend/tests/entegrasyon-senaryolari.mjs
```

İlki 137 testin tamamını geçmelidir. 3. hafta sorgu uçları henüz yoksa bir
kısmı `ATLANDI` olarak işaretlenir; bu hata değildir, uç nokta eksikliğidir
ve özet çıktısında ayrıca listelenir. İkincisi kullanıcı akışlarını çalıştırır;
hangi senaryonun hangi eksik uç nokta yüzünden tamamlanamadığını listeler
([10-api-test-sonuclari.md](docs/10-api-test-sonuclari.md)). Her iki betik de
oluşturduğu kayıtları siler, örnek veriyi bozmaz.

| Dosya | İçerik |
| --- | --- |
| `database/schema.sql` | Tablolar, kısıtlar, indeksler, tetikleyici |
| `database/seed.sql` | Sentetik örnek veri (123 öğrenci, 16 sektör, 32 firma, 62 staj) |
| `database/tests/00-yardimcilar.sql` | Ortak test yardımcıları (tek başına çalıştırılmaz) |
| `database/tests/01-butunluk-testleri.sql` | Bütünlük (negatif) testleri · 61 test |
| `database/tests/02-crud-ve-kabul-testleri.sql` | CRUD ve kabul kriteri testleri · 53 test |
| `backend/tests/api-testleri.mjs` | API veri doğrulama, CRUD, filtre, karşılaştırma ve rapor testleri · 137 test |
| `backend/tests/entegrasyon-senaryolari.mjs` | Uçtan uca işlevsel senaryolar · 9 senaryo |
| `frontend/tests/ekran-senaryolari.py` | Ekran üzerinden senaryolar (isteğe bağlı, Python + Playwright) · 44 adım · [14](docs/14-ekran-senaryolari.md) |

## Teknoloji

Ekip kararı ([02-gereksinimler.md](docs/02-gereksinimler.md), 5. bölüm):

| Katman | Seçim |
| --- | --- |
| Veri tabanı | PostgreSQL |
| Backend | TypeScript + Node.js 22 veya üzeri + Express 5 |
| Frontend | Düz HTML / CSS / JavaScript |

## Uygulamayı çalıştırma

1. Yukarıdaki PostgreSQL kurulumunu tamamla.
2. Proje kökünden `cd backend` ile backend klasörüne geç ve `npm install` çalıştır.
3. `cp .env.example .env` ile yerel ayar dosyasını oluştur. `DATABASE_URL` değerini kendi geliştirme veritabanına göre düzenle. `.env` Git tarafından yok sayılır.
4. `npm start` ile TypeScript kodunu derle ve uygulamayı başlat. Ana sayfayı `http://127.0.0.1:3000/`, bağlantı kontrolünü `http://127.0.0.1:3000/api/saglik` adresinden aç. Yalnızca tipleri denetlemek için `npm run typecheck` kullan.

Express, `frontend/` içindeki sayfaları ve `/api/` uç noktalarını aynı adresten sunar. Frontend’i ayrı bir geliştirme sunucusunda çalıştırırsan `FRONTEND_ORIGIN` değerine o sunucunun tam adresini yaz.

Geliştirme ve test için yalnızca sentetik örnek veriler kullanılır (NFR-06).

Ekranların kullanımı ve sık karşılaşılan sorunlar için: [Kurulum ve kullanım kılavuzu](docs/kurulum-ve-kullanim-kilavuzu.md).

## Kurulum doğrulaması (P2-17)

Yukarıdaki adımlar boş bir veri tabanında baştan sona uygulanarak doğrulandı (PostgreSQL 16, ICU `tr-TR`; Node.js 22):

| Adım | Sonuç |
| --- | --- |
| `createdb … --icu-locale=tr-TR` | Veri tabanı oluştu |
| `schema.sql` | Çıkış kodu 0 · 9 tablo |
| `seed.sql` | Çıkış kodu 0 · özetin tamamı `TAMAM` |
| `database/sorgular.sql` | Çıkış kodu 0 · örnek sorgular çalıştı |
| `01-butunluk-testleri.sql` · `02-crud-ve-kabul-testleri.sql` | 61 + 53 test, hepsi geçti |
| `npm install` · `npm start` | `/api/saglik` → `{"durum":"hazır"}` |
| `api-testleri.mjs` · `entegrasyon-senaryolari.mjs` | 137 test geçti · 9 senaryonun 9'u tamam |
| `frontend/tests/ekran-senaryolari.py` | 44 adım, hepsi geçti |

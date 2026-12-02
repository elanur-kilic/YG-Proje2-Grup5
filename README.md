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
- [Issue #5](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/5) · Ön test planı (1. hafta)
- [Issue #7](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/7) · Proje kurulumu ve ekip koordinasyonu (1. hafta)
- [Issue #8](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/8) · PostgreSQL erişimi ve temel CRUD (2. hafta)
- [API taslağı](docs/api-taslagi.md) · Backend ile web ekranlarının bağlantısı (2. hafta)

## Teknoloji ve kurulum

Veri tabanı olarak PostgreSQL kullanılacak. [P2-08](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/6) kapsamında `schema.sql` ve `seed.sql` PostgreSQL için hazırlanacak ve boş bir PostgreSQL veri tabanında sırasıyla çalıştırılarak doğrulanacak.

Backend dili TypeScript, framework Express 5 ve çalışma ortamı Node.js 22 veya üzeridir. Frontend düz HTML, CSS ve JavaScript kullanır. Express, `frontend/` klasöründeki sayfaları ve `/api/` uç noktalarını aynı adresten sunar.

1. Yerel PostgreSQL’de bir geliştirme veritabanı oluştur. Ekip betikleri hazır olduğunda önce `schema.sql`, sonra `seed.sql` dosyasını bu veritabanında çalıştır.
2. Proje kökünden `cd backend` ile backend klasörüne geç. `npm install` ile bağımlılıkları yükle.
3. `cp .env.example .env` ile ayar dosyasını oluştur. `.env` içindeki `DATABASE_URL` değerini yerel bağlantı bilgilerine göre düzenle. `.env` Git tarafından yok sayılır.
4. `npm start` ile TypeScript kodunu derle ve yerel uygulamayı çalıştır. `http://127.0.0.1:3000/api/saglik` adresinden veritabanı bağlantısını kontrol et. Kayıt işlemleri için şemanın da yüklenmiş olması gerekir. Yalnızca tipleri kontrol etmek için `npm run typecheck` kullan.
5. `frontend/index.html` eklendiğinde ana sayfayı `http://127.0.0.1:3000/` adresinden aç. Diğer dosyalar da kendi yollarında açılır. Örneğin `frontend/firmalar.html` dosyasının adresi `/firmalar.html` olur.

Frontend kodu API’yi `fetch('/api/firmalar')` gibi göreli adreslerle çağırır. Aynı sunucu kullanıldığında `FRONTEND_ORIGIN` ayarı gerekmez. Yalnızca frontend’i geliştirme sırasında ayrı bir sunucuda açarsan bu değişkeni o sunucunun tam adresine ayarla.

Geliştirme ve test için sentetik örnek veriler kullanılır.

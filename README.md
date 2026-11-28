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
- [API taslağı](docs/api-taslagi.md) · Backend ile web ekranlarının bağlantısı (2. hafta)

## Teknoloji ve kurulum

İlişkisel veri tabanı kullanılacak. Backend, frontend ve veri tabanı araçları ekip kararıyla belirlenecek. Bağımlılıklar, veri tabanı kurulumu ve uygulamayı çalıştırma adımları bu kararın ardından eklenecek.

Geliştirme ve test için sentetik örnek veriler kullanılır.

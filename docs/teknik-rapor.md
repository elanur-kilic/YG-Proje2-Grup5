---
title: "Staj ve Sektör Yetkinlik Haritası"
subtitle: "Teknik Rapor · Yazılım Geliştirme Dersi · Proje 2 · Grup 5"
---

| | |
| --- | --- |
| **Grup** | G5 |
| **Üyeler ve roller** | Elanur Kılıç (Lider) · Muhammet Cihan Bayram (Analist) · Yunus Emre Demirci (Test/Kalite) · Murat Can Akyol (Dokümantasyon/Sunum) — herkes aynı zamanda geliştirici |
| **Depo** | <https://github.com/elanur-kilic/YG-Proje2-Grup5> |
| **Canlı uygulama** | <https://staj-yetkinlik-haritasi.vercel.app/> |
| **Görev** | P2-18 · Issue #20 |
| **Hazırlayan** | Murat Can Akyol (Dokümantasyon/Sunum); içerik ekibin `docs/` belgelerinden derlenmiştir |

# 1. Amaç ve kapsam

Staj ve Sektör Yetkinlik Haritası; öğrencilerin yetkinliklerini, staj ilanlarının ve sektörlerin beklentileriyle karşılaştıran bir web uygulamasıdır. Projenin ana öğrenme hedefi arayüzden çok **veri modelidir**: doğru varlıklar, ilişkiler, veri bütünlüğü, sorgular, filtreleme ve karar destekleyen raporlar.

Uygulamada:

- firma, staj ve yetkinlik kayıtları eklenir, listelenir, güncellenir ve silinir (CRUD);
- bir firma birden fazla sektörde faaliyet gösterebilir; her staj, firmanın sektörlerinden birine açılır;
- stajlar sektör, firma, şehir, çalışma şekli, kategori, yetkinlik ve öğrencinin düzeyine göre filtrelenir;
- bir öğrencinin yetkinlikleri bir stajla ya da bir sektörle karşılaştırılır (karşılanan / düzeyi yetersiz / eksik);
- iki rapor üretilir: en çok talep edilen yetkinlikler ve sektöre göre yetkinlik boşluğu.

Bütün veriler sentetiktir; gerçek kişi, öğrenci numarası veya firma kullanılmamıştır (NFR-06).

# 2. Paydaşlar ve kullanıcı senaryoları

| Paydaş | Sistemden beklentisi |
| --- | --- |
| Öğrenci (persona: Zeynep Arslan) | Yetkinliklerini düzeyleriyle kaydetmek, bir ilanla karşılaştırıp eksiklerini görmek |
| Staj koordinatörü (persona: Kemal Yıldırım) | Öğrencileri yetkinliğe göre bulmak; en çok talep edilen yetkinlikleri ve sektörlerdeki açığı görmek |
| Firma temsilcisi (persona: Burak Demir) | Firmayı, staj pozisyonunu ve beklediği yetkinlikleri yapılandırılmış biçimde tanımlamak |
| Öğretim elemanı | Veri modelinin, sorguların ve raporların doğruluğunu değerlendirmek |

Dokuz kullanıcı hikâyesi (US-01 – US-09) üç senaryoda toplanır: **S1** öğrenci yetkinlik profili, **S2** staj / pozisyon beklentisi, **S3** yetkinlik boşluğu analizi. Ayrıntı: `docs/01-paydaslar-ve-kullanici-hikayeleri.md`.

# 3. Gereksinimler

| Kimlik | Gereksinim | Öncelik |
| --- | --- | --- |
| FR-01 – FR-03 | Öğrenci profili, öğrenci yetkinlikleri, yetkinlik sözlüğü ve kategori | Zorunlu |
| FR-04 – FR-06 | Sektör, firma ve staj pozisyonu yönetimi | Zorunlu |
| FR-07 | Staj için beklenen yetkinlik ve minimum düzey | Zorunlu |
| FR-08 | Öğrenci–staj (ve sektör) yetkinlik karşılaştırması | Zorunlu |
| FR-09 / FR-10 | Staj filtreleme / yetkinliğe göre öğrenci filtreleme | Zorunlu |
| FR-11 / FR-12 | Rapor: en çok talep edilen yetkinlikler / sektöre göre boşluk | Zorunlu |
| FR-13 | Öğrenci yetkinlik profili özeti | İsteğe bağlı |

İşlevsel olmayan gereksinimler: **NFR-01** veri bütünlüğü veri tabanında da korunur, **NFR-02** silme davranışı ilişkiye uygun (RESTRICT / CASCADE), **NFR-03** listeleme, filtre ve raporlar 2 saniyenin altında, **NFR-04** alan bazında Türkçe hata mesajı, **NFR-05** parametreli sorgu, **NFR-06** yalnızca sentetik veri, **NFR-07** temiz ortamda kurulabilirlik. Kabul kriterleri: `docs/02-gereksinimler.md`.

# 4. Veri modeli

## 4.1 Kavramsal ER diyagramı

![Kavramsal ER diyagramı (Chen gösterimi). Çift çizgi tam katılımı, altı düz çizili öznitelik birincil anahtarı, kesikli çizgili öznitelik aday anahtarı gösterir.](erdiagram.png)

## 4.2 İlişkisel şema

| Tablo | Birincil anahtar | Yabancı anahtarlar | Aday anahtar |
| --- | --- | --- | --- |
| `sektor` | `sektor_id` | — | `ad` |
| `kategori` | `kategori_id` | — | `ad` |
| `yetkinlik` | `yetkinlik_id` | `kategori_id` | `ad` |
| `firma` | `firma_id` | — | `ad` |
| `firma_sektor` | (`firma_id`, `sektor_id`) | `firma_id`, `sektor_id` | — |
| `staj` | `staj_id` | `firma_id`; (`firma_id`, `sektor_id`) → `firma_sektor` | — |
| `ogrenci` | `ogrenci_id` | — | `ogrenci_no`, `eposta` |
| `ogrenci_yetkinlik` | (`ogrenci_id`, `yetkinlik_id`) | `ogrenci_id`, `yetkinlik_id` | — |
| `staj_yetkinlik` | (`staj_id`, `yetkinlik_id`) | `staj_id`, `yetkinlik_id` | — |

Üç çoktan çoğa ilişki vardır: **firma ↔ sektör**, **öğrenci ↔ yetkinlik** (öznitelik: `duzey`) ve **staj ↔ yetkinlik** (öznitelikler: `min_duzey`, `zorunlu_mu`). DDL: `database/schema.sql`; kısıt ve indeks listesi: `docs/04-iliskisel-sema.md`.

## 4.3 Model kararları

| Karar | Gerekçe |
| --- | --- |
| Yapay (`*_id`) birincil anahtarlar; doğal anahtarlar `UNIQUE` | Ad ve okul numarası değişebilir; değişince bağlı yabancı anahtarlar etkilenmez |
| Ara tablolarda bileşik birincil anahtar | "Bir öğrenciye aynı yetkinlik bir kez" kuralını ek kısıt yazmadan veri tabanı uygular |
| Firma ↔ sektör çoktan çoğa (`firma_sektor`) | Öğretim elemanının geri bildirimi: bir firma birden fazla sektörde faaliyet gösterebilir |
| Stajın sektörü stajda; bileşik FK `(firma_id, sektor_id) → firma_sektor` | Firmanın birden çok sektörü olduğunda stajın sektörü firmadan çıkarılamaz. Bileşik FK, stajın yalnızca firmanın sektörlerinden birine açılmasını ve stajı olan bir sektörün firmadan çıkarılamamasını veri tabanı düzeyinde garanti eder |
| "Aitse CASCADE, başvuruyorsa RESTRICT" | Öğrencinin yetkinlikleri öğrenciyle silinir; stajı olan firma, firması olan sektör, kullanılan yetkinlik silinemez (NFR-02) |
| Kategori ayrı tablo | Yazım farklarını önler, filtrede seçim listesi olarak kullanılır |
| Hesaplanan değerler saklanmaz | Uyum oranı, talep sayısı ve eksik oranı sorguyla hesaplanır; saklansaydı her düzey değişikliğinde güncellenmesi gerekirdi |
| Ad benzersizliği `lower(ad)` + ICU `tr-TR` yerel ayarı | "Finans" ile "finans" aynı ad sayılır; `C` yerel ayarında Türkçe harfler küçültülmez ve kural sessizce bozulur. E-posta ASCII olduğu için `COLLATE "C"` kullanılır |

# 5. Normalizasyon

Analiz, normalleştirilmemiş "staj ilanı" tablosundan başlar ve adım adım ilerler:

- **1NF:** Tekrarlayan "istenen yetkinlikler" grubu ayrı satırlara bölündü, ad/soyad atomik yapıldı.
- **2NF:** Bileşik anahtarın yalnızca bir parçasına bağlı alanlar (staj başlığı, yetkinlik adı) kendi tablolarına taşındı; `min_duzey` ve `duzey` anahtarın tamamına bağlı olduğu için ara tablolarda kaldı.
- **3NF:** Geçişli bağımlılıklar (firma şehri, sektör açıklaması) ayrıldı. `firma_id → sektor_id` bağımlılığı **yoktur** (firma çok sektörlüdür); bu yüzden sektörler `firma_sektor` ara tablosuna ayrıldı ve `staj.sektor_id` stajın kendi bilgisi olarak 3NF'yi bozmaz.
- **BCNF:** Her belirleyici bir aday anahtardır.

Ayrıntı ve işlevsel bağımlılık listesi: `docs/05-normalizasyon.md`.

# 6. Sorgular

Bütün sorgular `database/sorgular.sql` dosyasında tek kaynak olarak tutulur; backend aynı dosyayı okuyup parametreli olarak çalıştırır. Kullanıcı girdisi hiçbir zaman SQL metnine eklenmez, yalnızca `$1, $2 …` parametresi olarak gönderilir (NFR-05).

| Kod | Sorgu | Gereksinim | Birleştirmeler |
| --- | --- | --- | --- |
| S-01 | `staj_filtrele` | FR-09 | staj ⋈ firma, staj ⋈ sektor; yetkinlik/kategori için `EXISTS` |
| S-02/03 | `staj_karsilastir`, `staj_uyum_ozeti` | FR-08 | staj_yetkinlik ⋈ yetkinlik ⋈ kategori ⟕ ogrenci_yetkinlik |
| S-04 | `sektor_karsilastir` | FR-08 | staj_yetkinlik ⋈ staj, yetkinlik ⟕ ogrenci_yetkinlik |
| S-05 | `ogrenci_filtrele` | FR-10 | ogrenci_yetkinlik ⋈ ogrenci, yetkinlik |
| S-06 | `rapor_en_cok_talep` | FR-11 | staj_yetkinlik ⋈ staj ⋈ yetkinlik ⋈ kategori |
| S-07/08 | `rapor_sektor_boslugu`, `rapor_eksik_ogrenciler` | FR-12 | staj_yetkinlik ⋈ staj, yetkinlik ⟕ ogrenci_yetkinlik |
| S-09 | `profil_ozeti` | FR-13 | ogrenci ⋈ ogrenci_yetkinlik ⋈ yetkinlik ⋈ kategori |

İki önemli teknik: **İsteğe bağlı filtre kalıbı** `($1::int IS NULL OR s.sektor_id = $1)` ile tek sorgu bütün filtre birleşimlerini karşılar. **LEFT JOIN** karşılaştırmada zorunludur: Normal `JOIN` kullanılsaydı öğrencide hiç olmayan yetkinlik ("Eksik") sonuçtan kaybolurdu.

# 7. Mimari ve uygulama akışları

| Katman | Teknoloji | Klasör |
| --- | --- | --- |
| Veri tabanı | PostgreSQL (15+; 16, 17.6 ve 18 ile denendi) | `database/` |
| Backend | TypeScript, Node.js 22+, Express 5, `pg` | `backend/` |
| Ekranlar | Düz HTML, CSS, JavaScript | `frontend/` |

Express tek bir adreste hem `/api/…` uç noktalarını hem de `frontend/` sayfalarını sunar. Ekranlar API'yi göreli adreslerle (`fetch('/api/firmalar')`) çağırır.

**Yayın:** Uygulama Vercel'de, veri tabanı Neon PostgreSQL'de çalışır. Ekranları Vercel sunar; `/api/…` istekleri aynı Express uygulamasına gider (`api/index.mjs`, `vercel.json`). `main` dalına gelen her değişiklik yeniden yayınlanır.

**Ana akışlar:**

1. **Firma ve staj kaydı:** Firma, ad, şehir ve bir ya da daha fazla sektörle kaydedilir. Staj formunda firma seçilince sektör listesi o firmanın sektörlerine daralır.
2. **Veri doğrulama:** Hatalı alan formda alanın altında, genel hatalar (bağlı kayıt, sunucu) pencerede gösterilir. Aynı kurallar API'de ve veri tabanında da uygulanır.
3. **Filtreleme:** Seçilen filtreler VE ile birleşir; sonuç yoksa kullanıcıya mesaj gösterilir.
4. **Karşılaştırma:** Öğrenci numarası ve staj ya da sektör seçilir; uyum oranı ve yetkinlik bazında durum gösterilir.
5. **Raporlar:** En çok talep edilen yetkinlikler ve seçilen sektörün yetkinlik boşluğu, karar vermeyi destekleyen özet cümlesiyle gösterilir. Boşluk raporunda bir satıra tıklanınca o yetkinlikte eksik olan öğrenciler listelenir.
6. **Öğrenci profili ve beklentiler:** Öğrenci profilinden yetkinlik eklenir, düzeyi güncellenir; kategori özeti hemen yenilenir. Firma temsilcisi stajın beklediği yetkinlikleri staj satırındaki pencereden tanımlar. Koordinatör öğrencileri yetkinlik ve düzeye göre arar.

![Staj karşılaştırması: 900001 numaralı öğrenci × Backend Stajyeri, uyum %33](ekran-goruntuleri/06-karsilastirma-staj.png)

![Sektöre göre yetkinlik boşluğu raporu (Finans)](ekran-goruntuleri/09-bosluk-raporu.png)

![Öğrenci profili: yetkinlik ekleme, düzey güncelleme ve kategori özeti](ekran-goruntuleri/12-ogrenci-yetkinlikleri.png)

Ekranların ayrıntılı kullanımı: `docs/kurulum-ve-kullanim-kilavuzu.md`.

# 8. Test sonuçları

| Katman | Nasıl | Sonuç |
| --- | --- | --- |
| Veri tabanı · bütünlük (negatif) | Hatalı kayıt doğrudan SQL ile denenir; reddin **doğru kısıttan** gelmesi beklenir | 61 / 61 geçti |
| Veri tabanı · CRUD ve kabul | Kabul kriterleri sorgu sonuçlarıyla karşılaştırılır | 53 / 53 geçti |
| API | HTTP istekleriyle doğrulama, CRUD, filtre, karşılaştırma, rapor, güvenlik | 137 / 137 geçti |
| Entegrasyon | Uçtan uca kullanıcı akışları | 9 senaryonun 9'u tamam |
| Ekran | Gerçek tarayıcıda kullanıcı gibi; sonuç SQL çıktısıyla karşılaştırılır | 44 / 44 adım geçti |

**Toplam 251 otomatik test** (61 + 53 + 137) ve 44 ekran adımı; başarısız test yoktur. **Performans (NFR-03):** 123 öğrenci, 32 firma, 62 staj ve 1.350 öğrenci–yetkinlik kaydıyla rapor ve filtre sorguları 0,3–1,3 ms'de döndü (sınır 2.000 ms).

**Testlerin bulduğu ve düzeltilen hatalar:**

| Bulgu | Düzeltme |
| --- | --- |
| Türkçe yerel ayarda `lower('I')` noktasız "ı" verdiği için aynı e-posta iki kez kaydedilebiliyordu | E-posta benzersizliği `COLLATE "C"` ile |
| PostgreSQL 18'de RESTRICT ihlali 23503 yerine 23001 döndürüyor; bağlı stajı olan firma silinince 500 hatası | Backend iki kodu da tanır |
| Bir test koşulu mantıksal çelişki içerdiği için hiçbir şey sınamıyordu (`aktif_mi AND aktif_mi IS NOT TRUE`) | Test düzeltildi |
| `hidden` özniteliği sınıf stilleri tarafından eziliyordu | `[hidden] { display: none !important; }` |

Ayrıntı: `docs/08`, `docs/10`, `docs/12` (gereksinim–test matrisi) ve `docs/14` (ekran senaryoları).

# 9. Bilinen sınırlamalar

Zorunlu gereksinimlerin (FR-01 – FR-12) ve isteğe bağlı FR-13'ün tamamı uygulamadan çalışır; uygulamadan çalıştırılamayan kabul kriteri kalmadı (Issue #16 ile öğrenci, kategori ve sektör yönetimi, öğrenci yetkinlikleri, staj beklentileri, öğrenci filtresi ve rapor ayrıntısı eklendi). Bilinçli olarak kapsam dışında bırakılanlar:

- Giriş ve yetkilendirme yoktur; uygulama tek kullanıcılı bir demo olarak tasarlandı. Canlı adresi (https://staj-yetkinlik-haritasi.vercel.app/) bilen herkes kayıt ekleyip silebilir; bu yüzden yalnızca sentetik veri kullanılır. Gerçek kullanımda öğrenci yalnızca kendi profilini düzenleyebilmelidir.
- Harita görünümü yapılmadı; stajlar liste ve çoklu filtreyle sunulur.
- Ekran testleri masaüstü genişliğinde (1200×900) çalıştırıldı. Karşılaştırma sayfasının dar ekrandaki taşması teslim-v2 sonrasında düzeltildi; 360, 390 ve 768 px genişlikte bütün sayfalar elle kontrol edildi. Mobil genişlikler otomatik testlerde yoktur.
- Veriler sentetiktir; gerçek öğrenci bilgisi kullanılmadı (NFR-06).
- Rapor ve filtreler anlık hesaplanır, önbellek yoktur; mevcut veri boyutunda yanıtlar 2 ms'nin altındadır (NFR-03).

# 10. Ekip ve katkılar

| Üye | Rol | Başlıca çıktılar |
| --- | --- | --- |
| Elanur Kılıç | Lider | Depo ve görev düzeni, TypeScript/Express backend, CRUD, sorgu ve rapor uç noktaları, PR incelemeleri |
| Muhammet Cihan Bayram | Analist | Paydaşlar, gereksinimler, veri sözlüğü, ilişkisel şema ve normalizasyon belgeleri, şemanın 1. bölümü, sorgular |
| Yunus Emre Demirci | Test/Kalite | Şemanın 2. bölümü, sentetik veri, veri tabanı/API/entegrasyon testleri, test ve bütünlük belgeleri, demo akışı |
| Murat Can Akyol | Dokümantasyon/Sunum | Kavramsal ER diyagramı, web ekranları (yönetim, filtreler, karşılaştırma, raporlar), firma–sektör çoktan çoğa değişikliği, öğrenci/kategori/sektör yönetimi ve yetkinlik uçları (Issue #16), ekran senaryoları, kurulum ve kullanım kılavuzu, teknik rapor |

# 11. Kaynak belgeler

Bütün belgeler depodaki `docs/` klasöründedir: `01` paydaşlar · `02` gereksinimler · `03` veri sözlüğü · `04` ilişkisel şema · `05` normalizasyon · `06` test planı · `07` bütünlük kontrol listesi · `08` test sonuçları · `09` sorgular · `10` API test sonuçları · `11` parametreli sorgu incelemesi · `12` izlenebilirlik matrisi · `13` sunum ve demo · `14` ekran senaryoları · kurulum ve kullanım kılavuzu. Kurulum adımları: `README.md`.

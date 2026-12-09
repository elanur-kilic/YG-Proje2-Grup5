# API Veri Doğrulama Testleri ve Entegrasyon Turu

**Görev:** P2-13 · [Issue #14](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/14) ve P2-15 · [Issue #16](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/16)
**Hazırlayan:** Yunus Emre Demirci (Test/Kalite)
**Sürüm:** v1 · 3. hafta

[2. hafta testleri](08-test-sonuclari.md) kuralların **veri tabanı** seviyesinde
çalıştığını gösterdi. Bu belge aynı kuralların **uygulama (REST API)**
seviyesinde de uygulandığını ve kullanıcıya doğru HTTP durum kodu ile Türkçe
mesaj döndüğünü kayda geçirir.

Test planı: [06-test-plani.md](06-test-plani.md) · İzlenebilirlik: [12-izlenebilirlik-matrisi.md](12-izlenebilirlik-matrisi.md)

## 1. Özet

| | Sonuç |
| --- | --- |
| API testi | **53 / 53 geçti** |
| Entegrasyon senaryosu | 9 senaryo · **3 tamam, 6 engellendi, 0 hatalı** |
| Bulunan hata | **0** |
| Engel | 6 senaryo, eksik API uç noktası nedeniyle tamamlanamadı |

> **Bu bölüm ilk ölçümdür.** Belge dört ölçüm içerir ve her biri yazıldığı
> gibi bırakılmıştır; böylece bulguların nasıl kapandığı izlenebilir.
>
> | Ölçüm | Bölüm | Sonuç |
> | --- | --- | --- |
> | 1 · İlk tur | 1–6 | 53 API testi · 3 tamam / 6 engellendi |
> | 2 · PR #23 sonrası | 7 | 97 API testi · 6 tamam / 3 engellendi |
> | 3 · Firma–sektör M:N sonrası (`teslim-v1`) | 8 | 217 test · 6 tamam / 3 engellendi |
> | **4 · Issue #16 sonrası (güncel)** | **9** | **251 test · 9 tamam / 0 engellendi** |
>
> Güncel durum için [9. bölüme](#9-dördüncü-ölçüm--issue-16-sonrası-güncel) bakın.

**Sonuç.** Uygulamada yazılmış olan her şey doğru çalışıyor: Veri doğrulama,
referans bütünlüğü, silme kuralları, tekrarlı kayıt engeli ve yayın durumu
filtresi API üzerinden de beklendiği gibi davranıyor. Hiçbir senaryoda hatalı
davranış görülmedi.

Tamamlanamayan altı senaryonun ortak nedeni aynıdır: **3. haftada yazılan
sorgular ([`sorgular.sql`](../database/sorgular.sql)) henüz API uç noktalarına
bağlanmamıştır.** Sorgular SQL seviyesinde çalışıyor ve doğrulandı
([09-sorgular.md](09-sorgular.md)), ama uygulamadan erişilemiyor.

## 2. Test ortamı ve çalıştırma

| Öğe | Değer |
| --- | --- |
| Veri tabanı | PostgreSQL 17.6, UTF8, ICU `tr-TR` |
| Backend | TypeScript + Express 5, Node 24 |
| Örnek veri | `seed.sql` · 123 öğrenci, 32 firma, 62 staj |
| Adres | `http://127.0.0.1:3000` |

```bash
# 1) Veri tabanı
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/schema.sql
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/seed.sql

# 2) Uygulama (ayrı bir terminalde)
cd backend && npm start

# 3) Testler
node backend/tests/api-testleri.mjs
node backend/tests/entegrasyon-senaryolari.mjs
```

Her iki betik de bağımlılık istemez; Node 22+ içindeki `fetch` yeterlidir.
Oluşturdukları kayıtları sonunda silerler, örnek veriyi bozmazlar
(`TC-API-99` bunu doğrular). Başarısız test varsa çıkış kodu 1 olur.

> Adres farklıysa: `API_ADRES=http://127.0.0.1:4000 node backend/tests/api-testleri.mjs`

## 3. API testleri · 53 test (Issue #14)

| Grup | Kapsam | Test | Sonuç |
| --- | --- | --- | --- |
| 0 · Ön koşul | Uygulama ayakta, örnek veri yüklü | 3 | Geçti |
| A · Geçerli kayıt | Oluştur → oku → güncelle, `Location` başlığı (AC-05.1) | 4 | Geçti |
| B · Zorunlu alan | Boş, yalnızca boşluk ve eksik alanlar; hatalı alanın bildirilmesi | 5 | Geçti |
| C · Geçersiz FK | Var olmayan sektör, firma, kategori (AC-05.2, AC-03.1) | 3 | Geçti |
| D · Tekrarlı kayıt | Aynı ad, büyük/küçük harf farkıyla (AC-05.1, AC-03.2) | 3 | Geçti |
| E · Silme kısıtı | RESTRICT ve sayı içeren mesaj (AC-05.3, AC-03.3) | 5 | Geçti |
| F · Alan kuralı | Aralık, liste, tarih, biçim, izinsiz alan (AC-06.2, AC-06.3) | 6 | Geçti |
| G · Liste filtresi | Varsayılan yalnızca yayındaki ilanlar (AC-09.6) | 3 | Geçti |
| H · Öğrenci profili | Var olan, boş ve bulunmayan öğrenci (AC-02.1, AC-13.2) | 5 | Geçti |
| I · İstek biçimi | 404, 400, bozuk JSON, boş gövde (NFR-04) | 5 | Geçti |
| J · NFR-05 | SQL enjeksiyonu denemeleri | 5 | Geçti |
| K · NFR-06 | Veri minimizasyonu ve sentetik veri | 5 | Geçti |
| Z · Temizlik | Test kayıtlarının silindiği doğrulanır | 1 | Geçti |

### 3.1 Issue #14'ün istediği senaryolar

| İstenen | Karşılayan test | Sonuç |
| --- | --- | --- |
| Geçersiz yabancı anahtar | TC-API-03a/b/c | 400, hatalı alan adıyla |
| Boş zorunlu alan | TC-API-02a/b/c/d/e | 400, hatalı alan adıyla |
| Tekrarlı kayıt | TC-API-04a/b/c | 409 |
| **En az bir geçerli kayıt senaryosu** | TC-API-01a–d | 201 → 200 → 200 |
| Veri tabanı üzerinden sınama | `01-butunluk-testleri.sql` · 61 test | Geçti |

### 3.2 Dikkate değer doğrulamalar

**Kısıt adı → alan eşlemesi çalışıyor.** `TC-API-02e`, staj şehrine boş metin
gönderildiğinde hatanın `sehir` alanına eşlendiğini gösteriyor. Bu, 2. haftada
eklenen `ck_staj_sehir` kısıtının (B-10) `backend/app.ts` içindeki
`constraintFields` tablosuna doğru işlendiğini kanıtlar. Veri tabanı kısıtı ile
kullanıcıya gösterilen form hatası arasındaki zincir tam.

**Silme mesajları sayı içeriyor.** AC-03.3 ve AC-05.3 "kaç kayıtta kullanıldığı"
bilgisini istiyordu; 2. hafta raporunda bu bir Orta bulguydu (B-03). Artık hem
firma → staj hem de yetkinlik → (öğrenci + staj) için sayı üretiliyor
(TC-API-05c, TC-API-05e). **B-03 kapandı.**

**Varsayılan liste filtresi API'de de doğru.** AC-09.6 artık hem veri tabanı
(TC-09.6a) hem de uç nokta (TC-API-07a/b/c) seviyesinde sınanıyor.
**B-05 kapandı.**

## 4. Entegrasyon turu · 9 senaryo (Issue #16)

Issue #16 "en az beş işlevsel senaryo" istiyor. Dokuz kullanıcı akışı
çalıştırıldı. Her senaryo birden çok adımdan oluşur ve adımlar birbirinin
çıktısını kullanır.

| # | Senaryo | Gereksinim | Sonuç |
| --- | --- | --- | --- |
| S1 | Firma temsilcisi yeni staj pozisyonu açar | FR-05, FR-06, FR-07 | **Engellendi** · FR-07 |
| S2 | Hatalı form girişleri engellenir | NFR-01, NFR-04 | **Tamam** |
| S3 | Silme kuralları bağlı veriyi korur | NFR-02 | **Tamam** |
| S4 | Öğrenci yetkinlik profilini görüntüler | FR-01, FR-02, FR-13 | **Engellendi** · AC-13.1 |
| S5 | Yayındaki ve pasif ilanlar ayrı listelenir | FR-09 · AC-09.6 | **Tamam** |
| S6 | Yetkinlik sözlüğü yönetilir | FR-03 | **Engellendi** · kategori |
| S7 | Öğrenci yetkinliklerini bir ilanla karşılaştırır | FR-08 | **Engellendi** |
| S8 | Öğrenci ilanları sektör ve yetkinliğe göre filtreler | FR-09 | **Engellendi** |
| S9 | Koordinatör yetkinlik raporlarını görüntüler | FR-11, FR-12 | **Engellendi** |

**Üç senaryo baştan sona tamamlandı.** S2, S3 ve S5 kullanıcı akışı olarak
uygulamadan yürütülebiliyor ve her adımı doğru sonuç veriyor.

**Hiçbir senaryoda hatalı davranış görülmedi.** Engeller "yanlış çalışıyor"
değil, "henüz yok" anlamındadır.

### 4.1 Tamamlanan senaryoların ayrıntısı

**S2 · Hatalı form girişleri engellenir.** Boş firma adı reddedildi ve hatanın
`ad` alanında olduğu bildirildi; var olmayan sektöre firma bağlanamadı;
kontenjan 0 reddedildi; aynı ad büyük harfle bile ikinci kez eklenemedi.
NFR-04'ün istediği "hangi alanın neden hatalı olduğunu söyleyen Türkçe mesaj"
her adımda üretildi.

**S3 · Silme kuralları.** Bağlı stajı olan firma silinemedi ve mesaj staj
sayısını içerdi; staj silindikten sonra aynı firma silinebildi; silinen kayıt
listeden kalktı. NFR-02'deki RESTRICT zinciri uçtan uca doğrulandı.

**S5 · Yayın durumu.** Varsayılan listede hiç pasif ilan gelmedi; "pasif
ilanları da göster" seçeneği listeyi genişletti; iki sayı birbiriyle tutarlıydı
(tüm liste = aktif + pasif).

### 4.2 Engellerin ortak nedeni

| Engel | Eksik uç nokta | Hazır sorgu |
| --- | --- | --- |
| S1 · Pozisyona beklenen yetkinlik eklenemiyor (FR-07) | `POST /api/stajlar/{id}/yetkinlikler` | — |
| S4 · Profil kategori bazında özetlenemiyor (AC-13.1) | `GET /api/ogrenciler/{no}/ozet` | S-09 |
| S6 · Kategori yönetilemiyor (FR-03) | `/api/kategoriler` CRUD | — |
| S7 · Karşılaştırma yapılamıyor (FR-08) | `GET /api/karsilastirma` | S-02, S-03, S-04 |
| S8 · Sektör/yetkinlik filtresi yok (FR-09) | `GET /api/stajlar?sektor_id=...` | S-01 |
| S9 · Raporlar görüntülenemiyor (FR-11, FR-12) | `GET /api/raporlar/...` | S-06, S-07, S-08 |

Altısından dördü için SQL zaten yazılmış durumda ve doğrulanmış
([09-sorgular.md](09-sorgular.md), 9. bölümde uç nokta önerileri de var).
Kalan iki engel (FR-07 ara tablo yönetimi ve FR-03 kategori CRUD) için yeni
sorgu da gerekir.

Ayrıca **FR-04 (sektör yönetimi)** için de uç nokta yoktur. `/api/sektorler`
yalnızca listeleme sunar; bu yüzden AC-04.3'ün istediği "bağlı firma sayısı"
mesajı da üretilemez.

## 5. Bulgular

Hata bulunmadı. Aşağıdakiler eksik işlevlerdir.

| No | Önem | Bulgu | İlgili |
| --- | --- | --- | --- |
| A-01 | **Yüksek** | FR-08 karşılaştırması uygulamadan erişilemiyor. Projenin ana işlevi budur ve hoca belgesinde zorunludur | S7 · Issue #16 |
| A-02 | **Yüksek** | FR-11 ve FR-12 raporları uygulamadan erişilemiyor. "En az iki anlamlı rapor" zorunlu bir maddedir | S9 · Issue #16 |
| A-03 | Orta | FR-09 filtrelerinden yalnızca `pasifleri_goster` var. Sektör, firma, şehir, çalışma şekli, kategori ve yetkinlik filtreleri yok | S8 |
| A-04 | Orta | FR-07: Stajın beklenen yetkinlikleri uygulamadan tanımlanamıyor. `staj_yetkinlik` için uç nokta yok | S1 |
| A-05 | Orta | FR-03 kategori ve FR-04 sektör yönetimi uygulamadan yapılamıyor; yalnızca listeleme var. AC-04.3 mesajı da üretilemez | S6 |
| A-06 | Düşük | FR-13 profil özeti (AC-13.1) uygulamadan erişilemiyor. Ham yetkinlik listesi geliyor, kategori bazında özet yok | S4 |
| A-07 | Düşük | FR-02: Öğrenci yetkinliği ekleme/güncelleme/silme uç noktası yok. Profil yalnızca okunabiliyor | — |

2. hafta bulgularından **B-03 ve B-05 kapandı**. B-04 (öğrenci ve ara tablo uç
noktaları) kısmen kapandı: Öğrenci okuma ucu eklendi, ara tablolar hâlâ yok.
B-06 (AC-01.2 ayrı hata mesajları) için öğrenci yazma ucu olmadığından konu
henüz güncel değil.

## 6. Üçüncü hafta için öncelik önerisi

Kalan işler içinde en yüksek getiriyi veren sıralama:

1. **`GET /api/karsilastirma`** (S-02 + S-03) — projenin ana işlevi, sorgu hazır
2. **`GET /api/raporlar/en-cok-talep` ve `/sektor-boslugu`** (S-06, S-07) — zorunlu iki rapor, sorgu hazır
3. **`GET /api/stajlar` filtre parametreleri** (S-01) — sorgu hazır, mevcut uca parametre eklenerek yapılabilir
4. `GET /api/ogrenciler/{no}/ozet` (S-09) — sorgu hazır
5. `staj_yetkinlik` ve `kategori` CRUD — yeni geliştirme gerektirir

İlk dördü için SQL yazılmış ve doğrulanmış durumda; iş, sorguları uç noktalara
bağlamaktan ibarettir. Bu dördü tamamlanırsa engellenen altı senaryodan beşi
açılır ve zorunlu gereksinimlerin tamamı uygulamadan çalıştırılabilir hale gelir.

## 7. İkinci ölçüm · PR #23 sonrası

6. bölümdeki öncelik listesinin **ilk üç maddesi**
[PR #23](https://github.com/elanur-kilic/YG-Proje2-Grup5/pull/23) ile yapıldı:
`sorgular.sql`'deki hazır sorgular API uç noktalarına bağlandı. Aynı test
paketleri yeniden çalıştırıldı.

### 7.1 Değişen sonuçlar

| Ölçüm | İlk ölçüm | PR #23 sonrası |
| --- | --- | --- |
| API testi | 53 / 53 | **97 / 97** |
| Entegrasyon senaryosu | 3 tamam, 6 engellendi | **6 tamam, 3 engellendi** |
| Hatalı senaryo | 0 | **0** |
| Açık Yüksek bulgu | 2 | **0** |

### 7.2 Açılan senaryolar

| Senaryo | Gereksinim | Önce | Sonra |
| --- | --- | --- | --- |
| S7 · Öğrenci bir ilanla kendini karşılaştırır | FR-08 | Engellendi | **Tamam** |
| S8 · Öğrenci ilanları sektör/yetkinliğe göre filtreler | FR-09 | Engellendi | **Tamam** |
| S9 · Koordinatör raporları görüntüler | FR-11, FR-12 | Engellendi | **Tamam** |

### 7.3 Bulguların durumu

| No | Önem | Durum |
| --- | --- | --- |
| A-01 | Yüksek | **Kapandı** · `GET /api/karsilastirma` eklendi |
| A-02 | Yüksek | **Kapandı** · `/api/raporlar/en-cok-talep` ve `/sektor-boslugu` eklendi |
| A-03 | Orta | **Kapandı** · `GET /api/stajlar` yedi filtre parametresi aldı |
| A-04 | Orta | Açık · `staj_yetkinlik` uç noktası hâlâ yok (FR-07) |
| A-05 | Orta | Açık · kategori ve sektör yönetimi hâlâ yok (FR-03, FR-04) |
| A-06 | Düşük | Açık · profil özeti ucu hâlâ yok (AC-13.1) |
| A-07 | Düşük | Açık · öğrenci yetkinliği yazma ucu hâlâ yok (FR-02) |

Zorunlu gereksinimlerdeki en büyük açık kapandı. Kalan dördü de uç nokta
eksikliğidir, hatalı davranış değildir.

### 7.4 Yeni uçlar için eklenen testler

Bu uçların ileride bozulmadan kalması için 43 test `api-testleri.mjs`
paketine kalıcı olarak eklendi. Paket 53 → **97** teste çıktı.

| Grup | Kapsam | Test |
| --- | --- | --- |
| L · Filtre | Sektör, yetkinlik, düzey, boş sonuç, pasif dahil etme (AC-09.1–09.6) | 9 |
| M · Karşılaştırma | Üç durum ayrımı, uyum oranı, zorunlu uyarısı, 404'ler (AC-08.1–08.4) | 9 |
| N · Sektör karşılaştırması | 24 yetkinlik, 8/2/14 dağılımı, talep sayısı (AC-08.5) | 4 |
| O · Raporlar | Sütunlar, sıralama, sektöre daraltma, toplam öğrenci (FR-11, FR-12) | 8 |
| P · Yeni uç güvenliği | Parametre doğrulama, enjeksiyon denemeleri, AC-08.3 uç durumu | 13 |

**Atlama desteği.** Bu testler uç nokta yoksa `BASARISIZ` değil `ATLANDI`
sayılır. Böylece paket, uç noktalar eklenmeden önce de sonra da yeşil kalır;
"henüz yazılmamış" ile "yanlış çalışıyor" birbirine karışmaz. Atlanan testler
özet çıktısında ayrıca listelenir, sessizce geçmez.

### 7.5 Doğrulanan sayılar

Yeni uçların döndürdüğü değerler `sorgular.sql` üzerinden bağımsız sayımla
karşılaştırıldı, hepsi tuttu:

| Ölçüm | Değer |
| --- | --- |
| Finans sektöründe aktif staj | 10 |
| SQL bekleyen aktif staj → düzey 3 ile | 9 → 7 |
| Birleşik filtre (Finans + Uzaktan + Backend alanı) | 2 staj (13 ve 61) |
| 900001 × "Backend Stajyeri" uyum oranı | %33, zorunlu eksik uyarısı var |
| 900136 × Finans sektörü | 24 yetkinlik · 8 karşılanan / 2 yetersiz / 14 eksik |
| En çok talep edilen yetkinlik | Git · 10 staj |
| Finans sektöründe en büyük boşluk | C# · %87,0 |

### 7.6 Kalan iş

`sorgular.sql`'deki dokuz sorgudan altısı bağlandı. Kalan üçü hazır ama
kullanılmıyor:

| Sorgu | Gereksinim | Önerilen uç |
| --- | --- | --- |
| `ogrenci_filtrele` | FR-10 | `GET /api/ogrenciler?yetkinlik_id=&min_duzey=` |
| `rapor_eksik_ogrenciler` | AC-12.3 | `GET /api/raporlar/sektor-boslugu/{yetkinlik_id}/ogrenciler` |
| `profil_ozeti` | AC-13.1 | `GET /api/ogrenciler/{no}/ozet` |

Ayrıca karşılaştırma ve rapor uçlarının ekranı bu ölçüm sırasında henüz yoktu;
sonradan eklendi (`karsilastirma.html`, `raporlar.html`).

> 7.6'daki üç sorgunun tamamı Issue #16 kapsamında bağlandı. Bağlanan uçların
> adları buradaki önerilerden farklıdır; güncel liste 9. bölümdedir.

## 8. Üçüncü ölçüm · Firma–sektör çoktan çoğa sonrası

Öğretim elemanının geri bildirimiyle Firma–Sektör ilişkisi **1 : N**'den
**M : N**'ye çevrildi (`3a256c8`). Veri modeli değiştiği için test paketleri
genişletildi ve hepsi yeniden çalıştırıldı.

| Paket | #23 sonrası | Şimdi |
| --- | --- | --- |
| `01-butunluk-testleri.sql` | 55 | **61** |
| `02-crud-ve-kabul-testleri.sql` | 52 | **53** |
| `api-testleri.mjs` | 97 | **103** |
| **Toplam** | 204 | **217** |
| Entegrasyon senaryosu | 6 tamam · 3 engellendi | 6 tamam · 3 engellendi |
| **Başarısız test** | 0 | **0** |

**Ne değişti:** `firma.sektor_id` kaldırıldı, yerine `firma_sektor` ara tablosu
geldi. Firma artık birden çok sektörde olabiliyor. Stajın sektörü firmadan
türetilemediği için `staj.sektor_id` eklendi; keyfî değer yazılmasın diye
bileşik yabancı anahtar `fk_staj_firma_sektor` ile `firma_sektor` tablosuna
bağlandı. Yani stajın sektörü, firmanın gerçekten faaliyet gösterdiği
sektörlerden biri olmak zorunda — bunu veri tabanı garanti ediyor.

**API tarafında** firma oluşturma ve güncelleme artık tek `sektor_id` yerine
`sektorler` dizisi alıyor; staj oluştururken `sektor_id` zorunlu ve firmanın
sektörleriyle sınırlı. Yeni uç davranışları `TC-API-20a–f` ile sınanıyor.

Yeni kuralların tamamı ve hangi testle sınandıkları:
[12-izlenebilirlik-matrisi.md](12-izlenebilirlik-matrisi.md), 6. bölüm.
Kontrol listesine eklenen üç madde:
[07-veri-butunlugu-kontrol-listesi.md](07-veri-butunlugu-kontrol-listesi.md),
3. ve 4. bölüm.

**Teslim sürümü.** Bu ölçüm `teslim-v1` etiketindeki sürüme aittir
(`660798a`). Etiketli sürümde 217 otomatik testin tamamı geçiyor, 9
senaryonun 6'sı tamamlanıyor, 3'ü eksik uç noktalar nedeniyle bekliyor.

> **Bu bölüm tarihsel kayıttır.** Buradaki 6 tamam / 3 engellendi sonucu
> `teslim-v1` anındaki durumu anlatır. Kalan üç engel
> [PR #30](https://github.com/elanur-kilic/YG-Proje2-Grup5/pull/30) ile
> kapandı; güncel ölçüm 9. bölümdedir. Bölüm, firma–sektör değişikliğinin
> testlere etkisi izlenebilsin diye olduğu gibi bırakılmıştır.

## 9. Dördüncü ölçüm · Issue #16 sonrası (güncel)

7.6'daki kalan işlerin tamamı yapıldı: Üç sorgu (`ogrenci_filtrele`,
`rapor_eksik_ogrenciler`, `profil_ozeti`) uç noktalara bağlandı; öğrenci,
kategori ve sektör CRUD'u, öğrenci yetkinlikleri ve staj beklentileri için
yazma uçları eklendi. Karşılaştırma ve rapor ekranları da hazır.

| Paket | Firma–sektör sonrası (8. bölüm) | Şimdi |
| --- | --- | --- |
| `01-butunluk-testleri.sql` | 61 | **61** |
| `02-crud-ve-kabul-testleri.sql` | 53 | **53** |
| `api-testleri.mjs` | 103 | **137** |
| **Toplam** | 217 | **251** |
| Entegrasyon senaryosu | 6 tamam · 3 engellendi | **9 tamam · 0 engellendi** |
| **Başarısız test** | 0 | **0** |

Yeni testler: TC-API-21 (öğrenci), 22 (öğrenci yetkinliği ve profil özeti),
23 (sektör), 24 (kategori), 25 (staj beklentisi), 26 (öğrenci filtresi),
27 (rapor ayrıntısı). Uç adları 7.6'daki önerilerden farklıdır; güncel liste
[api-taslagi.md](api-taslagi.md) ve
[12-izlenebilirlik-matrisi.md](12-izlenebilirlik-matrisi.md), 6.2'dedir.

**Engellerin kapanışı.** 4.2'de "eksik uç nokta" diye kaydedilen üç engel,
test dosyalarında tek satır değişiklik yapılmadan kapandı. Senaryo betiği
zaten doğru adresleri çağırıyordu; uçlar yazılınca `ENGELLENDI` kendiliğinden
`TAMAM`'a döndü. `ENGELLENDI`/`HATALI` ayrımının amacı tam olarak buydu.

| Engel | Kapatan uç |
| --- | --- |
| S1 · FR-07 beklenen yetkinlik | `POST /api/stajlar/{id}/yetkinlikler` |
| S4 · AC-13.1 profil özeti | `GET /api/ogrenciler/{no}/ozet` |
| S6 · FR-03 kategori yönetimi | `POST /api/kategoriler` |

**Doğrulama.** Yukarıdaki sayılar bu belge yazılırken temiz bir veri tabanında
(`schema.sql` + `seed.sql`) yeniden ölçülmüştür: 61 + 53 + 137 = 251 test,
0 başarısız; 9 senaryo, 0 engel, 0 hatalı.


# Ön Test Planı ve Test Senaryoları

**Görev:** 1. hafta · Test/Kalite · [Issue #5](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/5)
**2. hafta SQL testleri:** [Issue #6](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/6)
**Hazırlayan:** Yunus Emre Demirci (Test/Kalite)
**Sürüm:** v1 · 1.–2. hafta

Bu belge neyin, nasıl ve hangi ölçütle test edileceğini tanımlar. Veri bütünlüğü
kontrol listesi ayrı belgededir: [07-veri-butunlugu-kontrol-listesi.md](07-veri-butunlugu-kontrol-listesi.md).
Çalıştırma sonuçları: [08-test-sonuclari.md](08-test-sonuclari.md).

| Sürüm | Tarih | Değişiklik |
| --- | --- | --- |
| v1 | 2. hafta | İlk sürüm. Gereksinim incelemesi, test senaryoları, 2. hafta SQL test planı |

## 1. Amaç ve kapsam

**Amaç.** [Gereksinimler belgesindeki](02-gereksinimler.md) her kabul kriterinin
(AC) gözlenebilir bir testle karşılandığını göstermek ve karşılanmayanları
kayıt altına almak.

**Kapsam içi (1.–2. hafta):**

- Gereksinimlerin ve kabul kriterlerinin test edilebilirlik incelemesi
- Veri tabanı seviyesinde bütünlük testleri (NFR-01, NFR-02)
- `schema.sql` ve `seed.sql` betiklerinin boş veri tabanında çalışması (NFR-07)
- Firma, staj ve yetkinlik CRUD işlemleri
- Kabul kriterlerinin SQL ile doğrulanması (FR-03, FR-05–FR-13)
- Rapor ve filtre sorgularının süre ölçümü (NFR-03)

**Kapsam dışı (3. haftaya kalanlar):**

- Web arayüzü ve form doğrulama testleri (NFR-04) — ekranlar henüz yok
- REST API uç nokta testleri — backend [PR #9](https://github.com/elanur-kilic/YG-Proje2-Grup5/pull/9) ile gelecek
- SQL enjeksiyon testleri (NFR-05) — parametreli sorgu incelemesi P2-14 ile
- Kullanıcı kabul testi ve uçtan uca senaryo

## 2. Test ortamı

| Öğe | Değer |
| --- | --- |
| Veri tabanı | PostgreSQL 17.6 |
| Karakter kümesi | UTF8 |
| Yerel ayar (locale) | ICU `tr-TR` |
| Veri hacmi | 123 öğrenci, 32 firma, 62 staj, 1.350 öğrenci–yetkinlik, 279 staj–yetkinlik |
| Veri kaynağı | `database/seed.sql` (tamamı sentetik, NFR-06) |

> **Kurulum şartı — yerel ayar.** Büyük/küçük harf duyarsız benzersizlik
> `lower(ad)` üzerine kurulu benzersiz indekslerle sağlanır. `lower()`
> davranışı veri tabanının yerel ayarına bağlıdır:
>
> | Yerel ayar | `lower('ÖRNEK YAZILIM')` | Sonuç |
> | --- | --- | --- |
> | ICU `tr-TR` veya Türkçe | `örnek yazılım` | Türkçe adlarda benzersizlik **çalışır** |
> | `C` | `Örnek yazilim` | Türkçe harfler küçülmez, benzersizlik **çalışmaz** |
>
> Veri tabanı Türkçe/Unicode farkındalığı olan bir yerel ayarla oluşturulmalıdır.
> Bu şart [04-iliskisel-sema.md](04-iliskisel-sema.md) 2.2'de not düşülmüştü;
> testlerle doğrulandı ve README'deki kurulum adımlarına eklendi (Bulgu B-02).
>
> Yerel ayarın ters yönde de etkisi vardır: Türkçe katlama ASCII büyük `I`
> harfini noktasız `ı`'ya çevirdiği için **e-posta** benzersizliğini bozar.
> Bu yüzden `uq_ogrenci_eposta` indeksi `COLLATE "C"` ile kurulur (Bulgu B-01).

Test betikleri ortamın yerel ayarını her çalıştırmada rapor başına yazar, böylece
sonuç farklı bir ortamda alınmışsa fark edilir.

## 3. İzlenebilirlik düzeni

Kimlikler [gereksinimler belgesindeki](02-gereksinimler.md) düzeni sürdürür:

```
FR-08  →  AC-08.1  →  TC-08.1a, TC-08.1b, TC-08.1c
NFR-01 →            →  TC-N01.1 ... TC-N01.14
NFR-03 →            →  TC-N03.1 ... TC-N03.5
```

- İşlevsel gereksinimin testi **TC-\<FR no\>.\<AC no\>\<harf\>** biçimindedir.
  Bir kabul kriteri birden çok testle karşılanıyorsa sonuna harf eklenir.
- İşlevsel olmayan gereksinimin testi **TC-N\<NFR no\>.\<sıra\>** biçimindedir.
- Her test, beklenen sonucu kısıt adıyla birlikte yazar. Böylece bir kayıt
  reddedildiğinde **hangi kuralın** çalıştığı doğrulanır; yalnızca "hata verdi"
  demek yeterli sayılmaz.

Testler iki SQL betiğindedir:

| Betik | İçerik | Test adedi |
| --- | --- | --- |
| `database/tests/01-butunluk-testleri.sql` | Negatif testler: hatalı kayıt giremez (NFR-01, NFR-02) | 61 |
| `database/tests/02-crud-ve-kabul-testleri.sql` | Pozitif testler: CRUD ve kabul kriterleri | 53 |
| `backend/tests/api-testleri.mjs` | API seviyesinde aynı kurallar + filtre, karşılaştırma, rapor, yazma uçları | 137 |
| **Otomatik test toplamı** | | **251** |
| `backend/tests/entegrasyon-senaryolari.mjs` | Uçtan uca kullanıcı akışları | 9 senaryo |
| `frontend/tests/ekran-senaryolari.py` | Tarayıcı: ekranın gösterdiği = SQL'in döndürdüğü | 44 adım |
| `database/tests/00-yardimcilar.sql` | Ortak yardımcı fonksiyonlar (tek başına çalıştırılmaz) | — |

## 4. Gereksinim incelemesi · Test edilebilirlik bulguları

[Issue #5](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/5) birinci maddesi:
Cihan'ın hazırladığı gereksinimler ve kabul ölçütleri **test edilebilirlik**
açısından incelendi. Genel değerlendirme olumludur: 13 FR'nin tamamı kabul
kriterine bağlanmış, kriterlerin çoğu gözlenebilir ve ölçülebilir yazılmış,
kısıt adları belgeyle şema arasında birebir eşleşiyor. Aşağıdakiler düzeltme
veya karar bekleyen noktalardır.

**Önem:** Yüksek = kabul kriteri karşılanmıyor · Orta = uygulanamaz ya da eksik
kalır · Düşük = belirsiz, karar gerekir.

| No | Önem | Konu | Bulgu | Önerilen işlem |
| --- | --- | --- | --- | --- |
| B-01 | **Yüksek** | AC-01.2 · `uq_ogrenci_eposta` | Türkçe yerel ayarda `lower('OGRENCI')` = `ogrencı` (noktasız ı) olduğu için `ZEYNEP.ARSLAN@OGRENCI.EXAMPLE` ile `zeynep.arslan@ogrenci.example` **farklı** sayılıyordu ve ikinci kayıt kabul ediliyordu. AC-01.2 bunların aynı adres sayılmasını istiyor. TC-01.2b ile yakalandı. | **Düzeltildi.** İndeks `lower(eposta COLLATE "C")` ile kuruldu; e-posta ASCII olduğu için ASCII katlama doğrudur. Ad alanlarına uygulanmadı |
| B-02 | Orta | NFR-07 · kurulum | Büyük/küçük harf duyarsız benzersizliğin çalışması veri tabanının yerel ayarına bağlı; bu şart README'de ve kurulum adımlarında yazılı değildi. `C` yerel ayarıyla kurulan bir veri tabanında `uq_firma_ad`, `uq_sektor_ad`, `uq_kategori_ad`, `uq_yetkinlik_ad` Türkçe adlarda sessizce çalışmaz | **Düzeltildi.** README'deki kurulum bölümüne uyarı eklendi; kurulum kılavuzunda da yer almalı |
| B-03 | Orta | AC-03.3, AC-04.3 · mesaj | Kriterler "kaç kayıtta kullanıldığı" / "bağlı firma sayısı" gösterilmesini istiyor. Veri tabanı RESTRICT ile yalnızca engeller, sayıyı vermez. Sayıyı backend hesaplamalı; şu an `backend/app.ts` bunu yalnızca firma→staj için yapıyor | Backend'de yetkinlik ve sektör silme için de sayım sorgusu eklenmeli (P2-09/P2-14) |
| B-04 | Orta | FR-01, FR-02, FR-07 · API | [API taslağı](api-taslagi.md) yalnızca firma, staj ve yetkinlik uç noktalarını tanımlıyor. `ogrenci`, `ogrenci_yetkinlik` ve `staj_yetkinlik` için uç nokta yok; backend'de de yok. Bu üç FR'nin API tarafı test edilemiyor | API taslağına öğrenci ve ara tablo uç noktaları eklenmeli |
| B-05 | Orta | AC-09.6 · varsayılan filtre | `GET /api/stajlar` tüm stajları döndürüyor; "varsayılan olarak yalnızca yayındaki ilanlar" kuralı backend'de uygulanmamış | Listeleme sorgusuna `aktif_mi` varsayılanı ve "pasifleri de göster" parametresi eklenmeli |
| B-06 | Düşük | AC-01.2 · hata mesajı | Kriter "Bu öğrenci numarası zaten kayıtlı" ve "Bu e-posta zaten kayıtlı" ayrımını istiyor. Backend tüm `23505` hatalarını tek bir genel mesaja çeviriyor. Kısıt adı (`uq_ogrenci_no` / `uq_ogrenci_eposta`) hata nesnesinde mevcut, ayrım yapılabilir | Kısıt adı → mesaj eşlemesi eklenmeli |
| B-07 | Düşük | AC-08.3 · yuvarlama | Uyum oranının yuvarlama kuralı yazılı değildi. Örnekteki 1/3 = %33,33 için "%33" yazılmış; tam sayıya yuvarlama varsayıldı | **Çözüldü.** AC-08.3'e "tam sayıya yuvarlanarak gösterilir" eklendi; testteki varsayımla aynı |
| B-08 | Düşük | AC-11.1 · tanım | "Bu yetkinliğe sahip öğrenci sayısı" düzeyden bağımsız mı, yoksa ortalama minimum düzeyi karşılayanlar mı? Testlerde düzeyden bağımsız sayım varsayıldı | **Çözüldü.** AC-11.1'de "düzeyinden bağımsız" ve "ortalama düzey iki ondalık" netleştirildi |
| B-09 | Düşük | AC-12.1 · tanım | "Toplam öğrenci sayısı" sistemdeki tüm öğrenciler mi, yoksa bir bölüm/sınıf süzgecinden geçenler mi? Tüm öğrenciler varsayıldı | **Çözüldü.** AC-12.1'de "sistemde kayıtlı tüm öğrenciler", oran bir ondalık olarak netleştirildi |
| B-10 | Düşük | `staj.sehir` | `firma.sehir` için `ck_firma_sehir` boş metin kısıtı var, `staj.sehir` için yoktu. Alan isteğe bağlı olduğu için NULL doğru; ancak `'   '` değeri saklanabiliyordu | **Düzeltildi.** `ck_staj_sehir` eklendi; TC-N01.15 (negatif) ve TC-N01.16 (NULL kabul edilir) ile sınandı |
| B-11 | Düşük | Depo düzeni | `README.md` `backend/` ve `frontend/` klasörlerini anlatıyor ama `main` dalında bu klasörler yok; yalnızca `p2-09-typescript-backend` dalında. Ayrıca bu dal `main`'den 2 commit geride olduğu için `database/schema.sql` dosyasını görmüyor | PR #9 birleştirilmeden önce `main` üzerine güncellenmeli |

**Olumlu bulunan noktalar** (incelemede doğrulandı):

- Kısıt adları belgede ve şemada birebir aynı. Negatif testlerde hangi kuralın
  çalıştığı hata mesajından doğrudan okunabiliyor. Bu, test yazımını belirgin
  biçimde kolaylaştırdı.
- Silme davranışı kuralı ("aitse CASCADE, başvuruyorsa RESTRICT") tutarlı
  uygulanmış; 7 yabancı anahtarın tamamı test edildi, sapma yok.
- `staj` tablosunda `sektor_id` bulunmaması (geçişli bağımlılığın önlenmesi)
  AC-05.4 testiyle doğrulandı: Firmanın sektörü değişince stajın sektörü de
  anında değişiyor, ikinci bir güncelleme gerekmiyor.
  > **Güncelleme:** Öğretim elemanının geri bildirimiyle firma–sektör ilişkisi
  > çoktan çoğa yapıldı (`firma_sektor`). Stajın sektörü artık firmadan
  > türetilemediği için `staj.sektor_id` eklendi ve bileşik yabancı anahtarla
  > (`fk_staj_firma_sektor`) firmanın sektörlerine bağlandı. AC-05.4 buna göre
  > yeniden yazıldı; testleri TC-05.4–TC-05.9 ve TC-API-20a–f.
- AC-08.1'deki sayısal örnek (Java 4 / SQL 2 / Git yok → %33) doğrudan teste
  çevrilebilecek kadar belirgin yazılmış.

## 5. Test senaryoları · Pozitif ve negatif

Her gereksinim için en az bir **pozitif** (geçerli veri kabul edilmeli) ve en az
bir **negatif** (geçersiz veri reddedilmeli) senaryo tanımlandı.

### 5.1 Negatif senaryolar — `01-butunluk-testleri.sql`

| Grup | Senaryo | Test | Beklenen |
| --- | --- | --- | --- |
| A · NOT NULL | Zorunlu alan hiç gönderilmez | TC-N01.1–TC-N01.5 | `23502`, ilgili sütun |
| B · Boş metin | Zorunlu alana `''` veya `'   '` yazılır; isteğe bağlı alanda NULL ile boş metin ayrımı | TC-N01.6–TC-N01.8, TC-N01.15, TC-N01.16, TC-05.1a/b, TC-01.3a, TC-06.1a | `ck_*_ad`, `ck_firma_sehir`, `ck_staj_baslik`, `ck_staj_sehir` |
| C · UNIQUE | Aynı değer ikinci kez, büyük/küçük harf farkıyla | TC-01.2a/b, TC-03.2a/b, TC-04.2, TC-05.1c/d | `uq_*` |
| D · CHECK | Aralık dışı düzey, geçersiz çalışma şekli, tutarsız tarih, `@`'siz e-posta, harf içeren öğrenci no | TC-01.3b–e, TC-02.3a/b, TC-06.2a–c, TC-06.3, TC-07.3, TC-05.1e | `ck_*` |
| E · FK | Var olmayan ebeveyn kimliğine bağlanma | TC-05.2, TC-N01.9–TC-N01.14 | `fk_*` |
| F · Bileşik PK | Aynı (öğrenci, yetkinlik) / (staj, yetkinlik) ikilisi iki kez | TC-02.2, TC-07.2 | `pk_ogrenci_yetkinlik`, `pk_staj_yetkinlik` |
| H · RESTRICT | Bağlı kaydı olan ana kaydı silme | TC-03.3a–c, TC-04.3, TC-05.3 | `fk_*`, silme engellenir |

### 5.2 Pozitif senaryolar — `02-crud-ve-kabul-testleri.sql`

| Gereksinim | Senaryo | Test |
| --- | --- | --- |
| FR-03 | Yetkinlik oluştur → kategorisiyle oku → güncelle → sil | TC-03.1, TC-03.1b, TC-03.1c |
| FR-05 | Firma oluştur → sektörüyle oku → güncelle → sil | TC-05.1g–j |
| FR-05 | Firmanın sektörü değişince stajları yeni sektörde görünür | TC-05.4 |
| FR-06 | Staj oluştur → firma adıyla listele → güncelle → sil | TC-06.1b–f |
| FR-07 | Beklenen yetkinlik ekle → düzeyi/zorunluluğu güncelle | TC-07.1, TC-07.4a/b |
| FR-08 | Karşılanan / düzeyi yetersiz / eksik ayrımı, uyum oranı, zorunlu uyarısı | TC-08.1a–c, TC-08.2, TC-08.3, TC-08.4 |
| FR-09 | Sektör, yetkinlik, çoklu, boş sonuç, düzey, aktiflik filtreleri | TC-09.1–TC-09.6b |
| FR-10 | Yetkinlik + minimum düzeye göre öğrenci listesi ve sıralaması | TC-10.1, TC-10.2 |
| FR-11 | Talep raporu sütunları, yalnızca aktif stajlar, sektöre daraltma, elle sayımla karşılaştırma | TC-11.1–TC-11.3 |
| FR-12 | Boşluk raporu sütunları, oran aralığı, sıralama, ayrıntı listesi | TC-12.1–TC-12.3 |
| FR-13 | Kategori bazlı özet; yetkinliği olmayan öğrencide boş özet | TC-13.1, TC-13.2 |
| NFR-01 | Sınır değerler (düzey 1 ve 5), NULL e-posta, boş tarihler kabul edilir | TC-02.3c, TC-05.1f, TC-06.2d |
| NFR-02 | Hiç kullanılmayan yetkinlik silinebilir | TC-03.3d |
| NFR-03 | FR-09, FR-10, FR-11, FR-12 sorgularının süresi ölçülür | TC-N03.1–TC-N03.5 |

### 5.3 Test tasarımında uygulanan kurallar

1. **Her test yalnızca bir kuralı sınar.** Örnek verideki Java ve Kotlin hem
   öğrencilerde hem stajlarda kullanıldığı için, bunlardan biri silinmeye
   çalışıldığında iki yabancı anahtar birden ihlal edilir ve hatayı hangisinin
   ürettiği belirsiz kalır. Bu yüzden `fk_oy_yetkinlik` ve `fk_sy_yetkinlik`
   için tek kullanıcısı olan yetkinlikler test içinde ayrıca üretilir.
2. **Her test yan etkisini geri alır.** Betikler tek bir işlem içinde çalışır
   ve sonunda `ROLLBACK` eder. Negatif testlerde beklenmedik biçimde kabul
   edilen kayıt, alt işlem geri alınarak temizlenir. Böylece betikler sırayla
   veya tek tek, defalarca çalıştırılabilir.
3. **Beklenen sonuç kısıt adıyla yazılır.** "Hata verdi" yeterli sayılmaz;
   hatanın doğru kuraldan geldiği doğrulanır.
4. **Sabit kimlik yazılmaz.** Testler `ogrenci_no`, `ad` gibi iş anahtarlarıyla
   kayıt bulur. Betikler, kimlik numaraları değişse de çalışır.
5. **Rastgelelik yoktur.** `seed.sql` modüler aritmetikle üretir; aynı veri her
   çalıştırmada aynıdır. Rapor sayıları elle yazılan sorguyla karşılaştırılabilir
   (AC-11.3).

## 6. İkinci haftanın SQL test planı

[Issue #5](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/5) dördüncü
maddesi. Aşağıdaki sıra uygulandı ve [Issue #6](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/6)
kapsamında yürütüldü.

| Adım | İş | Çıktı | Durum |
| --- | --- | --- | --- |
| 1 | Boş veri tabanında `schema.sql` çalıştır | Hatasız kurulum (NFR-07) | Tamam |
| 2 | `seed.sql` çalıştır, hacmi doğrula | NFR-03 hacmi (≥100/30/60/1000) | Tamam |
| 3 | Şema envanterini belgeyle karşılaştır | Kısıt/indeks/tetikleyici eşleşmesi | Tamam |
| 4 | Negatif bütünlük testleri | `01-butunluk-testleri.sql` | Tamam |
| 5 | CRUD ve kabul testleri | `02-crud-ve-kabul-testleri.sql` | Tamam |
| 6 | Süre ölçümü | TC-N03.\* | Tamam |
| 7 | Sonuç raporu ve hata bildirimi | [08-test-sonuclari.md](08-test-sonuclari.md) | Tamam |

**Çalıştırma sırası ve komutlar:**

```bash
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/schema.sql
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/seed.sql
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/tests/01-butunluk-testleri.sql
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/tests/02-crud-ve-kabul-testleri.sql
```

Test betikleri örnek veriyi değiştirmez; 3. ve 4. adım istenildiği kadar
tekrarlanabilir. `schema.sql` tabloları silip yeniden kurduğu için 1. adımdan
sonra 2. adım mutlaka tekrar çalıştırılmalıdır.

## 7. Giriş ve çıkış ölçütleri

**Giriş ölçütleri** (testlere başlamadan önce sağlanmalı):

- `schema.sql` ve `seed.sql` boş bir veri tabanında hatasız çalışır
- Şemadaki kısıt adları [04-iliskisel-sema.md](04-iliskisel-sema.md) ile birebir aynıdır
- Örnek veri NFR-03 hacmini karşılar

**Çıkış ölçütleri** (2. hafta tamamlanmış sayılması için):

- Tüm zorunlu FR'lerin kabul kriterleri için en az bir test vardır
- Yüksek önemli açık bulgu kalmamıştır
- Kalan bulgular GitHub Issues'ta kayıtlıdır ve önem derecesi verilmiştir
- Sonuç raporu depoya eklenmiştir

> **2. hafta sonundaki durum:** Çıkış ölçütleri sağlanmıştır. 102 testin tamamı geçiyor.
> Tek Yüksek bulgu (B-01) bulundu, düzeltildi ve yeniden çalıştırılarak
> doğrulandı. B-02, B-07, B-08, B-09 ve B-10 da kapatıldı. Kalan bulguların
> hiçbiri veri tabanı katmanında değildir; backend ve API taslağıyla ilgilidir
> ve GitHub Issues'ta kayıtlıdır.
> Ayrıntı: [08-test-sonuclari.md](08-test-sonuclari.md).
>
> **Güncel durum (4. hafta):** 251 otomatik testin, 9 senaryonun ve 44 ekran
> adımının tamamı geçiyor; 4. bölümdeki bulguların (B-01 – B-11) hepsi kapandı.
> Ayrıntı: [12-izlenebilirlik-matrisi.md](12-izlenebilirlik-matrisi.md).

## 8. Hata bildirim süreci

1. Başarısız test, `08-test-sonuclari.md` içine beklenen/gerçekleşen değerle
   birlikte yazılır.
2. GitHub Issues'ta yeni kayıt açılır. Başlık: `[Hata] <kısa özet>`.
3. Kayıt şu alanları içerir: ilgili FR/AC ve TC numarası, önem derecesi,
   yeniden üretme adımı (çalıştırılacak SQL), beklenen ve gözlenen davranış,
   önerilen düzeltme.
4. Düzeltme yapıldıktan sonra ilgili test yeniden çalıştırılır; sonuç kayda
   yorum olarak eklenir ve kayıt kapatılır.
5. Commit mesajlarına `Refs #<issue no>` eklenir.

## 9. Riskler

| Risk | Etki | Önlem |
| --- | --- | --- |
| Yerel ayar farkı nedeniyle testler farklı makinelerde farklı sonuç verir | Benzersizlik testleri yanıltıcı geçebilir | Betikler ortamın yerel ayarını rapora yazar; kurulum şartı belgelendi (B-02) |
| Arayüz ve API testleri 3. haftaya kaldı | NFR-04 ve NFR-05 doğrulanmadı | 3. hafta planına alındı; test senaryoları bu belgede hazır |
| Örnek veri değişirse rapor sayıları değişir | AC-11.3 karşılaştırması bozulur | `seed.sql` deterministiktir; testler sabit sayı yerine iki yoldan hesaplayıp karşılaştırır |
| Backend ile şema farklı dallarda ilerliyor | Birleştirmede çakışma | PR #9 `main` üzerine güncellenmeli (B-11) |

# Test Sonuçları · 2. Hafta

**Görev:** P2-08 · [Issue #6](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/6)
**Hazırlayan:** Yunus Emre Demirci (Test/Kalite)
**Çalıştırma tarihi:** 2026-12-02
**Sürüm:** v1

Test planı: [06-test-plani.md](06-test-plani.md) · Kontrol listesi: [07-veri-butunlugu-kontrol-listesi.md](07-veri-butunlugu-kontrol-listesi.md)

> **Bu belge 2. haftanın tarihsel kaydıdır.** Sayılar (102 test, 8 tablo) ve
> 6. bölümdeki "Açık" bulgular o günkü durumu gösterir. Sonrasında B-03 – B-06,
> B-11 ve ER-01 – ER-06 kapandı; güncel sonuç 251 test, 0 başarısızdır:
> [10-api-test-sonuclari.md](10-api-test-sonuclari.md), 9. bölüm ve
> [12-izlenebilirlik-matrisi.md](12-izlenebilirlik-matrisi.md).

## 1. Özet

| | Adet |
| --- | --- |
| Çalıştırılan test | **102** |
| Geçen | **102** |
| Kalan | **0** |
| Bulunan ve kapatılan bulgu | 1 Yüksek, 1 Orta, 4 Düşük |
| Açık bulgu | 3 Orta, 2 Düşük (hiçbiri veri tabanı katmanında değil) |
| ER diyagramı bulgusu | 2 Orta, 3 Düşük, 1 bilgi (diyagramda düzeltilecek) |

| Betik | Test | Geçen | Kalan |
| --- | --- | --- | --- |
| `database/tests/01-butunluk-testleri.sql` | 55 | 55 | 0 |
| `database/tests/02-crud-ve-kabul-testleri.sql` | 47 | 47 | 0 |

**Bulunan hata.** TC-01.2b, AC-01.2'deki "e-postada büyük/küçük harf farkı aynı
adres sayılır" kuralının sağlanmadığını ortaya çıkardı. Kök neden bulundu,
düzeltildi ve test yeniden çalıştırılarak doğrulandı. Ayrıntı 5. bölümde.

**Sonuç.** Veri tabanı katmanı gereksinimleri karşılıyor. `schema.sql` ve
`seed.sql` boş bir veri tabanında hatasız kuruluyor (NFR-07), hatalı kayıtlar
uygulamadan bağımsız olarak reddediliyor (NFR-01), silme davranışı kurallara
uyuyor (NFR-02) ve raporlar hedef veri hacminde 1 ms'nin altında dönüyor
(NFR-03). Kalan açık bulgular backend, API taslağı ve kabul kriteri tanımlarıyla
ilgilidir; 6. bölümde listelenmiştir.

## 2. Test ortamı

| Öğe | Değer |
| --- | --- |
| Veri tabanı | PostgreSQL 17.6 (x86_64-windows) |
| Karakter kümesi | UTF8 |
| Yerel ayar sağlayıcısı | ICU |
| ICU yerel ayarı | `tr-TR` |
| `lc_collate` / `lc_ctype` | `C` / `C` |

> Büyük/küçük harf duyarsız benzersizlik testlerinin sonucu yerel ayara
> bağlıdır ([06-test-plani.md](06-test-plani.md), 2. bölüm). Test betikleri
> ortamın yerel ayarını her çalıştırmada rapor başına yazar.

## 3. Çalıştırma

```bash
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/schema.sql
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/seed.sql
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/tests/01-butunluk-testleri.sql
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/tests/02-crud-ve-kabul-testleri.sql
```

Dört adım da çıkış kodu `0` ile tamamlandı. Boş bir veri tabanında, baştan sona,
elle düzeltme yapılmadan çalıştı. **NFR-07 karşılanıyor.**

### 3.1 Şema envanteri kontrolü

Kurulan veri tabanındaki nesneler [04-iliskisel-sema.md](04-iliskisel-sema.md)
ile tek tek karşılaştırıldı. **Fark bulunmadı.**

| Nesne | Beklenen | Oluşan |
| --- | --- | --- |
| Birincil anahtar | 8 | 8 |
| Yabancı anahtar | 7 | 7 (silme davranışları da uygun) |
| CHECK kısıtı | 20 | 20 |
| Benzersizlik (kısıt + indeks) | 6 | 6 |
| Başarım indeksi (`ix_*`) | 5 | 5 |
| Tetikleyici | 1 | 1 |

NULL kabul eden sütunlar da veri sözlüğüyle birebir uyuyor:
`sektor.aciklama`, `yetkinlik.aciklama`, `firma.web_sitesi`, `firma.eposta`,
`staj.aciklama`, `staj.sehir`, `staj.baslangic_tarihi`, `staj.bitis_tarihi`,
`staj.son_basvuru_tarihi`.

### 3.2 Örnek veri hacmi (NFR-03)

| Tablo | Üretilen | NFR-03 hedefi | Durum |
| --- | --- | --- | --- |
| `sektor` | 8 | — | Tamam |
| `kategori` | 8 | — | Tamam |
| `yetkinlik` | 34 | — | Tamam |
| `firma` | 32 | ≥ 30 | Tamam |
| `ogrenci` | 123 | ≥ 100 | Tamam |
| `staj` | 62 | ≥ 60 | Tamam |
| `ogrenci_yetkinlik` | 1.350 | ≥ 1.000 | Tamam |
| `staj_yetkinlik` | 279 | — | Tamam |

Tüm veri sentetiktir; gerçek öğrenci numarası, ad veya iletişim bilgisi
kullanılmamıştır. E-posta ve web adresleri ayrılmış `.example` alan adını
kullanır. **NFR-06 karşılanıyor.**

## 4. Kabul kriteri doğrulamaları

### 4.1 FR-08 · AC-08.1 karşılaştırması (çalıştırma çıktısı)

Örnek veride 900001 Zeynep Arslan (Java 4, SQL 2) ile "Backend Stajyeri"
(Java min 3, SQL min 3, Git min 2) karşılaştırıldı:

```
 yetkinlik | min_duzey | zorunlu_mu | ogrenci_duzeyi |      durum
-----------+-----------+------------+----------------+-----------------
 Git       |         2 | f          |                | Eksik
 Java      |         3 | t          |              4 | Karşılanan
 SQL       |         3 | t          |              2 | Düzeyi yetersiz
```

| Kriter | Beklenen | Gözlenen | Sonuç |
| --- | --- | --- | --- |
| AC-08.1 | Java karşılanan, SQL yetersiz, Git eksik | Aynı | Geçti |
| AC-08.2 | Eksikler ayrı satırlarda | 900003 ile 3 satır / 3 eksik | Geçti |
| AC-08.3 | Uyum oranı %33 | 33 | Geçti |
| AC-08.4 | Zorunlu eksikse uyarı | SQL zorunlu ve karşılanmıyor → uyarı | Geçti |

Belgedeki sayısal örnek, örnek veriyle **birebir** üretildi.

### 4.2 FR-11 · En çok talep edilen yetkinlikler (ilk 5)

| Yetkinlik | Talep eden staj | Ortalama min. düzey | Sahip öğrenci |
| --- | --- | --- | --- |
| Java | 9 | 3,22 | 40 |
| Kotlin | 9 | 3,00 | 40 |
| SQL | 9 | 2,89 | 41 |
| Docker | 8 | 2,88 | 40 |
| Linux | 8 | 3,25 | 40 |

AC-11.3 gereği Java'nın talep sayısı, rapordan bağımsız olarak elle yazılan bir
sayım sorgusuyla da hesaplandı; iki sonuç da **9** çıktı (TC-11.3).
Yalnızca yayındaki (`aktif_mi = doğru`) stajların sayıldığı TC-11.1b ile
doğrulandı.

### 4.3 FR-12 · Finans sektörü yetkinlik boşluğu (ilk 5)

| Yetkinlik | En düşük min. | Toplam öğrenci | Eksik öğrenci | Eksik oranı |
| --- | --- | --- | --- | --- |
| C# | 4 | 123 | 107 | %87,0 |
| Pandas | 3 | 123 | 100 | %81,3 |
| PostgreSQL | 3 | 123 | 100 | %81,3 |
| CI/CD | 3 | 123 | 99 | %80,5 |
| Flutter | 3 | 123 | 99 | %80,5 |

"Eksik" tanımı [02-gereksinimler.md](02-gereksinimler.md) 5. bölüm 4. karara
göre uygulandı: Öğrenci yetkinliğe hiç sahip değilse veya düzeyi, o sektördeki
ilanların istediği **en düşük** minimum düzeyin altındaysa eksik sayılır.

### 4.4 NFR-03 · Süre ölçümleri

| Test | Sorgu | Süre | Sınır | Sonuç |
| --- | --- | --- | --- | --- |
| TC-N03.1 | FR-11 raporu | 0,3 ms | 2.000 ms | Geçti |
| TC-N03.2 | FR-12 raporu | 0,8 ms | 2.000 ms | Geçti |
| TC-N03.3 | FR-09 çoklu filtre | 0,2 ms | 2.000 ms | Geçti |
| TC-N03.4 | FR-10 öğrenci filtresi | 0,2 ms | 2.000 ms | Geçti |

Ölçümler NFR-03'ün istediği veri hacminde yapıldı (TC-N03.5 ile doğrulandı).
Sınırın çok altında kalınması, [normalizasyon analizinin](05-normalizasyon.md)
7. bölümündeki "performans sorunu ölçülmeden denormalizasyon yapılmayacak"
kararını destekliyor: Şu an denormalizasyona gerek yok.

## 5. Bulunan hata · TC-01.2b (düzeltildi)

| | |
| --- | --- |
| **Test** | TC-01.2b |
| **Gereksinim** | FR-01 · AC-01.2 |
| **Önem** | **Yüksek** — kabul kriteri karşılanmıyordu |
| **Bulgu** | B-01 |
| **İlgili nesne** | `uq_ogrenci_eposta` (`database/schema.sql`, 1. bölüm) |
| **Durum** | **Düzeltildi** · test yeniden çalıştırıldı, geçti |

**Beklenen.** AC-01.2: "E-postada büyük/küçük harf farkı aynı adres sayılır."
`zeynep.arslan@ogrenci.example` kayıtlıyken
`ZEYNEP.ARSLAN@OGRENCI.EXAMPLE` ile ikinci kayıt açılamamalı,
`uq_ogrenci_eposta` ihlali dönmeli.

**Gözlenen.** Kayıt **kabul edildi**. Aynı e-posta adresi sistemde iki kez
bulunabiliyor.

**Yeniden üretme.**

```sql
INSERT INTO ogrenci (ogrenci_no, ad, soyad, eposta, bolum, sinif)
VALUES ('901003', 'Baska', 'Ogrenci', 'ZEYNEP.ARSLAN@OGRENCI.EXAMPLE',
        'Bilgisayar Mühendisliği', 2);
-- Beklenen: uq_ogrenci_eposta ihlali.  Gözlenen: INSERT 0 1
```

**Kök neden.** Benzersiz indeks `lower(eposta)` üzerine kurulu. Türkçe yerel
ayarda `lower()` ASCII büyük `I` harfini **noktasız `ı`** harfine çevirir:

```sql
SELECT lower('ZEYNEP.ARSLAN@OGRENCI.EXAMPLE');
--> zeynep.arslan@ogrencı.example      (ı, noktasız)

SELECT lower('ZEYNEP.ARSLAN@OGRENCI.EXAMPLE' COLLATE "C");
--> zeynep.arslan@ogrenci.example      (i, doğru)
```

`ogrencı` ile `ogrenci` farklı metinler olduğu için indeks çakışma görmüyor.

Bu, Türkçe harf katlamasının **doğru ama yanlış yerde** uygulanmasıdır: Firma
ve sektör adları için Türkçe katlama istenen davranıştır; e-posta adresleri ise
ASCII'dir ve ASCII kurallarıyla katlanmalıdır.

**Uygulanan düzeltme.** `database/schema.sql` 1. bölümde tek satır:

```sql
-- Önce
CREATE UNIQUE INDEX uq_ogrenci_eposta ON ogrenci (lower(eposta));

-- Sonra: E-posta ASCII'dir, ASCII katlaması uygulanmalı.
-- Türkçe yerel ayarda lower('I') = 'ı' olduğu için COLLATE "C" gerekir.
CREATE UNIQUE INDEX uq_ogrenci_eposta ON ogrenci (lower(eposta COLLATE "C"));
```

Değişiklik `ogrenci` tablosuna ait olduğu için 1. bölümün sahibi
(Muhammet Cihan Bayram) bilgilendirilmelidir. Gerekçe ve uyarı, satırın üstüne
yorum olarak da yazıldı.

**Doğrulama.** Düzeltmeden sonra şema ve örnek veri sıfırdan kuruldu, iki test
betiği de yeniden çalıştırıldı:

| Test | Önce | Sonra |
| --- | --- | --- |
| TC-01.2b · e-posta harf duyarsız benzersiz | BASARISIZ | **GECTI** |
| TC-05.1c · firma adı harf duyarsız benzersiz | GECTI | GECTI |
| TC-05.1d · firma adı Türkçe I/ı | GECTI | GECTI |
| Toplam | 99/100 | **100/100** |

Son iki satır önemlidir: Düzeltmenin yan etkisi olmadığını, yani ad alanlarının
Türkçe harf katlamasının bozulmadığını gösterirler.

**Not — `ad` alanlarına uygulanmamalı.** Aynı değişiklik `uq_firma_ad`,
`uq_sektor_ad`, `uq_kategori_ad`, `uq_yetkinlik_ad` için yapılırsa ters etki
yapar: `C` yerel ayarında `lower()` Türkçe harfleri hiç küçültmez, bu
indeksler Türkçe adlarda çalışmaz hale gelir. Ölçüm:

```sql
SELECT lower('ÖRNEK YAZILIM A.Ş.'),              -- örnek yazılım a.ş.  (doğru)
       lower('ÖRNEK YAZILIM A.Ş.' COLLATE "C");  -- Örnek yazilim a.Ş.  (bozuk)
```

Bu yüzden düzeltme yalnızca `uq_ogrenci_eposta` ile sınırlı tutuldu ve
`schema.sql` içine bu uyarı yorum olarak eklendi.

## 6. Bulguların durumu

[06-test-plani.md](06-test-plani.md) 4. bölümdeki inceleme bulgularının durumu:

| No | Önem | Konu | Durum |
| --- | --- | --- | --- |
| B-01 | Yüksek | `uq_ogrenci_eposta` AC-01.2'yi sağlamıyordu | **Düzeltildi** · 5. bölüm |
| B-02 | Orta | Kurulum adımlarında yerel ayar şartı yok | **Düzeltildi** · README'ye eklendi |
| B-03 | Orta | AC-03.3 / AC-04.3 sayı mesajı backend'de yok | Açık · P2-09'a bağlı |
| B-04 | Orta | Öğrenci ve ara tablolar için API uç noktası yok | Açık · API taslağı güncellenmeli |
| B-05 | Orta | AC-09.6 varsayılan aktif filtresi backend'de yok | Açık · P2-09'a bağlı |
| B-06 | Düşük | AC-01.2 ayrı hata mesajları üretilmiyor | Açık · P2-09'a bağlı |
| B-07 | Düşük | AC-08.3 yuvarlama kuralı tanımsızdı | **Çözüldü** · AC-08.3 netleştirildi (`f808602`) |
| B-08 | Düşük | AC-11.1 "sahip öğrenci" tanımı belirsizdi | **Çözüldü** · AC-11.1 netleştirildi (`f808602`) |
| B-09 | Düşük | AC-12.1 "toplam öğrenci" tanımı belirsizdi | **Çözüldü** · AC-12.1 netleştirildi (`f808602`) |
| B-10 | Düşük | `staj.sehir` boş metin kısıtı yoktu | **Düzeltildi** · `ck_staj_sehir` + TC-N01.15, TC-N01.16 |
| B-11 | Düşük | PR #9 `main`'den 2 commit geride | Açık · birleştirmeden önce |

B-07, B-08 ve B-09'da verilen tanımlar test betiklerindeki varsayımlarla
birebir aynı olduğu için testlerde değişiklik gerekmedi. B-10 için kısıt
`docs/04-iliskisel-sema.md` 2.2'ye eklendikten sonra şemaya ve testlere işlendi.

### 6.1 Kavramsal ER diyagramı bulguları

Diyagram `a923ee9` ile depoya eklendi ve denetlendi. Altı bulgu
[07-veri-butunlugu-kontrol-listesi.md](07-veri-butunlugu-kontrol-listesi.md)
2.5'te ayrıntılı. Özet:

| No | Önem | Bulgu |
| --- | --- | --- |
| ER-01 | Orta | `kategori` varlığı ve Kategori–Yetkinlik ilişkisi diyagramda yok |
| ER-02 | Orta | `staj` zayıf varlık olarak çizilmiş; güçlü varlıktır |
| ER-03 | Düşük | Adlandırma veri sözlüğüyle uyuşmuyor (`seviye`/`duzey` vb.) |
| ER-04 | Düşük | Öznitelikler büyük ölçüde eksik |
| ER-05 | Düşük | Anahtar gösterimi tutarsız |
| ER-06 | Bilgi | `docs/.DS_Store` yanlışlıkla eklenmiş |

Bu bulgular **diyagramda** düzeltilir; şemada değişiklik gerektirmezler.
Diyagramdaki kardinaliteler ve ilişki yapısı şemayla uyumludur.

## 7. GitHub Issue kayıtları

İlk iki kayıt **bilgilendirme amaçlıdır**: Hata bulundu, düzeltildi ve
doğrulandı. Ekibin haberi olması için açılıp doğrudan kapatılabilir ya da
yalnızca grupta paylaşılabilir. Son iki kayıt **açıktır**.

### Issue 1 · `[Hata · düzeltildi] uq_ogrenci_eposta büyük/küçük harf farkını yakalamıyordu (AC-01.2)`

> **Önem:** Yüksek · **Durum:** Düzeltildi · **İlgili:** FR-01, AC-01.2, TC-01.2b · **Refs #6**
>
> `zeynep.arslan@ogrenci.example` kayıtlıyken
> `ZEYNEP.ARSLAN@OGRENCI.EXAMPLE` ile ikinci öğrenci kaydı açılabiliyordu.
> AC-01.2 bunların aynı adres sayılmasını istiyor.
>
> **Kök neden:** `uq_ogrenci_eposta` indeksi `lower(eposta)` üzerine kuruluydu.
> Türkçe yerel ayarda `lower('I')` = `'ı'` olduğu için `OGRENCI` → `ogrencı`
> oluyor ve çakışma görülmüyordu.
>
> **Yeniden üretme (düzeltme öncesi):**
> `database/tests/01-butunluk-testleri.sql` çalıştırılır, TC-01.2b satırı
> `BASARISIZ` dönerdi.
>
> **Uygulanan düzeltme:** `lower(eposta COLLATE "C")`. Yalnızca e-posta
> indeksine uygulandı; ad alanlarına uygulanmamalı (gerekçe
> `docs/08-test-sonuclari.md`, 5. bölüm ve `schema.sql` içindeki yorum).
>
> **Doğrulama:** 100/100 test geçiyor. Ad benzersizliği testleri (TC-05.1c,
> TC-05.1d) de geçmeye devam ediyor, yani yan etki yok.

### Issue 2 · `[Belge · düzeltildi] Kurulum adımlarına veri tabanı yerel ayar şartı eklendi`

> **Önem:** Orta · **Durum:** Düzeltildi · **İlgili:** NFR-07, B-02 · **Refs #6**
>
> Büyük/küçük harf duyarsız benzersizlik `lower(ad)` indeksleriyle sağlanıyor
> ve davranışı yerel ayara bağlı. `C` yerel ayarıyla kurulan bir veri
> tabanında `uq_firma_ad`, `uq_sektor_ad`, `uq_kategori_ad`, `uq_yetkinlik_ad`
> Türkçe adlarda **sessizce** çalışmıyor; hata vermediği için fark edilmiyor.
>
> README'deki "Veri tabanını kurma ve testleri çalıştırma" bölümüne uyarı
> olarak eklendi. Murat'ın hazırlayacağı kurulum kılavuzunda da yer almalı.

### Issue 3 · `[Eksik] Öğrenci ve ara tablolar için API uç noktası tanımlı değil`

> **Önem:** Orta · **İlgili:** FR-01, FR-02, FR-07, B-04 · **Refs #6, #8**
>
> `docs/api-taslagi.md` yalnızca firma, staj ve yetkinlik uç noktalarını
> tanımlıyor; `backend/app.ts` de aynı üç kaynağı sunuyor. `ogrenci`,
> `ogrenci_yetkinlik` ve `staj_yetkinlik` için uç nokta yok. Bu üç gereksinimin
> API tarafı test edilemiyor.
>
> Ayrıca aynı dosyada: AC-09.6'nın istediği "varsayılan olarak yalnızca
> yayındaki ilanlar" filtresi `GET /api/stajlar` içinde uygulanmamış (B-05) ve
> AC-01.2'nin istediği ayrı hata mesajları üretilmiyor (B-06).

### Issue 4 · `[Karar · çözüldü] Kabul kriterlerinde netleşmesi gereken üç tanım`

> **Önem:** Düşük · **Durum:** Çözüldü · **İlgili:** AC-08.3, AC-11.1, AC-12.1 · **Refs #3**
>
> Üç tanım `f808602` ile netleştirildi:
>
> 1. **AC-08.3** uyum oranı tam sayıya yuvarlanarak gösterilir.
> 2. **AC-11.1** "sahip öğrenci" düzeyden bağımsızdır; ortalama minimum düzey
>    iki ondalık basamağa yuvarlanır.
> 3. **AC-12.1** "toplam öğrenci" sistemde kayıtlı tüm öğrencilerdir; eksik
>    oranı bir ondalık basamağa yuvarlanır.
>
> Tanımlar test betiklerindeki varsayımlarla birebir aynı olduğu için testlerde
> değişiklik gerekmedi.

### Issue 5 · `[İnceleme] Kavramsal ER diyagramında altı bulgu`

> **Önem:** 2 Orta, 3 Düşük, 1 bilgi · **İlgili:** P2-04 · **Refs #1**
>
> `docs/erdiagram.png` şema ve veri sözlüğüyle karşılaştırıldı. Kardinaliteler
> ve ilişki yapısı doğru; aşağıdakiler diyagramda düzeltilmeli:
>
> - **ER-01 (Orta):** `kategori` varlığı ve Kategori–Yetkinlik (1:N) ilişkisi yok
> - **ER-02 (Orta):** `staj` zayıf varlık, `açar` tanımlayıcı ilişki olarak
>   çizilmiş; `staj` güçlü varlıktır
> - **ER-03 (Düşük):** Adlandırma veri sözlüğüyle uyuşmuyor
> - **ER-04 (Düşük):** Öznitelikler büyük ölçüde eksik
> - **ER-05 (Düşük):** Anahtar gösterimi tutarsız
> - **ER-06 (Bilgi):** `docs/.DS_Store` yanlışlıkla eklenmiş, silinmeli
>
> Ayrıntı ve gerekçeler: `docs/07-veri-butunlugu-kontrol-listesi.md`, 2.4 ve 2.5.

## 8. İzlenebilirlik matrisi

| Gereksinim | Kabul kriteri | Test | Sonuç |
| --- | --- | --- | --- |
| FR-01 | AC-01.2 (öğrenci no) | TC-01.2a | Geçti |
| FR-01 | AC-01.2 (e-posta) | TC-01.2b | Geçti (B-01 düzeltmesinden sonra) |
| FR-01 | AC-01.3 | TC-01.3a–e | Geçti |
| FR-01 | AC-01.4 | TC-01.4 | Geçti |
| FR-02 | AC-02.2 | TC-02.2 | Geçti |
| FR-02 | AC-02.3 | TC-02.3a–c | Geçti |
| FR-02 | AC-02.4 | TC-02.4, TC-02.4b | Geçti |
| FR-03 | AC-03.1 | TC-03.1, TC-N01.10 | Geçti |
| FR-03 | AC-03.2 | TC-03.2a, TC-03.2b | Geçti |
| FR-03 | AC-03.3 | TC-03.3a–d | Geçti (mesaj kısmı B-03) |
| FR-04 | AC-04.2 | TC-04.2 | Geçti |
| FR-04 | AC-04.3 | TC-04.3 | Geçti (mesaj kısmı B-03) |
| FR-05 | AC-05.1 | TC-05.1a–j | Geçti |
| FR-05 | AC-05.2 | TC-05.2 | Geçti |
| FR-05 | AC-05.3 | TC-05.3, TC-05.3b | Geçti |
| FR-05 | AC-05.4 | TC-05.4 | Geçti |
| FR-06 | AC-06.1 | TC-06.1a–f | Geçti |
| FR-06 | AC-06.2 | TC-06.2a–d | Geçti |
| FR-06 | AC-06.3 | TC-06.3 | Geçti |
| FR-06 | AC-06.4 | TC-06.4 | Geçti |
| FR-07 | AC-07.1 | TC-07.1 | Geçti |
| FR-07 | AC-07.2 | TC-07.2 | Geçti |
| FR-07 | AC-07.3 | TC-07.3 | Geçti |
| FR-07 | AC-07.4 | TC-07.4a, TC-07.4b | Geçti |
| FR-08 | AC-08.1 | TC-08.1a–c | Geçti |
| FR-08 | AC-08.2 | TC-08.2 | Geçti |
| FR-08 | AC-08.3 | TC-08.3 | Geçti (B-07) |
| FR-08 | AC-08.4 | TC-08.4 | Geçti |
| FR-09 | AC-09.1–AC-09.6 | TC-09.1–TC-09.6b | Geçti (API tarafı B-05) |
| FR-10 | AC-10.1, AC-10.2 | TC-10.1, TC-10.2 | Geçti |
| FR-11 | AC-11.1–AC-11.3 | TC-11.1–TC-11.3 | Geçti (B-08) |
| FR-12 | AC-12.1–AC-12.3 | TC-12.1–TC-12.3 | Geçti (B-09) |
| FR-13 | AC-13.1, AC-13.2 | TC-13.1, TC-13.2 | Geçti |
| NFR-01 | — | TC-N01.1–TC-N01.16 | Geçti |
| NFR-02 | — | TC-01.4, TC-06.4, TC-03.3a–d, TC-04.3, TC-05.3 | Geçti |
| NFR-03 | — | TC-N03.1–TC-N03.5 | Geçti |
| NFR-06 | — | 3.2 bölümü | Geçti |
| NFR-07 | — | 3. bölüm | Geçti |
| NFR-04 | — | — | 3. haftaya kaldı (ekran yok) |
| NFR-05 | — | — | 3. haftaya kaldı (P2-14) |

## 9. Üçüncü hafta için öneriler

1. **PR #9 `main` üzerine güncellensin.** Dal şu an `database/schema.sql`
   dosyasını görmüyor; birleştirme öncesi rebase gerekiyor (B-11).
2. **Backend eksikleri kapatılsın:** öğrenci ve ara tablo uç noktaları (B-04),
   AC-09.6 varsayılan aktif filtresi (B-05), AC-01.2 / AC-03.3 / AC-04.3 için
   kısıt adına göre ayrıntılı hata mesajları (B-03, B-06).
3. **ER diyagramı güncellensin** (ER-01 … ER-06). Özellikle `kategori`
   varlığının eklenmesi ve `staj`ın güçlü varlık olarak çizilmesi.
4. **API testleri eklensin.** Bu belgedeki kabul kriterleri SQL seviyesinde
   doğrulandı; aynı kriterler uç nokta seviyesinde de sınanmalı (NFR-04, NFR-05).
5. **Form doğrulama testleri** ekranlar geldiğinde yazılsın; senaryolar
   [06-test-plani.md](06-test-plani.md) 5. bölümde hazır.
6. **Test betikleri sürdürülsün.** Şema değiştiğinde
   [07-veri-butunlugu-kontrol-listesi.md](07-veri-butunlugu-kontrol-listesi.md)
   ilgili satırı ve karşılık gelen test güncellenmeli. B-01, test yazılmasaydı
   fark edilmeyecek bir hataydı; kısıtların yalnızca "var olması" değil, doğru
   davrandığının da sınanması gerekir.

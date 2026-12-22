# Gereksinim – Test – Sonuç Matrisi

**Görev:** P2-16 · [Issue #18](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/18)
**Hazırlayan:** Yunus Emre Demirci (Test/Kalite)
**Sürüm:** v1 · 4. hafta

Her zorunlu işlevsel gereksinimi en az bir test senaryosuyla eşleştirir ve
sonucunu kaydeder. Kimlik düzeni [gereksinimler belgesindeki](02-gereksinimler.md)
düzeni sürdürür:

```
FR-08  →  AC-08.1  →  TC-08.1a / TC-API-14b / S7
```

## 1. Özet

| | Adet |
| --- | --- |
| Zorunlu işlevsel gereksinim | 12 (FR-01 – FR-12) |
| İsteğe bağlı gereksinim | 1 (FR-13) |
| Testle eşleşen gereksinim | **13 / 13** |
| Otomatik test | **251** (61 + 53 + 137) |
| Entegrasyon senaryosu | 9 · **9 tamam**, 0 engellendi |
| Ekran senaryosu (tarayıcı) | 44 adım · hepsi geçti ([14](14-ekran-senaryolari.md)) |
| **Başarısız test** | **0** |
| Uygulamadan çalıştırılamayan kabul kriteri | **0** · Issue #16'nın eksik uçları ve ekranları eklendi (7. bölüm) |

> **Matris güncel durumu gösterir.** Satırlar hangi kriterin ne zaman ve
> neyle karşılandığını taşır: "#23 ile açıldı", "#30 ile açıldı" gibi.
> Ölçümlerin karşılaştırması 5. (PR #23), 6. (firma–sektör M:N) ve
> 7. (Issue #16) bölümlerdedir.

### Test paketleri

| Paket | Katman | Test | Sonuç |
| --- | --- | --- | --- |
| `database/tests/01-butunluk-testleri.sql` | Veri tabanı · negatif | 61 | 61 geçti |
| `database/tests/02-crud-ve-kabul-testleri.sql` | Veri tabanı · pozitif | 53 | 53 geçti |
| `backend/tests/api-testleri.mjs` | REST API | 137 | 137 geçti |
| **Otomatik test toplamı** | | **251** | **251 geçti · 0 başarısız** |
| `backend/tests/entegrasyon-senaryolari.mjs` | Uçtan uca akış | 9 senaryo | 9 tamam · 0 engellendi |
| `frontend/tests/ekran-senaryolari.py` | Tarayıcı · ekran = SQL | 44 adım | 44 geçti |

### Durum değerleri

| Durum | Anlamı |
| --- | --- |
| **Geçti** | Test çalıştırıldı, beklenen sonuç alındı |
| **Geçti (VT)** | Kuralın **veri tabanı katmanında** sınandığı satır (SQL testi) |
| **Geçti** · #23 / #16 ile açıldı | O PR'da uç nokta veya ekran gelince çalışır hale gelen satır |
| **Engellendi** | Gereken uç nokta/ekran olmadığı için çalıştırılamıyordu — *artık hiçbir satırda yok*, yalnızca 4. ve 5. bölümlerdeki tarihsel kayıtlarda geçer |

Bir kabul kriterinin hem "Geçti (VT)" hem "Geçti" satırı olması normaldir:
Aynı kural iki katmanda ayrı ayrı sınanır. Test planının temel savı budur —
formda engellenen bir şey veri tabanında engellenmiyorsa, formu atlayan ilk
istek veriyi bozar ([06-test-plani.md](06-test-plani.md), 2. bölüm).

## 2. Matris

### FR-01 · Öğrenci profili yönetimi

| AC | Test | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| AC-01.1 | TC-API-08a, S4 | Kayıtlı öğrenci okunabilir | 200, ad/bölüm/yetkinlikler döndü | Geçti |
| AC-01.1 | TC-API-21a–b, E8.1 | Form ile öğrenci kaydı | 201, öğrenci listede görünür | **Geçti** · #16 ile açıldı |
| AC-01.2 | TC-API-21c–d, E8.2–8.3 | Tekrarlanan alan ekranda belirtilir | 409 + `ogrenci_no` / `eposta` alan hatası | **Geçti** · #16 ile açıldı |
| AC-01.4 | TC-API-21g, E8.4 | Silinen öğrencinin yetkinlikleri de silinir | 204, yetim kayıt 0 | **Geçti** · #16 ile açıldı |
| AC-01.2 | TC-01.2a | Aynı öğrenci no ile ikinci kayıt engellenir | `uq_ogrenci_no` ihlali | Geçti (VT) |
| AC-01.2 | TC-01.2b | E-postada harf farkı aynı adres sayılır | `uq_ogrenci_eposta` ihlali | Geçti (VT) |
| AC-01.3 | TC-01.3a–e | Boş alan ve 1–4 dışı sınıf reddedilir | `ck_ogrenci_*` ihlalleri | Geçti (VT) |
| AC-01.4 | TC-01.4 | Öğrenci silinince yetkinlikleri de silinir | önce > 0, sonra 0 | Geçti (VT) |

### FR-02 · Öğrenci yetkinliklerinin yönetimi

| AC | Test | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| AC-02.1 | TC-API-08b, S4 | Yetkinlik düzeyiyle listelenir | `Java:4, SQL:2` | Geçti |
| AC-02.2 | TC-02.2 | Aynı yetkinlik ikinci kez eklenemez | `pk_ogrenci_yetkinlik` ihlali | Geçti (VT) |
| AC-02.3 | TC-02.3a/b/c | Düzey 1–5 dışına çıkamaz, sınırlar kabul edilir | `ck_oy_duzey` ihlali / kabul | Geçti (VT) |
| AC-02.4 | TC-02.4, TC-02.4b | Güncellemede tarih yenilenir, yanlış değer ezilir | yenilendi / ezildi | Geçti (VT) |
| AC-02.1–02.4 | TC-API-22a–h, S4, E9.1–9.5 | Profilden yetkinlik ekleme, düzey güncelleme, çıkarma | Tekrar 409, düzey 6 → 400, tarih yenilendi | **Geçti** · #16 ile açıldı |

### FR-03 · Yetkinlik sözlüğü ve kategori yönetimi

| AC | Test | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| AC-03.1 | TC-API-03c, TC-03.1, S6 | Kategorisiz yetkinlik kaydedilemez | 400 · `kategori_id` | Geçti |
| AC-03.2 | TC-API-04c, TC-03.2a/b | Aynı ad harf farkıyla eklenemez | 409 | Geçti |
| AC-03.3 | TC-API-05d/e, TC-03.3a–d | Kullanılan yetkinlik silinemez, sayı bildirilir | 409 · "N kayıtta kullanılıyor" | Geçti |
| AC-03.2–03.3 | TC-API-24a–d, E13.5 | Kategori ekleme, tekrar ve dolu kategori silme | 409 `KATEGORİ`, "N yetkinlik var" | **Geçti** · #16 ile açıldı |

### FR-04 · Sektör yönetimi

| AC | Test | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| AC-04.1 | TC-API-00c, S1 | Sektör listesi firma formunda görünür | Liste dolu geldi | Geçti |
| AC-04.2 | TC-04.2 | Aynı adla ikinci sektör eklenemez | `uq_sektor_ad` ihlali | Geçti (VT) |
| AC-04.3 | TC-04.3 | Bağlı firması olan sektör silinemez | `fk_firma_sektor` ihlali | Geçti (VT) |
| AC-04.1–04.3 | TC-API-23a–d, E13.1–13.4 | Sektör ekleme, tekrar, bağlı firma sayısı | 409, "Bu sektöre bağlı N firma var." | **Geçti** · #16 ile açıldı |

### FR-05 · Firma yönetimi

| AC | Test | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| AC-05.1 | TC-API-01a–d, S1 | Firma oluştur → oku → güncelle | 201 → 200 → 200 | Geçti |
| AC-05.1 | TC-API-02a/b/d, S2 | Boş ad/şehir reddedilir | 400 · hatalı alan bildirildi | Geçti |
| AC-05.1 | TC-API-04a/b, S2 | Aynı ad harf farkıyla eklenemez | 409 | Geçti |
| AC-05.2 | TC-05.2, TC-API-03a, S2 | Var olmayan sektöre bağlanamaz | `fk_firma_sektor` · 400 · `sektorler` | Geçti |
| AC-05.3 | TC-API-05b/c, S3 | Bağlı stajı olan firma silinemez, sayı bildirilir | 409 · "N staj var" | Geçti |
| AC-05.4 | TC-05.4, TC-05.4b, TC-05.8, TC-API-20a/d | Firma birden fazla sektörde; staj firmanın sektörlerinden birine açılır, sektör eklemek stajı etkilemez | 3 sektör · staj Finans'ta kaldı · 201 | Geçti |
| AC-05.4 | TC-05.6, TC-API-20c | Firmanın sektörü olmayan sektörde staj açılamaz | `fk_staj_firma_sektor` · 400 · `sektor_id` | Geçti |
| AC-05.5 | TC-05.7, TC-API-20e | Stajı olan sektör firmadan çıkarılamaz | `fk_staj_firma_sektor` · 409 | Geçti |
| — | TC-05.5, TC-05.8b, TC-05.9, TC-API-20b/f | Aynı sektör iki kez bağlanamaz; stajsız sektör çıkarılabilir; firma silinince bağlantılar silinir; boş sektör listesi reddedilir | `pk_firma_sektor` · CASCADE · 400 | Geçti |

### FR-06 · Staj pozisyonu yönetimi

| AC | Test | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| AC-06.1 | TC-API-05a, S1 | Staj kaydedilir ve listede görünür | 201, listede | Geçti |
| AC-06.1 | S1 | Firma adıyla birlikte görünür | Kimlik firma adına çözüldü (ekran gösterir) | Geçti |
| AC-06.2 | TC-API-06a/c/d, S2 | Kontenjan < 1 ve tutarsız tarih reddedilir | 400 · ilgili alan | Geçti |
| AC-06.3 | TC-API-06b | Çalışma şekli üç değerden biri olmalı | 400 · `calisma_sekli` | Geçti |
| AC-06.4 | TC-06.4 | Staj silinince beklentileri de silinir | önce > 0, sonra 0 | Geçti (VT) |

### FR-07 · Staj için beklenen yetkinlik tanımlama

| AC | Test | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| AC-07.1 | TC-07.1 | Beklenti düzey ve zorunlulukla listelenir | `Java/3/true` | Geçti (VT) |
| AC-07.2 | TC-07.2 | Aynı yetkinlik iki kez eklenemez | `pk_staj_yetkinlik` ihlali | Geçti (VT) |
| AC-07.3 | TC-07.3 | Minimum düzey 1–5 dışına çıkamaz | `ck_sy_min_duzey` ihlali | Geçti (VT) |
| AC-07.4 | TC-07.4a/b | Güncelleme staj ve sözlüğü etkilemez | `4/false`, Java yerinde | Geçti (VT) |
| AC-07.1–07.4 | TC-API-25a–g, E10.1–10.4 | Staj penceresinden beklenti ekleme/güncelleme/çıkarma | Tekrar 409, düzey 0 → 400, değişiklik hemen listede | **Geçti** · #16 ile açıldı |

### FR-08 · Öğrenci – staj yetkinlik karşılaştırması

| AC | Test | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| AC-08.1 | TC-08.1a/b/c | Java karşılanan, SQL yetersiz, Git eksik | Birebir aynı | Geçti (VT) |
| AC-08.2 | TC-08.2 | Eksikler ayrı satırlarda | 3 satır / 3 eksik | Geçti (VT) |
| AC-08.3 | TC-08.3 | Uyum oranı %33 | 33 | Geçti (VT) |
| AC-08.3 | TC-08.3b | Beklentisiz stajda oran hesaplanmaz | `beklenen=0, oran=NULL` | Geçti (VT) |
| AC-08.4 | TC-08.4 | Zorunlu eksikse uyarı verilir | uyarı var | Geçti (VT) |
| AC-08.5 | TC-08.5a | 900136 × Finans → 24 / 8 / 2 / 14 | Birebir aynı | Geçti (VT) |
| AC-08.5 | TC-08.5b/c/d | Satır kaybı yok, talep sayısı var, eşik FR-12 ile aynı | 0 fark / 24 eşleşme | Geçti (VT) |
| AC-08.1–08.4 | S7, TC-API-14a–i | Uygulamadan karşılaştırma | Üç durum, %33 uyum, zorunlu uyarısı, 404'ler | **Geçti** · #23 ile açıldı |
| AC-08.5 | TC-API-15a–d | Uygulamadan sektör karşılaştırması | 24 yetkinlik · 8 / 2 / 14 | **Geçti** · #23 ile açıldı |

### FR-09 · Staj filtreleme

| AC | Test | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| AC-09.1 | TC-09.1 | Sektör = Finans → hepsi Finans | hepsi Finans | Geçti (VT) |
| AC-09.2 | TC-09.2 | Yetkinlik = SQL → hepsi SQL bekliyor | hepsi SQL bekliyor | Geçti (VT) |
| AC-09.3 | TC-09.3 | Çoklu filtre alt küme üretir | alt küme | Geçti (VT) |
| AC-09.4 | TC-09.4 | Uymayan filtre boş küme döndürür | 0 | Geçti (VT) |
| AC-09.5 | TC-09.5 | Düzey seçilince min ≤ düzey olanlar gelir | hepsi min ≤ 3 | Geçti (VT) |
| AC-09.6 | TC-09.6a, TC-API-07a/b/c, S5 | Varsayılan yalnızca yayındaki ilanlar | pasif 0, liste genişliyor | Geçti |
| AC-09.1–09.5 | S8, TC-API-13a–i | Sektör/yetkinlik/düzey filtresi uygulamadan | Finans 10, SQL 9 → düzey 3 ile 7 | **Geçti** · #23 ile açıldı |

### FR-10 · Yetkinlik ve düzeye göre öğrenci filtreleme

| AC | Test | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| AC-10.1 | TC-10.1 | Python ≥ 3 → hepsi ≥ 3 | hepsi ≥ 3 | Geçti (VT) |
| AC-10.2 | TC-10.2 | Düzeye göre azalan sıralı | sıralı | Geçti (VT) |
| AC-10.1–10.2 | TC-API-26a–c, E11.1–11.2 | Yetkinlik ve düzeye göre öğrenci listesi | Ekran = SQL, düzeye göre azalan, e-posta yok | **Geçti** · #16 ile açıldı |

### FR-11 · Rapor: En çok talep edilen yetkinlikler

| AC | Test | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| AC-11.1 | TC-11.1 | Talep, ortalama düzey, sahip öğrenci sütunları | eksiksiz | Geçti (VT) |
| AC-11.1 | TC-11.1b | Yalnızca yayındaki stajlar sayılır | evet | Geçti (VT) |
| AC-11.2 | TC-11.2 | Sektöre daraltma alt küme verir | alt küme | Geçti (VT) |
| AC-11.3 | TC-11.3 | Rapor sayısı elle sayımla aynı | 9 = 9 | Geçti (VT) |
| AC-11.1–11.2 | S9, TC-API-16a–d | Uygulamadan rapor | 34 yetkinlik · ilk sıra Git (10) · Finans'a daraltınca 24 | **Geçti** · #23 ile açıldı |

### FR-12 · Rapor: Sektöre göre yetkinlik boşluğu

| AC | Test | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| AC-12.1 | TC-12.1, TC-12.1b | Toplam/eksik/oran sütunları, oran 0–100 | eksiksiz, 0 aykırı | Geçti (VT) |
| AC-12.2 | TC-12.2 | Eksik oranına göre azalan sıralı | sıralı | Geçti (VT) |
| AC-12.3 | TC-12.3 | Eksik öğrenciler listelenebilir | listelenebilir | Geçti (VT) |
| AC-12.1–12.2 | S9, TC-API-16e–h | Uygulamadan rapor | 24 satır · ilk sıra C# %87,0 · toplam 123 öğrenci | **Geçti** · #23 ile açıldı |
| AC-12.3 | TC-API-27a, E12.1–12.2 | Rapor satırından eksik öğrenci listesi | Liste sayısı = rapordaki eksik sayısı = SQL | **Geçti** · #16 ile açıldı |

### FR-13 · Öğrenci yetkinlik profili özeti *(isteğe bağlı)*

| AC | Test | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| AC-13.1 | TC-13.1 | Kategori bazında adet ve ortalama | `Backend:1/4.00 Veri Tabanı:1/2.00` | Geçti (VT) |
| AC-13.2 | TC-13.2, TC-API-08c, S4 | Yetkinliği olmayan öğrencide boş liste | 0 | Geçti |
| AC-13.1 | TC-API-22f, S4, E9.4 | Profilde kategori özeti | Ekran = SQL (`profil_ozeti`) | **Geçti** · #16 ile açıldı |

### İşlevsel olmayan gereksinimler

| NFR | Test | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| NFR-01 · Veri bütünlüğü | TC-N01.1–TC-N01.16 | Hatalı kayıt doğrudan SQL ile bile giremez | 16/16 reddedildi | Geçti |
| NFR-02 · Silme davranışı | TC-01.4, TC-06.4, TC-03.3a–d, TC-04.3, TC-05.3, TC-05.7, TC-05.9 | RESTRICT/CASCADE kurallara uyar | 9 FK'nin tamamı uygun | Geçti |
| NFR-03 · Performans | TC-N03.1–TC-N03.5 | Rapor ve filtreler < 2 sn | 0,3–1,3 ms (ilk ölçüm: 0,2–0,8 ms) | Geçti |
| NFR-04 · Kullanılabilirlik | TC-API-02a–e, S2 | Hangi alanın hatalı olduğu bildirilir | Alan adıyla Türkçe mesaj | Geçti |
| NFR-05 · Güvenlik | TC-API-10a–e | Girdiler SQL metnine eklenmez | 5/5 geçti, kod incelemesi uygun | Geçti |
| NFR-06 · Gizlilik | TC-API-11a–e | Sentetik veri, gereksiz kişisel alan yok | 0 gerçek adres, e-posta dönmüyor | Geçti |
| NFR-07 · Kurulabilirlik | [08-test-sonuclari.md](08-test-sonuclari.md), 3. bölüm | Betikler boş veritabanında çalışır | 4 adım da çıkış kodu 0 | Geçti |

## 3. Başarısız testler ve ilişkili issue'lar

**Başarısız test yoktur.** Çalıştırılan 251 otomatik testin ve 44 ekran adımının tamamı geçti.

> **Güncel durum: bu listede açık madde kalmadı.** Aşağıdaki tablo #16
> öncesini gösterir; kriterlerin hepsi artık uygulamadan çalışıyor
> ([7. bölüm](#7-issue-16-sonrası-güncelleme)). Tablo, hangi eksiğin neyle
> kapandığı izlenebilsin diye bırakılmıştır.

Aşağıdaki kabul kriterleri uygulamadan çalıştırılamıyordu. Hiçbiri hatalı davranış
değildir; eksik işlevdir. Hepsi aynı issue'ya bağlıydı.

| Kabul kriteri | Engel | Issue | Kapandı |
| --- | --- | --- | --- |
| AC-01.1 · FR-02 | Öğrenci ve `ogrenci_yetkinlik` yazma ucu yok | [#16](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/16) | #30 · TC-API-21, 22 |
| AC-07.1–07.4 | `staj_yetkinlik` ucu yok | [#16](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/16) | #30 · TC-API-25 |
| FR-03 kategori · FR-04 sektör (AC-04.3) | CRUD ucu yok | [#16](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/16) | #30 · TC-API-23, 24 |
| AC-10.1–10.2 · AC-12.3 · AC-13.1 | Sorgular hazır (S-05, S-08, S-09), uç bağlanmamış | [#16](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/16) | #30 · TC-API-26, 27, 22f–h |

**#23 ile kapananlar:** AC-08.1–08.5, AC-09.1–09.5, AC-11.1–11.2 ve
AC-12.1–12.2 daha önce bu listedeydi; karşılaştırma, filtre ve rapor uçları
eklendiğinde açıldılar. Ayrıntı 5. bölümde.

Öncelik sırası ve gerekçesi: [10-api-test-sonuclari.md](10-api-test-sonuclari.md), 7.6. bölüm.

## 4. Düzeltilen hatalar

Testlerin yakaladığı ve kapatılan hatalar:

| Hata | Nasıl bulundu | Durum |
| --- | --- | --- |
| `uq_ogrenci_eposta` AC-01.2'yi sağlamıyordu (B-01) | TC-01.2b | Düzeltildi · `COLLATE "C"` |
| `staj.sehir` boş metin kabul ediyordu (B-10) | Kontrol listesi incelemesi | Düzeltildi · `ck_staj_sehir` |
| AC-03.3 / AC-05.3 sayı mesajı yoktu (B-03) | 2. hafta API incelemesi | Düzeltildi · TC-API-05c/e doğruluyor |
| AC-09.6 varsayılan filtresi yoktu (B-05) | 2. hafta API incelemesi | Düzeltildi · TC-API-07a doğruluyor |
| TC-09.6a totolojik koşul içeriyordu (G-06) | [PR #17](https://github.com/elanur-kilic/YG-Proje2-Grup5/pull/17) incelemesi | Düzeltildi · test yeniden yazıldı |
| TC-API-11c totolojik koşul içeriyordu | Öz inceleme | Düzeltildi · `.example` denetimine çevrildi |

> **Not.** AC-08.5 ve AC-08.3'ün uç durum kuralı [PR #17](https://github.com/elanur-kilic/YG-Proje2-Grup5/pull/17)
> ile gelir. TC-08.5a–d ve TC-08.3b testleri bu kriterlere karşılık yazılmıştır;
> davranışı sınadıkları için PR birleşmeden de geçerler.

## 5. PR #23 sonrası güncelleme

[PR #23](https://github.com/elanur-kilic/YG-Proje2-Grup5/pull/23), 3. haftada
yazılan sorguları API uç noktalarına bağladı. Matristeki "Engellendi"
satırlarının çoğu bununla kapandı.

### 5.1 Sayılar

| | İlk ölçüm | PR #23 sonrası |
| --- | --- | --- |
| Otomatik test | 160 (55 + 52 + 53) | **204** (55 + 52 + 97) |
| Entegrasyon senaryosu | 3 tamam, 6 engellendi | **6 tamam, 3 engellendi** |
| Başarısız test | 0 | **0** |
| Uygulamadan çalıştırılamayan kabul kriteri | 11 | **4** |

> Bu tablo #23'ün etkisini gösterir. Sonrasında firma–sektör ilişkisi çoktan
> çoğaya çevrildiğinde paketler **217** teste çıktı (61 + 53 + 103, 6. bölüm),
> Issue #16 ile de **251**'e (61 + 53 + 137, 7. bölüm).

### 5.2 Durumu değişen gereksinimler

| Gereksinim | Kabul kriteri | Yeni durum | Yeni test |
| --- | --- | --- | --- |
| FR-08 | AC-08.1–08.4 | **Geçti** (uygulamadan) | TC-API-14a–i |
| FR-08 | AC-08.5 | **Geçti** (uygulamadan) | TC-API-15a–d |
| FR-08 | AC-08.3 uç durumu | **Geçti** (uygulamadan) | TC-API-18a–c |
| FR-09 | AC-09.1–09.5 | **Geçti** (uygulamadan) | TC-API-13a–i |
| FR-11 | AC-11.1–11.2 | **Geçti** (uygulamadan) | TC-API-16a–d |
| FR-12 | AC-12.1–12.2 | **Geçti** (uygulamadan) | TC-API-16e–h |

Bu kriterler daha önce yalnızca "Geçti (VT)" idi; yani kural veri tabanında
doğruydu ama kullanıcı uygulamadan erişemiyordu. Artık her iki katmanda da
doğrulanmış durumdalar.

### 5.3 O tarihte hâlâ uygulamadan çalıştırılamayanlar

> Bu liste **PR #23 anındaki** durumu anlatır. Tamamı
> [PR #30](https://github.com/elanur-kilic/YG-Proje2-Grup5/pull/30) ile
> kapandı; bkz. 7.2.

| Kabul kriteri | Engel | Issue |
| --- | --- | --- |
| AC-01.1 (form ile öğrenci kaydı) | Öğrenci yazma ucu yok | [#16](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/16) |
| FR-02 ekleme/güncelleme | `ogrenci_yetkinlik` ucu yok | [#16](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/16) |
| FR-03 kategori, FR-04 sektör yönetimi | CRUD ucu yok | [#16](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/16) |
| AC-07.1–07.4 (uygulamadan) | `staj_yetkinlik` ucu yok | [#16](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/16) |
| FR-10, AC-12.3, AC-13.1 | Sorgu hazır, uç bağlanmamış | [#16](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/16) |

Hepsi veri tabanı seviyesinde doğrulanmış durumda (2. bölümdeki matris);
eksik olan yalnızca uygulama katmanıdır. Hiçbiri hatalı davranış değildir.

### 5.4 Testlerin bu değişimi nasıl karşıladığı

Yeni uçların testleri, uç nokta yoksa `BASARISIZ` değil `ATLANDI` sayılacak
biçimde yazıldı. Bunun iki faydası oldu:

1. Testler, uç noktalar yazılmadan **önce** eklenebildi. Paket kırmızıya
   dönmedi, PR #23'ün birleşmesini beklemek gerekmedi.
2. Uç noktalar geldiğinde hiçbir test dosyası değiştirilmedi; `ATLANDI`
   satırları kendiliğinden `GECTI` oldu. Yani aynı test hem "eksik var"
   raporunu hem de "eksik kapandı" doğrulamasını üretti.

Bu, matrisin de kendiliğinden güncellenmesini sağladı: Yukarıdaki 5.2
tablosundaki her satır, zaten yazılmış bir testin durum değiştirmesidir.

## 6. Firma–sektör çoktan çoğa değişikliği sonrası

Öğretim elemanının geri bildirimiyle Firma–Sektör ilişkisi **1 : N**'den
**M : N**'ye çevrildi (`3a256c8`). Bu, veri modelini doğrudan etkilediği için
test paketleri de genişletildi.

### 6.1 Ne değişti

| | Önce | Sonra |
| --- | --- | --- |
| Firma–sektör | `firma.sektor_id` · firma tek sektörde | `firma_sektor` ara tablosu · firma çok sektörde |
| Stajın sektörü | Firmadan türetiliyordu (`staj`'da alan yoktu) | `staj.sektor_id` · bileşik FK ile firmanın sektörlerinden biri olmak zorunda |
| Tablo sayısı | 8 | **9** |
| Yabancı anahtar | 7 | **9** |

**Stajda `sektor_id` neden geri geldi?** Firma tek sektördeyken stajın
sektörü firmadan türetilebiliyordu; bu yüzden alanı eklemek geçişli
bağımlılık olurdu ve normalizasyon analizinde bilerek dışarıda bırakılmıştı.
Firma çok sektörlü olunca türetme imkânsızlaştı — "hangi sektör?" sorusunun
yanıtı artık stajın kendisinde. Keyfî bir değer yazılmasın diye
`fk_staj_firma_sektor` bileşik yabancı anahtarı, `(firma_id, sektor_id)`
ikilisini `firma_sektor` tablosuna bağlıyor. Yani geçişli bağımlılık
oluşmuyor, veri tabanı tutarlılığı kendisi garanti ediyor.

### 6.2 Test sayıları

| Paket | #23 sonrası | Çoktan çoğa sonrası |
| --- | --- | --- |
| `01-butunluk-testleri.sql` | 55 | **61** |
| `02-crud-ve-kabul-testleri.sql` | 52 | **53** |
| `api-testleri.mjs` | 97 | **103** |
| **Toplam** | 204 | **217** |
| Entegrasyon senaryosu | 6 tamam · 3 engellendi | 6 tamam · 3 engellendi |
| **Başarısız test** | 0 | **0** |

### 6.3 Yeni kurallar ve testleri

| Kural | Test |
| --- | --- |
| Firma birden çok sektörde olabilir | TC-05.4, TC-05.8, TC-API-20a/d |
| Aynı sektör aynı firmaya iki kez bağlanamaz (`pk_firma_sektor`) | TC-05.5, TC-API-20b |
| Firmanın sektörü olmayan sektörde staj açılamaz (`fk_staj_firma_sektor`) | TC-05.6, TC-API-20c |
| Stajı olan sektör firmadan çıkarılamaz | TC-05.7, TC-API-20e |
| Stajsız sektör firmadan çıkarılabilir | TC-05.8b |
| Firma silinince sektör bağlantıları silinir, sektörler kalır (`fk_fs_firma` CASCADE) | TC-05.9 |
| Boş sektör listesiyle firma kaydedilemez | TC-API-20f |

Kontrol listesine de üç madde eklendi: `pk_firma_sektor`, `fk_fs_firma` ve
`fk_staj_firma_sektor` ([07-veri-butunlugu-kontrol-listesi.md](07-veri-butunlugu-kontrol-listesi.md),
3. ve 4. bölüm). Liste 51 → **54** maddeye çıktı.

### 6.4 Değişimin matrise etkisi

AC-05.2, AC-05.4 ve yeni AC-05.5 satırları 2. bölümde güncellendi. Diğer
gereksinimlerin durumu değişmedi: Değişiklik firma–sektör ilişkisiyle sınırlı
kaldı, karşılaştırma ve rapor tarafına dokunmadı.

**Başarısız test yok.** Model değişikliği sonrası 217 testin tamamı geçiyor.
Bu ölçüm `teslim-v1` sürümüne aittir; sonrasında eksik uçlar kapandı
([7. bölüm](#7-issue-16-sonrası-güncelleme)).

## 7. Issue #16 sonrası güncelleme

5.3'te listelenen eksik uç noktalar ve ekranlar eklendi
([PR #30](https://github.com/elanur-kilic/YG-Proje2-Grup5/pull/30)).
Matristeki son "Engellendi" satırları da kapandı.

### 7.1 Sayılar

| | Firma–sektör sonrası (6. bölüm) | Issue #16 sonrası (güncel) |
| --- | --- | --- |
| Otomatik test | 217 (61 + 53 + 103) | **251** (61 + 53 + 137) |
| Entegrasyon senaryosu | 6 tamam, 3 engellendi | **9 tamam, 0 engellendi** |
| Ekran senaryosu | 22 adım | **44 adım** |
| Başarısız test | 0 | **0** |
| Uygulamadan çalıştırılamayan kabul kriteri | 4 | **0** |

### 7.2 Eklenen uç noktalar ve ekranlar

| Gereksinim | Uç nokta | Ekran |
| --- | --- | --- |
| FR-01 | `GET/POST /api/ogrenciler`, `PATCH/DELETE /api/ogrenciler/{no}` | Öğrenciler sekmesi |
| FR-02 | `POST /api/ogrenciler/{no}/yetkinlikler`, `PATCH/DELETE …/{yetkinlik_id}` | Öğrenci profili: ekle, düzey seç, çıkar |
| FR-03 | `GET/POST/PATCH/DELETE /api/kategoriler` | Kategoriler sekmesi |
| FR-04 | `GET/POST/PATCH/DELETE /api/sektorler` | Sektörler sekmesi |
| FR-07 | `GET/POST /api/stajlar/{id}/yetkinlikler`, `PATCH/DELETE …/{yetkinlik_id}` | Stajlar tablosunda "Yetkinlikler" penceresi |
| FR-10 | `GET /api/ogrenci-filtresi?yetkinlik_id=&duzey=&bolum=&sinif=` (S-05) | Öğrenciler sekmesinde arama |
| AC-12.3 | `GET /api/raporlar/sektor-boslugu/eksik-ogrenciler?sektor_id=&yetkinlik_id=` (S-08) | Boşluk raporunda satıra tıklama |
| AC-13.1 | `GET /api/ogrenciler/{no}/ozet` (S-09); profil yanıtında `ozet` | Öğrenci profili: kategori özeti |

Tekrarlanan değerde (23505) artık hangi alanın tekrarlandığı da döner
(`alanlar`), böylece ekran hatayı ilgili alanın altında gösterir (AC-01.2,
AC-03.2, AC-04.2, AC-02.2, AC-07.2).

### 7.3 Engellerin test dosyasına dokunulmadan kapanması

Üç engelli senaryo, senaryo betiğinde **tek satır değişiklik yapılmadan**
kapandı: Betik zaten doğru adresleri çağırıyordu, uçlar yazılınca `ENGELLENDI`
kendiliğinden `TAMAM` oldu.

| Engel | Kapatan uç | 4.2'deki kayıt |
| --- | --- | --- |
| S1 · FR-07 | `POST /api/stajlar/{id}/yetkinlikler` | "beklenen yetkinlik eklenemiyor" |
| S4 · AC-13.1 | `GET /api/ogrenciler/{no}/ozet` | "profil özeti uç noktası yok" |
| S6 · FR-03 | `POST /api/kategoriler` | "kategori yönetimi yok" |

Aynı şey 5.2'de `ATLANDI` satırları için de olmuştu. `ENGELLENDI`/`HATALI` ve
`ATLANDI`/`BASARISIZ` ayrımlarının amacı buydu: Eksik olan şey hiçbir zaman
"bozuk" diye raporlanmadı, eksik kapanınca da testi yeniden yazmak gerekmedi.

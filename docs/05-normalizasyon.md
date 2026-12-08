# Normalizasyon Analizi (1NF – 3NF)

**Görev:** P2-07 · [Issue #4](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/4)
**Hazırlayan:** Muhammet Cihan Bayram (Analist)
**Sürüm:** v1 · 2. hafta

Bu belge, [ilişkisel şemadaki](04-iliskisel-sema.md) 9 tablonun neden bu şekilde ayrıldığını gösterir. Analiz, verinin hiç düzenlenmemiş halinden başlar ve 1NF, 2NF, 3NF adımlarıyla son şemaya ulaşır.

## 0. Kavramlar

| Kavram | Anlamı | Bu projeden örnek |
| --- | --- | --- |
| **İşlevsel bağımlılık (FD)** `X → Y` | X'in değeri biliniyorsa Y'nin değeri tek türlü belirlenir. | `firma_id → sehir`: Firmayı bilirsen şehri bellidir. |
| **Kısmi bağımlılık** | Bileşik anahtarın yalnızca bir parçasına bağımlılık. 2NF bunu yasaklar. | Anahtar `(staj_id, yetkinlik_id)` iken `baslik` yalnızca `staj_id`'ye bağlıdır. |
| **Geçişli bağımlılık** | Anahtar olmayan bir alanın, anahtar olmayan başka bir alan üzerinden anahtara bağlanması. 3NF bunu yasaklar. | `staj_id → firma_ad → firma_sehir`: Firmanın şehri, stajdan firma adı üzerinden belirlenir (2NF'deki `staj_2nf` tablosunda). |
| **1NF** | Her hücrede tek (atomik) değer, tekrarlayan grup yok, her satır bir anahtarla ayırt edilir. | |
| **2NF** | 1NF + anahtar olmayan her alan anahtarın **tamamına** bağlı. | |
| **3NF** | 2NF + anahtar olmayan alanlar birbirine bağlı değil, yalnızca anahtara bağlı. | |

## 1. Başlangıç: Normalleştirilmemiş veri (UNF)

Bir koordinatörün staj ilanlarını ve öğrenci yetkinliklerini Excel'de tuttuğunu düşünelim (sentetik örnek):

**Staj ilanları tablosu**

| Firma | Sektör | Firma şehri | Staj başlığı | Çalışma şekli | İstenen yetkinlikler |
| --- | --- | --- | --- | --- | --- |
| Örnek Yazılım | Finans | Trabzon | Backend Stajyeri | Hibrit | Java (3, Backend), SQL (3, Veri Tabanı), Git (2, Araçlar) |
| Örnek Yazılım | Finans | Trabzon | Veri Stajyeri | Yerinde | SQL (4, Veri Tabanı), Python (3, Veri Bilimi) |
| Mavi Sağlık | Sağlık | İstanbul | Mobil Stajyeri | Uzaktan | Kotlin (3, Mobil), Git (2, Araçlar) |

**Öğrenci tablosu**

| Öğrenci no | Ad soyad | Bölüm | Sınıf | Yetkinlikler |
| --- | --- | --- | --- | --- |
| 900001 | Zeynep Arslan | Bilgisayar Müh. | 3 | Java (4), SQL (2) |
| 900002 | Emre Kaya | Yazılım Müh. | 2 | Python (3), SQL (3), Git (3) |

**Sorunlar:**
- "İstenen yetkinlikler" ve "Yetkinlikler" hücrelerinde **birden çok değer** var. "SQL istenen stajları listele" gibi bir sorgu metin aramasına dönüşür. Düzeyle karşılaştırma yapılamaz.
- "Ad soyad" tek hücrede tutuluyor. Soyada göre sıralama yapılamaz. (Bunu bölmek katı bir 1NF zorunluluğu değil, sistemin soyada göre sıralama ihtiyacından doğan bir tasarım kararıdır. Atomiklik, alanın nasıl kullanılacağına göre değerlendirilir.)
- Firma ve sektör bilgisi her ilanda **tekrar** ediliyor.

## 2. Birinci normal form (1NF)

**Yapılan:** Çok değerli hücreler satırlara bölündü, her hücre tek değer içerecek hale geldi. "Ad soyad" `ad` ve `soyad` olarak ayrıldı. Her satırı ayırt eden anahtar belirlendi.

**R1 — staj ilanları (1NF)**
`R1(staj_id, yetkinlik_ad, firma_ad, sektor_ad, firma_sehir, baslik, calisma_sekli, kategori_ad, min_duzey)`
Anahtar: **(staj_id, yetkinlik_ad)**

| staj_id | yetkinlik_ad | firma_ad | sektor_ad | firma_sehir | baslik | calisma_sekli | kategori_ad | min_duzey |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Java | Örnek Yazılım | Finans | Trabzon | Backend Stajyeri | Hibrit | Backend | 3 |
| 1 | SQL | Örnek Yazılım | Finans | Trabzon | Backend Stajyeri | Hibrit | Veri Tabanı | 3 |
| 1 | Git | Örnek Yazılım | Finans | Trabzon | Backend Stajyeri | Hibrit | Araçlar | 2 |
| 2 | SQL | Örnek Yazılım | Finans | Trabzon | Veri Stajyeri | Yerinde | Veri Tabanı | 4 |
| … | | | | | | | | |

**R2 — öğrenci yetkinlikleri (1NF)**
`R2(ogrenci_no, yetkinlik_ad, ad, soyad, bolum, sinif, kategori_ad, duzey)`
Anahtar: **(ogrenci_no, yetkinlik_ad)**

Tablo artık 1NF'dedir, ama aynı bilgi çok sayıda satırda tekrarlanıyor. Bu tekrar üç tür **anomaliye** yol açar:

| Anomali | Örnek |
| --- | --- |
| **Güncelleme** | Örnek Yazılım'ın şehri değişirse 5 satırın hepsini güncellemek gerekir. Biri unutulursa firma iki farklı şehirde görünür. |
| **Ekleme** | Henüz yetkinlik beklentisi girilmemiş bir staj veya hiç stajı olmayan yeni bir firma eklenemez, çünkü anahtarın `yetkinlik_ad` kısmı boş kalır. |
| **Silme** | Mavi Sağlık'ın tek stajı silinirse firmanın ve "Sağlık" sektörünün bilgisi de kaybolur. |

## 3. İşlevsel bağımlılıklar

Aşağıdaki bağımlılıklar yalnızca örnek tablolardaki sütunları değil, [veri sözlüğündeki](03-varliklar-ve-veri-sozlugu.md) **tüm alanları** kapsar. Örnek tabloları okunabilir tutmak için bazı sütunlar (kontenjan, tarihler, web sitesi, e-posta, sektör açıklaması, oluşturma tarihi) yukarıda gösterilmemiştir. Bağımlılıklar son şemadaki `*_id` alanlarıyla yazılmıştır:

| No | İşlevsel bağımlılık | Açıklama |
| --- | --- | --- |
| FD-1 | `staj_id → firma_id, sektor_id, baslik, aciklama, sehir, calisma_sekli, kontenjan, baslangic_tarihi, bitis_tarihi, son_basvuru_tarihi, aktif_mi, olusturma_tarihi` | Bir stajın bilgileri stajın kendisine bağlıdır |
| FD-2 | `firma_id → ad, sehir, web_sitesi, eposta, olusturma_tarihi` | Firma bilgileri firmaya bağlıdır. Sektör bu listede **yoktur**: Bir firma birden fazla sektörde olabildiği için `firma_id` sektörü tek türlü belirlemez |
| FD-3 | `sektor_id → ad, aciklama` | Sektör adı sektöre bağlıdır |
| FD-4 | `yetkinlik_id → kategori_id, ad, aciklama` | Her yetkinliğin tek kategorisi vardır |
| FD-5 | `kategori_id → ad` | Kategori adı kategoriye bağlıdır |
| FD-6 | `(staj_id, yetkinlik_id) → min_duzey, zorunlu_mu` | Beklenen düzey, *hangi staj* ve *hangi yetkinlik* ikilisine bağlıdır |
| FD-7 | `ogrenci_id → ogrenci_no, ad, soyad, eposta, bolum, sinif, olusturma_tarihi` | Öğrenci bilgileri öğrenciye bağlıdır |
| FD-8 | `ogrenci_no → ogrenci_id` ve `eposta → ogrenci_id` | Okul numarası ve e-posta da öğrenciyi tek başına belirler (aday anahtar) |
| FD-9 | `(ogrenci_id, yetkinlik_id) → duzey, guncelleme_tarihi` | Düzey, *hangi öğrenci* ve *hangi yetkinlik* ikilisine bağlıdır |
| FD-10 | `sektor.ad → sektor_id`, `kategori.ad → kategori_id`, `yetkinlik.ad → yetkinlik_id`, `firma.ad → firma_id` | Adlar kendi tablolarında benzersiz olduğu için aday anahtardır |

**Bağımlılık olmayanlar da önemlidir:**
- `staj.sehir` ile `firma.sehir` farklı bilgilerdir. Firma Trabzon'da olabilir, stajı İstanbul şubesinde yapılabilir. Bu yüzden `staj.sehir` bir geçişli bağımlılık değil, staja ait bağımsız bir bilgidir ve `staj` tablosunda kalır.
- `firma_id → sektor_id` bağımlılığı **yoktur** (firma ↔ sektör çoktan çoğa). Bu yüzden firmanın sektörleri `firma_sektor (firma_id, sektor_id)` ara tablosuna ayrılır; tablonun anahtarı iki alanın tamamıdır ve anahtar dışı alanı yoktur.
- `staj.sektor_id`, stajın hangi sektöre ait olduğunu belirtir ve yalnızca `staj_id`'ye bağlıdır (FD-1). Firmadan türetilemediği için geçişli bağımlılık değildir.
- `min_duzey` yalnızca yetkinliğe bağlı değildir. Aynı "SQL" yetkinliği bir stajda 3, diğerinde 4 olarak istenebilir. Bu nedenle `yetkinlik` tablosuna değil, ara tabloya aittir.

## 4. İkinci normal form (2NF)

**Kural:** Anahtar olmayan her alan, bileşik anahtarın *tamamına* bağlı olmalıdır.

Bu adımdan itibaren adlar yerine kimlikler kullanılır (`yetkinlik_ad` yerine `yetkinlik_id`, `ogrenci_no` yerine `ogrenci_id`, `firma_ad` yerine `firma_id`). Bu bir normalizasyon adımı değil, ayrı bir tasarım kararıdır (yapay anahtar). Adlar aday anahtar olduğu için bağımlılıklar değişmez. Gerekçesi [şema belgesinde](04-iliskisel-sema.md) açıklanmıştır. R1'in anahtarı `(staj_id, yetkinlik_id)`. Kısmi bağımlılıklar:

| Alan(lar) | Bağlı olduğu parça | Bağımlılık |
| --- | --- | --- |
| `baslik`, `calisma_sekli`, `firma_ad`, `sektor_ad`, `firma_sehir` | yalnızca `staj_id` | FD-1 (ve geçişli olarak FD-2, FD-3) |
| `kategori_ad` | yalnızca `yetkinlik_id` | FD-4, FD-5 |
| `min_duzey` | **(staj_id, yetkinlik_id)** — tamamı | FD-6 ✓ |

**Yapılan:** Kısmi bağımlı alanlar, bağlı oldukları anahtar parçasıyla birlikte ayrı tablolara taşındı:

```text
R1 →  staj_2nf      (staj_id, baslik, calisma_sekli, ..., firma_ad, sektor_ad, firma_sehir)
      yetkinlik_2nf (yetkinlik_id, ad, kategori_ad)
      staj_yetkinlik((staj_id, yetkinlik_id), min_duzey, zorunlu_mu)          ← son hali
```

R2'ye aynı işlem uygulandı:

```text
R2 →  ogrenci            (ogrenci_id, ogrenci_no, ad, soyad, eposta, bolum, sinif)   ← son hali
      yetkinlik_2nf      (yetkinlik_id, ad, kategori_ad)                              (R1'deki ile aynı)
      ogrenci_yetkinlik  ((ogrenci_id, yetkinlik_id), duzey, guncelleme_tarihi)      ← son hali
```

**Sonuç:** Ekleme anomalisi çözüldü. Artık yetkinlik beklentisi olmayan bir staj da kaydedilebilir.

## 5. Üçüncü normal form (3NF)

**Kural:** Anahtar olmayan bir alan, anahtar olmayan başka bir alana bağlı olmamalıdır (geçişli bağımlılık olmamalı).

2NF tablolarında kalan geçişli bağımlılıklar:

| Tablo | Geçişli bağımlılık | Sorun |
| --- | --- | --- |
| `staj_2nf` | `staj_id → firma_ad → firma_sehir` | Firma şehri her stajda tekrar eder (güncelleme anomalisi) |
| `staj_2nf` | `staj_id → sektor_ad → sektor_aciklama` | Sektör açıklaması her stajda tekrar eder. Bir sektördeki son staj silinince o sektörün bilgisi de kaybolur |

**Yapılan:** Geçişli bağımlılıklar kendi tablolarına çıkarıldı ve yerlerine FK bırakıldı:

```text
staj_2nf  →  staj         (staj_id, firma_id → firma, (firma_id, sektor_id) → firma_sektor, baslik, sehir, ...)
             firma        (firma_id, ad, sehir, ...)
             firma_sektor ((firma_id, sektor_id))      -- firmanın faaliyet gösterdiği sektörler (M : N)
             sektor       (sektor_id, ad, aciklama)
```

**Sonuç:** Firma şehri ve sektör bilgileri tek yerde tutulur (güncelleme anomalisi çözüldü). Bir firma birden fazla sektörde olabildiği için firmanın sektörleri tek bir FK ile değil, `firma_sektor` ara tablosuyla tutulur. Firma, stajı olmadan da var olabilir. Son stajı silinse bile firma ve sektör korunur (silme anomalisi çözüldü).

**`yetkinlik_2nf (yetkinlik_id, ad, kategori_ad)` zaten 3NF'dedir.** `kategori_ad` doğrudan anahtara bağlıdır, arada başka bir alan yoktur. Kategorinin `kategori` tablosuna ayrılması normalizasyon zorunluluğu değil, bilinçli bir **tasarım kararıdır** (bkz. 7. bölüm). Bu ayrım sayesinde "Veri Tabanı" / "Veritabanı" gibi yazım farkları önlenir ve kategori filtrede seçim listesi olarak kullanılır:

```text
yetkinlik_2nf  →  yetkinlik (yetkinlik_id, kategori_id → kategori, ad, aciklama)
                  kategori  (kategori_id, ad)
```

> **Neden `staj` tablosunda `sektor_id` var?** İlk sürümde her firmanın tek sektörü vardı ve stajın sektörü `staj → firma → sektor` yolundan bulunuyordu; o modelde `staj.sektor_id` geçişli bağımlılık olurdu. Öğretim elemanının geri bildirimiyle bir firma birden fazla sektörde olabildiğinde bu yol tek bir sektör vermez: Finans ve E-ticaret'te çalışan bir firmanın ilanı bunlardan birine aittir. Bu bilgi yalnızca stajın kendisine bağlıdır (FD-1), dolayısıyla 3NF'yi bozmaz. Tutarlılığı bileşik yabancı anahtar sağlar: `(firma_id, sektor_id) → firma_sektor`, stajın yalnızca firmanın sektörlerinden birine açılmasına izin verir.

## 6. Son şema: Normal form gerekçe tablosu

| Tablo | Anahtar | Geçerli FD'ler | 1NF | 2NF | 3NF | Gerekçe |
| --- | --- | --- | --- | --- | --- | --- |
| `sektor` | `sektor_id` | FD-3 | ✓ | ✓ | ✓ | Tek alanlı anahtar, kısmi bağımlılık olamaz. `ad` ve `aciklama` yalnızca anahtara bağlı |
| `kategori` | `kategori_id` | FD-5 | ✓ | ✓ | ✓ | Tek anahtar dışı alan (`ad`) |
| `yetkinlik` | `yetkinlik_id` | FD-4 | ✓ | ✓ | ✓ | Kategori adı ayrı tabloda. Burada yalnızca FK var |
| `firma` | `firma_id` | FD-2 | ✓ | ✓ | ✓ | Sektörler ayrı tabloda. `sehir`, `eposta` firmanın kendi bilgisi |
| `firma_sektor` | `(firma_id, sektor_id)` | — | ✓ | ✓ | ✓ | Anahtar dışı alan yok; yalnızca firma ↔ sektör bağlantısını tutar |
| `staj` | `staj_id` | FD-1 | ✓ | ✓ | ✓ | Firma ve sektör bilgisi FK ile. `sektor_id` stajın kendi bilgisi (firmadan türetilemez). `sehir` staja ait bağımsız bilgi |
| `ogrenci` | `ogrenci_id` | FD-7, FD-8 | ✓ | ✓ | ✓ | `ad`/`soyad` ayrıldı (atomik). Aday anahtarlar UNIQUE ile korunuyor |
| `ogrenci_yetkinlik` | `(ogrenci_id, yetkinlik_id)` | FD-9 | ✓ | ✓ | ✓ | `duzey` anahtarın tamamına bağlı. Öğrenci ve yetkinlik bilgisi tekrarlanmıyor |
| `staj_yetkinlik` | `(staj_id, yetkinlik_id)` | FD-6 | ✓ | ✓ | ✓ | `min_duzey` anahtarın tamamına bağlı |

**BCNF notu:** Tüm tablolarda her belirleyici (FD'nin sol tarafı) bir aday anahtardır. Örneğin `ogrenci` tablosunda `ogrenci_id`, `ogrenci_no` ve `eposta` üçü de aday anahtardır. Bu nedenle şema 3NF'nin bir üstü olan BCNF'yi de sağlar.

## 7. Bilinçli tasarım kararları

| Karar | Gerekçe |
| --- | --- |
| **Hesaplanan değerler saklanmaz.** Uyum oranı (FR-08), talep sayısı (FR-11) ve eksik öğrenci oranı (FR-12) tablolarda tutulmaz, sorguyla hesaplanır. | Saklanırsa bir öğrencinin düzeyi her değiştiğinde bu değerlerin de güncellenmesi gerekir. Unutulursa rapor yanlış çıkar. Veri hacmi küçük olduğu için hesaplama maliyeti düşüktür (NFR-03). |
| **Çalışma şekli ayrı tablo değil, CHECK ile sınırlı alan.** | Yalnızca 3 sabit değer var ve bu değerlere ait başka bilgi tutulmuyor. Ayrı tablo yapmak bir JOIN ekler ama fayda sağlamaz. |
| **Kategori ayrı tablo** (3NF gerektirmediği halde). | Çalışma şeklinden farkı şu: kategorilere zamanla yeni değer eklenebilir ve FR-03 bunların uygulamadan yönetilmesini istiyor. Filtrede (FR-09) seçim listesi olarak kullanılıyor, yazım farklılıkları FK ile önleniyor. |
| **Denormalizasyon yapılmadı.** | Hoca belgesinin önceliği veri modelinin doğruluğu. Performans sorunu ölçülmeden (NFR-03 testi) tekrar eden veri eklenmeyecek. |

# İşlevsel ve İşlevsel Olmayan Gereksinimler

**Görev:** P2-02 · [Issue #3](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/3)
**Hazırlayan:** Muhammet Cihan Bayram (Analist)
**Sürüm:** v1.1 · 3. hafta (AC-08.5 eklendi, AC-08.3 netleştirildi · P2-12, [Issue #13](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/13))

Bu belge sistemin ne yapması gerektiğini (FR) ve bunu hangi nitelikle yapması gerektiğini (NFR) tanımlar. Her FR'nin altında gözlenebilir kabul kriterleri (AC) vardır. Kimlikler test aşamasında izlenebilirlik için kullanılır:

```
FR-08  →  AC-08.1, AC-08.2 ...  →  TC-08.1 ... (Test/Kalite, P2-16)
```

Alan ve tablo adları [veri sözlüğündeki](03-varliklar-ve-veri-sozlugu.md) adlarla aynıdır. Kullanıcı hikâyeleri için [paydaşlar ve kullanıcı hikâyeleri](01-paydaslar-ve-kullanici-hikayeleri.md) belgesine bakın.

**Yetkinlik düzeyi ölçeği** (tüm belgede geçerli):

| Düzey | Anlamı |
| --- | --- |
| 1 | Farkında: Temel kavramları duymuş |
| 2 | Başlangıç: Rehberle basit işler yapabilir |
| 3 | Orta: Tek başına standart işler yapabilir |
| 4 | İleri: Karmaşık işleri yapabilir, başkasına yardım eder |
| 5 | Uzman: Konuda referans kişidir |

## 1. Özet

| Kimlik | Gereksinim | Öncelik | Kullanıcı hikâyesi |
| --- | --- | --- | --- |
| FR-01 | Öğrenci profili yönetimi | Zorunlu | US-01 |
| FR-02 | Öğrenci yetkinliklerinin yönetimi | Zorunlu | US-02 |
| FR-03 | Yetkinlik sözlüğü ve kategori yönetimi | Zorunlu | US-02 |
| FR-04 | Sektör yönetimi | Zorunlu | US-05 |
| FR-05 | Firma yönetimi | Zorunlu | US-05 |
| FR-06 | Staj pozisyonu yönetimi | Zorunlu | US-05 |
| FR-07 | Staj için beklenen yetkinlik ve minimum düzey tanımlama | Zorunlu | US-06 |
| FR-08 | Öğrenci–staj yetkinlik karşılaştırması | Zorunlu | US-03 |
| FR-09 | Staj filtreleme | Zorunlu | US-04 |
| FR-10 | Yetkinlik ve düzeye göre öğrenci filtreleme | Zorunlu | US-07 |
| FR-11 | Rapor: En çok talep edilen yetkinlikler | Zorunlu | US-08 |
| FR-12 | Rapor: Sektöre göre yetkinlik boşluğu | Zorunlu | US-09 |
| FR-13 | Öğrenci yetkinlik profili özeti | İsteğe bağlı | US-02 |

## 2. İşlevsel gereksinimler ve kabul kriterleri

### FR-01 · Öğrenci profili yönetimi
Sistem öğrenci kaydı oluşturmayı, listelemeyi, görüntülemeyi, güncellemeyi ve silmeyi sağlamalıdır.

- **AC-01.1** Öğrenci no, ad, soyad, e-posta, bölüm ve sınıf girilerek kaydedilen öğrenci, sayfa yenilendikten sonra listede görünür.
- **AC-01.2** Sistemde kayıtlı bir öğrenci no veya e-posta ile ikinci kayıt denendiğinde kayıt oluşmaz ve hangi alanın tekrarlandığını belirten bir mesaj gösterilir ("Bu öğrenci numarası zaten kayıtlı" veya "Bu e-posta zaten kayıtlı"). E-postada büyük/küçük harf farkı aynı adres sayılır.
- **AC-01.3** Zorunlu alanlardan biri boş bırakıldığında veya sınıf 1–4 dışında girildiğinde kayıt oluşmaz ve ilgili alanın yanında hata mesajı gösterilir.
- **AC-01.4** Bir öğrenci silindiğinde o öğrenciye ait tüm öğrenci–yetkinlik kayıtları da silinir. Başka tablolarda öğrenciye ait kayıt kalmaz.

### FR-02 · Öğrenci yetkinliklerinin yönetimi
Öğrenci, yetkinlik sözlüğünden yetkinlik seçerek kendi profiline 1–5 arası düzeyle ekleyebilmeli, düzeyini güncelleyebilmeli ve silebilmelidir.

- **AC-02.1** Eklenen yetkinlik ve düzeyi, öğrencinin profil ekranında listelenir.
- **AC-02.2** Aynı öğrenciye aynı yetkinlik ikinci kez eklenemez. Bunun yerine mevcut düzeyin güncellenmesi istenir.
- **AC-02.3** 1–5 aralığı dışındaki bir düzey kaydedilmez ve hata mesajı gösterilir.
- **AC-02.4** Düzey güncellendiğinde `guncelleme_tarihi` o anın tarihiyle değişir.

### FR-03 · Yetkinlik sözlüğü ve kategori yönetimi
Sistem yetkinlikleri (ör. Java, SQL, Git, İletişim) ve bunların kategorilerini (ör. Backend, Veri Tabanı, Kişisel Beceri) eklemeyi, listelemeyi, güncellemeyi ve silmeyi sağlamalıdır.

- **AC-03.1** Her yetkinlik tam olarak bir kategoriye bağlı kaydedilir. Kategori seçilmeden kayıt oluşmaz.
- **AC-03.2** Aynı adla ikinci bir yetkinlik veya kategori kaydedilemez (büyük/küçük harf farkı aynı ad sayılır).
- **AC-03.3** Bir öğrenci veya staj tarafından kullanılan yetkinlik silinmek istendiğinde silme engellenir ve kaç kayıtta kullanıldığı mesajda belirtilir. Aynı şekilde, yetkinliği olan bir kategori de silinemez.

### FR-04 · Sektör yönetimi
Sistem sektörleri (ör. Finans, Sağlık, Oyun, E-ticaret) eklemeyi, listelemeyi, güncellemeyi ve silmeyi sağlamalıdır.

- **AC-04.1** Eklenen sektör, firma formundaki sektör seçim listesinde görünür.
- **AC-04.2** Aynı adla ikinci sektör kaydedilemez (büyük/küçük harf farkı aynı ad sayılır).
- **AC-04.3** Bağlı firması olan bir sektör silinemez ve kullanıcıya bağlı firma sayısı gösterilir.

### FR-05 · Firma yönetimi
Sistem firma kaydı oluşturmayı, listelemeyi, görüntülemeyi, güncellemeyi ve silmeyi sağlamalıdır. Bir firma bir veya birden fazla sektörde faaliyet gösterebilir.

- **AC-05.1** Ad, en az bir sektör ve şehir girilerek kaydedilen firma listede görünür. Ad veya şehir boşsa ya da hiç sektör seçilmemişse (yalnızca boşluk içeriyorsa da) kayıt oluşmaz. Aynı adla ikinci firma kaydedilemez (büyük/küçük harf farkı aynı ad sayılır).
- **AC-05.2** Var olmayan bir sektör kimliğiyle firma kaydı veri tabanı tarafından reddedilir.
- **AC-05.3** Bağlı stajı olan bir firma silinmek istendiğinde silme engellenir ve "Bu firmaya bağlı N staj var" mesajı gösterilir (API taslağındaki `409` yanıtı).
- **AC-05.4** Bir firma birden fazla sektöre bağlanabilir ve her birinin listesinde görünür. Staj açılırken firmanın sektörlerinden biri seçilir; firmanın faaliyet göstermediği bir sektörde staj açılamaz.
- **AC-05.5** Firmanın bir sektöründe stajı varsa o sektör firmadan çıkarılamaz ve kullanıcıya bu sektördeki staj sayısı gösterilir.

### FR-06 · Staj pozisyonu yönetimi
Sistem bir firmaya bağlı staj pozisyonu oluşturmayı, listelemeyi, görüntülemeyi, güncellemeyi ve silmeyi sağlamalıdır.

- **AC-06.1** Firma, başlık, çalışma şekli ve kontenjan girilerek kaydedilen staj, firma adıyla birlikte listede görünür.
- **AC-06.2** Kontenjan 1'den küçükse, bitiş tarihi başlangıç tarihinden önceyse veya son başvuru tarihi başlangıç tarihinden sonraysa kayıt oluşmaz ve hata mesajı gösterilir.
- **AC-06.3** Çalışma şekli yalnızca "Yerinde", "Uzaktan" veya "Hibrit" olabilir.
- **AC-06.4** Bir staj silindiğinde o stajın beklenen yetkinlik kayıtları da silinir.

### FR-07 · Staj için beklenen yetkinlik ve minimum düzey tanımlama
Bir staj pozisyonu için gerekli yetkinlikler, her biri için minimum düzey (1–5) ve zorunlu/tercih edilen bilgisi eklenebilmeli, listelenebilmeli, güncellenebilmeli ve silinebilmelidir.

- **AC-07.1** Staj detay ekranında, eklenen yetkinlikler minimum düzey ve "zorunlu / tercih edilen" bilgisiyle listelenir.
- **AC-07.2** Aynı staja aynı yetkinlik iki kez eklenemez.
- **AC-07.3** Minimum düzey 1–5 dışında kaydedilemez.
- **AC-07.4** Bir beklentinin minimum düzeyi veya zorunluluk bilgisi güncellendiğinde, ya da beklenti silindiğinde değişiklik staj detay ekranında hemen görünür. Stajın kendisi ve yetkinlik sözlüğü bu işlemden etkilenmez.

### FR-08 · Öğrenci–staj yetkinlik karşılaştırması
Bir öğrenci ve bir staj seçildiğinde sistem, stajın beklediği her yetkinliği öğrencinin düzeyiyle karşılaştırıp üç gruba ayırmalıdır:

- **Karşılanan:** Öğrencinin düzeyi ≥ minimum düzey
- **Düzeyi yetersiz:** Öğrenci yetkinliğe sahip ama düzeyi < minimum düzey
- **Eksik:** Öğrencinin profilinde bu yetkinlik yok

Kabul kriterleri:
- **AC-08.1** Örnek veride "Java min 3, SQL min 3, Git min 2" isteyen staj ile "Java 4, SQL 2" düzeyindeki öğrenci karşılaştırıldığında Java *karşılanan*, SQL *düzeyi yetersiz*, Git *eksik* olarak listelenir.
- **AC-08.2** En az iki yetkinlik eksikse bunların her biri ayrı satırda listelenir.
- **AC-08.3** Uyum oranı `karşılanan yetkinlik sayısı / stajın beklediği yetkinlik sayısı × 100` olarak hesaplanır ve **tam sayıya yuvarlanarak** gösterilir (yukarıdaki örnekte 1/3 = %33,3 → %33). Zorunlu ve tercih edilen yetkinlikler aynı ağırlıkta sayılır. Stajın hiç beklenen yetkinliği tanımlanmamışsa oran hesaplanmaz, "Bu staj için beklenen yetkinlik tanımlanmamış" mesajı gösterilir.
- **AC-08.4** Zorunlu yetkinliklerden en az biri karşılanmıyorsa sonuçta "Zorunlu yetkinlik eksik" uyarısı gösterilir.
- **AC-08.5** Öğrenci staj yerine bir **sektör** seçtiğinde, o sektörün yayındaki stajlarında beklenen her yetkinlik aynı üç gruba ayrılır. Sektörün beklentisi, bu yetkinlik için o sektördeki ilanların istediği en düşük minimum düzeydir (FR-12 ile aynı tanım, 5. bölüm 4. karar). Her satırda yetkinliği isteyen staj sayısı da gösterilir. Örnek veride 900136 numaralı öğrenci Finans sektörüyle karşılaştırıldığında 24 yetkinlikten 8'i *karşılanan*, 2'si *düzeyi yetersiz*, 14'ü *eksik* çıkar.

### FR-09 · Staj filtreleme
Stajlar sektör, firma, şehir, çalışma şekli, istenen yetkinlik (teknoloji), yetkinlik kategorisi (alan) ve beklenen düzeye göre tek başına veya birlikte filtrelenebilmelidir.

- **AC-09.1** "Sektör = Finans" seçildiğinde yalnızca Finans sektöründeki firmaların stajları listelenir.
- **AC-09.2** "Yetkinlik = SQL" seçildiğinde yalnızca SQL'i beklenen yetkinlik olarak tanımlayan stajlar listelenir.
- **AC-09.3** Birden fazla filtre seçildiğinde sonuç tüm koşulları birlikte (VE) sağlayan stajlardır.
- **AC-09.4** Hiç sonuç yoksa boş tablo yerine "Filtreye uyan staj bulunamadı" mesajı gösterilir.
- **AC-09.5** "Yetkinlik = SQL, düzeyim = 3" seçildiğinde yalnızca SQL için minimum düzeyi 3 veya daha düşük olan stajlar listelenir. Öğrenci, bu düzeyle başvurabileceği ilanları görür.
- **AC-09.6** Varsayılan olarak yalnızca yayındaki (`aktif_mi = doğru`) stajlar listelenir. "Pasif ilanları da göster" seçeneği işaretlenince tümü listelenir.

### FR-10 · Yetkinlik ve düzeye göre öğrenci filtreleme
Koordinatör, bir yetkinlik ve minimum düzey seçerek bu koşulu sağlayan öğrencileri listeleyebilmelidir. İsteğe bağlı olarak bölüm ve sınıfa göre de daraltabilmelidir.

- **AC-10.1** "Python, düzey ≥ 3" seçildiğinde yalnızca Python düzeyi 3, 4 veya 5 olan öğrenciler listelenir.
- **AC-10.2** Liste öğrenci no, ad soyad, bölüm, sınıf ve ilgili yetkinlik düzeyini gösterir ve düzeye göre büyükten küçüğe sıralanır.

### FR-11 · Rapor: En çok talep edilen yetkinlikler
Sistem, staj pozisyonlarında en çok beklenen yetkinlikleri talep sayısına göre sıralayan bir rapor sunmalıdır. Yalnızca yayındaki (`aktif_mi = doğru`) stajlar sayılır.

- **AC-11.1** Rapor her yetkinlik için şunları gösterir: talep eden staj sayısı, bu stajların istediği ortalama minimum düzey (**iki ondalık basamağa yuvarlanmış**) ve bu yetkinliğe sahip öğrenci sayısı. "Sahip öğrenci", düzeyinden **bağımsız olarak** profilinde bu yetkinlik kayıtlı olan öğrencidir. Düzeye göre karşılayıp karşılamama FR-12'nin konusudur.
- **AC-11.2** Rapor sektöre göre daraltılabilir. Sektör seçildiğinde yalnızca o sektördeki stajlar sayılır.
- **AC-11.3** Rapordaki sayılar, aynı veriyle elle çalıştırılan SQL sorgusunun sonucuyla birebir aynıdır.

### FR-12 · Rapor: Sektöre göre yetkinlik boşluğu
Koordinatör bir sektör seçtiğinde sistem, o sektörün yayındaki stajlarında beklenen her yetkinlik için öğrencilerin ne kadarının bu beklentiyi karşılayamadığını göstermelidir.

Bir öğrenci, bir yetkinlikte **eksik** sayılır: Yetkinliğe hiç sahip değilse veya düzeyi o sektördeki ilanların bu yetkinlik için istediği en düşük minimum düzeyin altındaysa.

- **AC-12.1** Rapor her yetkinlik için toplam öğrenci sayısını, eksik öğrenci sayısını ve eksik oranını (%) gösterir. "Toplam öğrenci", **sistemde kayıtlı tüm öğrencilerdir** (bölüm veya sınıf süzgeci uygulanmaz). Eksik oranı `eksik öğrenci / toplam öğrenci × 100` ile hesaplanır ve **bir ondalık basamağa** yuvarlanır.
- **AC-12.2** Satırlar eksik oranına göre büyükten küçüğe sıralanır.
- **AC-12.3** Bir satır seçildiğinde o yetkinlikte eksik olan öğrencilerin listesi görülebilir.

### FR-13 · Öğrenci yetkinlik profili özeti
Öğrenci profil ekranında yetkinlikler kategori bazında özetlenmelidir.

- **AC-13.1** Her kategori için öğrencinin o kategorideki yetkinlik sayısı ve ortalama düzeyi (iki ondalık basamağa yuvarlanmış) gösterilir.
- **AC-13.2** Öğrencinin hiç yetkinliği yoksa "Henüz yetkinlik eklenmedi" mesajı gösterilir.

## 3. İşlevsel olmayan gereksinimler

| Kimlik | Kategori | Gereksinim | Nasıl doğrulanır |
| --- | --- | --- | --- |
| NFR-01 | Veri bütünlüğü | Hatalı kayıtlar uygulamadan bağımsız olarak veri tabanı seviyesinde de engellenmelidir. Her tabloda PK bulunmalı, ilişkiler FK ile kurulmalı, zorunlu alanlar NOT NULL, benzersiz alanlar UNIQUE ve aralıklı alanlar CHECK kısıtıyla korunmalıdır. | Var olmayan FK, boş zorunlu alan, tekrar eden benzersiz değer ve aralık dışı düzey doğrudan SQL ile eklenmeye çalışılır. Hepsi veri tabanı hatasıyla reddedilmelidir. |
| NFR-02 | Silme/güncelleme davranışı | Silme işlemleri ilişkilere uygun olmalıdır. Bağımlı ana kayıtlar (firmanın stajları, sektörün firmaları, kullanılan yetkinlikler) korunmalı (RESTRICT). Sahiplik ilişkisindeki alt kayıtlar (öğrencinin yetkinlikleri, stajın beklenen yetkinlikleri) ana kayıtla birlikte silinmelidir (CASCADE). Ayrıntı veri sözlüğünün 4. bölümündedir. | Veri sözlüğündeki her ilişki için silme denenir ve beklenen davranış gözlenir. |
| NFR-03 | Performans | Test veri hacminde (en az 100 öğrenci, 30 firma, 60 staj, 1.000 öğrenci–yetkinlik kaydı) listeleme, filtreleme ve rapor ekranları 2 saniyeden kısa sürede sonuç vermelidir. | Seed verisiyle her rapor ve filtre 5 kez çalıştırılıp süre ölçülür. |
| NFR-04 | Kullanılabilirlik | Hatalı veya eksik form girişinde kullanıcıya hangi alanın neden hatalı olduğunu söyleyen Türkçe mesaj gösterilmelidir. Girilen diğer veriler silinmemelidir. | Her formda en az bir boş zorunlu alan ve bir geçersiz değer denenir. |
| NFR-05 | Güvenlik | Kullanıcıdan gelen hiçbir değer SQL metnine doğrudan eklenmemelidir. Tüm sorgular parametreli sorgu veya ORM ile yapılmalıdır (P2-14). | Kod incelemesi ve filtre alanlarına `' OR '1'='1` gibi girdilerle test. |
| NFR-06 | Gizlilik | Geliştirme, test ve demo boyunca yalnızca sentetik veri kullanılmalıdır. Gerçek öğrenci numarası, ad veya iletişim bilgisi kullanılmamalıdır. | Seed dosyası ve demo verisi incelenir. |
| NFR-07 | Kurulabilirlik | `schema.sql` ve `seed.sql` boş bir veri tabanında hatasız çalışmalı, README'deki adımlarla uygulama temiz bir ortamda kurulabilmelidir. | Boş veri tabanında betikler sırayla çalıştırılır. Ekipten bir kişi README'yi izleyerek sıfırdan kurulum yapar. |

## 4. Hoca belgesindeki zorunlu gereksinimlerin karşılanması

| Hoca belgesindeki madde | Karşılayan gereksinim |
| --- | --- |
| Öğrenci profili ve öğrenci yetkinlikleri yönetilmelidir | FR-01, FR-02, FR-13 |
| Yetkinlik/teknoloji sözlüğü yönetilmelidir | FR-03 |
| Firma veya sektör profili tutulmalıdır | FR-04, FR-05 |
| Staj fırsatı/pozisyonu tanımlanabilmelidir | FR-06 |
| Pozisyon için gerekli yetkinlikler ve beklenen düzeyler kaydedilmelidir | FR-07 |
| Öğrenci yetkinlikleri ile sektör beklentileri karşılaştırılabilmelidir | FR-08 (tek staj: AC-08.1–08.4, tek öğrenci–sektör: AC-08.5), FR-12 (tüm öğrenciler–sektör) |
| Teknoloji, alan, firma, yetkinlik ve düzeye göre filtreleme | FR-09 (teknoloji/yetkinlik = `yetkinlik`, alan = `kategori`, firma, düzey: AC-09.5), FR-10 (öğrencileri düzeye göre) |
| En az iki anlamlı rapor | FR-11 (en çok talep edilen yetkinlikler), FR-12 (yetkinlik boşluğu) |
| CRUD işlemleri veri tabanı üzerinde yapılmalıdır | FR-01–FR-07 |
| Veri bütünlüğü, silme/güncelleme davranışı, hız, form geri bildirimi | NFR-01, NFR-02, NFR-03, NFR-04 |

> Bu projede "teknoloji" ve "yetkinlik" aynı sözlükte tutulur: Java, SQL gibi teknolojiler de, iletişim gibi kişisel beceriler de birer yetkinliktir. Ayrımı kategori sağlar.

## 5. Ekip kararları

**Alınan kararlar:**
- **Veri tabanı:** PostgreSQL. Şema `database/schema.sql` dosyasında.
- **Backend:** TypeScript + Express. Frontend düz HTML/CSS/JS (PR #9).

**Karar bekleyen konular:**

1. **Hedef yetkinlik takibi:** Hoca belgesinde öğrencinin "geliştirmek istediği alanları takip etmesi" bekleniyor. Şu an bunu FR-08'deki eksik yetkinlik listesi karşılıyor. İstenirse 3. haftada `ogrenci_yetkinlik` tablosuna "hedef düzey" alanı ya da hocanın önerdiği isteğe bağlı "düzey geçmişi" tablosu eklenebilir.
2. **Kimlik doğrulama:** Giriş/rol sistemi bu sürümde kapsam dışı kabul edildi. Ekip eklemek isterse yeni FR yazılmalıdır.
3. **Firma–sektör ilişkisi:** İlk sürümde her firma tek bir sektöre bağlıydı. Öğretim elemanının "bir firma birden fazla sektörde olabilir" geri bildirimi üzerine ilişki çoktan çoğa yapıldı (`firma_sektor` ara tablosu). Bir stajın hangi sektöre ait olduğu artık firmasından tek başına çıkarılamadığı için stajın sektörü stajda tutulur ve firmanın sektörlerinden biri olmak zorundadır.
4. **FR-12'deki "eksik" tanımı:** Sektördeki ilanların istediği en düşük minimum düzey esas alındı. Aynı tanım AC-08.5'te de kullanılır. Ekip en yüksek veya ortalama düzeyi tercih ederse iki kabul kriteri birlikte güncellenmelidir.

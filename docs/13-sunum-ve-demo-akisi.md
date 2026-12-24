# Sunum ve Canlı Demo Akışı

**Görev:** P2-19 · [Issue #21](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/21)
**Hazırlayan:** Yunus Emre Demirci (Test/Kalite)
**Sürüm:** v1 · 4. hafta

Issue #21 şunları istiyor: Ekipçe sunum ve demo akışı, her üyenin kendi
katkısını anlatması, canlı demoda **en az bir sorgu ve bir CRUD akışı**
gösterilmesi ve sunumdan önce prova.

Bu belge demo için **tekrarlanabilir bir koşu kağıdı** ve Test/Kalite
bölümünün konuşma notlarını içerir. Diğer üyeler kendi bölümlerini aynı
yapıda ekleyebilir.

## 1. Demo öncesi hazırlık

Sunum makinesinde, sunumdan **en az bir saat önce** yapılmalı. Ayrıntılı
kurulum (işletim sistemine göre adımlar, sık karşılaşılan sorunlar)
[kurulum ve kullanım kılavuzundadır](kurulum-ve-kullanim-kilavuzu.md);
aşağıdakiler yalnızca demo için gereken asgari adımlardır.

```bash
# 1) Veri tabanı sıfırdan kurulur (demo verisi her zaman aynı olsun)
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/schema.sql
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/seed.sql

# 2) Uygulama başlatılır
cd backend && npm start
```

**Kontrol:** `http://127.0.0.1:3000/api/saglik` → `{"durum":"hazır"}`

**C yolu (terminalden sorgu) kullanılacaksa** ayrıca bir `psql` oturumu açık
bırakılmalı ve sorgular o oturuma yüklenmelidir — gerekçesi Adım 3'te:

```bash
psql -d staj_yetkinlik
```
```sql
\i database/sorgular.sql
```

> Veri tabanı Türkçe/Unicode yerel ayarla kurulmalıdır. `C` yerel ayarında
> benzersizlik kuralları Türkçe adlarda sessizce çalışmaz
> ([06-test-plani.md](06-test-plani.md), 2. bölüm).

**Demo verisi deterministiktir.** `seed.sql` rastgelelik kullanmaz; aynı
kurulum her zaman aynı sayıları üretir. Bu yüzden aşağıdaki beklenen çıktılar
provada ne görüldüyse sunumda da aynısı olur.

## 2. Canlı demo akışı · 12 dakika

**Canlı adres:** https://staj-yetkinlik-haritasi.vercel.app/ — aşağıdaki `http://127.0.0.1:3000` adresleri yerel yedektir; canlı sitede aynı yolların başına canlı adres yazılır.

Sıra, hikâyeyi takip edecek biçimde kurgulandı: Önce veri girilir, sonra
kural ihlali denenir, sonra o veriden anlam üretilir.

### Adım 1 · CRUD akışı — firma ve staj (3 dk) · *Murat*

Issue #21'in istediği **CRUD akışı** budur.

| # | Yapılacak | Beklenen |
| --- | --- | --- |
| 1 | Firma sekmesinde yeni firma ekle: ad, şehir; Sektörler listesinden Finans'ı seçip **Ekle**, sonra E-ticaret'i seçip **Ekle** | Kayıt listeye düşer, Sektörler sütununda iki sektör görünür |
| 2 | Sayfayı yenile | Kayıt hâlâ listede · *veri tabanında, bellekte değil* |
| 3 | Şehri değiştir, kaydet | Yeni değer listede |
| 4 | Staj sekmesinde bu firmaya staj ekle; Sektör listesinde yalnızca firmanın iki sektörü çıkar, Finans'ı seç | Staj listesinde **firma ve sektör adıyla** görünür |

> **Söylenecek:** "Ekranda firma adını görüyorsunuz ama veri tabanında orada
> `firma_id` var. İsim, firma tablosundan çözülüyor. Böylece firma adı
> değiştiğinde tüm stajlarda tek seferde değişiyor."

> **Söylenecek (hocanın geri bildirimi):** "Önceki sunumda bir firmanın birden
> fazla sektörde olabileceğini söylemiştiniz. Firma–sektör ilişkisini çoktan
> çoğa yaptık: `firma_sektor` ara tablosu. Stajın sektörü de firmanın
> sektörlerinden biri olmak zorunda; bunu bileşik yabancı anahtar
> veri tabanında garanti ediyor. Firmanın sektörü olmayan bir sektörü
> seçmeye çalışırsanız veri tabanı reddeder."

### Adım 2 · Veri doğrulama ve bütünlük (2,5 dk) · *Yunus*

| # | Yapılacak | Beklenen |
| --- | --- | --- |
| 1 | Firma adını boş bırakıp kaydet | "Firma adı" alanında Türkçe hata mesajı |
| 2 | Aynı firmayı **büyük harfle** tekrar ekle | Reddedilir · aynı ad sayılır |
| 3 | Staja kontenjan `0` gir | Kontenjan alanında hata |
| 4 | Adım 1'de staj eklenen firmayı silmeyi dene | *"Bu firmaya bağlı 1 staj var"* |
| 5 | Önce stajı sil, sonra firmayı sil | İkisi de silinir |

> **Söylenecek:** "Bu kuralların hiçbiri yalnızca formda değil. Veri tabanının
> kendisi de reddediyor. Uygulamayı atlayıp doğrudan SQL yazsanız bile aynı
> hatayı alırsınız — 61 negatif test bunu gösteriyor."

**Yedek plan:** Ekran takılırsa aynı kuralları terminalden göster:

```bash
psql -d staj_yetkinlik -f database/tests/01-butunluk-testleri.sql
```

### Adım 3 · Canlı sorgu — yetkinlik karşılaştırması (3 dk) · *Cihan*

Issue #21'in istediği **sorgu** budur. Projenin ana işlevi olduğu için
seçildi.

> **Üç gösterim yolu var.** Sunum gününde hangisinin hazır olduğuna göre
> seçilir; çıktı üçünde de aynıdır.
>
> | Yol | Nasıl | Ne zaman |
> | --- | --- | --- |
> | **A · Ekrandan** | `http://127.0.0.1:3000/karsilastirma.html?ogrenci_no=900001&staj_id=1` (sektör için `&sektor_id=1`) | Ekran hazır — en iyisi |
> | **B · Tarayıcıdan** | `http://127.0.0.1:3000/api/karsilastirma?ogrenci_no=900001&staj_id=1` | Ekran yoksa; JSON ham görünür ama canlıdır |
> | **C · Terminalden** | Aşağıdaki `psql` komutları | Uygulama açılmazsa yedek |
>
> B yolu ekran kadar şık değil ama "uygulama gerçekten çalışıyor" mesajını
> verir; C yolu yalnızca sorgunun doğruluğunu gösterir. Sıralama bu yüzden
> A → B → C'dir.

**C yolu kullanılacaksa önce oturum açılmalı.** `sorgular.sql` içindeki
`PREPARE` deyimleri **oturuma bağlıdır**: Dosya `psql -f` ile çalıştırılırsa
oturum biter ve hazırlanan sorgular silinir; sonraki `EXECUTE` komutu
`prepared statement does not exist` hatası verir. Bu yüzden ikisi **aynı
oturumda** çalışmalıdır:

```bash
psql -d staj_yetkinlik          # oturumu aç ve AÇIK BIRAK
```

```sql
\i database/sorgular.sql        -- sorguları bu oturuma yükle

-- Zeynep (900001) ile "Backend Stajyeri" ilanı
EXECUTE staj_karsilastir('900001', 1);
EXECUTE staj_uyum_ozeti('900001', 1);
```

Demo boyunca bu `psql` penceresi kapatılmamalı; Adım 4'teki rapor da aynı
oturumda çalıştırılır.

| yetkinlik | min_duzey | ogrenci_duzeyi | durum |
| --- | --- | --- | --- |
| Java | 3 | 4 | Karşılanan |
| SQL | 3 | 2 | Düzeyi yetersiz |
| Git | 2 | — | Eksik |

Uyum özeti: **beklenen 3, karşılanan 1, oran %33, zorunlu yetkinlik eksik.**

> **Söylenecek:** "Bu üç durum ayrımı için `LEFT JOIN` şart. Normal `JOIN`
> kullansaydık öğrencide hiç olmayan Git satırı kaybolurdu — yani en çok
> ihtiyaç duyduğu bilgiyi göremezdi."

Zaman kalırsa sektör karşılaştırması:

```sql
EXECUTE sektor_karsilastir('900136', 1);   -- 24 yetkinlik: 8 / 2 / 14
```

### Adım 4 · Rapor (1,5 dk) · *Cihan*

Aynı üç yol burada da geçerli:

| Yol | Nasıl |
| --- | --- |
| A · Ekrandan | `http://127.0.0.1:3000/raporlar.html` → "Sektöre göre yetkinlik boşluğu", Finans |
| B · Tarayıcıdan | `http://127.0.0.1:3000/api/raporlar/sektor-boslugu?sektor_id=1` |
| C · Terminalden | Adım 3'te açılan **aynı psql oturumunda**: `EXECUTE rapor_sektor_boslugu(1);` |

İlk satır: **C# · en düşük istenen düzey 4 · 123 öğrencinin 107'si eksik · %87.**

> **Söylenecek:** "Koordinatörün sorusu buydu: Bölüm nerede geride? Rapor
> doğrudan yanıtlıyor."

### Adım 5 · Test paketi (2 dk) · *Yunus*

```bash
node backend/tests/api-testleri.mjs
node backend/tests/entegrasyon-senaryolari.mjs
```

> **Söylenecek:** "251 otomatik test, hepsi geçiyor. Daha önemlisi: iki gerçek
> hatayı testler yakaladı, ben gözle bulmadım."

> **Sayı kontrolü.** Firma–sektör çoktan çoğa değişikliğinden sonra paketler
> **61 + 53 + 137 = 251** test gösterir (önceki ölçümler 217 ve 204).
> Provada hangisini gördüysen sunumda onu söyle.

## 3. Üyelerin sunum bölümleri

| Bölüm | Üye | Konu |
| --- | --- | --- |
| 1 | Elanur | Proje tanıtımı, ekip düzeni, GitHub akışı (issue → dal → PR → inceleme) |
| 2 | Cihan | Gereksinim analizi, veri modeli, normalizasyon, sorgular |
| 3 | Murat | ER diyagramı, web ekranları, kullanıcı akışı |
| 4 | **Yunus** | **Test ve kalite: ne test edildi, ne bulundu, ne düzeltildi** |
| 5 | Elanur | Kapanış: durum, kalan işler, sonraki adımlar |

## 4. Test/Kalite bölümü · konuşma notları

**Süre:** 3–4 dakika. Bir cümlelik özet: *Testler iki gerçek hatayı yakaladı.*

### 4.1 Ne test edildi

Dört katman, aynı kurallar:

| Katman | Nasıl | Test |
| --- | --- | --- |
| Veri tabanı | Doğrudan SQL ile hatalı kayıt denenir; kabul kriterleri SQL ile doğrulanır | 114 |
| REST API | HTTP isteğiyle aynı kurallar denenir | 137 |
| Uçtan uca | Kullanıcı akışları adım adım çalıştırılır | 9 senaryo |
| Ekran | Gerçek tarayıcıda kullanıcı gibi; sonuç SQL ile karşılaştırılır | 44 adım |

> "Aynı kuralı birden çok katmanda sınadık. Çünkü formda engellenen bir şey veri
> tabanında engellenmiyorsa, uygulamayı atlayan ilk istek veriyi bozar."

### 4.2 Bulunan iki hata — anlatılacak asıl kısım

**1. Aynı e-posta iki kez kaydedilebiliyordu.**

Kabul kriteri "e-postada büyük/küçük harf farkı aynı adres sayılır" diyordu.
Benzersizlik `lower(eposta)` ile kurulmuştu. Ama Türkçe yerel ayarda
`lower('I')` noktasız `ı` verir:

```
lower('ZEYNEP@OGRENCI.EXAMPLE')  →  zeynep@ogrencı.example
lower('zeynep@ogrenci.example')  →  zeynep@ogrenci.example
```

İki metin farklı olduğu için veri tabanı çakışma görmüyordu. Düzeltme tek
satır: e-posta ASCII olduğu için karşılaştırma `COLLATE "C"` ile yapılır.
Ad alanlarına **uygulanmadı**, çünkü orada Türkçe katlama doğru olan.

> "Bu hata gözle bulunamazdı. Kısıt vardı, adı doğruydu, belgede yazıyordu —
> ama çalışmıyordu. Yazdığım test onu ilk çalıştırmada yakaladı."

**2. Kendi testlerimden biri hiçbir şey sınamıyordu.**

Cihan, incelemesinde testlerimden birinin koşulunun
`aktif_mi AND aktif_mi IS NOT TRUE` olduğunu fark etti. Bu bir mantık
çelişkisi: veriden bağımsız olarak her zaman 0 döner. Yani filtre tamamen
kaldırılsa bile test geçerdi.

> "Testin geçmesi yetmez, doğru şeyi sınaması gerekir. Düzelttikten sonra
> benzer bir totolojiyi kendi API testlerimden birinde de buldum ve onu da
> düzelttim."

### 4.3 Şu an ne durumdayız

| | |
| --- | --- |
| Otomatik test | 251, hepsi geçiyor |
| Başarısız test | 0 |
| Veri tabanı katmanı | Zorunlu gereksinimlerin tamamı karşılanıyor |
| Uygulama katmanı | Uygulamadan çalıştırılamayan kabul kriteri yok; 9 senaryonun 9'u tamam |
| Bilinçli sınırlar | Giriş/yetkilendirme yok, harita görünümü yok, mobil ekran otomatik test edilmedi |

> "İlk turda testler 'karşılaştırma ve raporlar uygulamadan erişilemiyor'
> diyordu; hangi uç noktanın hangi sorguyla açılacağını öncelik sırasıyla
> listeledim. O liste yapıldı ve testler kendiliğinden yeşile döndü. Son
> kalanlar öğrenci yetkinliği yazma, staj beklentisi tanımlama, kategori ve
> sektör yönetimiydi; onlar da son sürümde var. Bugün dokuz senaryonun
> dokuzu da tamamlanıyor."

Ayrıntı: [12-izlenebilirlik-matrisi.md](12-izlenebilirlik-matrisi.md) ve
[10-api-test-sonuclari.md](10-api-test-sonuclari.md), 9. bölüm.

## 4b. Dokümantasyon/Sunum bölümü · konuşma notları · *Murat*

**Süre:** 3 dakika. Bir cümlelik özet: *Veri modelini çizdik, hocanın geri bildirimiyle düzelttik ve kullanıcının gördüğü ekranlara taşıdık.*

### 4b.1 ER diyagramı (1 dk)

Gösterilecek: `docs/erdiagram.png`.

> "Beş temel varlık var: Sektör, Firma, Staj, Öğrenci, Yetkinlik; bir de
> Kategori. Üç tane çoktan çoğa ilişki var. Öğrenci–yetkinlik ilişkisinin
> özniteliği `duzey`: bu bilgi ne öğrenciye ne yetkinliğe ait, ikisinin
> birleşimine ait. Bu yüzden ara tabloda duruyor."

> "İlk sürümde her firmanın tek sektörü vardı. Önceki sunumda bir firmanın
> birden fazla sektörde olabileceğini söylemiştiniz. Firma–sektör ilişkisini
> çoktan çoğa yaptık. Bu bir soru doğurdu: Stajın sektörü hangisi? Cevap:
> stajın kendi sektörü var ve bu sektör, firmanın sektörlerinden biri olmak
> zorunda. Bunu bileşik yabancı anahtar veri tabanında garanti ediyor."

### 4b.2 Ekranlar (1,5 dk)

Demo Adım 1'de CRUD gösterildikten sonra kısaca:

- **Filtreler** (Stajlar sekmesi): Sektör = Finans → 10 staj. Yetkinlik = SQL + Düzeyim = 3 → başvurabileceğim 7 staj.
- **Karşılaştırma:** Zeynep × Backend Stajyeri → %33; Java ✓, SQL !, Git ✗.
- **Raporlar:** Finans'ta en büyük açık C#, öğrencilerin %87'si beklentiyi karşılamıyor.

> "Hata mesajları iki yerde: alanla ilgili olanlar alanın altında, böylece
> hangi alanı düzelteceğinizi görüyorsunuz. Bağlı kayıt gibi genel hatalar
> pencerede. Ekrandaki her sonucu SQL çıktısıyla karşılaştırdık; 44 adımın
> hepsi aynı çıktı."

### 4b.3 Belgeler (30 sn)

> "Kurulumu boş bir veri tabanında baştan sona denedik ve README'ye yazdık.
> Kullanım kılavuzunda her ekranın ekran görüntüsü var; teknik rapor bütün
> belgeleri tek PDF'te topluyor."

Ayrıntı: [14-ekran-senaryolari.md](14-ekran-senaryolari.md), [teknik-rapor.pdf](teknik-rapor.pdf).

## 5. Analist bölümü · konuşma notları

**Hazırlayan:** Muhammet Cihan Bayram (Analist) · Bölüm 2

**Süre:** 3–4 dakika, üç slayt. Canlı kısım demo akışındaki Adım 3 ve 4'tür.
Bir cümlelik özet: *Her test bir kabul kriterine, her kabul kriteri bir
kullanıcı ihtiyacına bağlı.*

### 5.1 Gereksinim analizi

**Slayt:**

- 5 paydaş · 3 persona · 9 kullanıcı hikâyesi
- 13 işlevsel gereksinim · 48 kabul kriteri · 7 işlevsel olmayan gereksinim
- İzlenebilirlik: Hikâye (US) → Gereksinim (FR) → Kabul kriteri (AC) → Test (TC)

> **Söylenecek:** "Analiz kullanıcıdan başladı. Öğrenci, koordinatör ve firma
> için üç persona yazdım, ihtiyaçlarını dokuz kullanıcı hikâyesine çevirdim.
> Her hikâyeyi bir gereksinime, her gereksinimi ölçülebilir bir kabul
> kriterine bağladım. Örneğin AC-08.1 şöyle der: Java 4, SQL 2 olan öğrenci;
> Java 3, SQL 3, Git 2 isteyen stajla karşılaştırılınca Java karşılanan, SQL
> yetersiz, Git eksik çıkar. Testler bu kimliklerle yazıldı, bu yüzden her
> testin hangi ihtiyaçtan geldiği izlenebiliyor."

Kaynak: [01-paydaslar-ve-kullanici-hikayeleri.md](01-paydaslar-ve-kullanici-hikayeleri.md),
[02-gereksinimler.md](02-gereksinimler.md).

### 5.2 Veri modeli ve normalizasyon

**Slayt:**

- 9 tablo: sektor, firma, staj, kategori, yetkinlik, ogrenci ve 3 ara tablo
- Çoktan çoğa: firma ↔ sektor, ogrenci ↔ yetkinlik, staj ↔ yetkinlik (bileşik PK, düzey bilgisi ara tabloda)
- Silme: sahiplik ilişkisinde CASCADE, başka kayıtların bağlı olduğu yerde RESTRICT
- 3NF: stajın sektörü stajda; bileşik FK (firma_id, sektor_id) → firma_sektor ile firmanın sektörlerinden biri

> **Söylenecek:** "Projede üç çoktan çoğa ilişki var. Bir öğrencinin birçok
> yetkinliği, bir stajın birçok beklentisi, bir firmanın da birden fazla
> sektörü olabiliyor. Ara tablolarda anahtar bileşik, yani aynı yetkinlik
> bir öğrenciye iki kez eklenemiyor. İlk sürümde firmanın tek sektörü vardı
> ve stajın sektörünü firmadan buluyorduk. Firma çok sektörlü olunca bu
> mümkün olmadı; sektörü stajda tutuyoruz. Firma sektörü belirlemediği için
> bu geçişli bağımlılık değil. Bileşik yabancı anahtar da stajın yalnızca
> firmanın sektörlerinden birine açılmasını sağlıyor."

Kaynak: [04-iliskisel-sema.md](04-iliskisel-sema.md),
[05-normalizasyon.md](05-normalizasyon.md).

### 5.3 Sorgular

**Slayt:**

- 9 parametreli JOIN sorgusu: filtreleme, karşılaştırma, 2 rapor, profil özeti
- Karşılanan / Düzeyi yetersiz / Eksik ayrımı için LEFT JOIN
- Kullanıcı girdisi SQL metnine eklenmez, `$1, $2` parametreleriyle gönderilir
- Örnek veride 29 kontrolün 29'u geçti. API uçları aynı sorguları kullanıyor

> **Söylenecek:** "Bütün sorgular tek dosyada, parametreli. Backend aynı
> sorguları kullanıyor, yani ekranda gördüğünüz sonuçla terminaldeki sonuç
> aynı koddan geliyor. Analiz sırasında hocanın 'örnek öğrenciyi sektör
> beklentisiyle karşılaştır' maddesinin hiçbir kabul kriterinde olmadığını
> fark ettim. AC-08.5'i ekledim ve sorgusunu yazdım. Sektörün beklentisini,
> o sektördeki ilanların istediği en düşük düzey olarak tanımladım. Böylece
> öğrencinin sektör karşılaştırması ile koordinatörün boşluk raporu aynı
> eşiği kullanıyor."

Kaynak: [`database/sorgular.sql`](../database/sorgular.sql),
[09-sorgular.md](09-sorgular.md).

### 5.4 Olası sorular

| Soru | Kısa yanıt |
| --- | --- |
| Neden ayrı bir `kategori` tablosu var? | 3NF bunu zorunlu kılmıyor, bu bir tasarım kararı. Kategori adı metin olarak tutulsaydı "Backend" ile "backend" iki ayrı kategori olabilirdi. Ayrı tablo ve FK tutarlılığı garanti eder. |
| Öğrenci ile staj arasında neden doğrudan ilişki yok? | Başvuru kapsam dışı. İkisi yalnızca yetkinlik üzerinden karşılaştırılıyor. |
| CASCADE ile RESTRICT farkı? | Öğrenci silinince ona ait yetkinlik kayıtlarının anlamı kalmaz, birlikte silinir. Stajı olan firma silinemez, API 409 döner. |
| NOT NULL varken neden `btrim(...) <> ''`? | NOT NULL yalnızca NULL'u engeller. `''` ve `'   '` NULL değildir. |
| Uyum oranı nasıl hesaplanıyor? | Karşılanan / beklenen × 100, tam sayıya yuvarlanır. Beklentisi olmayan stajda oran hesaplanmaz, mesaj gösterilir (AC-08.3). |
| Filtrede neden JOIN değil EXISTS? | Bir staj aynı kategoriden birden çok yetkinlik isteyebilir. JOIN olsaydı staj listede tekrar ederdi. |
| Sektör boşluğunda "eksik" nedir? | Öğrenci yetkinliğe hiç sahip değilse ya da düzeyi, o sektördeki ilanların istediği en düşük düzeyin altındaysa. |

## 6. Prova kontrol listesi

Sunumdan önce, baştan sona bir kez:

- [ ] Veri tabanı sıfırdan kuruldu, `seed.sql` özeti tamamı `TAMAM`
- [ ] `npm start` çalışıyor, `/api/saglik` `hazır` döndürüyor
- [ ] Adım 1'deki CRUD akışı ekranda baştan sona yapıldı
- [ ] Adım 2'deki hata mesajları gerçekten göründü
- [ ] Adım 3'teki sorgu çalıştı, çıktı yukarıdaki tabloyla aynı
- [ ] **C yolu kullanılacaksa:** `psql` oturumu açıldı, `\i database/sorgular.sql` çalıştırıldı ve `EXECUTE` komutları **aynı pencerede** denendi (ayrı oturumda `prepared statement does not exist` hatası verir)
- [ ] Adım 4'teki rapor çalıştı, ilk satır C# · %87
- [ ] Test betikleri çalıştı, çıkış kodu 0
- [ ] Demo sonrası veri tabanı yeniden kuruldu (demo kayıtları temizlensin)
- [ ] Toplam süre ölçüldü, 12 dakikayı aşmıyor
- [ ] Her üye kendi bölümünü bir kez yüksek sesle anlattı

## 7. Riskler ve yedek plan

| Risk | Yedek plan |
| --- | --- |
| İnternet/kurulum sorunu | Demo canlı adreste yapılır; internet yoksa aynı uygulama yerel bilgisayarda çalıştırılır (`http://127.0.0.1:3000/`) |
| Uygulama açılmıyor | Adım 1 ve 2 `psql` ile SQL üzerinden gösterilir |
| Sorgu beklenenden farklı sonuç veriyor | Veri tabanı yeniden kurulur; `seed.sql` deterministiktir, sonuç provadakiyle aynı olmalıdır |
| Süre taşıyor | Adım 4 (rapor) ve Adım 3'ün sektör karşılaştırması çıkarılır; CRUD + sorgu zorunlu, onlar kalır |
| Soru: "Çalışmayan ne var?" | 4.3'teki "Bilinçli sınırlar" satırı ve [teknik raporun](teknik-rapor.md) 9. bölümü yanıtlar |

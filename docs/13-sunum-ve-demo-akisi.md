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
> hatayı alırsınız — 55 negatif test bunu gösteriyor."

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

> **Söylenecek:** "217 otomatik test, hepsi geçiyor. Daha önemlisi: iki gerçek
> hatayı testler yakaladı, ben gözle bulmadım."

> **Sayı kontrolü.** Firma–sektör çoktan çoğa değişikliğinden sonra paketler
> **61 + 53 + 103 = 217** test gösterir (önceki ölçüm 55 + 52 + 97 = 204).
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

Üç katman, aynı kurallar:

| Katman | Nasıl | Test |
| --- | --- | --- |
| Veri tabanı | Doğrudan SQL ile hatalı kayıt denenir | 107 |
| REST API | HTTP isteğiyle aynı kurallar denenir | 97 |
| Uçtan uca | Kullanıcı akışları adım adım çalıştırılır | 9 senaryo |

> "Aynı kuralı üç katmanda da sınadık. Çünkü formda engellenen bir şey veri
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
| Otomatik test | 217, hepsi geçiyor |
| Başarısız test | 0 |
| Veri tabanı katmanı | Zorunlu gereksinimlerin tamamı karşılanıyor |
| Uygulama katmanı | 4 kabul kriteri henüz uç noktası olmadığı için çalıştırılamıyor |

> "Dürüst olmak gerekirse işin bittiği yer burası değil. Üç hafta önce
> testler 'karşılaştırma ve raporlar uygulamadan erişilemiyor' diyordu;
> hangi uç noktanın hangi sorguyla açılacağını öncelik sırasıyla listeledim,
> o liste yapıldı ve testler kendiliğinden yeşile döndü. Şimdi kalan dört
> madde var: öğrenci yetkinliği yazma, staj beklentisi tanımlama, kategori
> ve sektör yönetimi. Hepsi veri tabanında doğrulanmış durumda, eksik olan
> yalnızca ekran ve uç nokta."

Ayrıntı: [12-izlenebilirlik-matrisi.md](12-izlenebilirlik-matrisi.md) ve
[10-api-test-sonuclari.md](10-api-test-sonuclari.md), 6. bölüm.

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
> pencerede. Ekrandaki her sonucu SQL çıktısıyla karşılaştırdık; 22 adımın
> hepsi aynı çıktı."

### 4b.3 Belgeler (30 sn)

> "Kurulumu boş bir veri tabanında baştan sona denedik ve README'ye yazdık.
> Kullanım kılavuzunda her ekranın ekran görüntüsü var; teknik rapor bütün
> belgeleri tek PDF'te topluyor."

Ayrıntı: [14-ekran-senaryolari.md](14-ekran-senaryolari.md), [teknik-rapor.pdf](teknik-rapor.pdf).

## 5. Prova kontrol listesi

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

## 6. Riskler ve yedek plan

| Risk | Yedek plan |
| --- | --- |
| İnternet/kurulum sorunu | Demo tamamen yereldir, internet gerekmez |
| Uygulama açılmıyor | Adım 1 ve 2 `psql` ile SQL üzerinden gösterilir |
| Sorgu beklenenden farklı sonuç veriyor | Veri tabanı yeniden kurulur; `seed.sql` deterministiktir, sonuç provadakiyle aynı olmalıdır |
| Süre taşıyor | Adım 4 (rapor) ve Adım 3'ün sektör karşılaştırması çıkarılır; CRUD + sorgu zorunlu, onlar kalır |
| Soru: "Çalışmayan ne var?" | 4.3'teki tablo doğrudan yanıtlar. Eksikler zaten belgelenmiş durumda |

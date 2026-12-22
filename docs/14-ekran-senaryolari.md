# Ekran Senaryoları ve Entegrasyon Turu

**Görevler:** P2-11 · [Issue #12](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/12) · P2-12 · [Issue #13](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/13) · P2-15 · [Issue #16](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/16)
**Hazırlayan:** Murat Can Akyol (Dokümantasyon/Sunum)
**Sürüm:** v2 · 4. hafta (E8–E13 eklendi)

Bu belge, uygulamanın **ekran üzerinden** çalıştırılan işlevsel senaryolarını ve sonuçlarını içerir. SQL testleri ([08](08-test-sonuclari.md)) ve API testleri ([10](10-api-test-sonuclari.md)) kuralların veri tabanında ve API'de çalıştığını gösterir. Bu belge ise aynı kuralların kullanıcının gördüğü ekranda da doğru çalıştığını gösterir.

## 1. Nasıl çalıştırıldı

Senaryolar [`frontend/tests/ekran-senaryolari.py`](../frontend/tests/ekran-senaryolari.py) betiğiyle gerçek bir tarayıcıda (Chromium) çalıştırıldı. Betik kullanıcı gibi davranır: formu doldurur, düğmeye basar, ekranda görünen metni okur. Karşılaştırma ve rapor senaryolarında ekrandaki sonuç, aynı anda `database/sorgular.sql` içindeki SQL sorgusunun çıktısıyla karşılaştırılır.

| | |
| --- | --- |
| Veri tabanı | PostgreSQL 16 · ICU `tr-TR` yerel ayarı · `schema.sql` + `seed.sql` ile yeni kurulum |
| Uygulama | `npm start` · backend ve ekranlar aynı adreste (`http://127.0.0.1:3000`) |
| Tarayıcı | Chromium (Playwright) · saat dilimi Europe/Istanbul |

```bash
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/schema.sql
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/seed.sql
cd backend && npm start                       # ayrı bir pencerede açık kalır
python3 frontend/tests/ekran-senaryolari.py   # proje kökünden
```

## 2. Özet

| | Adet |
| --- | --- |
| Senaryo | 13 (E1–E13) |
| Senaryo adımı | 44 |
| Geçti | **44** |
| Kaldı | 0 |
| Tarayıcıda JavaScript hatası | 0 |

Issue #16'nın istediği "filtreleme, yetkinlik karşılaştırması ve veri doğrulama dahil en az beş işlevsel senaryo" E1–E7 ile karşılanır. E8–E13, Issue #16'daki eksik uçlar ve ekranlar eklendikten sonra yazıldı (öğrenci, kategori ve sektör yönetimi, öğrenci yetkinlikleri, staj beklentileri, öğrenci filtresi, rapor ayrıntısı).

## 3. Senaryolar ve sonuçlar

### E1 · Firma CRUD: iki sektörlü firma (FR-05)

| No | Adım | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| E1.1 | Ad, şehir ve iki sektör (Finans, E-ticaret) ile firma ekle | "Firma eklendi." | Firma eklendi. | Geçti |
| E1.2 | Tabloda firmanın sektörlerine bak | Finans, E-ticaret | Finans, E-ticaret | Geçti |
| E1.3 | Sayfayı yenile | Kayıt listede kalır | Demo Bilişim A.Ş. | Geçti |
| E1.4 | Düzenle → şehri Rize yap → kaydet | Rize | Rize | Geçti |

![Firma formu: iki sektör eklenmiş](ekran-goruntuleri/01-firma-formu.png)

### E2 · Veri doğrulama (NFR-01, NFR-04)

| No | Adım | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| E2.1 | Boş firma formunu gönder | Alan altında "Firma adı zorunludur." ve "En az bir sektör seçin." | Aynı | Geçti |
| E2.2 | Aynı firmayı küçük harfle tekrar ekle | Ad alanının altında "Bu adla bir firma zaten var." | Aynı | Geçti |
| E2.3 | Staj formunda firmayı seç | Sektör listesinde yalnızca firmanın sektörleri | E-ticaret, Finans | Geçti |
| E2.4 | Bitişi başlangıçtan önce, kontenjanı 0 gir | "Bitiş tarihi başlangıçtan önce olamaz." / "Kontenjan en az 1 olmalıdır." | Aynı | Geçti |
| E2.5 | Değerleri düzelt, kaydet | Staj eklenir, sektörüyle (E-ticaret) listelenir | Staj eklendi. / E-ticaret | Geçti |

![Form hataları](ekran-goruntuleri/03-form-hatalari.png)

### E3 · Silme ve sektör kuralları (NFR-02, AC-05.3, AC-05.5)

| No | Adım | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| E3.1 | Stajı olan firmayı sil | "Bu firmaya bağlı 1 staj var. Önce bağlı kayıtları silin." | Aynı | Geçti |
| E3.2 | Firmadan, stajı bulunan E-ticaret sektörünü çıkar | "Firmanın E-ticaret sektöründe 1 stajı var. …" | Aynı | Geçti |
| E3.3 | Önce stajı, sonra firmayı sil | "Firma silindi." | Firma silindi. | Geçti |

![Silme engeli](ekran-goruntuleri/04-silme-engeli.png)

### E4 · Staj filtreleri (FR-09 · Issue #12)

Issue #12'nin istediği üç filtre senaryosu (sektör, yetkinlik, minimum düzey) ve boş sonuç durumu. Ekran, filtreleri `GET /api/stajlar` uç noktasına parametre olarak gönderir; uç nokta `staj_filtrele` sorgusunu (S-01) çalıştırır.

| No | Filtre | SQL karşılığı | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- | --- |
| E4.1 | Sektör = Finans | `EXECUTE staj_filtrele(1, NULL, NULL, NULL, NULL, NULL, NULL, false);` | 10 staj, hepsi Finans | 10 staj, hepsi Finans | Geçti |
| E4.2 | Yetkinlik = SQL, Düzeyim = 3 | `EXECUTE staj_filtrele(NULL, NULL, NULL, NULL, NULL, 13, 3::smallint, false);` | SQL ile aynı sayı (7) | 7 | Geçti |
| E4.3 | Finans + Uzaktan + şehir "Olmayan Şehir" | — | 0 staj ve "Bu filtrelere uyan staj bulunamadı." | Aynı | Geçti |

"Düzeyim" filtresi yalnızca bir yetkinlik seçildiğinde açılır (AC-09.5): Öğrencinin o yetkinlikteki düzeyiyle başvurabileceği, yani beklenen en düşük düzeyi bu değeri aşmayan stajlar listelenir. Kategori seçilince yetkinlik listesi o kategoriyle sınırlanır. Filtreler VE ile birleşir (AC-09.3); "Pasif ilanları da göster" kutusu AC-09.6'yı karşılar.

![Staj filtreleri](ekran-goruntuleri/05-staj-filtresi.png)

### E5 · Yetkinlik karşılaştırması (FR-08 · Issue #13)

Issue #13: "Sentetik bir öğrencinin sonucu ekran ve SQL çıktısıyla doğrula."

| No | Karşılaştırma | Beklenen (SQL çıktısı) | Gerçekleşen (ekran) | Durum |
| --- | --- | --- | --- | --- |
| E5.1 | 900001 Zeynep × Backend Stajyeri (`staj_karsilastir`) | Java Karşılanan · SQL Düzeyi yetersiz · Git Eksik | Aynı | Geçti |
| E5.2 | Aynı karşılaştırmanın uyum oranı (`staj_uyum_ozeti`) | %33 | Uyum: %33 | Geçti |
| E5.3 | 900136 × Finans sektörü (`sektor_karsilastir`) | 24 yetkinlik: 8 karşılanan / 2 yetersiz / 14 eksik | 24/8/2/14 | Geçti |

![Staj karşılaştırması](ekran-goruntuleri/06-karsilastirma-staj.png)

![Sektör karşılaştırması](ekran-goruntuleri/07-karsilastirma-sektor.png)

### E6 · Raporlar (FR-11, FR-12 · Issue #13)

| No | Rapor | Beklenen (SQL çıktısı) | Gerçekleşen (ekran) | Durum |
| --- | --- | --- | --- | --- |
| E6.1 | En çok talep edilen yetkinlikler, ilk satır (`rapor_en_cok_talep`) | Git · 10 ilan | Git 10 ilan | Geçti |
| E6.2 | Finans yetkinlik boşluğu, ilk satır (`rapor_sektor_boslugu`) | C# · 107 / 123 · %87 | Aynı | Geçti |

![Raporlar](ekran-goruntuleri/08-raporlar.png)

### E7 · Öğrenci profili (FR-13)

| No | Adım | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| E7.1 | Öğrenci numarası 900001 ile profili getir | Zeynep Arslan ve yetkinlikleri | Zeynep Arslan | Geçti |

### E8 · Öğrenci yönetimi (FR-01)

| No | Adım | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| E8.1 | Öğrenciler sekmesinde 990001 numaralı öğrenciyi ekle | "Öğrenci eklendi.", listede görünür | Aynı | Geçti |
| E8.2 | Aynı numarayla ikinci öğrenci | Numara alanının altında "Bu öğrenci numarası zaten kayıtlı." | Aynı | Geçti |
| E8.3 | Farklı numara, büyük harfle yazılmış aynı e-posta | E-posta alanının altında "Bu e-posta zaten kayıtlı." | Aynı | Geçti |
| E8.4 | Öğrenciyi sil (senaryoların sonunda) | Öğrenci ve yetkinlik kayıtları silinir; yetim kayıt 0 | 0 / 0 | Geçti |

![Öğrenci formu](ekran-goruntuleri/11-ogrenci-formu.png)

### E9 · Öğrencinin yetkinlikleri ve kategori özeti (FR-02, FR-13)

| No | Adım | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| E9.1 | Satırdaki **Profil** bağlantısıyla yeni öğrencinin profilini aç | "Henüz yetkinlik eklenmedi." (AC-13.2) | Aynı | Geçti |
| E9.2 | SQL (3) ve Python (2) ekle, SQL'i 4'e yükselt | Veri tabanında SQL 4, Python 2 (SQL ile kontrol) | SQL\|4, Python\|2 | Geçti |
| E9.3 | Ekleme listesine bak | SQL artık listede yok (AC-02.2) | Yok | Geçti |
| E9.4 | Kategori özeti (`profil_ozeti`) | Ekran = SQL | Veri Bilimi 1, Veri Tabanı 1 | Geçti |
| E9.5 | Python'u çıkar | "Python profilden çıkarıldı." | Aynı | Geçti |

![Öğrenci profili](ekran-goruntuleri/12-ogrenci-yetkinlikleri.png)

### E10 · Staj beklentileri (FR-07)

| No | Adım | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| E10.1 | İlk stajın **Yetkinlikler** penceresini aç | Veri tabanındaki beklenti sayısı kadar satır (AC-07.1) | 3 | Geçti |
| E10.2 | Yeni yetkinliği düzey 2, "Tercih edilen" olarak ekle | Veri tabanına aynı değerlerle yazılır | Aynı | Geçti |
| E10.3 | En düşük düzeyi 4 yap | Veri tabanında 4 (AC-07.4) | 4 | Geçti |
| E10.4 | Beklentiyi çıkar | Satır sayısı ilk hâline döner; staj silinmez | 3 | Geçti |

![Staj beklentileri penceresi](ekran-goruntuleri/13-staj-beklentileri.png)

### E11 · Yetkinliğe göre öğrenci arama (FR-10)

| No | Adım | SQL karşılığı | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- | --- |
| E11.1 | Python, en düşük düzey 3 | `EXECUTE ogrenci_filtrele(20, 3::smallint, NULL, NULL);` | SQL ile aynı sayı (24) | 24 | Geçti |
| E11.2 | Listenin sırası | — | Düzeye göre büyükten küçüğe, hepsi ≥ 3 (AC-10.2) | Sıralı | Geçti |

![Öğrenci arama](ekran-goruntuleri/14-ogrenci-filtresi.png)

### E12 · Rapor satırından eksik öğrenciler (AC-12.3)

| No | Adım | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| E12.1 | Finans boşluk raporunda ilk satıra (C#) tıkla | Listelenen öğrenci sayısı = satırdaki eksik sayısı | Aynı (108)* | Geçti |
| E12.2 | Aynı liste `EXECUTE rapor_eksik_ogrenciler(1, …)` ile | Ekran = SQL | Aynı | Geçti |

\* E8'de eklenen test öğrencisi o anda hâlâ kayıtlı olduğu için 107 yerine 108.

![Eksik öğrenciler](ekran-goruntuleri/15-eksik-ogrenciler.png)

### E13 · Sektör ve kategori yönetimi (FR-03, FR-04)

| No | Adım | Beklenen | Gerçekleşen | Durum |
| --- | --- | --- | --- | --- |
| E13.1 | "Demo Sektör" ekle | "Sektör eklendi." | Aynı | Geçti |
| E13.2 | Firma formunun sektör listesine bak | Demo Sektör listede (AC-04.1) | Var | Geçti |
| E13.3 | Finans sektörünü sil | "Bu sektöre bağlı 6 firma var." (AC-04.3) | Aynı | Geçti |
| E13.4 | Demo Sektör'ü sil | "Sektör silindi." | Aynı | Geçti |
| E13.5 | Yetkinliği olan bir kategoriyi sil | "… yetkinlik var." (AC-03.3) | Aynı | Geçti |
| E0 | Bütün senaryolar boyunca tarayıcı konsolu | JavaScript hatası yok | Yok | Geçti |

![Sektör silme engeli](ekran-goruntuleri/16-sektor-silme-engeli.png)

## 4. Tur sırasında bulunan ve düzeltilen hatalar

| Bulgu | Etki | Düzeltme |
| --- | --- | --- |
| PostgreSQL 18'de `ON DELETE RESTRICT` ihlali 23503 yerine 23001 döndürüyor | Stajı olan firmayı silince 409 yerine 500 ("Sunucuda bir hata oluştu") | Backend iki kodu da tanıyor (`isDeleteRestriction`) |
| `hidden` özniteliği, `display` tanımlayan sınıflar (`.alan`) tarafından eziliyordu | Karşılaştırma ekranında "sektör" seçilince staj alanı gizlenmiyordu | `style.css`: `[hidden] { display: none !important; }` |
| Tekrarlanan ad genel bir pencerede "Bu değerle bir kayıt zaten var." olarak çıkıyordu; hangi alan olduğu söylenmiyordu | AC-01.2 "hangi alanın tekrarlandığını belirten mesaj" istiyor | API artık alanı da döndürür; hata ilgili alanın altında görünür |
| Hoca geri bildirimi: bir firma birden fazla sektörde olabilir | Veri modeli 1:N idi | Firma ↔ sektör çoktan çoğa yapıldı (`firma_sektor`, bileşik FK); bkz. [04](04-iliskisel-sema.md), [05](05-normalizasyon.md) |

## 5. İlgili belgeler

- Sorgular ve örnek çıktıları: [09-sorgular.md](09-sorgular.md)
- API test sonuçları: [10-api-test-sonuclari.md](10-api-test-sonuclari.md)
- Gereksinim–test eşleşmesi: [12-izlenebilirlik-matrisi.md](12-izlenebilirlik-matrisi.md)
- Ekranların kullanımı: [kurulum-ve-kullanim-kilavuzu.md](kurulum-ve-kullanim-kilavuzu.md)

# Veri Bütünlüğü Kontrol Listesi ve İlişki Denetimi

**Görev:** 1. hafta · Test/Kalite · [Issue #5](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/5)
**Hazırlayan:** Yunus Emre Demirci (Test/Kalite)
**Sürüm:** v1 · 1.–2. hafta

Bu belge iki iş yapar:

1. [Veri sözlüğü](03-varliklar-ve-veri-sozlugu.md) ve [ilişkisel şemadaki](04-iliskisel-sema.md)
   ilişkilerin ve kardinalitelerin doğruluğunu denetler (2. bölüm).
2. Her bütünlük kuralı için "nasıl test edilir, hangi kısıt adı beklenir"
   kontrol listesini verir (3.–6. bölüm).

Test planı: [06-test-plani.md](06-test-plani.md) · Sonuçlar: [08-test-sonuclari.md](08-test-sonuclari.md)

## 1. Denetim yöntemi

Kontrol üç kaynağın karşılaştırılmasıyla yapıldı:

| Kaynak | Ne için kullanıldı |
| --- | --- |
| [03-varliklar-ve-veri-sozlugu.md](03-varliklar-ve-veri-sozlugu.md) 4. bölüm | Kardinalite ve katılım beyanı |
| [04-iliskisel-sema.md](04-iliskisel-sema.md) 2.–3. bölüm | Kısıt adları, silme davranışı, ilişki matrisi |
| Kurulan veri tabanı (`schema.sql` çalıştırıldıktan sonra `pg_constraint`, `pg_indexes`, `pg_trigger`) | Gerçekte ne oluştuğu |

"Belgede yazan" ile "veri tabanında oluşan" ayrı ayrı okundu ve karşılaştırıldı.

## 2. ER diyagramı ve kardinalite denetimi

> **Güncelleme (firma–sektör çoktan çoğa):** Bu bölüm 2. haftadaki şemanın
> denetimidir. Sonrasında öğretim elemanının geri bildirimiyle Firma–Sektör
> ilişkisi 1 : N'den **M : N**'ye çevrildi: `firma.sektor_id` kaldırıldı,
> `firma_sektor (firma_id, sektor_id)` ara tablosu eklendi, `staj` tablosuna
> `sektor_id` ve bileşik yabancı anahtar `fk_staj_firma_sektor` eklendi. Aşağıda
> `firma.sektor_id`, "stajda `sektor_id` yok" ve 8 tablo/7 FK geçen satırlar o
> tarihteki durumu anlatır. Güncel yapı: [04-iliskisel-sema.md](04-iliskisel-sema.md),
> [er-sema.md](er-sema.md); yeni kurallar TC-05.4–TC-05.9 ve TC-API-20a–f ile sınanır.

### 2.1 Denetimin durumu

[Issue #1](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/1) (P2-04,
Murat Can Akyol) kapsamındaki kavramsal ER diyagramı `a923ee9` ile depoya
eklendi: `docs/erdiagram.png` ve `docs/er.drawio`. Diyagram incelendi.

Denetim iki aşamalı yapıldı:

1. **Kaynaklar arası tutarlılık:** Veri sözlüğünün ilişki tablosu, şema
   belgesinin ilişki matrisi ve kurulan veri tabanındaki yabancı anahtarlar
   karşılaştırıldı. Tutarsızlık bulunmadı (2.2).
2. **Diyagram ile şema karşılaştırması:** `erdiagram.png` 2.4'teki kontrol
   listesine göre denetlendi. İki orta, üç düşük önemli sapma bulundu (2.5).

**Sonuç:** Diyagramdaki kardinaliteler ve ilişki yapısı şemayla uyumludur;
sapmalar varlık eksikliği, notasyon ve adlandırma düzeyindedir. **Bulgular
şemada değişiklik gerektirmez** — kavramsal diyagram şemadan türetilen bir
belgedir, sapmalarda düzeltilecek olan diyagramdır.

### 2.2 Kardinalite ve katılım kontrolü

| İlişki | Belgede (03, 4. bölüm) | Şemada gerçekleşen | Katılım | Sonuç |
| --- | --- | --- | --- | --- |
| Sektör – Firma | 1 : N | `firma.sektor_id` → `sektor`, NOT NULL | Firma tarafı zorunlu | Uygun |
| Firma – Staj | 1 : N | `staj.firma_id` → `firma`, NOT NULL | Staj tarafı zorunlu | Uygun |
| Kategori – Yetkinlik | 1 : N | `yetkinlik.kategori_id` → `kategori`, NOT NULL | Yetkinlik tarafı zorunlu | Uygun |
| Öğrenci – Yetkinlik | M : N | `ogrenci_yetkinlik`, bileşik PK | İki taraf da isteğe bağlı | Uygun |
| Staj – Yetkinlik | M : N | `staj_yetkinlik`, bileşik PK | İki taraf da isteğe bağlı | Uygun |
| Öğrenci – Staj | İlişki yok | Doğrudan FK yok | — | Uygun |
| Sektör – Staj | Dolaylı (firma üzerinden) | `staj`'da `sektor_id` **yok** | — | Uygun |

**Doğrulanan noktalar:**

- **Zorunlu katılım NOT NULL ile uygulanmış.** Üç 1:N ilişkinin çocuk tarafındaki
  yabancı anahtarın hepsi NOT NULL. Yani sektörsüz firma, firmasız staj,
  kategorisiz yetkinlik oluşturulamıyor. TC-N01.1–TC-N01.3 ve TC-N01.9–TC-N01.10
  ile sınandı.
- **M:N ilişkiler gerçekten ara tabloyla kurulmuş** ve bileşik birincil anahtara
  sahip. Bu, "aynı ikili bir kez" kuralını (AC-02.2, AC-07.2) ek kısıt
  yazmadan sağlıyor. TC-02.2 ve TC-07.2 ile sınandı.
- **İsteğe bağlı katılım korunmuş.** Hiç yetkinliği olmayan öğrenci (örnek
  veride 900003), hiç beklentisi olmayan staj ve hiç stajı olmayan firma
  oluşturulabiliyor. TC-13.2 ile sınandı.
- **`staj` tablosunda `sektor_id` yok.** Bu, [normalizasyon analizinin](05-normalizasyon.md)
  5. bölümündeki kararın şemada gerçekten uygulandığını gösteriyor. Sonucu
  TC-05.4 ile ölçtük: Firmanın sektörü değiştirildiğinde stajın sektörü ikinci
  bir güncelleme gerekmeden değişiyor.
- **Öğrenci ile staj arasında doğrudan ilişki yok.** Başvuru süreci kapsam dışı
  olduğu için bu doğru. İkisi yalnızca `yetkinlik` üzerinden karşılaştırılıyor
  (FR-08); TC-08.1a–c bu yolun çalıştığını gösteriyor.

### 2.3 Şemanın ilişki diyagramı (kurulan veri tabanından çıkarıldı)

Aşağıdaki diyagram, çalıştırılan `schema.sql` sonrası veri tabanındaki
yabancı anahtarlardan üretilmiştir. **Kavramsal ER diyagramının yerine geçmez**
(o, `docs/erdiagram.png`); 2.5'teki bulguların düzeltilmesinde karşılaştırma
için referanstır. İkisi arasındaki fark şudur: Kavramsal diyagram tasarımı
anlatır, buradaki diyagram kurulan veri tabanının gerçekte ne olduğunu gösterir.

```mermaid
erDiagram
    sektor    ||--o{ firma             : "sektor_id (RESTRICT)"
    firma     ||--o{ staj              : "firma_id (RESTRICT)"
    kategori  ||--o{ yetkinlik         : "kategori_id (RESTRICT)"
    ogrenci   ||--o{ ogrenci_yetkinlik : "ogrenci_id (CASCADE)"
    yetkinlik ||--o{ ogrenci_yetkinlik : "yetkinlik_id (RESTRICT)"
    staj      ||--o{ staj_yetkinlik    : "staj_id (CASCADE)"
    yetkinlik ||--o{ staj_yetkinlik    : "yetkinlik_id (RESTRICT)"

    sektor {
        int     sektor_id PK
        varchar ad UK
        varchar aciklama
    }
    firma {
        int     firma_id PK
        int     sektor_id FK
        varchar ad UK
        varchar sehir
        varchar web_sitesi
        varchar eposta
    }
    staj {
        int     staj_id PK
        int     firma_id FK
        varchar baslik
        varchar sehir
        varchar calisma_sekli
        int     kontenjan
        date    baslangic_tarihi
        date    bitis_tarihi
        date    son_basvuru_tarihi
        boolean aktif_mi
    }
    kategori {
        int     kategori_id PK
        varchar ad UK
    }
    yetkinlik {
        int     yetkinlik_id PK
        int     kategori_id FK
        varchar ad UK
        varchar aciklama
    }
    ogrenci {
        int      ogrenci_id PK
        varchar  ogrenci_no UK
        varchar  ad
        varchar  soyad
        varchar  eposta UK
        varchar  bolum
        smallint sinif
    }
    ogrenci_yetkinlik {
        int       ogrenci_id PK_FK
        int       yetkinlik_id PK_FK
        smallint  duzey
        timestamp guncelleme_tarihi
    }
    staj_yetkinlik {
        int      staj_id PK_FK
        int      yetkinlik_id PK_FK
        smallint min_duzey
        boolean  zorunlu_mu
    }
```

### 2.4 Diyagram kontrol listesi ve sonuçları

`docs/erdiagram.png` üzerinde yapılan denetim:

| # | Kontrol | Neden | Sonuç |
| --- | --- | --- | --- |
| 1 | Altı varlık var mı? | `sektor`, `kategori`, `yetkinlik`, `firma`, `staj`, `ogrenci` | **Hayır** · `kategori` yok (ER-01) |
| 2 | İki M:N ilişki eşkenar dörtgenle gösterilmiş mi? | Kavramsal diyagramda ilişki, mantıksalda ara tablo | Evet · `sahiptir`, `gerektirir` |
| 3 | M:N ilişkilerinin öznitelikleri var mı? | `duzey` / `min_duzey`, `zorunlu_mu` ilişki öznitelikleridir | Evet · `seviye` / `min_seviye`, `zorunlu` |
| 4 | `staj` kutusunda `sektor_id` **yok** mu? | Olursa geçişli bağımlılık geri gelir ([05](05-normalizasyon.md), 5. bölüm) | Evet · sektöre doğrudan bağ yok |
| 5 | Öğrenci ile staj arasında doğrudan çizgi **yok** mu? | Başvuru kapsam dışı | Evet |
| 6 | Kardinalite yönleri 2.2'deki tabloyla uyuşuyor mu? | 1:N'in "N" ucu çocuk varlıkta olmalı | Evet · dördü de doğru |
| 7 | Varlık türleri doğru mu? | `staj` güçlü varlıktır, kendi anahtarı vardır | **Hayır** · zayıf varlık çizilmiş (ER-02) |
| 8 | Adlandırma veri sözlüğüyle aynı mı? | [03](03-varliklar-ve-veri-sozlugu.md) 1. bölüm adlandırma kuralları | **Hayır** (ER-03) |
| 9 | Öznitelikler gösterilmiş mi? | Veri sözlüğündeki alanlar | Kısmen (ER-04) |
| 10 | Anahtar gösterimi tutarlı mı? | Altı çizgi = birincil anahtar | Kısmen (ER-05) |

### 2.5 Diyagram bulguları

> **Güncelleme (4. hafta):** Altı bulgunun hepsi kapandı. Diyagram v2
> (`docs/erdiagram.png`) kategori varlığını, güçlü varlık olarak `staj`ı, veri
> sözlüğündeki adları, öznitelikleri ve düz/kesikli anahtar gösterimini içerir;
> `docs/.DS_Store` silindi. Aşağıdaki tablo ilk denetimin kaydıdır.

İlk denetimde **diyagramda** düzeltilmesi istenenler (şemada değişiklik gerektirmezler):

| No | Önem | Bulgu | Önerilen işlem |
| --- | --- | --- | --- |
| ER-01 | Orta | `kategori` varlığı ve Kategori–Yetkinlik (1:N) ilişkisi diyagramda yok. FR-03 kategori yönetimi istiyor, `fk_yetkinlik_kategori` şemada var, FR-09'daki "alan" filtresi buna dayanıyor | `kategori` varlığı ve 1:N ilişkisi eklenmeli |
| ER-02 | Orta | `pozisyon` çift çerçeveyle (zayıf varlık), `açar` çift eşkenar dörtgenle (tanımlayıcı ilişki) çizilmiş. `staj` güçlü varlıktır ([03](03-varliklar-ve-veri-sozlugu.md), 2. bölüm): kendi `staj_id` anahtarı vardır, kimliği firmaya bağlı değildir | Tek çerçeve ve tek eşkenar dörtgen kullanılmalı. Zorunlu katılım isteniyorsa çift **çizgi** ile gösterilmeli |
| ER-03 | Düşük | Adlandırma veri sözlüğüyle uyuşmuyor: `pozisyon` → `staj`, `pozisyon_no` → `staj_id`, `ogr_id` → `ogrenci_id`, `seviye` → `duzey`, `min_seviye` → `min_duzey`, `zorunlu` → `zorunlu_mu`, `sektor_ad` → `ad` | Veri sözlüğündeki adlar kullanılmalı |
| ER-04 | Düşük | Öznitelikler büyük ölçüde eksik: `firma`, `ogrenci` ve `pozisyon` kutularında yalnızca kimlik var; `ad`, `sehir`, `kontenjan`, tarihler ve `aktif_mi` gösterilmemiş | En azından zorunlu alanlar eklenmeli |
| ER-05 | Düşük | `sektor_ad` ve `yetkinlik_ad` da altı çizili. Chen notasyonunda altı çizgi birincil anahtar demektir; bu alanlar aday anahtardır. `pozisyon_no` ise hiç altı çizili değil | Birincil anahtarlar düz, aday anahtarlar kesikli altı çizgiyle ayrılmalı |
| ER-06 | Bilgi | `docs/.DS_Store` (macOS klasör artığı) yanlışlıkla depoya eklenmiş | Silinmeli, `.gitignore`'a eklenmeli |

## 3. Kontrol listesi · Birincil ve benzersiz anahtarlar

| # | Kontrol | Nasıl test edilir | Beklenen | Test | Durum |
| --- | --- | --- | --- | --- | --- |
| 1 | Her tabloda PK var | 9 tablo, 9 PK kısıtı | `pk_*` | envanter | Tamam |
| 2 | Ara tablolarda PK bileşik | Aynı ikili iki kez eklenir | `pk_ogrenci_yetkinlik` | TC-02.2 | Tamam |
| 3 | Ara tablolarda PK bileşik | Aynı ikili iki kez eklenir | `pk_staj_yetkinlik` | TC-07.2 | Tamam |
| 3b | Ara tablolarda PK bileşik | Aynı firma–sektör ikilisi iki kez bağlanır | `pk_firma_sektor` | TC-05.5 | Tamam |
| 4 | Öğrenci no benzersiz | Aynı `ogrenci_no` ile ikinci kayıt | `uq_ogrenci_no` | TC-01.2a | Tamam |
| 5 | Öğrenci e-postası benzersiz, harf duyarsız | Büyük harfli aynı adres | `uq_ogrenci_eposta` | TC-01.2b | Tamam (B-01 düzeltmesinden sonra) |
| 6 | Sektör adı benzersiz, harf duyarsız | `'finans'` eklenir | `uq_sektor_ad` | TC-04.2 | Tamam |
| 7 | Kategori adı benzersiz, harf duyarsız | `'backend'` eklenir | `uq_kategori_ad` | TC-03.2b | Tamam |
| 8 | Yetkinlik adı benzersiz, harf duyarsız | `'sql'` eklenir | `uq_yetkinlik_ad` | TC-03.2a | Tamam |
| 9 | Firma adı benzersiz, harf duyarsız | `'örnek yazılım a.ş.'` eklenir | `uq_firma_ad` | TC-05.1c | Tamam |
| 10 | Firma adı Türkçe I/ı farkında | `'ÖRNEK YAZILIM A.Ş.'` eklenir | `uq_firma_ad` | TC-05.1d | Tamam (yerel ayara bağlı) |

## 4. Kontrol listesi · Yabancı anahtarlar ve silme davranışı

| # | Kısıt | Var olmayan ebeveyn | Silme davranışı | Test | Durum |
| --- | --- | --- | --- | --- | --- |
| 11 | `fk_firma_sektor` | TC-05.2 | RESTRICT · firması olan sektör silinemez | TC-04.3 | Tamam |
| 12 | `fk_staj_firma` | TC-N01.9 | RESTRICT · stajı olan firma silinemez | TC-05.3 | Tamam |
| 13 | `fk_yetkinlik_kategori` | TC-N01.10 | RESTRICT · yetkinliği olan kategori silinemez | TC-03.3c | Tamam |
| 14 | `fk_oy_ogrenci` | TC-N01.11 | CASCADE · öğrenci silinince kayıtları silinir | TC-01.4 | Tamam |
| 15 | `fk_oy_yetkinlik` | TC-N01.12 | RESTRICT · öğrencide kullanılan yetkinlik silinemez | TC-03.3a | Tamam |
| 16 | `fk_sy_staj` | TC-N01.13 | CASCADE · staj silinince beklentileri silinir | TC-06.4 | Tamam |
| 17 | `fk_sy_yetkinlik` | TC-N01.14 | RESTRICT · stajda kullanılan yetkinlik silinemez | TC-03.3b | Tamam |
| 17b | `fk_fs_firma` | — | CASCADE · firma silinince sektör bağlantıları da silinir, sektörlerin kendisi kalır | TC-05.9 | Tamam |
| 17c | `fk_staj_firma_sektor` | TC-05.6 | RESTRICT · stajı olan sektör firmadan çıkarılamaz | TC-05.7 | Tamam |
| 18 | ON UPDATE | — | Hiçbir FK'de yayılım yok (NO ACTION). PK'ler yapay ve değişmez | envanter | Tamam |

> **`fk_staj_firma_sektor` neden bileşik?** Firma birden çok sektörde
> olabildiği için stajın sektörü artık firmadan türetilemiyor; stajda
> tutuluyor. Ama keyfî bir sektör yazılabilseydi veri tutarsız olurdu.
> Bileşik yabancı anahtar `(firma_id, sektor_id)` ikilisini `firma_sektor`
> tablosuna bağlayarak **stajın sektörünün, firmanın gerçekten faaliyet
> gösterdiği sektörlerden biri olmasını** veri tabanı seviyesinde garanti
> ediyor. TC-05.6 firmanın sektörü olmayan bir sektörde staj açılamadığını,
> TC-05.7 ise stajı olan bir sektörün firmadan çıkarılamadığını gösteriyor.

**Silme davranışı kuralının tutarlılığı.** [04-iliskisel-sema.md](04-iliskisel-sema.md)
2.1'deki kural "bir kayıt başka bir kayda *aitse* CASCADE, ona *başvuruyorsa*
RESTRICT" şeklinde. Dokuz yabancı anahtarın tamamı bu kurala uyuyor; sapma yok.
Bu, NFR-02'yi karşılar.

## 5. Kontrol listesi · NOT NULL, boş metin ve CHECK

| # | Kontrol | Beklenen kısıt | Test | Durum |
| --- | --- | --- | --- | --- |
| 19 | Zorunlu alan NULL olamaz | `23502` + sütun adı | TC-N01.1–TC-N01.5 | Tamam |
| 20 | `sektor.ad` boş metin olamaz | `ck_sektor_ad` | TC-N01.6 | Tamam |
| 21 | `kategori.ad` boş metin olamaz | `ck_kategori_ad` | TC-N01.7 | Tamam |
| 22 | `yetkinlik.ad` boş metin olamaz | `ck_yetkinlik_ad` | TC-N01.8 | Tamam |
| 23 | `firma.ad` boş metin olamaz | `ck_firma_ad` | TC-05.1a | Tamam |
| 24 | `firma.sehir` boş metin olamaz | `ck_firma_sehir` | TC-05.1b | Tamam |
| 25 | `ogrenci.ad` / `soyad` / `bolum` boş metin olamaz | `ck_ogrenci_ad` vb. | TC-01.3a | Tamam |
| 26 | `staj.baslik` boş metin olamaz | `ck_staj_baslik` | TC-06.1a | Tamam |
| 27 | `ogrenci_no` yalnızca rakam | `ck_ogrenci_no` | TC-01.3e | Tamam |
| 28 | `ogrenci.eposta` `x@y` biçiminde | `ck_ogrenci_eposta` | TC-01.3d | Tamam |
| 29 | `firma.eposta` doluysa `x@y`, boş olabilir | `ck_firma_eposta` | TC-05.1e, TC-05.1f | Tamam |
| 30 | `ogrenci.sinif` 1–4 | `ck_ogrenci_sinif` | TC-01.3b, TC-01.3c | Tamam |
| 31 | `ogrenci_yetkinlik.duzey` 1–5 | `ck_oy_duzey` | TC-02.3a–c | Tamam |
| 32 | `staj_yetkinlik.min_duzey` 1–5 | `ck_sy_min_duzey` | TC-07.3 | Tamam |
| 33 | `staj.calisma_sekli` üç değerden biri | `ck_staj_calisma_sekli` | TC-06.3 | Tamam |
| 34 | `staj.kontenjan` ≥ 1 | `ck_staj_kontenjan` | TC-06.2a | Tamam |
| 35 | `bitis_tarihi` ≥ `baslangic_tarihi` | `ck_staj_tarih` | TC-06.2b | Tamam |
| 36 | `son_basvuru_tarihi` ≤ `baslangic_tarihi` | `ck_staj_basvuru` | TC-06.2c | Tamam |
| 37 | Tarihlerden biri NULL ise kısıt tetiklenmez | kayıt kabul edilir | TC-06.2d | Tamam |
| 38 | `staj.sehir` doluysa boş metin olamaz | `ck_staj_sehir` | TC-N01.15 | Tamam (B-10 düzeltmesinden sonra) |
| 38b | `staj.sehir` NULL bırakılabilir | kayıt kabul edilir | TC-N01.16 | Tamam |

**Neden ayrıca boş metin kısıtı var?** `NOT NULL` yalnızca değerin hiç
girilmemesini engeller. `''` ya da `'   '` değerini engellemez. Zorunlu metin
alanlarına bu yüzden `btrim(alan) <> ''` biçiminde CHECK eklenmiştir. Bu ayrım
AC-05.1'de açıkça isteniyor ("yalnızca boşluk içeriyorsa da kayıt oluşmaz").

## 6. Kontrol listesi · Varsayılanlar, tetikleyici ve indeksler

| # | Kontrol | Beklenen | Test | Durum |
| --- | --- | --- | --- | --- |
| 39 | `kontenjan` varsayılanı 1 | Alan gönderilmezse 1 | envanter | Tamam |
| 40 | `aktif_mi` varsayılanı doğru | Alan gönderilmezse `true` | TC-06.1d | Tamam |
| 41 | `zorunlu_mu` varsayılanı doğru | Alan gönderilmezse `true` | envanter | Tamam |
| 42 | `olusturma_tarihi` varsayılanı `now()` | Üç tabloda da | envanter | Tamam |
| 43 | `guncelleme_tarihi` güncellemede yenilenir | `tg_oy_guncelleme` | TC-02.4 | Tamam |
| 44 | Tetikleyici uygulamadan gelen yanlış tarihi ezer | `now()` yazılır | TC-02.4b | Tamam |
| 45 | `ix_firma_sektor` var | FR-09, FR-11, FR-12 | envanter | Tamam |
| 46 | `ix_staj_firma` var | FR-06, FR-09 | envanter | Tamam |
| 47 | `ix_yetkinlik_kategori` var | FR-09, FR-13 | envanter | Tamam |
| 48 | `ix_oy_yetkinlik` var | FR-10, FR-11, FR-12 | envanter | Tamam |
| 49 | `ix_sy_yetkinlik` var | FR-09, FR-11 | envanter | Tamam |
| 50 | Bileşik PK'nin ilk sütunu ayrıca indekslenmemiş | Gereksiz indeks yok | envanter | Tamam |

## 7. Kontrol listesinin kullanımı

- **Şema değiştiğinde:** Değişen kısıt için bu listedeki satır güncellenir ve
  ilgili test betiğine karşılık gelen test eklenir ya da düzeltilir.
- **Yeni tablo eklendiğinde:** 3.–6. bölümlerdeki altı başlık (PK, UNIQUE, FK
  ve silme davranışı, NOT NULL, boş metin, CHECK) yeni tablo için tek tek
  gözden geçirilir.
- **Testlerin çalıştırılması:** [06-test-plani.md](06-test-plani.md) 6. bölümdeki
  komutlar. Betikler örnek veriyi değiştirmez, istenildiği kadar tekrarlanabilir.

**Özet:** 54 kontrol maddesinin tamamı karşılanıyor. İki madde ilk
çalıştırmada açıktı ve düzeltildi:

- 5 numaralı madde hatalıydı (B-01, Yüksek) — `uq_ogrenci_eposta` ASCII
  karşılaştırmaya alındı, yeniden doğrulandı.
- 38 numaralı madde için kısıt yoktu (B-10, Düşük) — `ck_staj_sehir` eklendi,
  TC-N01.15 ve TC-N01.16 ile sınandı.

Üç madde, firma–sektör ilişkisi çoktan çoğaya çevrildikten sonra eklendi
(3b, 17b, 17c). Kurulan veri tabanındaki güncel envanter: **9 tablo, 9 birincil
anahtar, 9 yabancı anahtar, 20 CHECK, 6 benzersizlik, 6 başarım indeksi.**

Ayrıca kavramsal ER diyagramı denetlendi; 2.5'te altı bulgu kayıtlıdır.
Hepsi diyagram v2 ile giderildi, şemayı etkilemediler.

Ayrıntı: [08-test-sonuclari.md](08-test-sonuclari.md).

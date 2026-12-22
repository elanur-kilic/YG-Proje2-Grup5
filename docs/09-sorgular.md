# Çoklu Tablo Sorguları, Filtreler ve Raporlar

**Görev:** P2-11 · [Issue #12](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/12) ve P2-12 · [Issue #13](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/13)
**Hazırlayan:** Muhammet Cihan Bayram (Analist)
**Sürüm:** v1 · 3. hafta

Bu belge [`database/sorgular.sql`](../database/sorgular.sql) dosyasındaki sorguları açıklar. Her sorgu bir gereksinime bağlıdır ([gereksinimler](02-gereksinimler.md)). Sorgular örnek veriyle ([`seed.sql`](../database/seed.sql)) çalıştırılmış, çıktıları aşağıya eklenmiştir.

> **Firma–sektör çoktan çoğa (son güncelleme):** Bir firma artık birden fazla sektörde olabilir. Sektöre göre filtre ve raporlar stajın kendi sektörünü (`staj.sektor_id`) kullanır; firma üzerinden sektöre gitmek tek bir sektör vermez. Örnek veride sektör sayısı 16'ya çıkarıldı; 32 firmanın 20'si birden fazla sektörde ve her 4. staj firmanın ana sektörü dışındaki bir sektörüne açılıyor. Önceki ve yeni veriyle bütün `EXECUTE` çıktıları karşılaştırıldı: Bu belgedeki raporlar ve karşılaştırmalar aynı kaldı, yalnızca S-01 örneğindeki 26 numaralı stajın sektörü Lojistik yerine Turizm oldu (firması Lojistik + Turizm).

## 1. Sorgu listesi

| Kimlik | Sorgu adı | Gereksinim | Birleştirilen tablolar | Parametreler |
| --- | --- | --- | --- | --- |
| S-01 | `staj_filtrele` | FR-09 · AC-09.1–09.6 | staj ⋈ firma, staj ⋈ sektor (+ staj_yetkinlik, yetkinlik) | sektor_id, firma_id, sehir, calisma_sekli, kategori_id, yetkinlik_id, düzeyim, pasifleri_goster |
| S-02 | `staj_karsilastir` | FR-08 · AC-08.1–08.2 | staj_yetkinlik ⋈ yetkinlik ⋈ kategori ⟕ ogrenci_yetkinlik | ogrenci_no, staj_id |
| S-03 | `staj_uyum_ozeti` | FR-08 · AC-08.3–08.4 | staj_yetkinlik ⟕ ogrenci_yetkinlik | ogrenci_no, staj_id |
| S-04 | `sektor_karsilastir` | FR-08 · AC-08.5 | staj_yetkinlik ⋈ staj, yetkinlik ⟕ ogrenci_yetkinlik | ogrenci_no, sektor_id |
| S-05 | `ogrenci_filtrele` | FR-10 · AC-10.1–10.2 | ogrenci_yetkinlik ⋈ ogrenci ⋈ yetkinlik | yetkinlik_id, en düşük düzey, bolum, sinif |
| S-06 | `rapor_en_cok_talep` | FR-11 · AC-11.1–11.3 | staj_yetkinlik ⋈ staj ⋈ yetkinlik ⋈ kategori | sektor_id (isteğe bağlı) |
| S-07 | `rapor_sektor_boslugu` | FR-12 · AC-12.1–12.2 | staj_yetkinlik ⋈ staj, yetkinlik ⟕ ogrenci_yetkinlik | sektor_id |
| S-08 | `rapor_eksik_ogrenciler` | FR-12 · AC-12.3 | ogrenci ⟕ ogrenci_yetkinlik (+ staj_yetkinlik ⋈ staj) | sektor_id, yetkinlik_id |
| S-09 | `profil_ozeti` | FR-13 · AC-13.1–13.2 | ogrenci ⋈ ogrenci_yetkinlik ⋈ yetkinlik ⋈ kategori | ogrenci_no |

⋈ iç birleştirme (JOIN), ⟕ sol dış birleştirme (LEFT JOIN).

## 2. Kullanım

**Backend:** Her sorgu dosyada `PREPARE ad(...) AS` satırının altındadır. Bu SELECT, olduğu gibi node-pg'ye verilir. Kullanıcıdan gelen değerler SQL metnine eklenmez, `$1, $2 ...` parametreleri olarak gönderilir (NFR-05, P2-14):

```ts
const { rows } = await db.query(stajFiltreleSql, [
  sektorId ?? null, firmaId ?? null, sehir ?? null, calismaSekli ?? null,
  kategoriId ?? null, yetkinlikId ?? null, duzey ?? null, pasifleriGoster,
]);
```

**psql:** Şema ve örnek veri yüklendikten sonra dosya çalıştırılır. Sondaki `EXECUTE` satırları aşağıdaki çıktıları üretir.

```powershell
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/sorgular.sql
```

## 3. Tasarım kararları

Bu kararlar sorguların neden bu şekilde yazıldığını açıklar.

1. **İsteğe bağlı filtre kalıbı:** `($1::int IS NULL OR s.sektor_id = $1)`. Parametre `NULL` gönderilirse o filtre devre dışı kalır. Tek bir sorgu, filtrelerin her birleşimini karşılar ve seçilen filtreler VE ile birleşir (AC-09.3). Backend'in SQL metnini parça parça birleştirmesine gerek kalmaz. Bu, SQL enjeksiyonu riskini de ortadan kaldırır.
2. **Yetkinlik/kategori filtresinde JOIN değil EXISTS:** Bir staj aynı kategoriden birkaç yetkinlik bekleyebilir. Örneğin 9 numaralı staj, "Backend" alanından hem Java hem REST API ister. `staj_yetkinlik` tablosu JOIN ile eklenseydi bu staj listede iki kez görünürdü. EXISTS yalnızca "böyle bir satır var mı?" diye sorar, satır çoğaltmaz.
3. **LEFT JOIN'de öğrenci koşulu ON içinde:** Karşılaştırmada (S-02, S-03, S-04) öğrencinin hiç sahip olmadığı yetkinlik de satır olarak gelmelidir (`oy.duzey` NULL → "Eksik"). Öğrenci koşulu WHERE'e yazılsaydı NULL satırlar elenir, LEFT JOIN fiilen iç birleştirmeye dönüşür ve eksik yetkinlikler kaybolurdu.
4. **Raporda sahip öğrenci sayısı alt sorguyla:** S-06'da `ogrenci_yetkinlik` JOIN ile eklenseydi her staj satırı o yetkinliğe sahip öğrenci sayısı kadar çoğalırdı. Bu durumda talep sayısı ve ortalama yanlış çıkardı. Alt sorgu her yetkinlik için ayrı sayar.
5. **Sıfıra bölmeye karşı `NULLIF`:** Stajın hiç beklenen yetkinliği yoksa (S-03) veya hiç öğrenci yoksa (S-07), oran hata vermek yerine `NULL` döner. Ekran bu durumda mesaj gösterir (AC-08.3).
6. **Sektör beklentisi = en düşük minimum düzey:** S-04, S-07 ve S-08 aynı tanımı kullanır (gereksinimler, 5. bölüm 4. karar). Böylece öğrencinin kendi sektör karşılaştırması ile koordinatörün boşluk raporu birbiriyle tutarlı olur.
7. **Veri minimizasyonu:** Öğrenci listeleyen sorgular (S-05, S-08) e-posta döndürmez. Yalnızca öğrenci no, ad soyad, bölüm ve sınıf gelir (P2-14).

## 4. Filtre senaryoları (P2-11)

### Senaryo 1 · Sektör = Finans (AC-09.1)

`EXECUTE staj_filtrele(1, NULL, NULL, NULL, NULL, NULL, NULL, false);` → **10 staj**, hepsinin sektörü Finans. İlk dört satır:

| staj_id | baslik | firma | sektor | sehir | calisma_sekli | son_basvuru_tarihi |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Backend Stajyeri | Örnek Yazılım A.Ş. | Finans | Trabzon | Hibrit | 2027-05-31 |
| 5 | Veri Stajyeri | Mavi Yazılım A.Ş. | Finans | Trabzon | Hibrit | 2027-06-01 |
| 29 | Yazılım Stajyeri | Deniz Dijital A.Ş. | Finans | Bursa | Hibrit | 2027-06-01 |
| 35 | Veri Stajyeri | Örnek Yazılım A.Ş. | Finans | Trabzon | Hibrit | 2027-06-01 |

### Senaryo 2 · Yetkinlik = SQL, düzeyim = 3 (AC-09.2, AC-09.5)

SQL bekleyen 9 yayındaki stajdan **7'si** listelenir. Dışarıda kalan ikisi SQL için düzey 4 istediği için elenir:

| staj_id | baslik | firma | sektor | sehir |
| --- | --- | --- | --- | --- |
| 1 | Backend Stajyeri | Örnek Yazılım A.Ş. | Finans | Trabzon |
| 20 | Veri Tabanı Stajyeri | Anadolu Yazılım A.Ş. | Telekomünikasyon | Antalya |
| 26 | Mobil Stajyeri | Deniz Teknoloji A.Ş. | Turizm | İstanbul |
| 32 | Siber Güvenlik Stajyeri | Ege Bilişim A.Ş. | E-ticaret | Eskişehir |
| 3 | Backend Stajyeri | Örnek Yazılım A.Ş. | Finans | Trabzon |
| 15 | Veri Stajyeri | Kuzey Yazılım A.Ş. | Oyun | Trabzon |
| 60 | Veri Tabanı Stajyeri | Deniz Veri A.Ş. | Telekomünikasyon | İzmir |

Elenen stajlar: 43 ve 49 (SQL min düzey 4 > 3).

### Senaryo 3 · Finans VE Uzaktan VE Backend alanı (AC-09.3)

Finans'taki 10 stajdan, uzaktan olan ve Backend kategorisinden en az bir yetkinlik bekleyen **2 staj** kalır:

| staj_id | baslik | firma | sektor | sehir | calisma_sekli |
| --- | --- | --- | --- | --- | --- |
| 13 | Backend Stajyeri | Yeşil Veri A.Ş. | Finans | NULL | Uzaktan |
| 61 | Oyun Geliştirme Stajyeri | Deniz Dijital A.Ş. | Finans | NULL | Uzaktan |

Ek kontroller: Filtre seçilmezse 54 yayındaki staj, "pasifleri göster" ile 62 staj gelir (AC-09.6). Hiçbir kaydın uymadığı filtre boş küme döndürür (AC-09.4).

## 5. Yetkinlik karşılaştırması (P2-12)

### Öğrenci–staj · Zeynep (900001) ile "Backend Stajyeri" (AC-08.1)

`EXECUTE staj_karsilastir('900001', 1);`

| yetkinlik | kategori | min_duzey | zorunlu_mu | ogrenci_duzeyi | durum |
| --- | --- | --- | --- | --- | --- |
| Java | Backend | 3 | true | 4 | Karşılanan |
| SQL | Veri Tabanı | 3 | true | 2 | Düzeyi yetersiz |
| Git | Araçlar ve DevOps | 2 | false | NULL | Eksik |

`EXECUTE staj_uyum_ozeti('900001', 1);` (AC-08.3, AC-08.4)

| beklenen | karsilanan | uyum_orani | zorunlu_eksik_var |
| --- | --- | --- | --- |
| 3 | 1 | 33 | true |

Sonuç AC-08.1'deki örnekle birebir aynıdır: %33 uyum ve SQL zorunlu olduğu için "Zorunlu yetkinlik eksik" uyarısı.

### Öğrenci–sektör · Elif (900136) ile Finans (AC-08.5)

`EXECUTE sektor_karsilastir('900136', 1);` → Finans'taki yayındaki stajlar 24 farklı yetkinlik bekler. Sonuç: **8 karşılanan, 2 düzeyi yetersiz, 14 eksik.** En çok talep edilen ilk satırlar:

| yetkinlik | talep_eden_staj | en_dusuk_min | ogrenci_duzeyi | durum |
| --- | --- | --- | --- | --- |
| Git | 3 | 2 | NULL | Eksik |
| Java | 3 | 2 | NULL | Eksik |
| Angular | 2 | 2 | 4 | Karşılanan |
| CI/CD | 2 | 3 | NULL | Eksik |
| JavaScript | 2 | 3 | 5 | Karşılanan |
| Kubernetes | 2 | 3 | 2 | Düzeyi yetersiz |
| Veri Modelleme | 2 | 3 | 2 | Düzeyi yetersiz |

`talep_eden_staj` sütunu öğrenciye önceliği gösterir: Git ve Java, Finans'ta en çok istenen ama Elif'te olmayan yetkinliklerdir.

## 6. Raporlar

### FR-11 · En çok talep edilen yetkinlikler

`EXECUTE rapor_en_cok_talep(NULL);` → 34 yetkinlik. İlk beş:

| yetkinlik | kategori | talep_eden_staj | ortalama_min_duzey | sahip_ogrenci |
| --- | --- | --- | --- | --- |
| Git | Araçlar ve DevOps | 10 | 3.00 | 40 |
| Java | Backend | 9 | 3.22 | 40 |
| Kotlin | Mobil | 9 | 3.00 | 40 |
| SQL | Veri Tabanı | 9 | 2.89 | 41 |
| Docker | Araçlar ve DevOps | 8 | 2.88 | 40 |

Finans'a daraltıldığında (`rapor_en_cok_talep(1)`) 24 yetkinlik kalır (AC-11.2).

### FR-12 · Finans sektöründe yetkinlik boşluğu

`EXECUTE rapor_sektor_boslugu(1);` → 24 yetkinlik, eksik oranına göre azalan. İlk beş:

| yetkinlik | en_dusuk_min | toplam_ogrenci | eksik_ogrenci | eksik_orani |
| --- | --- | --- | --- | --- |
| C# | 4 | 123 | 107 | 87.0 |
| Pandas | 3 | 123 | 100 | 81.3 |
| PostgreSQL | 3 | 123 | 100 | 81.3 |
| CI/CD | 3 | 123 | 99 | 80.5 |
| Flutter | 3 | 123 | 99 | 80.5 |

Bir satır seçildiğinde `rapor_eksik_ogrenciler(sektor_id, yetkinlik_id)` o yetkinlikte eksik olan öğrencileri listeler (AC-12.3). Örnek: Finans + SQL → 89 öğrenci.

## 7. Doğrulama

Sorgular PostgreSQL motorunda (PGlite, WASM) `schema.sql` + `seed.sql` üzerinde iki biçimde çalıştırıldı:

- `sorgular.sql` dosyasının tamamı, psql'deki gibi, **iki kez art arda** hatasız çalıştı (`DEALLOCATE ALL` sayesinde yeniden çalıştırılabilir).
- Her sorgu, backend'in kullanacağı biçimde `$n` parametreleriyle çalıştırılıp sonucu **bağımsız yazılmış bir sayım sorgusuyla** karşılaştırıldı.

**Sonuç: 29 kontrolün 29'u geçti.**

| Sorgu | Kontrol | Sonuç |
| --- | --- | --- |
| S-01 | Filtresiz 54 aktif, pasif dahil 62 staj (AC-09.6) | Geçti |
| S-01 | Finans: hepsi Finans, sayı bağımsız sayımla aynı (AC-09.1) | Geçti |
| S-01 | SQL: 9 staj, bağımsız sayımla aynı (AC-09.2) | Geçti |
| S-01 | SQL + düzeyim 3: 7 staj, hepsinde SQL min ≤ 3 (AC-09.5) | Geçti |
| S-01 | Finans + Uzaktan + Backend: bağımsız sayımla aynı (AC-09.3) | Geçti |
| S-01 | Kategori filtresinde aynı staj iki kez gelmez | Geçti |
| S-01 | Uymayan filtre boş küme döndürür (AC-09.4) | Geçti |
| S-01 | Şehir alanına `' OR '1'='1` girilince 0 satır (NFR-05) | Geçti |
| S-01 | Yetkinlik seçilmeden gönderilen düzey yok sayılır | Geçti |
| S-02 | Zeynep: Java karşılanan, SQL yetersiz, Git eksik (AC-08.1) | Geçti |
| S-02 | Deniz (hiç yetkinliği yok): 3 eksik ayrı satırda (AC-08.2) | Geçti |
| S-03 | Zeynep: 3 / 1 / %33 / zorunlu eksik uyarısı (AC-08.3, 08.4) | Geçti |
| S-03 | Beklentisiz stajda oran NULL, sıfıra bölme hatası yok | Geçti |
| S-04 | Finans: her beklenen yetkinlik bir satır | Geçti |
| S-04 | Her satırın durumu elle hesaplananla aynı (AC-08.5) | Geçti |
| S-05 | Python ≥ 3: hepsi ≥ 3, azalan sıralı, sayı aynı (AC-10.1, 10.2) | Geçti |
| S-05 | E-posta sütunu döndürülmez (P2-14) | Geçti |
| S-05 | Bölüm + sınıf daraltması çalışır | Geçti |
| S-06 | Yunus'un TC-11 test sorgusuyla birebir aynı sonuç (AC-11.3) | Geçti |
| S-06 | Java talep sayısı elle sayımla aynı (AC-11.3) | Geçti |
| S-06 | Finans daraltması genel rapordan büyük olamaz (AC-11.2) | Geçti |
| S-07 | Yunus'un TC-12 test sorgusuyla birebir aynı sonuç | Geçti |
| S-07 | Toplam = 123 öğrencinin tamamı, oran 1 ondalık, azalan sıra (AC-12.1, 12.2) | Geçti |
| S-08 | Her yetkinlikte eksik listesi uzunluğu = S-07'deki eksik sayısı (AC-12.3) | Geçti |
| S-08 | Sektörde beklenmeyen yetkinlik için boş liste | Geçti |
| S-09 | Zeynep: 2 kategori, ortalama 2 ondalık (AC-13.1) | Geçti |
| S-09 | Deniz: boş küme (AC-13.2) | Geçti |
| Tümü | 9 sorgu × 5 çalıştırma, en uzun 4 ms (NFR-03 sınırı 2 sn) | Geçti |

## 8. Sorguların gereksinimlerle karşılaştırılması (P2-12)

| Gereksinim | Kabul kriterleri | Karşılayan sorgu | Durum |
| --- | --- | --- | --- |
| FR-08 Öğrenci–staj karşılaştırması | AC-08.1–08.4 | S-02, S-03 | Karşılanıyor |
| FR-08 Öğrenci–sektör karşılaştırması | AC-08.5 (yeni) | S-04 | Karşılanıyor |
| FR-09 Staj filtreleme | AC-09.1–09.6 | S-01 | Karşılanıyor. AC-09.4'teki mesaj ekranın işi |
| FR-10 Öğrenci filtreleme | AC-10.1–10.2 | S-05 | Karşılanıyor |
| FR-11 En çok talep edilen yetkinlikler | AC-11.1–11.3 | S-06 | Karşılanıyor |
| FR-12 Sektör boşluğu | AC-12.1–12.3 | S-07, S-08 | Karşılanıyor |
| FR-13 Profil özeti | AC-13.1–13.2 | S-09 | Karşılanıyor. AC-13.2'deki mesaj ekranın işi |

### Bulgular

| No | Önem | Bulgu | Durum |
| --- | --- | --- | --- |
| G-01 | Orta | Hocanın P2-12 tamamlanma ölçütü "örnek öğrencinin yetkinliği ile **sektör** gereksinimleri karşılaştırılabiliyor" der. FR-08 yalnızca tek staj, FR-12 ise tüm öğrenciler için tanımlıydı. Tek öğrenci–sektör karşılaştırması hiçbir AC'de yoktu. | **Çözüldü.** AC-08.5 eklendi, S-04 yazıldı. |
| G-02 | Düşük | AC-08.3, beklenen yetkinliği olmayan bir stajda uyum oranının ne olacağını söylemiyordu (0'a bölme). | **Çözüldü.** AC-08.3'e mesaj eklendi, S-03 `NULLIF` ile NULL döndürür. |
| G-03 | Düşük | Bulunmayan bir öğrenci no ile karşılaştırma yapılırsa sorgu hata vermez, her satırı "Eksik" gösterir. | **Çözüldü.** Karşılaştırma uçları önce öğrenci, staj ve sektörün varlığını denetler, yoksa 404 döndürür (PR #23). |
| G-04 | Bilgi | AC-09.5'teki "düzeyim" yalnızca bir yetkinlikle birlikte anlamlıdır. | Sorgu, yetkinlik seçilmeden gelen düzeyi yok sayar. Ekran düzey alanını yetkinlik seçilince açabilir. |
| G-05 | Bilgi | Şehir filtresi tam eşleşmedir ve uzaktan stajların şehri boş (NULL) olduğundan şehir filtresinde çıkmazlar. | Beklenen davranış. Ekranda şehir serbest metin yerine listeden seçilirse yazım farkı sorunu olmaz. |
| G-06 | Test | `02-crud-ve-kabul-testleri.sql` içindeki TC-09.6a koşulu `aktif_mi AND aktif_mi IS NOT TRUE` her zaman 0 döndürür. Yani listeleme sorgusunu sınamıyor. | **Çözüldü.** Test yeniden yazıldı (`a337635`). S-01'in kontrolü (54 aktif / 62 tümü) bu kriteri gerçek sorguyla sınar. |

Aynı karşılaştırma API ve ekranlar yazıldıktan sonra ekran çıktısıyla tekrarlandı; sonuçlar aynı ([14-ekran-senaryolari.md](14-ekran-senaryolari.md), E4–E6, E9.4, E11, E12).

## 9. API için öneri

> **Güncelleme:** Dokuz sorgunun hepsi API'ye bağlandı. İki uç önerilenden farklı adla yazıldı: S-05 → `GET /api/ogrenci-filtresi`, S-08 → `GET /api/raporlar/sektor-boslugu/eksik-ogrenciler`. Güncel liste: [api-taslagi.md](api-taslagi.md).

Uç adları ve yanıt biçimi backend'in kararıdır. Aşağıdaki eşleme yalnızca hangi sorgunun nerede kullanılabileceğini gösterir.

| Önerilen uç | Sorgu |
| --- | --- |
| `GET /api/stajlar?sektor_id=&firma_id=&sehir=&calisma_sekli=&kategori_id=&yetkinlik_id=&duzey=&pasifleri_goster=` | S-01 |
| `GET /api/karsilastirma?ogrenci_no=&staj_id=` | S-02 + S-03 |
| `GET /api/karsilastirma/sektor?ogrenci_no=&sektor_id=` | S-04 |
| `GET /api/ogrenciler?yetkinlik_id=&min_duzey=&bolum=&sinif=` | S-05 |
| `GET /api/raporlar/en-cok-talep?sektor_id=` | S-06 |
| `GET /api/raporlar/sektor-boslugu?sektor_id=` | S-07 |
| `GET /api/raporlar/sektor-boslugu/{yetkinlik_id}/ogrenciler?sektor_id=` | S-08 |
| `GET /api/ogrenciler/{ogrenci_no}/ozet` | S-09 |

PostgreSQL `numeric` türündeki değerleri (ortalama, oran) node-pg metin olarak döndürür. Örneğin `"3.22"`. Ekran bu değerleri olduğu gibi gösterebilir. Hesap yapılacaksa önce sayıya dönüştürülmelidir.

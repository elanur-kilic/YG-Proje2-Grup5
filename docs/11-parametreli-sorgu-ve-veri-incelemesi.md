# Parametreli Sorgu ve Sentetik Veri İncelemesi

**Görev:** P2-14 · [Issue #15](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/15)
**Hazırlayan:** Yunus Emre Demirci (Test/Kalite)
**Sürüm:** v1 · 3. hafta
**İncelenen sürüm:** `main` · `backend/app.ts`, `backend/sorgular.ts`, `frontend/app.js`, `database/sorgular.sql`

| Sürüm | Değişiklik |
| --- | --- |
| v1 | CRUD uçlarının incelenmesi (`app.ts`), sentetik veri denetimi |
| v1.1 | [PR #23](https://github.com/elanur-kilic/YG-Proje2-Grup5/pull/23) sonrası: Filtre, karşılaştırma ve rapor uçları (`sorgular.ts`) eklendi — 2.2. bölüm |
| v1.2 | [PR #30](https://github.com/elanur-kilic/YG-Proje2-Grup5/pull/30) sonrası: Öğrenci, sektör ve kategori CRUD'u, ara tablo uçları (`iliskiler.ts`), öğrenci filtresi ve eksik öğrenci listesi — 2.6. ve 3.3. bölüm |

İki soruyu yanıtlar:

1. **NFR-05** — Kullanıcıdan gelen değerler SQL metnine ekleniyor mu, yoksa
   parametre olarak mı gönderiliyor?
2. **NFR-06** — Demo ve testlerde sentetik veri kullanılıyor mu, API yanıtlarında
   gereksiz kişisel alan var mı?

İnceleme iki yöntemle yapıldı: **kod okuma** (her SQL çağrısı tek tek) ve
**çalıştırma** (`backend/tests/api-testleri.mjs`, J ve K grupları).

## 1. Sonuç

| Soru | Sonuç |
| --- | --- |
| NFR-05 · Parametreli sorgu | **Karşılanıyor.** Kullanıcı girdisi hiçbir yerde SQL metnine eklenmiyor |
| NFR-06 · Sentetik veri | **Karşılanıyor.** Tüm veri sentetik, adresler ayrılmış `.example` alan adını kullanıyor |
| NFR-06 · Veri minimizasyonu | **Karşılanıyor.** Profil, filtre ve rapor yanıtlarında e-posta dönmüyor; yalnızca yönetim listesi (`GET /api/ogrenciler`) düzenleme formu için döndürüyor (3.3) |
| Gözlem | Kimlik doğrulama kapsam dışı olduğu için öğrenci verisi numara bilen herkese açık (G-02) |

## 2. NFR-05 · SQL çağrılarının tek tek incelenmesi

`backend/app.ts` içindeki her `db.query` çağrısı okundu.

| # | Yer | SQL'e giren değişken | Kaynağı | Değerlendirme |
| --- | --- | --- | --- | --- |
| 1 | `GET /api/{kaynak}` listeleme | `${table}`, `${id}`, `${filter}` | `resources` dizisi (kod içi sabit) + `pasifleri_goster` boole | Güvenli |
| 2 | `GET /api/{kaynak}/:id` | `${table}`, `${id}` sabit; kimlik `$1` | `Number(req.params.id)` | Güvenli |
| 3 | `POST /api/{kaynak}` | sütun adları; değerler `$1..$n` | sütun adları **izin listesinden** | Güvenli |
| 4 | `PATCH /api/{kaynak}/:id` | sütun adları; değerler `$1..$n` | sütun adları **izin listesinden** | Güvenli |
| 5 | `DELETE /api/{kaynak}/:id` | kimlik `$1` | `Number(req.params.id)` | Güvenli |
| 6 | Silme engeli sayımları | `$1` | kayıt kimliği | Güvenli |
| 7 | `GET /api/ogrenciler/:ogrenciNo` | `$1` | regex ile doğrulanmış | Güvenli |
| 8 | `GET /api/sektorler`, `/api/kategoriler` | yok | — | Güvenli |
| 9 | `GET /api/saglik` | yok | — | Güvenli |

### 2.1 Kritik denetim: sütun adı izin listesi

POST ve PATCH, gönderilen alan adlarını SQL'e **sütun adı olarak** yazar. Bu,
tasarımdaki tek gerçek risk noktasıdır. Denetim `validatePayload` içindedir:

```ts
if (!Object.hasOwn(resource.fields, key)) errors.set(key, 'Bu alan değiştirilemez.');
```

Alan adı, kaynağın tanımlı alanları arasında değilse istek `400` ile reddedilir
ve o ad SQL'e hiç ulaşmaz. Bu denetim olmasaydı, gövdeye uydurma bir alan adı
koyarak SQL'e metin sokmak mümkün olurdu.

İki ek güvence:

- `Object.hasOwn` yalnızca nesnenin **kendi** özelliklerine bakar. `__proto__`
  veya `constructor` gibi adlar `false` döner, prototip zinciri üzerinden
  denetim atlatılamaz.
- Tablo ve kimlik sütunu adları (`${table}`, `${id}`) `resources` dizisinden
  gelir. Bu dizi kodun içinde sabittir, istekle değişmez.

Çalıştırarak doğrulandı: `TC-API-06f`, gövdeye `firma_id` eklenen isteğin `400`
ile reddedildiğini ve hatanın o alana işaret ettiğini gösteriyor.

### 2.2 `backend/sorgular.ts` · filtre, karşılaştırma ve rapor uçları

> Bu bölüm [PR #23](https://github.com/elanur-kilic/YG-Proje2-Grup5/pull/23)
> sonrasında eklendi. İlk inceleme yapıldığında bu uçlar henüz yazılmamıştı.

Bu dosya, `database/sorgular.sql`'deki hazır sorguları beş uç noktada sunar.
Kullanıcıdan **sorgu parametresi** (`?sektor_id=...`) aldığı için NFR-05
açısından en dikkat edilmesi gereken yer burasıdır.

| Uç nokta | Kullanıcıdan alınan | Çalıştırılan sorgu |
| --- | --- | --- |
| `GET /api/stajlar` | 8 filtre parametresi | `staj_filtrele` |
| `GET /api/karsilastirma` | `ogrenci_no`, `staj_id` | `staj_karsilastir` + `staj_uyum_ozeti` |
| `GET /api/karsilastirma/sektor` | `ogrenci_no`, `sektor_id` | `sektor_karsilastir` |
| `GET /api/raporlar/en-cok-talep` | `sektor_id` | `rapor_en_cok_talep` |
| `GET /api/raporlar/sektor-boslugu` | `sektor_id` | `rapor_sektor_boslugu` |

**Girdi üç aşamadan geçiyor:**

1. **Tür denetimi** — `value()` yalnızca metin kabul eder. Aynı parametre iki
   kez gönderilirse (`?sehir=a&sehir=b`) Express bunu diziye çevirir;
   fonksiyon diziyi reddedip `400` döndürür. Bu, beklenmedik türlerin
   aşağıya sızmasını baştan keser.
2. **Biçim denetimi** — `numberFilter()` değerin yalnızca rakamlardan
   oluştuğunu (`/^[0-9]+$/`) ve aralıkta olduğunu doğrular. Öğrenci numarası
   için ayrıca `/^[0-9]{1,12}$/`. Liste değerleri (`calisma_sekli`,
   `pasifleri_goster`) sabit kümeyle karşılaştırılır.
3. **Parametre olarak gönderim** — Doğrulamayı geçen değerler SQL metnine
   **eklenmez**, `db.query(sorgu, [...])` ile `$1, $2 ...` parametresi olarak
   verilir.

**SQL metnine giren tek şey, deponun kendi dosyasıdır.** `/api/stajlar`
ucunda şöyle bir birleştirme var:

```ts
`SELECT s.*, secim.firma, secim.sektor
 FROM (${querySource('staj_filtrele')}) secim
 JOIN staj s USING (staj_id) ...`
```

Buradaki `querySource('staj_filtrele')`, `database/sorgular.sql` dosyasından
okunan sabit metindir; istekle hiçbir ilgisi yoktur. Sorgu adı da kodun
içinde sabittir, kullanıcıdan gelmez. Dolayısıyla bu birleştirme bir
enjeksiyon yüzeyi oluşturmaz.

**Değerlendirme: Güvenli.** Kullanıcıdan gelen hiçbir değer SQL metnine
ulaşmıyor; üçü de parametre olarak gidiyor. Doğrulamayı geçemeyen istek
`400` ile ve hangi parametrenin hatalı olduğu söylenerek reddediliyor
(NFR-04).

**Ek güvenlik kazancı:** Karşılaştırma uçları sorguyu çalıştırmadan önce
`EXISTS` ile öğrenci/staj/sektör varlığını denetleyip yoksa `404` döndürüyor.
Bu, [PR #17](https://github.com/elanur-kilic/YG-Proje2-Grup5/pull/17)
incelemesinde analistin bıraktığı G-03 bulgusunun karşılığıdır: Önceden
bulunmayan bir öğrenci numarası verildiğinde sorgu hata vermiyor, her satırı
"Eksik" gösteriyordu; yani kullanıcı var olmayan bir öğrenci için gerçekmiş
gibi bir sonuç görebiliyordu.

#### Çalıştırarak doğrulama

| Test | Deneme | Sonuç |
| --- | --- | --- |
| TC-API-17g | `?sehir=' OR '1'='1` | 0 satır · değer metin olarak arandı |
| TC-API-17h | `?sektor_id=1; DROP TABLE staj` | `400` |
| TC-API-17j | `?ogrenci_no=900001' OR '1'='1` | `400` |
| TC-API-17i | Denemeler sonrası `staj` tablosu | Duruyor |
| TC-API-17a–f | Aralık dışı düzey, harf içeren kimlik, geçersiz liste değeri, dizi parametre | Hepsi `400` |
| TC-API-17b | Hata yanıtı hangi parametrenin hatalı olduğunu söylüyor mu | `alanlar: { duzey: ... }` |

### 2.3 `database/sorgular.sql`

Dokuz sorgunun tamamı `PREPARE ad(türler) AS ...` biçimindedir ve değerleri
`$1, $2 ...` ile alır. SQL metni ile veri kesin olarak ayrılmıştır.

İsteğe bağlı filtre kalıbı bu ayrımı filtre birleşimlerinde de korur:

```sql
WHERE ($1::int IS NULL OR s.sektor_id = $1)
  AND ($2::int IS NULL OR s.firma_id  = $2)
```

Backend'in SQL metnini parça parça birleştirmesine gerek kalmaz; seçilmeyen
filtre için `NULL` gönderilir. Metin birleştirme olmadığı için enjeksiyon
yüzeyi de yoktur. Bu, sorguları yazan analistin bilinçli bir kararıdır
([09-sorgular.md](09-sorgular.md), 3. bölüm, 1. karar).

### 2.4 Frontend

`frontend/app.js` ve `ogrenci.js` SQL üretmez; yalnızca HTTP çağrısı yapar.
Adresler `/api/${kaynakAdi}/${id}` biçiminde kurulur; `kaynakAdi` kod içindeki
`KAYNAKLAR` tanımından, kimlik ise listelenen kayıttan gelir. Öğrenci numarası
`encodeURIComponent` ile kodlanır.

### 2.5 Çalıştırarak doğrulama (NFR-05)

| Test | Deneme | Sonuç |
| --- | --- | --- |
| TC-API-10a | Firma adına `' OR '1'='1`, şehre `Trabzon'; DROP TABLE staj; --` | `201` · normal metin olarak kaydedildi |
| TC-API-10b | Değer geri okundu | Olduğu gibi döndü, yorumlanmadı |
| TC-API-10c | `staj` tablosu hâlâ duruyor mu | Duruyor, `DROP` çalışmadı |
| TC-API-10d | Kimlik alanına `1 OR 1=1` | `400` · kimlik denetimi reddetti |
| TC-API-10e | Denemeler sonrası kayıt sayısı | Yalnızca 1 kayıt arttı, hiçbir şey silinmedi |

Ayrıca filtre alanına enjeksiyon denemesi analist tarafında da sınanmış ve
0 satır dönmüştü ([09-sorgular.md](09-sorgular.md), 7. bölüm).

### 2.6 PR #30 ile eklenen uçlar

| Yer | SQL'e giren değişken | Değerlendirme |
| --- | --- | --- |
| `app.ts` · öğrenci, sektör, kategori CRUD'u | Ortak yönlendirici: sütun adları izin listesinden, değerler `$1..$n` | Güvenli |
| `iliskiler.ts` · öğrenci ve staj yetkinlikleri | Tablo ve üst sütun adı kod içi sabit; alan adları `Object.hasOwn(fields, key)` ile izin listesinden; değerler `$1..$n` | Güvenli |
| `sorgular.ts` · `ogrenci-filtresi`, `eksik-ogrenciler` | Sayılar `numberFilter()`, bölüm `value()` ile doğrulanır; hepsi parametre | Güvenli |

Öğrenci numarası adreste `/^[0-9]{1,12}$/`, yetkinlik kimliği `/^\d{1,10}$/` ile
denetlenir. Bu uçların davranışı TC-API-21 – TC-API-27 ile sınanır.

> **Kapsam notu.** Bu inceleme SQL enjeksiyonunu kapsar (NFR-05'in tanımı
> budur). Kimlik doğrulama, yetkilendirme, oturum yönetimi ve hız sınırlama
> projede kapsam dışıdır ([01-paydaslar...](01-paydaslar-ve-kullanici-hikayeleri.md), 5. bölüm).

## 3. NFR-06 · Sentetik veri ve veri minimizasyonu

### 3.1 Örnek verinin sentetikliği

`database/seed.sql` tamamen üretilmiş veri kullanır:

| Alan | Kural | Doğrulama |
| --- | --- | --- |
| Öğrenci numarası | 900001–900003 ve 900101–900220 | TC-API-11c |
| Öğrenci e-postası | `ad.soyad@ogrenci.example` | Kod incelemesi |
| Firma e-postası | `ik@firmaNN.example` | TC-API-11d |
| Firma web sitesi | `firmaNN.example` | TC-API-11d |
| Firma ve kişi adları | Ön ek/son ek dizilerinden üretilmiş | Kod incelemesi |

`.example`, RFC 2606 ile **belgeleme ve örnek için ayrılmış** bir alan adıdır.
Kimseye ait olamaz, bu yüzden hiçbir adres gerçek bir hedefe gitmez.

`TC-API-11d` bunu veri üzerinden denetler: API'nin döndürdüğü tüm firma
e-posta ve web adresleri taranır, `.example` ile bitmeyen tek bir adres bile
olsa test kalır. Sonuç: **0 gerçek adres.** `TC-API-11e` ise denetimin boş
liste üzerinde yapılmadığını doğrular.

`seed.sql` ayrıca `random()` kullanmaz; üretim modüler aritmetiktir. Yani veri
her kurulumda aynıdır ve "kazara gerçek bir değere benzeme" ihtimali yoktur.

### 3.2 API yanıtlarında kişisel alan

| Uç nokta | Döndürdüğü alanlar | Değerlendirme |
| --- | --- | --- |
| `GET /api/ogrenciler/{no}` | `ogrenci_no, ad, soyad, bolum, sinif, yetkinlikler` | **E-posta döndürmüyor** · uygun |
| `GET /api/firmalar` | Firma tablosunun tamamı (`eposta`, `web_sitesi` dahil) | Kurum iletişim bilgisi, kişisel veri değil · uygun |
| `GET /api/stajlar` | Staj tablosunun tamamı | Kişisel alan yok · uygun |
| `GET /api/yetkinlikler` | Sözlük | Kişisel alan yok · uygun |

Öğrenci ucu veri minimizasyonunu uyguluyor: Tabloda `eposta` ve
`olusturma_tarihi` alanları var, ama yanıtta yer almıyorlar. Sorgu `SELECT *`
değil, sütunları tek tek sayan bir listeyle yazılmış. `TC-API-11a` ve
`TC-API-11b` bunu doğruluyor.

Aynı yaklaşım `sorgular.sql` tarafında da sürdürülmüş: Öğrenci listeleyen
S-05 ve S-08 sorguları e-posta döndürmez ([09-sorgular.md](09-sorgular.md),
3. bölüm, 7. karar).

### 3.3 PR #30 sonrası öğrenci listesi

`GET /api/ogrenciler` öğrenci yönetim ekranı içindir ve e-postayı da döndürür;
e-posta tabloda gösterilmez, yalnızca düzenleme formunu doldurur
([api-taslagi.md](api-taslagi.md)). Profil (`/api/ogrenciler/{no}`), öğrenci
filtresi ve eksik öğrenci listesi e-posta içermez (TC-API-11a, TC-API-26b).
Veri sentetik olduğu için bugün risk yoktur. Giriş/rol sistemi eklenirse bu
liste yalnızca yetkili kullanıcıya açılmalıdır (G-02).

## 4. Bulgular

| No | Önem | Bulgu | Öneri |
| --- | --- | --- | --- |
| G-01 | Bilgi | `GET /api/firmalar` ve `GET /api/stajlar` tabloların tamamını (`SELECT *`) döndürüyor. Bugün sorun yok; ileride tabloya kişisel bir alan eklenirse yanıta sessizce sızar | Öğrenci ucundaki gibi sütunlar tek tek sayılabilir. Böylece yeni alan bilinçli bir kararla eklenir |
| G-02 | Bilgi | Kimlik doğrulama kapsam dışı olduğu için `/api/ogrenciler/{no}` numarayı bilen herkese açık. Numaralar ardışık (900101, 900102 …), yani tüm öğrenciler taranabilir. Veri sentetik olduğu için gerçek bir risk yoktur | Giriş/rol sistemi kapsama alınırsa bu uç kimlik doğrulama arkasına alınmalı. Karar kaydı için not edildi |
| G-03 | Bilgi | `backend/.env` Git tarafından yok sayılıyor, `.env.example` örnek değerlerle depoda. Bağlantı bilgisi depoya girmiyor | Mevcut düzen uygun, değişiklik gerekmez |

Yüksek veya Orta önemli bulgu yoktur. G-01 ve G-02 bugünün koşullarında birer
not; proje kapsamı genişlerse gündeme gelirler.

## 5. İnceleme kaydı

| Öğe | Değer |
| --- | --- |
| İncelenen dal | `main` |
| İnceleme tarihi | 3. hafta |
| Test betiği | `backend/tests/api-testleri.mjs` · J ve K grupları · 10 test |
| Test sonucu | 10 / 10 geçti |
| İlgili PR | Bu belgeyi ekleyen PR · Issue #15 |
| İlgili sorgu belgesi | [09-sorgular.md](09-sorgular.md) · [PR #17](https://github.com/elanur-kilic/YG-Proje2-Grup5/pull/17) |

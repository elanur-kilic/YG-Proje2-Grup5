# Kurulum ve Kullanım Kılavuzu

Staj ve Sektör Yetkinlik Haritası · Yazılım Geliştirme Dersi · Proje 2 · Grup 5

Hazırlayan: Murat Can Akyol (Dokümantasyon/Sunum)

Bu kılavuz uygulamanın boş bir bilgisayarda nasıl kurulacağını, nasıl çalıştırılacağını ve ekranların nasıl kullanılacağını anlatır.

---

## 1. Sistem mimarisi

Uygulama tek bir sunucu üzerinde çalışır:

| Katman | Teknoloji | Klasör |
| --- | --- | --- |
| Veri tabanı | PostgreSQL | `database/` |
| Backend (API) | TypeScript, Node.js 22+, Express 5 | `backend/` |
| Frontend (ekranlar) | HTML, CSS, JavaScript | `frontend/` |

Express sunucusu hem `/api/...` uç noktalarını hem de `frontend/` klasöründeki sayfaları aynı adresten (`http://127.0.0.1:3000/`) sunar. Ekranlar API'yi `fetch('/api/firmalar')` gibi göreli adreslerle çağırır.

```
Tarayıcı ──► Express (127.0.0.1:3000) ──► PostgreSQL
              ├─ /           → frontend/index.html
              └─ /api/...    → backend/app.ts
```

---

## 2. Gereksinimler

| Yazılım | Sürüm | Kontrol komutu |
| --- | --- | --- |
| Git | herhangi | `git --version` |
| Node.js | 22 veya üzeri | `node -v` |
| PostgreSQL | 16 veya üzeri | `psql --version` |

### macOS

```bash
brew install node git postgresql@18
brew services start postgresql@18
```

Homebrew yerine [Postgres.app](https://postgresapp.com/) da kullanılabilir. Uygulamayı açıp **Initialize** (veya **Start**) düğmesine basmak yeterlidir.

### Windows

1. Node.js'i [nodejs.org](https://nodejs.org/) adresinden (LTS, 22+) kurun.
2. PostgreSQL'i [postgresql.org/download/windows](https://www.postgresql.org/download/windows/) adresindeki kurulum programıyla kurun. Kurulumda `postgres` kullanıcısı için bir parola belirlenir; bu parola `.env` dosyasında gerekecektir.
3. `psql` ve `createdb` komutlarının çalışması için PostgreSQL'in `bin` klasörünü (ör. `C:\Program Files\PostgreSQL\18\bin`) PATH'e ekleyin.

---

## 3. Kurulum

### 3.1 Projeyi indirme

```bash
git clone https://github.com/elanur-kilic/YG-Proje2-Grup5.git
cd YG-Proje2-Grup5
```

### 3.2 Veri tabanını oluşturma

PostgreSQL sunucusunun çalıştığından emin olun, ardından proje kökünde:

```bash
createdb -E UTF8 --locale-provider=icu --icu-locale=tr-TR -T template0 staj_yetkinlik
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/schema.sql
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/seed.sql
```

- `schema.sql` tabloları, kısıtları, indeksleri ve tetikleyiciyi oluşturur. Betik tekrar çalıştırılabilir; önce eski tabloları siler.
- `seed.sql` sentetik örnek verileri yükler. Sonunda her tablo için `TAMAM` durumunu gösteren bir özet tablosu yazdırır.

> **Yerel ayar neden önemli?** Firma, sektör, kategori ve yetkinlik adlarında büyük/küçük harf farkı aynı ad sayılır ("Finans" = "finans"). Bu kural `lower()` fonksiyonuna dayanır. Veri tabanı `C` yerel ayarıyla kurulursa `lower()` Türkçe harfleri (İ, I, Ş, Ğ …) küçültmez ve kural **hata vermeden** çalışmaz. Bu yüzden veri tabanı ICU `tr-TR` yerel ayarıyla oluşturulur. PostgreSQL'iniz ICU desteklemiyorsa: `createdb -E UTF8 --locale=tr_TR.UTF-8 -T template0 staj_yetkinlik`.

Windows'ta komutlara kullanıcı adı eklenmelidir: `createdb -U postgres …`, `psql -U postgres ...`

### 3.3 Backend'i yapılandırma

```bash
cd backend
npm install
cp .env.example .env
```

`.env` dosyasındaki `DATABASE_URL` satırını kendi bağlantı bilgilerinize göre düzenleyin:

| Ortam | `DATABASE_URL` örneği |
| --- | --- |
| macOS (Homebrew / Postgres.app) | `postgresql://KULLANICI_ADINIZ@127.0.0.1:5432/staj_yetkinlik` |
| Windows | `postgresql://postgres:PAROLANIZ@127.0.0.1:5432/staj_yetkinlik` |

macOS'ta kullanıcı adınızı `whoami` komutu gösterir. `.env` dosyası Git tarafından yok sayılır; parola depoya gönderilmez.

### 3.4 Uygulamayı başlatma

```bash
npm start
```

Bu komut TypeScript kodunu derler ve sunucuyu başlatır. Başarılı olduğunda şu satır görünür:

```
Uygulama: http://127.0.0.1:3000/ · API: /api/saglik
```

Sunucu açık kaldığı sürece uygulama çalışır. Durdurmak için **Ctrl + C**.

### 3.5 Kurulumu doğrulama

1. Tarayıcıda `http://127.0.0.1:3000/api/saglik` adresini açın. `{"durum":"hazır"}` yanıtı veri tabanı bağlantısının çalıştığını gösterir.
2. `http://127.0.0.1:3000/` adresini açın. Firmalar ekranı örnek firmalarla birlikte görünmelidir.

### 3.6 Veri tabanı testleri (isteğe bağlı)

Test/Kalite rolünün hazırladığı SQL testleri örnek veriyi bozmadan çalışır (her betik sonunda `ROLLBACK` yapar):

```bash
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/tests/01-butunluk-testleri.sql
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/tests/02-crud-ve-kabul-testleri.sql
```

---

## 4. Kullanım

### 4.1 Ekran düzeni

Üst menüde **Firmalar**, **Stajlar**, **Yetkinlikler**, **Öğrenci profili**, **Karşılaştırma** ve **Raporlar** yer alır. İlk üç yönetim ekranında:

- üstte **kayıt formu** (yeni kayıt ekleme veya seçili kaydı düzenleme),
- altta **kayıt tablosu** (tüm kayıtlar, her satırda **Düzenle** ve **Sil** düğmeleri) bulunur.

**Öğrenci profili** ekranında sentetik örnek öğrenci numarası `900001` girilip **Profili getir** seçildiğinde bölüm, sınıf ve kayıtlı yetkinlik düzeyleri görünür. Bu yerel demo ekranında profil görüntülenir.

Kırmızı yıldızla (`*`) işaretli alanlar zorunludur. Sayfanın adresi açık sekmeyi gösterir (`/#firmalar`, `/#stajlar`, `/#yetkinlikler`); sayfa yenilendiğinde aynı sekme açılır.

### 4.2 Ekranlar ve alanlar

| Ekran | Zorunlu alanlar | İsteğe bağlı alanlar |
| --- | --- | --- |
| Firmalar | Firma adı, Sektörler (en az bir), Şehir | Web sitesi, E-posta |
| Stajlar | Pozisyon başlığı, Firma, Sektör, Çalışma şekli, Kontenjan | Şehir, Son başvuru, Başlangıç, Bitiş, İlan aktif, Açıklama |
| Yetkinlikler | Yetkinlik adı, Kategori | Açıklama |

Firma, Sektör ve Kategori alanları açılır listeden seçilir. Listeler veri tabanındaki kayıtlardan doldurulur; tabloda da numara yerine adlar gösterilir.

Bir firma birden fazla sektörde faaliyet gösterebilir; firma formundaki *Sektörler* bölümünde hazır sektör listesinden seçilip **Ekle** ile birden çok sektör eklenebilir. Listede yalnızca henüz eklenmemiş sektörler görünür. Staj formunda önce firma seçilir; *Sektör* listesinde yalnızca o firmanın sektörleri görünür. Firma tek sektörlüyse sektör kendiliğinden seçilir.

### 4.3 Temel senaryo: firma ekleme, güncelleme ve silme

1. **Firmalar** sekmesini açın.
2. Formda *Firma adı* ve *Şehir* alanlarını doldurun, *Sektörler* bölümünde listeden bir sektör seçip yanındaki **Ekle** düğmesine basın; firma birden fazla sektörde faaliyet gösteriyorsa bunu her sektör için tekrarlayın. Eklenen sektörler etiket olarak görünür, **×** ile çıkarılır. Son olarak formun altındaki **Ekle** düğmesine basın. "Firma eklendi." mesajı görünür ve firma tablonun sonuna eklenir.
3. Sayfayı yenileyin (macOS: **Cmd + R**, Windows: **F5**). Firma tabloda kalmaya devam eder; kayıt veri tabanına yazılmıştır.
4. Firmanın satırındaki **Düzenle** düğmesine basın. Form firmanın bilgileriyle dolar ve başlık "Firma düzenle: …" olur. Bir alanı değiştirip **Değişiklikleri kaydet** düğmesine basın. Düzenlemeden çıkmak için **Vazgeç**.
5. **Sil** düğmesine basın. Açılan onay penceresinde **Sil** seçilirse kayıt silinir, **Vazgeç** seçilirse hiçbir şey değişmez.

Stajlar ve Yetkinlikler ekranları aynı şekilde kullanılır.

![Firma formu: Sektörler listesinden iki sektör eklenmiş](ekran-goruntuleri/01-firma-formu.png)

### 4.4 Hata mesajları

Uygulama hatalı girişleri iki şekilde bildirir:

- **Alan hataları** ilgili alanın altında kırmızıyla gösterilir; formun üstünde "Formdaki hatalı alanları düzeltin." mesajı çıkar.
- **Genel hatalar** (bağlı kayıt, sunucu veya bağlantı sorunu) bir pencerede (modal) gösterilir.

| Durum | Görünen mesaj | Nerede |
| --- | --- | --- |
| Zorunlu alan boş | "Firma adı zorunludur." | Alanın altında |
| E-posta biçimi hatalı | "Geçerli bir e-posta adresi girin (ör. ik@firma.com)." | Alanın altında |
| Stajın bitişi başlangıçtan önce | "Bitiş tarihi başlangıçtan önce olamaz." | Alanın altında |
| Son başvuru başlangıçtan sonra | "Son başvuru tarihi başlangıçtan sonra olamaz." | Alanın altında |
| Kontenjan 1'den küçük | "Kontenjan en az 1 olmalıdır." | Alanın altında |
| Firmada hiç sektör seçilmemiş | "En az bir sektör seçin." | Alanın altında |
| Staj, firmanın faaliyet göstermediği sektöre açılmak isteniyor | "Stajın sektörü, firmanın faaliyet gösterdiği sektörlerden biri olmalıdır." | Alanın altında |
| Stajı olan bir sektör firmadan çıkarılmak isteniyor | "Firmanın … sektöründe N stajı var. Bu sektörü çıkarmadan önce stajların sektörünü değiştirin." | Pencere |
| Aynı adla ikinci kayıt | "Bu değerle bir kayıt zaten var." | Pencere |
| Stajı olan firmayı silme | "Bu firmaya bağlı N staj var. Önce bağlı kayıtları silin." | Pencere |
| Kayıt başkası tarafından silinmiş | "Kayıt bulunamadı. … liste yenilendi." | Pencere |
| Sunucuya ulaşılamıyor | "Sunucuya ulaşılamıyor. Backend çalışıyor mu?" | Pencere |
| Veri tabanına ulaşılamıyor | "Veritabanına ulaşılamıyor. PostgreSQL çalışıyor mu?" | Sayfanın üstünde |

Tarayıcıdaki kontroller yalnızca hızlı geri bildirim içindir. Asıl güvence backend doğrulaması ve veri tabanı kısıtlarıdır; hatalı bir kayıt API'ye veya doğrudan SQL ile gönderilse bile veri tabanına girmez.

---

### 4.5 Staj filtreleri

**Stajlar** sekmesinde, staj tablosunun üstünde bir filtre çubuğu bulunur. Filtreler birlikte uygulanır (VE): Seçilen her koşulu sağlayan stajlar listelenir, boş bırakılan filtre uygulanmaz.

| Filtre | Ne yapar |
| --- | --- |
| Sektör, Firma, Şehir, Çalışma şekli | Stajı bu değerlere göre süzer |
| Kategori | Seçilen alanda (ör. Veri Tabanı) en az bir yetkinlik bekleyen stajları getirir; yetkinlik listesini de o kategoriye daraltır |
| Yetkinlik | Bu yetkinliği bekleyen stajları getirir |
| Düzeyim | Yalnızca yetkinlik seçilince açılır. O yetkinlikteki düzeyinizle başvurabileceğiniz, yani beklenen en düşük düzeyi bu değeri aşmayan stajları getirir |
| Pasif ilanları da göster | Yayından kaldırılmış ilanları da listeye ekler |

1. Filtreleri seçin ve **Filtrele** düğmesine basın. Tablonun üstünde "Filtrelere uyan N staj listeleniyor." yazar.
2. Hiçbir staj uymazsa "Bu filtrelere uyan staj bulunamadı." mesajı görünür.
3. **Temizle** bütün filtreleri kaldırır.

![Staj filtreleri: Sektör = Finans](ekran-goruntuleri/05-staj-filtresi.png)

### 4.6 Yetkinlik karşılaştırması

**Karşılaştırma** sayfası, bir öğrencinin yetkinliklerini bir staj ilanının ya da bir sektörün beklentileriyle karşılaştırır.

1. *Neyle karşılaştırılsın?* bölümünden **Bir staj ilanıyla** ya da **Bir sektörün beklentileriyle** seçeneğini işaretleyin.
2. Öğrenci numarasını girin (ör. `900001`), staj ya da sektör seçin ve **Karşılaştır** düğmesine basın.
3. Üstte uyum oranı ve özet, altta yetkinlik tablosu görünür. Her yetkinliğin durumu:
   - **✓ Karşılanan:** Öğrencinin düzeyi beklenen düzeye eşit ya da üstünde.
   - **! Düzeyi yetersiz:** Öğrencide yetkinlik var ama düzeyi düşük.
   - **✗ Eksik:** Öğrencide bu yetkinlik hiç yok.
4. Zorunlu bir yetkinlik karşılanmıyorsa kırmızı bir uyarı görünür.

Sektörle karşılaştırmada sektörün beklentisi, o sektördeki yayında ilanların bu yetkinlik için istediği **en düşük** düzeydir; tabloda kaç ilanın bu yetkinliği istediği de görünür. Sayfanın adresi seçimi saklar (ör. `/karsilastirma.html?ogrenci_no=900001&staj_id=1`); bu adres paylaşıldığında aynı karşılaştırma açılır.

![Staj karşılaştırması: 900001 × Backend Stajyeri, uyum %33](ekran-goruntuleri/06-karsilastirma-staj.png)

### 4.7 Raporlar

**Raporlar** sayfasında iki rapor bulunur:

- **En çok talep edilen yetkinlikler:** Yayındaki ilanların en çok istediği yetkinlikler, isteyen ilan sayısı, ortalama beklenen düzey ve bu yetkinliğe sahip öğrenci sayısı. Üstteki *Sektör* listesiyle tek bir sektöre daraltılabilir.
- **Sektöre göre yetkinlik boşluğu:** Seçilen sektörün beklediği her yetkinlik için beklentiyi karşılamayan öğrenci sayısı ve oranı. Satırlar eksik oranına göre sıralıdır; çubuk rengi oranı gösterir (kırmızı ≥ %75, turuncu ≥ %50, yeşil < %50). Tablonun üstündeki cümle en büyük açığı söyler.

![Raporlar](ekran-goruntuleri/08-raporlar.png)

### 4.8 Öğrenci profili

**Öğrenci profili** sayfasında öğrenci numarası girilip **Profili getir** seçildiğinde öğrencinin bölümü, sınıfı ve kayıtlı yetkinlik düzeyleri görünür. Örnek numara: `900001`.

![Öğrenci profili](ekran-goruntuleri/10-ogrenci-profili.png)

## 5. Sık karşılaşılan sorunlar

| Belirti | Neden | Çözüm |
| --- | --- | --- |
| `connection to server on socket "/tmp/.s.PGSQL.5432" failed` | PostgreSQL sunucusu çalışmıyor | macOS: `brew services start postgresql@18` veya Postgres.app'te **Start**. Windows: Hizmetler'den PostgreSQL hizmetini başlatın. |
| `createdb: database "staj_yetkinlik" already exists` | Veri tabanı daha önce oluşturulmuş | Sorun değil; `schema.sql` ve `seed.sql` adımlarıyla devam edin. |
| `password authentication failed` | `.env` içindeki kullanıcı adı veya parola yanlış | `DATABASE_URL` değerini kontrol edin. |
| `npm start` sonrası `DATABASE_URL gerekli` | `.env` dosyası yok | `backend` klasöründe `cp .env.example .env` çalıştırın. |
| `npm start` sonrası `PostgreSQL bağlantısı kurulamadı: ECONNREFUSED` | Sunucu başlarken veri tabanına bağlanamadı | PostgreSQL'in çalıştığını ve `DATABASE_URL` değerini kontrol edin. |
| `EADDRINUSE ... 3000` | 3000 portu başka bir uygulamada | Diğer sunucuyu kapatın veya `.env` içinde `PORT=3001` yazıp `http://127.0.0.1:3001/` adresini kullanın. |
| Ekran açılıyor ama tablo boş, "Kayıtlar yüklenemedi" | Şema veya örnek veri yüklenmemiş | 3.2 adımını tekrarlayın. |
| Stajı olan firmayı silerken "Sunucuda bir hata oluştu (500)" | PostgreSQL 18 bu durumda 23503 yerine 23001 hata kodunu döndürür; backend'in eski sürümü bu kodu tanımaz | `backend/app.ts` içinde 23503 kontrol edilen yerlere `'23001'` eklenmiş sürümü kullanın. |
| Yapılan değişiklik ekranda görünmüyor | Tarayıcı eski dosyayı önbellekten gösteriyor | macOS: **Cmd + Shift + R**, Windows: **Ctrl + F5**. Backend kodu değiştiyse sunucuyu yeniden başlatın. |

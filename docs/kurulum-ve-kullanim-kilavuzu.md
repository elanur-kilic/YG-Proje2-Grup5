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
createdb staj_yetkinlik
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/schema.sql
psql -v ON_ERROR_STOP=1 -d staj_yetkinlik -f database/seed.sql
```

- `schema.sql` tabloları, kısıtları, indeksleri ve tetikleyiciyi oluşturur. Betik tekrar çalıştırılabilir; önce eski tabloları siler.
- `seed.sql` sentetik örnek verileri yükler. Sonunda her tablo için `TAMAM` durumunu gösteren bir özet tablosu yazdırır.

Windows'ta komutlara kullanıcı adı eklenmelidir: `createdb -U postgres staj_yetkinlik`, `psql -U postgres ...`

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

Üst menüde **Firmalar**, **Stajlar**, **Yetkinlikler** ve **Öğrenci profili** yer alır. İlk üç yönetim ekranında:

- üstte **kayıt formu** (yeni kayıt ekleme veya seçili kaydı düzenleme),
- altta **kayıt tablosu** (tüm kayıtlar, her satırda **Düzenle** ve **Sil** düğmeleri) bulunur.

**Öğrenci profili** ekranında sentetik örnek öğrenci numarası `900001` girilip **Profili getir** seçildiğinde bölüm, sınıf ve kayıtlı yetkinlik düzeyleri görünür. Bu yerel demo ekranında profil görüntülenir.

Kırmızı yıldızla (`*`) işaretli alanlar zorunludur. Sayfanın adresi açık sekmeyi gösterir (`/#firmalar`, `/#stajlar`, `/#yetkinlikler`); sayfa yenilendiğinde aynı sekme açılır.

### 4.2 Ekranlar ve alanlar

| Ekran | Zorunlu alanlar | İsteğe bağlı alanlar |
| --- | --- | --- |
| Firmalar | Firma adı, Sektör, Şehir | Web sitesi, E-posta |
| Stajlar | Pozisyon başlığı, Firma, Çalışma şekli, Kontenjan | Şehir, Son başvuru, Başlangıç, Bitiş, İlan aktif, Açıklama |
| Yetkinlikler | Yetkinlik adı, Kategori | Açıklama |

Sektör, Firma ve Kategori alanları açılır listeden seçilir. Listeler veri tabanındaki kayıtlardan doldurulur; tabloda da numara yerine adlar gösterilir.

### 4.3 Temel senaryo: firma ekleme, güncelleme ve silme

1. **Firmalar** sekmesini açın.
2. Formda *Firma adı*, *Sektör* ve *Şehir* alanlarını doldurup **Ekle** düğmesine basın. "Firma eklendi." mesajı görünür ve firma tablonun sonuna eklenir.
3. Sayfayı yenileyin (macOS: **Cmd + R**, Windows: **F5**). Firma tabloda kalmaya devam eder; kayıt veri tabanına yazılmıştır.
4. Firmanın satırındaki **Düzenle** düğmesine basın. Form firmanın bilgileriyle dolar ve başlık "Firma düzenle: …" olur. Bir alanı değiştirip **Değişiklikleri kaydet** düğmesine basın. Düzenlemeden çıkmak için **Vazgeç**.
5. **Sil** düğmesine basın. Açılan onay penceresinde **Sil** seçilirse kayıt silinir, **Vazgeç** seçilirse hiçbir şey değişmez.

Stajlar ve Yetkinlikler ekranları aynı şekilde kullanılır.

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
| Aynı adla ikinci kayıt | "Bu değerle bir kayıt zaten var." | Pencere |
| Stajı olan firmayı silme | "Bu firmaya bağlı N staj var. Önce bağlı kayıtları silin." | Pencere |
| Kayıt başkası tarafından silinmiş | "Kayıt bulunamadı. … liste yenilendi." | Pencere |
| Sunucuya ulaşılamıyor | "Sunucuya ulaşılamıyor. Backend çalışıyor mu?" | Pencere |
| Veri tabanına ulaşılamıyor | "Veritabanına ulaşılamıyor. PostgreSQL çalışıyor mu?" | Sayfanın üstünde |

Tarayıcıdaki kontroller yalnızca hızlı geri bildirim içindir. Asıl güvence backend doğrulaması ve veri tabanı kısıtlarıdır; hatalı bir kayıt API'ye veya doğrudan SQL ile gönderilse bile veri tabanına girmez.

---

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

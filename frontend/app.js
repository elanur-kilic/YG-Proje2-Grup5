// =====================================================================
// Staj ve Sektör Yetkinlik Haritası · Web ekranları
// P2-10 · Issue #2
//
// Bu dosya firma, staj ve yetkinlik kayıtları için listeleme, ekleme,
// güncelleme ve silme ekranlarını oluşturur. Veriler backend API'sinden
// gelir (bkz. docs/api-taslagi.md ve backend/app.ts).
//
// Genel fikir: Her kaynağın (firmalar, stajlar, yetkinlikler) form alanları
// ve tablo sütunları aşağıdaki KAYNAKLAR nesnesinde tanımlıdır. Ekranı
// çizen kod tek ve ortaktır; hangi sekme açıksa onun tanımını kullanır.
// =====================================================================

// ---------------------------------------------------------------------
// 1. Kaynak tanımları
// ---------------------------------------------------------------------
// Alan türleri:
//   metin     → tek satırlık yazı          uzunMetin → çok satırlı yazı
//   eposta    → e-posta                   sayi      → tam sayı
//   tarih     → tarih (YYYY-AA-GG)         secim     → başka tablodan seçim (FK)
//   liste     → sabit seçenekler           onay      → evet/hayır kutusu
//   coklu     → başka tablodan birden çok seçim (çoktan çoğa, ör. firmanın sektörleri)

const KAYNAKLAR = {
  firmalar: {
    baslik: 'Firmalar',
    tekil: 'Firma',
    idAlani: 'firma_id',
    alanlar: [
      { ad: 'ad', etiket: 'Firma adı', tur: 'metin', zorunlu: true },
      // Bir firma birden fazla sektörde olabilir: onay kutularıyla çoklu seçim
      { ad: 'sektorler', etiket: 'Sektörler', tur: 'coklu', kaynak: 'sektorler', zorunlu: true },
      { ad: 'sehir', etiket: 'Şehir', tur: 'metin', zorunlu: true },
      { ad: 'web_sitesi', etiket: 'Web sitesi', tur: 'metin' },
      { ad: 'eposta', etiket: 'E-posta', tur: 'eposta' },
    ],
    sutunlar: [
      { ad: 'ad', etiket: 'Firma' },
      { ad: 'sektorler', etiket: 'Sektörler', kaynak: 'sektorler' },
      { ad: 'sehir', etiket: 'Şehir' },
      { ad: 'eposta', etiket: 'E-posta' },
    ],
  },

  stajlar: {
    baslik: 'Stajlar',
    tekil: 'Staj',
    idAlani: 'staj_id',
    alanlar: [
      { ad: 'baslik', etiket: 'Pozisyon başlığı', tur: 'metin', zorunlu: true },
      { ad: 'firma_id', etiket: 'Firma', tur: 'secim', kaynak: 'firmalar', zorunlu: true },
      // Stajın sektörü, seçilen firmanın sektörlerinden biri olmalı (bkz. sektorleriSinirla)
      { ad: 'sektor_id', etiket: 'Sektör', tur: 'secim', kaynak: 'sektorler', zorunlu: true },
      { ad: 'calisma_sekli', etiket: 'Çalışma şekli', tur: 'liste',
        secenekler: ['Yerinde', 'Uzaktan', 'Hibrit'], zorunlu: true },
      { ad: 'sehir', etiket: 'Şehir', tur: 'metin' },
      { ad: 'kontenjan', etiket: 'Kontenjan', tur: 'sayi', zorunlu: true, varsayilan: 1 },
      { ad: 'son_basvuru_tarihi', etiket: 'Son başvuru', tur: 'tarih' },
      { ad: 'baslangic_tarihi', etiket: 'Başlangıç', tur: 'tarih' },
      { ad: 'bitis_tarihi', etiket: 'Bitiş', tur: 'tarih' },
      { ad: 'aktif_mi', etiket: 'İlan aktif', tur: 'onay', varsayilan: true },
      { ad: 'aciklama', etiket: 'Açıklama', tur: 'uzunMetin' },
    ],
    sutunlar: [
      { ad: 'baslik', etiket: 'Pozisyon' },
      { ad: 'firma_id', etiket: 'Firma', kaynak: 'firmalar' },
      { ad: 'sektor_id', etiket: 'Sektör', kaynak: 'sektorler' },
      { ad: 'calisma_sekli', etiket: 'Çalışma' },
      { ad: 'kontenjan', etiket: 'Kontenjan' },
      { ad: 'baslangic_tarihi', etiket: 'Başlangıç', tur: 'tarih' },
      { ad: 'bitis_tarihi', etiket: 'Bitiş', tur: 'tarih' },
      { ad: 'aktif_mi', etiket: 'Aktif', tur: 'onay' },
    ],
    // Veritabanındaki ck_staj_tarih ve ck_staj_basvuru kurallarının aynısı.
    // Kullanıcı daha anlaşılır bir mesaj görsün diye önce burada kontrol edilir.
    ekKontrol(veri) {
      const hatalar = {};
      if (veri.baslangic_tarihi && veri.bitis_tarihi && veri.bitis_tarihi < veri.baslangic_tarihi) {
        hatalar.bitis_tarihi = 'Bitiş tarihi başlangıçtan önce olamaz.';
      }
      if (veri.baslangic_tarihi && veri.son_basvuru_tarihi && veri.son_basvuru_tarihi > veri.baslangic_tarihi) {
        hatalar.son_basvuru_tarihi = 'Son başvuru tarihi başlangıçtan sonra olamaz.';
      }
      if (veri.kontenjan !== null && (!Number.isInteger(veri.kontenjan) || veri.kontenjan < 1)) {
        hatalar.kontenjan = 'Kontenjan en az 1 olmalıdır.';
      }
      return hatalar;
    },
  },

  yetkinlikler: {
    baslik: 'Yetkinlikler',
    tekil: 'Yetkinlik',
    idAlani: 'yetkinlik_id',
    alanlar: [
      { ad: 'ad', etiket: 'Yetkinlik adı', tur: 'metin', zorunlu: true },
      { ad: 'kategori_id', etiket: 'Kategori', tur: 'secim', kaynak: 'kategoriler', zorunlu: true },
      { ad: 'aciklama', etiket: 'Açıklama', tur: 'uzunMetin' },
    ],
    sutunlar: [
      { ad: 'ad', etiket: 'Yetkinlik' },
      { ad: 'kategori_id', etiket: 'Kategori', kaynak: 'kategoriler' },
      { ad: 'aciklama', etiket: 'Açıklama' },
    ],
  },
};

// Açılır listelerin (FK seçimlerinin) verisi nereden gelir?
const SECIM_KAYNAKLARI = {
  sektorler: { adres: '/api/sektorler', id: 'sektor_id' },
  kategoriler: { adres: '/api/kategoriler', id: 'kategori_id' },
  firmalar: { adres: '/api/firmalar', id: 'firma_id' },
  yetkinlikler: { adres: '/api/yetkinlikler', id: 'yetkinlik_id' },
};

// Staj filtrelerinin açılır listeleri için gereken seçim listeleri
const FILTRE_SECIMLERI = ['sektorler', 'firmalar', 'kategoriler', 'yetkinlikler'];

// ---------------------------------------------------------------------
// 2. Ekran durumu
// ---------------------------------------------------------------------
const durum = {
  kaynakAdi: 'firmalar', // açık olan sekme
  duzenlenenId: null,    // null ise form "ekleme" modunda
  kayitlar: [],          // tabloda gösterilen kayıtlar
  secimler: {},          // { sektorler: [{sektor_id, ad}, ...], ... }
};

const $ = (secici) => document.querySelector(secici);

// ---------------------------------------------------------------------
// 3. API ile konuşma
// ---------------------------------------------------------------------
class ApiHatasi extends Error {
  constructor(durumKodu, veri) {
    super(veri.hata || 'İşlem tamamlanamadı.');
    this.durumKodu = durumKodu; // 400, 404, 409, 500 ... (0 = sunucuya ulaşılamadı)
    this.veri = veri;           // backend'in gönderdiği { hata, alanlar }
  }
}

async function api(adres, { yontem = 'GET', govde } = {}) {
  let yanit;
  try {
    yanit = await fetch(adres, {
      method: yontem,
      headers: govde ? { 'Content-Type': 'application/json' } : {},
      body: govde ? JSON.stringify(govde) : undefined,
    });
  } catch {
    throw new ApiHatasi(0, { hata: 'Sunucuya ulaşılamıyor. Backend çalışıyor mu?' });
  }
  if (yanit.status === 204) return null; // başarılı silme: gövde yok
  const veri = await yanit.json().catch(() => ({}));
  if (!yanit.ok) throw new ApiHatasi(yanit.status, veri);
  return veri;
}

// ---------------------------------------------------------------------
// 4. Mesajlar
// ---------------------------------------------------------------------
function mesajGoster(metin, tur = 'basari') {
  const kutu = $('#mesaj');
  kutu.textContent = metin;
  kutu.className = `mesaj ${tur}`;
  kutu.hidden = false;
  clearTimeout(mesajGoster.zamanlayici);
  if (tur === 'basari') {
    mesajGoster.zamanlayici = setTimeout(() => { kutu.hidden = true; }, 4000);
  }
}

function mesajGizle() {
  $('#mesaj').hidden = true;
}

// API hatasını kullanıcının anlayacağı bir mesaja çevirir.
function hataMesaji(hata) {
  switch (hata.durumKodu) {
    case 0: return hata.message;
    case 400: return 'Formdaki hatalı alanları düzeltin.';
    case 404: return 'Kayıt bulunamadı. Başka biri silmiş olabilir; liste yenilendi.';
    case 409: return hata.message; // ör. "Bu firmaya bağlı 2 staj var."
    default: return `Sunucuda bir hata oluştu (${hata.durumKodu}). Lütfen tekrar deneyin.`;
  }
}

// ---------------------------------------------------------------------
// 4b. Modal pencereler
// ---------------------------------------------------------------------
// Alan hataları formda ilgili alanın altında kalır (hangi alanın hatalı
// olduğu görünsün diye). Silme onayı ve genel hatalar (bağlı kayıt var,
// sunucu hatası, bağlantı yok) modal pencerede gösterilir.

// Bilgi/hata modalı: kullanıcı "Tamam"a basınca kapanır.
function hataModali(baslik, metin) {
  const modal = $('#hata-modali');
  $('#hata-modali-baslik').textContent = baslik;
  $('#hata-modali-metin').textContent = metin;
  if (!modal.open) modal.showModal();
}

// Onay modalı: kullanıcının seçimine göre true/false döndürür.
function onayModali(baslik, metin, onayEtiketi) {
  const modal = $('#onay-modali');
  $('#onay-modali-baslik').textContent = baslik;
  $('#onay-modali-metin').textContent = metin;
  $('#onay-modali-evet').textContent = onayEtiketi;
  modal.returnValue = '';
  modal.showModal();
  $('#onay-modali-hayir').focus(); // yanlışlıkla Enter'a basılırsa silmesin
  return new Promise((coz) => {
    modal.addEventListener('close', () => coz(modal.returnValue === 'evet'), { once: true });
  });
}

// ---------------------------------------------------------------------
// 5. Yardımcılar: değer biçimlendirme
// ---------------------------------------------------------------------
const ikiHane = (n) => String(n).padStart(2, '0');

// PostgreSQL DATE değeri JSON'da "2026-06-01" ya da saat dilimli bir zaman
// ("2026-05-31T21:00:00.000Z") olarak gelebilir. Her iki durumda da yerel
// tarihi YYYY-AA-GG biçiminde döndürür.
function tarihMetni(deger) {
  if (!deger) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(deger)) return deger;
  const t = new Date(deger);
  if (Number.isNaN(t.getTime())) return '';
  return `${t.getFullYear()}-${ikiHane(t.getMonth() + 1)}-${ikiHane(t.getDate())}`;
}

// Tablo hücresinde gösterilecek metin
function hucreMetni(sutun, kayit) {
  const deger = kayit[sutun.ad];
  if (sutun.kaynak) {
    // FK alanı: numara yerine adını göster (ör. sektor_id 2 → "Finans")
    const { id } = SECIM_KAYNAKLARI[sutun.kaynak];
    const adBul = (d) => (durum.secimler[sutun.kaynak] || []).find((s) => s[id] === d)?.ad ?? `#${d}`;
    // Çoklu değer (ör. firmanın sektörleri [1, 4]) → "Finans, E-ticaret"
    if (Array.isArray(deger)) return deger.length ? deger.map(adBul).join(', ') : '—';
    return adBul(deger);
  }
  if (sutun.tur === 'tarih') return tarihMetni(deger) || '—';
  if (sutun.tur === 'onay') return deger ? 'Evet' : 'Hayır';
  if (deger === null || deger === undefined || deger === '') return '—';
  return String(deger);
}

// ---------------------------------------------------------------------
// 6. Formu çizme
// ---------------------------------------------------------------------
function formuCiz() {
  const kaynak = KAYNAKLAR[durum.kaynakAdi];
  const kapsayici = $('#form-alanlari');
  kapsayici.replaceChildren();

  for (const alan of kaynak.alanlar) {
    const kutu = document.createElement('div');
    kutu.className = 'alan';
    kutu.dataset.alan = alan.ad;
    if (alan.tur === 'uzunMetin') kutu.classList.add('genis');

    const kimlik = `alan-${alan.ad}`;
    const etiket = document.createElement('label');
    etiket.htmlFor = kimlik;
    etiket.textContent = alan.etiket;
    if (alan.zorunlu) {
      const isaret = document.createElement('span');
      isaret.className = 'zorunlu-isareti';
      isaret.textContent = ' *';
      etiket.append(isaret);
    }

    let girdi;
    if (alan.tur === 'coklu') {
      // Hazır listeden seçip "Ekle" ile eklenir; eklenenler etiket olarak
      // görünür ve × ile çıkarılır. Seçilenler girdi.secili kümesinde tutulur.
      kutu.classList.add('genis');
      girdi = cokluSecimOlustur(alan, kimlik);
      etiket.htmlFor = `${kimlik}-liste`;
    } else if (alan.tur === 'secim' || alan.tur === 'liste') {
      girdi = document.createElement('select');
      girdi.append(new Option('Seçin…', ''));
      if (alan.tur === 'liste') {
        for (const secenek of alan.secenekler) girdi.append(new Option(secenek, secenek));
      } else {
        const { id } = SECIM_KAYNAKLARI[alan.kaynak];
        for (const satir of durum.secimler[alan.kaynak] || []) {
          girdi.append(new Option(satir.ad, satir[id]));
        }
      }
    } else if (alan.tur === 'uzunMetin') {
      girdi = document.createElement('textarea');
    } else {
      girdi = document.createElement('input');
      girdi.type = { eposta: 'email', sayi: 'number', tarih: 'date', onay: 'checkbox' }[alan.tur] || 'text';
      if (alan.tur === 'sayi') girdi.min = '1';
    }
    girdi.id = kimlik;
    girdi.name = alan.ad;

    const hataYazisi = document.createElement('span');
    hataYazisi.className = 'alan-hatasi';

    if (alan.tur === 'onay') {
      kutu.classList.add('onay');
      kutu.append(girdi, etiket, hataYazisi);
    } else {
      kutu.append(etiket, girdi, hataYazisi);
    }
    kapsayici.append(kutu);
  }
  // Staj formunda firma değişince sektör listesi o firmanın sektörlerine iner
  $('#alan-firma_id')?.addEventListener('change', sektorleriSinirla);
  formuDoldur(null);
}

// ---------------------------------------------------------------------
// Çoklu seçim bileşeni (ör. firmanın sektörleri)
// ---------------------------------------------------------------------
//   [ Seçin…          ▾ ] [Ekle]
//   (Finans ×) (Perakende ×)
// Açılır listede yalnızca henüz eklenmemiş seçenekler görünür.
function cokluSecimOlustur(alan, kimlik) {
  const { id } = SECIM_KAYNAKLARI[alan.kaynak];
  const secenekler = durum.secimler[alan.kaynak] || [];

  const kapsayici = document.createElement('div');
  kapsayici.className = 'coklu-secim';
  kapsayici.id = kimlik;
  kapsayici.secili = new Set();

  const satir = document.createElement('div');
  satir.className = 'coklu-ekle';
  const liste = document.createElement('select');
  liste.id = `${kimlik}-liste`;
  const ekle = document.createElement('button');
  ekle.type = 'button';
  ekle.className = 'ikincil kucuk';
  ekle.textContent = 'Ekle';
  satir.append(liste, ekle);

  const etiketler = document.createElement('ul');
  etiketler.className = 'secili-etiketler';
  etiketler.setAttribute('aria-live', 'polite');

  // Seçili kümeye göre etiketleri ve açılır listeyi yeniden çizer.
  kapsayici.ciz = () => {
    etiketler.replaceChildren();
    for (const secenek of secenekler) {
      if (!kapsayici.secili.has(secenek[id])) continue;
      const li = document.createElement('li');
      const cikar = document.createElement('button');
      cikar.type = 'button';
      cikar.className = 'etiket-cikar';
      cikar.textContent = '×';
      cikar.setAttribute('aria-label', `${secenek.ad} çıkar`);
      cikar.addEventListener('click', () => {
        kapsayici.secili.delete(secenek[id]);
        kapsayici.ciz();
      });
      li.append(secenek.ad, cikar);
      etiketler.append(li);
    }
    const kalan = secenekler.filter((secenek) => !kapsayici.secili.has(secenek[id]));
    liste.replaceChildren(new Option(kalan.length ? 'Sektör seçin…' : 'Tüm sektörler eklendi', ''));
    for (const secenek of kalan) liste.append(new Option(secenek.ad, secenek[id]));
    liste.disabled = ekle.disabled = kalan.length === 0;
  };

  const ekleTikla = () => {
    if (!liste.value) return liste.focus();
    kapsayici.secili.add(Number(liste.value));
    kapsayici.ciz();
    // "En az bir sektör seçin" uyarısı varsa, sektör eklenince kaldırılır
    const alanKutusu = kapsayici.closest('.alan');
    alanKutusu?.classList.remove('hatali');
    if (alanKutusu) alanKutusu.querySelector('.alan-hatasi').textContent = '';
    liste.focus();
  };
  ekle.addEventListener('click', ekleTikla);
  // Listede Enter'a basmak formu göndermek yerine seçimi ekler
  liste.addEventListener('keydown', (olay) => {
    if (olay.key === 'Enter') { olay.preventDefault(); ekleTikla(); }
  });

  kapsayici.append(satir, etiketler);
  kapsayici.ciz();
  return kapsayici;
}

// Staj formu: Sektör listesinde yalnızca seçilen firmanın sektörleri kalır.
// Firma tek sektörlüyse o sektör kendiliğinden seçilir. Asıl güvence
// veritabanındaki fk_staj_firma_sektor kısıtıdır; bu yalnızca kolaylık.
function sektorleriSinirla() {
  const sektorSecimi = $('#alan-sektor_id');
  const firmaSecimi = $('#alan-firma_id');
  if (!sektorSecimi || !firmaSecimi) return;
  const firma = (durum.secimler.firmalar || [])
    .find((f) => f.firma_id === Number(firmaSecimi.value));
  const izinli = new Set(firma?.sektorler ?? []);
  const onceki = sektorSecimi.value;
  sektorSecimi.replaceChildren(new Option(firma ? 'Seçin…' : 'Önce firma seçin', ''));
  for (const sektor of durum.secimler.sektorler || []) {
    if (izinli.has(sektor.sektor_id)) sektorSecimi.append(new Option(sektor.ad, sektor.sektor_id));
  }
  if (izinli.has(Number(onceki))) sektorSecimi.value = onceki;
  else if (izinli.size === 1) sektorSecimi.value = [...izinli][0];
}

// Formu bir kayıtla doldurur. kayit null ise formu boşaltır (ekleme modu).
function formuDoldur(kayit) {
  const kaynak = KAYNAKLAR[durum.kaynakAdi];
  durum.duzenlenenId = kayit ? kayit[kaynak.idAlani] : null;

  for (const alan of kaynak.alanlar) {
    const girdi = $(`#alan-${alan.ad}`);
    const deger = kayit ? kayit[alan.ad] : alan.varsayilan;
    if (alan.tur === 'onay') girdi.checked = Boolean(deger);
    else if (alan.tur === 'tarih') girdi.value = tarihMetni(deger);
    else if (alan.tur === 'coklu') {
      girdi.secili = new Set(deger ?? []);
      girdi.ciz();
    } else girdi.value = deger ?? '';
    // Firma seçildikten hemen sonra sektör listesini daralt, sonra değeri koy
    if (alan.ad === 'firma_id') sektorleriSinirla();
  }

  $('#form-basligi').textContent = kayit
    ? `${kaynak.tekil} düzenle: ${kayit.ad || kayit.baslik}`
    : `Yeni ${kaynak.tekil.toLocaleLowerCase('tr')} ekle`;
  $('#kaydet-butonu').textContent = kayit ? 'Değişiklikleri kaydet' : 'Ekle';
  $('#iptal-butonu').hidden = !kayit;
  alanHatalariniTemizle();

  // Düzenlenen satırı tabloda vurgula
  for (const satir of document.querySelectorAll('#kayit-tablosu tbody tr')) {
    satir.classList.toggle('duzenleniyor', Number(satir.dataset.id) === durum.duzenlenenId);
  }
}

// ---------------------------------------------------------------------
// 7. Form verisini okuma ve doğrulama
// ---------------------------------------------------------------------
// Form alanlarını API'nin beklediği türlere çevirir:
// boş metin/tarih → null, seçim ve sayı → Number, onay kutusu → true/false
function formVerisiniOku() {
  const kaynak = KAYNAKLAR[durum.kaynakAdi];
  const veri = {};
  for (const alan of kaynak.alanlar) {
    const girdi = $(`#alan-${alan.ad}`);
    if (alan.tur === 'onay') {
      veri[alan.ad] = girdi.checked;
    } else if (alan.tur === 'coklu') {
      // Eklenen seçeneklerin kimlikleri → [1, 4]. Hiç eklenmediyse null.
      veri[alan.ad] = girdi.secili.size ? [...girdi.secili] : null;
    } else if (alan.tur === 'secim' || alan.tur === 'sayi') {
      veri[alan.ad] = girdi.value === '' ? null : Number(girdi.value);
    } else {
      const metin = girdi.value.trim();
      veri[alan.ad] = metin === '' ? null : metin;
    }
  }
  return veri;
}

// Tarayıcıda yapılan ilk kontrol. Asıl güvence backend ve veritabanı
// kısıtlarıdır; bu kontrol yalnızca kullanıcıya hızlı geri bildirim verir.
function formuDogrula(veri) {
  const kaynak = KAYNAKLAR[durum.kaynakAdi];
  const hatalar = {};
  for (const alan of kaynak.alanlar) {
    if (alan.zorunlu && veri[alan.ad] === null) {
      hatalar[alan.ad] = alan.tur === 'coklu'
        ? 'En az bir sektör seçin.'
        : `${alan.etiket} zorunludur.`;
    }
  }
  if (veri.eposta && !/^[^\s@]+@[^\s@]+$/.test(veri.eposta)) {
    hatalar.eposta = 'Geçerli bir e-posta adresi girin (ör. ik@firma.com).';
  }
  if (kaynak.ekKontrol) Object.assign(hatalar, kaynak.ekKontrol(veri));
  return hatalar;
}

function alanHatalariniTemizle() {
  for (const kutu of document.querySelectorAll('.alan.hatali')) {
    kutu.classList.remove('hatali');
    kutu.querySelector('.alan-hatasi').textContent = '';
  }
}

// { ad: "Firma adı zorunludur." } gibi bir nesneyi ilgili alanların altına yazar.
// Formda karşılığı olmayan hatalar genel mesaj olarak gösterilir.
function alanHatalariniGoster(hatalar) {
  alanHatalariniTemizle();
  const genel = [];
  let ilkHataliGirdi = null;
  for (const [alanAdi, metin] of Object.entries(hatalar)) {
    const kutu = document.querySelector(`.alan[data-alan="${alanAdi}"]`);
    if (!kutu) { genel.push(metin); continue; }
    kutu.classList.add('hatali');
    kutu.querySelector('.alan-hatasi').textContent = metin;
    ilkHataliGirdi ??= kutu.querySelector('input, select, textarea');
  }
  ilkHataliGirdi?.focus();
  return genel;
}

// ---------------------------------------------------------------------
// 8. Kaydetme (ekleme veya güncelleme)
// ---------------------------------------------------------------------
async function formuGonder(olay) {
  olay.preventDefault();
  mesajGizle();
  const kaynak = KAYNAKLAR[durum.kaynakAdi];
  const veri = formVerisiniOku();

  const hatalar = formuDogrula(veri);
  if (Object.keys(hatalar).length) {
    alanHatalariniGoster(hatalar);
    mesajGoster('Formdaki hatalı alanları düzeltin.', 'hata');
    return;
  }

  const buton = $('#kaydet-butonu');
  buton.disabled = true;
  try {
    if (durum.duzenlenenId === null) {
      await api(`/api/${durum.kaynakAdi}`, { yontem: 'POST', govde: veri });
      mesajGoster(`${kaynak.tekil} eklendi.`);
    } else {
      await api(`/api/${durum.kaynakAdi}/${durum.duzenlenenId}`, { yontem: 'PATCH', govde: veri });
      mesajGoster(`${kaynak.tekil} güncellendi.`);
    }
    await sekmeyiYukle(); // listeyi ve seçimleri yenile, formu boşalt
  } catch (hata) {
    if (!(hata instanceof ApiHatasi)) throw hata;
    if (hata.veri.alanlar) {
      // Alan hataları: ilgili alanların altında göster
      const genel = alanHatalariniGoster(hata.veri.alanlar);
      mesajGoster([hataMesaji(hata), ...genel].join(' '), 'hata');
    } else {
      hataModali('Kaydedilemedi', hataMesaji(hata));
      if (hata.durumKodu === 404) await sekmeyiYukle();
    }
  } finally {
    buton.disabled = false;
  }
}

// ---------------------------------------------------------------------
// 9. Silme
// ---------------------------------------------------------------------
async function kaydiSil(kayit) {
  const kaynak = KAYNAKLAR[durum.kaynakAdi];
  const ad = kayit.ad || kayit.baslik;
  const onay = await onayModali(
    `${kaynak.tekil} silinsin mi?`,
    `"${ad}" kalıcı olarak silinecek. Bu işlem geri alınamaz.`,
    'Sil',
  );
  if (!onay) return;

  mesajGizle();
  try {
    await api(`/api/${durum.kaynakAdi}/${kayit[kaynak.idAlani]}`, { yontem: 'DELETE' });
    mesajGoster(`${kaynak.tekil} silindi.`);
    await sekmeyiYukle();
  } catch (hata) {
    if (!(hata instanceof ApiHatasi)) throw hata;
    // 409: bağlı kayıt var (ör. firmanın stajları). Kayıt silinmez.
    const ek = hata.durumKodu === 409 ? ' Önce bağlı kayıtları silin.' : '';
    hataModali(`${kaynak.tekil} silinemedi`, hataMesaji(hata) + ek);
    if (hata.durumKodu === 404) await sekmeyiYukle();
  }
}

// ---------------------------------------------------------------------
// 10. Tabloyu çizme
// ---------------------------------------------------------------------
function tabloyuCiz() {
  const kaynak = KAYNAKLAR[durum.kaynakAdi];

  const baslikSatiri = document.createElement('tr');
  for (const sutun of kaynak.sutunlar) {
    const th = document.createElement('th');
    th.textContent = sutun.etiket;
    baslikSatiri.append(th);
  }
  baslikSatiri.append(document.createElement('th'));
  $('#kayit-tablosu thead').replaceChildren(baslikSatiri);

  const govde = $('#kayit-tablosu tbody');
  govde.replaceChildren();
  for (const kayit of durum.kayitlar) {
    const satir = document.createElement('tr');
    satir.dataset.id = kayit[kaynak.idAlani];
    for (const sutun of kaynak.sutunlar) {
      const td = document.createElement('td');
      td.textContent = hucreMetni(sutun, kayit); // textContent: HTML enjeksiyonuna karşı güvenli
      satir.append(td);
    }
    const islemler = document.createElement('td');
    islemler.className = 'islemler';
    const duzenle = document.createElement('button');
    duzenle.className = 'ikincil kucuk';
    duzenle.textContent = 'Düzenle';
    duzenle.addEventListener('click', () => {
      mesajGizle();
      formuDoldur(kayit);
      $('#kayit-formu').scrollIntoView({ behavior: 'smooth' });
    });
    const sil = document.createElement('button');
    sil.className = 'sil kucuk';
    sil.textContent = 'Sil';
    sil.addEventListener('click', () => kaydiSil(kayit));
    islemler.append(duzenle, sil);
    satir.append(islemler);
    govde.append(satir);
  }

  $('#liste-basligi').textContent = `${kaynak.baslik} (${durum.kayitlar.length})`;
  $('#bos-liste').hidden = durum.kayitlar.length > 0;
}

// ---------------------------------------------------------------------
// 10b. Staj filtreleri (P2-11 · FR-09, AC-09.1–AC-09.6)
// ---------------------------------------------------------------------
// Filtre formundaki dolu alanlar → ?sektor_id=1&yetkinlik_id=13&duzey=3 ...
// Boş alanlar gönderilmez; backend boş filtreyi uygulamaz (NULL kalıbı).
function filtreParametreleri() {
  const parametreler = new URLSearchParams();
  for (const [ad, deger] of new FormData($('#staj-filtre-formu'))) {
    const metin = String(deger).trim();
    if (metin) parametreler.set(ad, metin);
  }
  // "Düzeyim" yalnızca bir yetkinlikle birlikte anlamlıdır (AC-09.5)
  if (!parametreler.has('yetkinlik_id')) parametreler.delete('duzey');
  if ($('#pasif-stajlari-goster').checked) parametreler.set('pasifleri_goster', 'true');
  return parametreler;
}

// Açılır listeleri API'den gelen seçeneklerle doldurur, seçili değeri korur.
// Kategori seçilmişse yetkinlik listesi o kategorinin yetkinlikleriyle sınırlanır.
function filtreListeleriniDoldur() {
  const kategori = Number($('#filtre-kategori').value) || null;
  const listeler = [
    ['#filtre-sektor', 'sektorler', 'sektor_id', 'Tüm sektörler'],
    ['#filtre-firma', 'firmalar', 'firma_id', 'Tüm firmalar'],
    ['#filtre-kategori', 'kategoriler', 'kategori_id', 'Tüm kategoriler'],
    ['#filtre-yetkinlik', 'yetkinlikler', 'yetkinlik_id', 'Tüm yetkinlikler',
      (y) => !kategori || y.kategori_id === kategori],
  ];
  for (const [secici, kaynak, id, tumu, uygun = () => true] of listeler) {
    const liste = $(secici);
    const onceki = liste.value;
    const satirlar = [...(durum.secimler[kaynak] || [])]
      .filter(uygun)
      .sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
    liste.replaceChildren(new Option(tumu, ''), ...satirlar.map((s) => new Option(s.ad, s[id])));
    liste.value = satirlar.some((s) => String(s[id]) === onceki) ? onceki : '';
  }
}

function duzeyFiltresiniAyarla() {
  const duzey = $('#filtre-duzey');
  duzey.disabled = !$('#filtre-yetkinlik').value;
  if (duzey.disabled) duzey.value = '';
}

// Filtre uygulandıysa sonucu tek cümleyle özetler (AC-09.4: sonuç yoksa mesaj).
function filtreOzetiniYaz() {
  const parametreler = filtreParametreleri();
  parametreler.delete('pasifleri_goster');
  const ozet = $('#filtre-ozeti');
  if (!parametreler.size) {
    ozet.textContent = '';
    return;
  }
  ozet.textContent = durum.kayitlar.length
    ? `Filtrelere uyan ${durum.kayitlar.length} staj listeleniyor.`
    : 'Bu filtrelere uyan staj bulunamadı. Filtreleri değiştirip tekrar deneyin.';
  ozet.classList.toggle('sonuc-yok', durum.kayitlar.length === 0);
}

// ---------------------------------------------------------------------
// 11. Sekme yükleme
// ---------------------------------------------------------------------
// Açık sekmenin ihtiyaç duyduğu seçim listelerini ve kayıtları API'den çeker,
// sonra formu ve tabloyu yeniden çizer.
let listeIstegi = 0;
async function sekmeyiYukle({ formuYenile = true } = {}) {
  const istek = ++listeIstegi;
  const kaynakAdi = durum.kaynakAdi;
  const kaynak = KAYNAKLAR[kaynakAdi];
  const parametreler = kaynakAdi === 'stajlar' ? filtreParametreleri() : new URLSearchParams();
  const adres = `/api/${kaynakAdi}${parametreler.size ? `?${parametreler}` : ''}`;
  const gerekenSecimler = new Set(
    [...kaynak.alanlar, ...kaynak.sutunlar].map((a) => a.kaynak).filter(Boolean),
  );
  if (kaynakAdi === 'stajlar') FILTRE_SECIMLERI.forEach((ad) => gerekenSecimler.add(ad));

  try {
    const [kayitlar, ...secimListeleri] = await Promise.all([
      api(adres),
      ...[...gerekenSecimler].map((ad) => api(SECIM_KAYNAKLARI[ad].adres)),
    ]);
    if (istek !== listeIstegi) return;
    durum.kayitlar = kayitlar;
    [...gerekenSecimler].forEach((ad, i) => { durum.secimler[ad] = secimListeleri[i]; });
  } catch (hata) {
    if (istek !== listeIstegi) return;
    if (!(hata instanceof ApiHatasi)) throw hata;
    durum.kayitlar = [];
    hataModali('Kayıtlar yüklenemedi', hataMesaji(hata));
  }

  if (formuYenile) formuCiz();
  tabloyuCiz();
  if (kaynakAdi === 'stajlar') {
    filtreListeleriniDoldur();
    duzeyFiltresiniAyarla();
    filtreOzetiniYaz();
  }
}

function sekmeyiAc() {
  const istenen = location.hash.slice(1);
  durum.kaynakAdi = KAYNAKLAR[istenen] ? istenen : 'firmalar';
  $('#staj-filtre-secimi').hidden = durum.kaynakAdi !== 'stajlar';
  for (const baglanti of document.querySelectorAll('#sekmeler a')) {
    baglanti.classList.toggle('aktif', baglanti.dataset.kaynak === durum.kaynakAdi);
  }
  document.title = `${KAYNAKLAR[durum.kaynakAdi].baslik} · Staj ve Sektör Yetkinlik Haritası`;
  mesajGizle();
  sekmeyiYukle();
}

// Backend ve veritabanı ayakta mı? Değilse sayfanın üstünde uyarı göster.
async function baglantiyiKontrolEt() {
  const uyari = $('#baglanti-uyarisi');
  try {
    await api('/api/saglik');
    uyari.hidden = true;
  } catch (hata) {
    uyari.textContent = hata.durumKodu === 503
      ? 'Veritabanına ulaşılamıyor. PostgreSQL çalışıyor mu?'
      : hata.message;
    uyari.hidden = false;
  }
}

// ---------------------------------------------------------------------
// 12. Başlangıç
// ---------------------------------------------------------------------
$('#kayit-formu').addEventListener('submit', formuGonder);
$('#iptal-butonu').addEventListener('click', () => { mesajGizle(); formuDoldur(null); });
$('#pasif-stajlari-goster').addEventListener('change', () => { sekmeyiYukle({ formuYenile: false }); });
$('#staj-filtre-formu').addEventListener('submit', (olay) => {
  olay.preventDefault();
  mesajGizle();
  sekmeyiYukle({ formuYenile: false });
});
$('#filtre-temizle').addEventListener('click', () => {
  $('#staj-filtre-formu').reset();
  duzeyFiltresiniAyarla();
  sekmeyiYukle({ formuYenile: false });
});
$('#filtre-yetkinlik').addEventListener('change', duzeyFiltresiniAyarla);
$('#filtre-kategori').addEventListener('change', () => { filtreListeleriniDoldur(); duzeyFiltresiniAyarla(); });
window.addEventListener('hashchange', sekmeyiAc);

baglantiyiKontrolEt();
sekmeyiAc();

// =====================================================================
// Yetkinlik karşılaştırması · P2-12 (Issue #13)
//
// Öğrenci numarası girilir ve karşılaştırma türü seçilir:
//   Staj ile   → GET /api/karsilastirma?ogrenci_no=...&staj_id=...
//   Sektör ile → GET /api/karsilastirma/sektor?ogrenci_no=...&sektor_id=...
// Sonuç bir özet kartı ve yetkinlik tablosu olarak gösterilir. Her satırın
// durumu "Karşılanan", "Düzeyi yetersiz" ya da "Eksik"tir (FR-08).
// =====================================================================

const $ = (secici) => document.querySelector(secici);

const form = $('#karsilastirma-formu');
const ogrenciNoKutusu = $('#ogrenci-no');
const stajSecimi = $('#staj');
const sektorSecimi = $('#sektor');
const gonderButonu = form.querySelector('.form-butonlari button');

// Durum metni → tabloda kullanılacak simge ve renk sınıfı.
// Renk tek başına yetmez (renk körlüğü), bu yüzden simge ve metin de var.
const DURUMLAR = {
  'Karşılanan':      { simge: '✓', sinif: 'durum-iyi' },
  'Düzeyi yetersiz': { simge: '!', sinif: 'durum-orta' },
  'Eksik':           { simge: '✗', sinif: 'durum-kotu' },
};

// Karşılaştırma türüne göre tablo sütunları. "deger" satırdan hücre metnini üretir.
const SUTUNLAR = {
  staj: [
    ['Yetkinlik', (y) => y.yetkinlik],
    ['Kategori', (y) => y.kategori],
    ['İstenen düzey', (y) => `${y.min_duzey} / 5${y.zorunlu_mu ? ' · zorunlu' : ''}`],
    ['Öğrencinin düzeyi', (y) => duzeyMetni(y.ogrenci_duzeyi)],
  ],
  sektor: [
    ['Yetkinlik', (y) => y.yetkinlik],
    // Sektörün beklentisi: o sektördeki ilanların istediği en düşük düzey
    ['Sektörde beklenen (en düşük)', (y) => `${y.en_dusuk_min} / 5`],
    ['İsteyen ilan', (y) => `${y.talep_eden_staj} ilan`],
    ['Öğrencinin düzeyi', (y) => duzeyMetni(y.ogrenci_duzeyi)],
  ],
};

// null → öğrencide bu yetkinlik hiç yok
const duzeyMetni = (duzey) => (duzey === null ? '—' : `${duzey} / 5`);
const seciliTur = () => form.querySelector('input[name="tur"]:checked').value;

// ---------------------------------------------------------------------
// Yardımcı: API isteği. Hata olursa sunucunun mesajını fırlatır.
// ---------------------------------------------------------------------
async function apiGetir(adres) {
  let yanit;
  try {
    yanit = await fetch(adres);
  } catch {
    throw new Error('Sunucuya ulaşılamıyor. Backend çalışıyor mu?');
  }
  const veri = await yanit.json().catch(() => ({}));
  if (!yanit.ok) {
    // 400: geçersiz giriş, 404: öğrenci, staj veya sektör yok
    const alanHatasi = veri.alanlar && Object.values(veri.alanlar)[0];
    throw new Error(veri.hata === 'Geçersiz veri' && alanHatasi ? alanHatasi : veri.hata || 'İşlem tamamlanamadı.');
  }
  return veri;
}

function hataGoster(metin) {
  $('#hata').textContent = metin;
  $('#hata').hidden = false;
}

// ---------------------------------------------------------------------
// 1. Sayfa açılınca staj ve sektör listelerini doldur
// ---------------------------------------------------------------------
// Staj kaydında yalnızca firma_id ve sektor_id var. Kullanıcıya adları
// göstermek için firmaları ve sektörleri de çekip eşleme kuruyoruz.
async function listeleriYukle() {
  try {
    const [stajlar, firmalar, sektorler] = await Promise.all([
      apiGetir('/api/stajlar'),
      apiGetir('/api/firmalar'),
      apiGetir('/api/sektorler'),
    ]);
    const firmaAdi = new Map(firmalar.map((f) => [f.firma_id, f.ad]));
    const sektorAdi = new Map(sektorler.map((s) => [s.sektor_id, s.ad]));

    stajSecimi.replaceChildren(new Option('Staj seçin…', ''));
    for (const staj of stajlar) {
      const metin = `${staj.baslik} · ${firmaAdi.get(staj.firma_id) ?? 'Firma #' + staj.firma_id}`
        + ` · ${sektorAdi.get(staj.sektor_id) ?? ''}`;
      stajSecimi.append(new Option(metin, staj.staj_id));
    }
    sektorSecimi.replaceChildren(new Option('Sektör seçin…', ''),
      ...sektorler.map((s) => new Option(s.ad, s.sektor_id)));
  } catch (hata) {
    stajSecimi.replaceChildren(new Option('Stajlar yüklenemedi', ''));
    sektorSecimi.replaceChildren(new Option('Sektörler yüklenemedi', ''));
    hataGoster(hata.message);
  }
}

// Staj / sektör seçimini türe göre göster, gizle ve zorunlu yap
function turuUygula() {
  const sektorMu = seciliTur() === 'sektor';
  $('#staj-alani').hidden = sektorMu;
  $('#sektor-alani').hidden = !sektorMu;
  stajSecimi.required = !sektorMu;
  sektorSecimi.required = sektorMu;
}

// ---------------------------------------------------------------------
// 2. Özet kartı: "Uyum: %33 · 3 beklenen yetkinlikten 1'i karşılanıyor"
// ---------------------------------------------------------------------
function ozetiCiz({ beklenen, karsilanan, oran, zorunluEksik, yetersiz, eksik }) {
  const kutu = $('#ozet');
  kutu.replaceChildren();

  const oranYazisi = document.createElement('p');
  oranYazisi.className = 'ozet-oran';
  oranYazisi.textContent = `Uyum: %${oran}`;

  const ayrinti = document.createElement('p');
  ayrinti.textContent = `${beklenen} beklenen yetkinlikten ${karsilanan} tanesi karşılanıyor`
    + (yetersiz !== undefined ? ` · ${yetersiz} düzeyi yetersiz · ${eksik} eksik.` : '.');

  kutu.append(oranYazisi, ayrinti);

  if (zorunluEksik) {
    const uyari = document.createElement('p');
    uyari.className = 'durum-kotu';
    uyari.textContent = '✗ Zorunlu yetkinliklerden en az biri eksik ya da düzeyi yetersiz.';
    kutu.append(uyari);
  }
}

// ---------------------------------------------------------------------
// 3. Tablo: her yetkinlik bir satır
// ---------------------------------------------------------------------
function tabloyuCiz(tur, yetkinlikler) {
  const sutunlar = SUTUNLAR[tur];
  const baslik = document.createElement('tr');
  for (const [ad] of [...sutunlar, ['Durum']]) {
    const th = document.createElement('th');
    th.textContent = ad;
    baslik.append(th);
  }
  $('#tablo-basliklari').replaceChildren(baslik);

  const satirlar = yetkinlikler.map((y) => {
    const satir = document.createElement('tr');
    for (const [, deger] of sutunlar) satir.insertCell().textContent = deger(y);
    const durum = DURUMLAR[y.durum] ?? { simge: '', sinif: '' };
    const durumHucresi = satir.insertCell();
    durumHucresi.className = durum.sinif;
    durumHucresi.textContent = `${durum.simge} ${y.durum}`;
    return satir;
  });
  $('#yetkinlik-satirlari').replaceChildren(...satirlar);
}

function bosMesajGoster(metin) {
  $('#ozet').replaceChildren();
  $('#bos-mesaj').textContent = metin;
  $('#bos-mesaj').hidden = false;
  $('#tablo-kutusu').hidden = true;
}

// ---------------------------------------------------------------------
// 4. Form gönderilince karşılaştırmayı getir
// ---------------------------------------------------------------------
async function karsilastir(olay) {
  olay?.preventDefault(); // sayfanın yeniden yüklenmesini engeller
  $('#hata').hidden = true;
  $('#sonuc').hidden = true;

  const tur = seciliTur();
  const ogrenciNo = ogrenciNoKutusu.value.trim();
  const secim = tur === 'staj' ? stajSecimi : sektorSecimi;

  // URLSearchParams adresteki ?a=1&b=2 kısmını güvenli biçimde oluşturur
  const parametreler = new URLSearchParams({ ogrenci_no: ogrenciNo });
  parametreler.set(tur === 'staj' ? 'staj_id' : 'sektor_id', secim.value);
  const adres = tur === 'staj' ? '/api/karsilastirma' : '/api/karsilastirma/sektor';

  gonderButonu.disabled = true;
  try {
    const veri = await apiGetir(`${adres}?${parametreler}`);
    const secimMetni = secim.selectedOptions[0].textContent;
    $('#sonuc-basligi').textContent = `${ogrenciNo} numaralı öğrenci · ${tur === 'staj' ? '' : 'Sektör: '}${secimMetni}`;

    if (tur === 'staj' && veri.mesaj) {
      // Staj için beklenen yetkinlik tanımlanmamış: tablo yerine mesaj
      bosMesajGoster(veri.mesaj);
    } else if (tur === 'sektor' && veri.yetkinlikler.length === 0) {
      bosMesajGoster('Bu sektörde yayında olan ve yetkinlik bekleyen staj ilanı yok.');
    } else {
      const say = (durum) => veri.yetkinlikler.filter((y) => y.durum === durum).length;
      const ozet = tur === 'staj'
        // Staj özeti API'den gelir. count() sonuçları metin ("3"), sayıya çeviriyoruz.
        ? { beklenen: Number(veri.ozet.beklenen), karsilanan: Number(veri.ozet.karsilanan),
            oran: Number(veri.ozet.uyum_orani), zorunluEksik: veri.ozet.zorunlu_eksik_var }
        // Sektör özeti satırlardan hesaplanır.
        : { beklenen: veri.yetkinlikler.length, karsilanan: say('Karşılanan'),
            oran: Math.round((100 * say('Karşılanan')) / veri.yetkinlikler.length),
            yetersiz: say('Düzeyi yetersiz'), eksik: say('Eksik') };
      ozetiCiz(ozet);
      tabloyuCiz(tur, veri.yetkinlikler);
      $('#bos-mesaj').hidden = true;
      $('#tablo-kutusu').hidden = false;
    }
    $('#sonuc').hidden = false;

    // Adres çubuğunu güncelle: sayfa yenilenince ya da bağlantı
    // paylaşılınca aynı karşılaştırma tekrar açılır.
    history.replaceState(null, '', `?${parametreler}`);
  } catch (hata) {
    hataGoster(hata.message);
  } finally {
    gonderButonu.disabled = false;
  }
}

form.addEventListener('submit', karsilastir);
for (const radyo of form.querySelectorAll('input[name="tur"]')) {
  radyo.addEventListener('change', () => {
    turuUygula();
    $('#sonuc').hidden = true;
    $('#hata').hidden = true;
  });
}

// ---------------------------------------------------------------------
// Başlangıç: listeleri yükle. Adreste ?ogrenci_no=...&staj_id=... ya da
// &sektor_id=... varsa formu doldurup karşılaştırmayı hemen göster.
// ---------------------------------------------------------------------
(async () => {
  await listeleriYukle();
  const adres = new URLSearchParams(location.search);
  const sektorMu = adres.has('sektor_id');
  form.querySelector(`input[name="tur"][value="${sektorMu ? 'sektor' : 'staj'}"]`).checked = true;
  turuUygula();
  if (adres.get('ogrenci_no') && (adres.get('staj_id') || adres.get('sektor_id'))) {
    ogrenciNoKutusu.value = adres.get('ogrenci_no');
    (sektorMu ? sektorSecimi : stajSecimi).value = adres.get(sektorMu ? 'sektor_id' : 'staj_id');
    if ((sektorMu ? sektorSecimi : stajSecimi).value) karsilastir();
  }
})();

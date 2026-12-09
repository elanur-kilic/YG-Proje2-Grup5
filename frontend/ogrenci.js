// =====================================================================
// Öğrenci profili · FR-01, FR-02, FR-13
//
//   GET    /api/ogrenciler/:no                         → profil, yetkinlikler, kategori özeti
//   POST   /api/ogrenciler/:no/yetkinlikler            → yetkinlik ekle   { yetkinlik_id, duzey }
//   PATCH  /api/ogrenciler/:no/yetkinlikler/:yetkinlik → düzeyi güncelle  { duzey }
//   DELETE /api/ogrenciler/:no/yetkinlikler/:yetkinlik → yetkinliği çıkar
//
// Sayfa ?no=900001 ile açılırsa o öğrencinin profili doğrudan yüklenir
// (Öğrenciler sekmesindeki "Profil" bağlantısı böyle açar).
// =====================================================================
const $ = (secici) => document.querySelector(secici);
const form = $('#ogrenci-ara');
const ogrenciNo = $('#ogrenci-no');
const gonder = form.querySelector('button');
const profil = $('#profil');
const hataKutusu = $('#profil-hatasi');

let acikNo = null;      // ekrandaki öğrencinin numarası
let yetkinlikler = [];  // sözlükteki tüm yetkinlikler (ekleme listesi için)

async function api(adres, { yontem = 'GET', govde } = {}) {
  let yanit;
  try {
    yanit = await fetch(adres, {
      method: yontem,
      headers: govde ? { 'Content-Type': 'application/json' } : {},
      body: govde ? JSON.stringify(govde) : undefined,
    });
  } catch {
    throw new Error('Sunucuya ulaşılamadı.');
  }
  if (yanit.status === 204) return null;
  const veri = await yanit.json().catch(() => ({}));
  // Alan hatası varsa (ör. düzey 1–5 dışında) onu, yoksa genel mesajı göster
  if (!yanit.ok) throw new Error(Object.values(veri.alanlar ?? {})[0] ?? veri.hata ?? 'İşlem tamamlanamadı.');
  return veri;
}

function profilMesaji(metin, tur = 'basari') {
  const kutu = $('#profil-mesaji');
  kutu.textContent = metin;
  kutu.className = `mesaj ${tur}`;
  kutu.hidden = false;
}

const tarih = (deger) => (deger ? new Date(deger).toLocaleDateString('tr-TR') : '—');

function profiliCiz(veri) {
  $('#ogrenci-adi').textContent = `${veri.ad} ${veri.soyad}`;
  $('#ogrenci-detay').textContent = `${veri.ogrenci_no} · ${veri.bolum} · ${veri.sinif}. sınıf`;

  $('#yetkinlik-satirlari').replaceChildren(...veri.yetkinlikler.map((y) => {
    const satir = document.createElement('tr');
    satir.insertCell().textContent = y.ad;
    satir.insertCell().textContent = y.kategori;
    const duzey = document.createElement('select');
    for (let d = 1; d <= 5; d += 1) duzey.append(new Option(`${d} / 5`, d));
    duzey.value = y.duzey;
    duzey.setAttribute('aria-label', `${y.ad} düzeyi`);
    duzey.addEventListener('change', () => islem('PATCH', y.yetkinlik_id, { duzey: Number(duzey.value) },
      `${y.ad} düzeyi ${duzey.value} olarak güncellendi.`));
    satir.insertCell().append(duzey);
    satir.insertCell().textContent = tarih(y.guncelleme_tarihi);
    const cikar = document.createElement('button');
    cikar.type = 'button';
    cikar.className = 'sil kucuk';
    cikar.textContent = 'Çıkar';
    cikar.addEventListener('click', () => islem('DELETE', y.yetkinlik_id, undefined, `${y.ad} profilden çıkarıldı.`));
    satir.insertCell().append(cikar);
    return satir;
  }));
  const bos = veri.yetkinlikler.length === 0;
  $('#bos-yetkinlik').hidden = !bos;
  $('#yetkinlik-listesi').hidden = bos;

  // Ekleme listesi: öğrencide henüz olmayan yetkinlikler
  const ekli = new Set(veri.yetkinlikler.map((y) => y.yetkinlik_id));
  $('#yeni-yetkinlik').replaceChildren(new Option('Yetkinlik seçin…', ''),
    ...yetkinlikler.filter((y) => !ekli.has(y.yetkinlik_id)).map((y) => new Option(y.ad, y.yetkinlik_id)));

  $('#ozet-satirlari').replaceChildren(...veri.ozet.map((k) => {
    const satir = document.createElement('tr');
    satir.insertCell().textContent = k.kategori;
    satir.insertCell().textContent = k.yetkinlik_sayisi;
    satir.insertCell().textContent = Number(k.ortalama_duzey).toLocaleString('tr-TR', { minimumFractionDigits: 2 });
    return satir;
  }));
  $('#ozet-listesi').hidden = veri.ozet.length === 0;
  $('#bos-ozet').hidden = veri.ozet.length > 0;
  profil.hidden = false;
}

async function profiliYukle(no) {
  const veri = await api(`/api/ogrenciler/${encodeURIComponent(no)}`);
  acikNo = veri.ogrenci_no;
  profiliCiz(veri);
}

// Bir yetkinlik işlemi yapar, sonra profili yeniden okur.
async function islem(yontem, yetkinlikId, govde, basariMesaji) {
  const adres = `/api/ogrenciler/${encodeURIComponent(acikNo)}/yetkinlikler${yetkinlikId ? `/${yetkinlikId}` : ''}`;
  try {
    await api(adres, { yontem, govde });
    await profiliYukle(acikNo);
    profilMesaji(basariMesaji);
  } catch (hata) {
    profilMesaji(hata.message, 'hata');
    await profiliYukle(acikNo).catch(() => {});
  }
}

form.addEventListener('submit', async (olay) => {
  olay.preventDefault();
  if (gonder.disabled) return;
  gonder.disabled = true;
  profil.hidden = true;
  hataKutusu.hidden = true;
  $('#profil-mesaji').hidden = true;
  try {
    if (!yetkinlikler.length) {
      yetkinlikler = (await api('/api/yetkinlikler')).sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
    }
    await profiliYukle(ogrenciNo.value.trim());
    history.replaceState(null, '', `?no=${encodeURIComponent(acikNo)}`);
  } catch (hata) {
    hataKutusu.textContent = hata.message === 'Öğrenci bulunamadı.' || hata.message === 'Sunucuya ulaşılamadı.'
      ? hata.message : 'Profil getirilemedi.';
    hataKutusu.hidden = false;
  } finally {
    gonder.disabled = false;
  }
});

$('#yetkinlik-ekle').addEventListener('submit', (olay) => {
  olay.preventDefault();
  const secim = $('#yeni-yetkinlik');
  if (!secim.value) return profilMesaji('Eklemek için bir yetkinlik seçin.', 'hata');
  islem('POST', null, { yetkinlik_id: Number(secim.value), duzey: Number($('#yeni-duzey').value) },
    `${secim.selectedOptions[0].textContent} eklendi.`);
});

// ?no=900001 ile açıldıysa profili hemen getir
const adrestekiNo = new URLSearchParams(location.search).get('no');
if (adrestekiNo) {
  ogrenciNo.value = adrestekiNo;
  form.requestSubmit();
}

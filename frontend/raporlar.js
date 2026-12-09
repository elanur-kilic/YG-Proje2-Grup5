// =====================================================================
// Raporlar · P2-12 (Issue #13) · FR-11, FR-12
//
//   GET /api/raporlar/en-cok-talep[?sektor_id=]   → talep sırasına göre yetkinlikler
//   GET /api/raporlar/sektor-boslugu?sektor_id=   → yetkinlik başına eksik öğrenci
//   GET /api/raporlar/sektor-boslugu/eksik-ogrenciler?sektor_id=&yetkinlik_id=
//                                                  → seçilen satırda eksik öğrenciler (AC-12.3)
//
// Sayılar sunucuda SQL ile hesaplanır (database/sorgular.sql: S-06, S-07);
// bu sayfa yalnızca sonucu tablo ve çubuk olarak gösterir.
// =====================================================================

const $ = (secici) => document.querySelector(secici);

async function apiGetir(adres) {
  let yanit;
  try {
    yanit = await fetch(adres);
  } catch {
    throw new Error('Sunucuya ulaşılamıyor. Backend çalışıyor mu?');
  }
  const veri = await yanit.json().catch(() => ({}));
  if (!yanit.ok) throw new Error(veri.hata || 'Rapor alınamadı.');
  return veri;
}

function hataGoster(metin) {
  $('#hata').textContent = metin;
  $('#hata').hidden = false;
}

// Metin + yatay çubuk içeren hücre. oran: 0–100
function cubukluHucre(satir, metin, oran, sinif = '') {
  const hucre = satir.insertCell();
  const kutu = document.createElement('div');
  kutu.className = 'cubuk-hucre';
  const cubuk = document.createElement('span');
  cubuk.className = `cubuk ${sinif}`;
  cubuk.style.width = `${Math.max(0, Math.min(100, oran))}%`;
  const yazi = document.createElement('span');
  yazi.textContent = metin;
  kutu.append(cubuk, yazi);
  hucre.append(kutu);
}

// ---------------------------------------------------------------------
// Rapor 1 · En çok talep edilen yetkinlikler (FR-11)
// ---------------------------------------------------------------------
async function talepRaporu() {
  const sektor = $('#talep-sektor').value;
  const adres = `/api/raporlar/en-cok-talep${sektor ? `?${new URLSearchParams({ sektor_id: sektor })}` : ''}`;
  try {
    const satirlar = await apiGetir(adres);
    // count() ve avg() sonuçları metin olarak gelir, sayıya çeviriyoruz
    const enYuksek = Math.max(1, ...satirlar.map((r) => Number(r.talep_eden_staj)));
    $('#talep-satirlari').replaceChildren(...satirlar.map((r, i) => {
      const satir = document.createElement('tr');
      satir.insertCell().textContent = i + 1;
      satir.insertCell().textContent = r.yetkinlik;
      satir.insertCell().textContent = r.kategori;
      cubukluHucre(satir, `${r.talep_eden_staj} ilan`, (100 * Number(r.talep_eden_staj)) / enYuksek);
      satir.insertCell().textContent = Number(r.ortalama_min_duzey).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
      satir.insertCell().textContent = `${r.sahip_ogrenci} öğrenci`;
      return satir;
    }));
    $('#talep-bos').hidden = satirlar.length > 0;
    const sektorAdi = $('#talep-sektor').selectedOptions[0].textContent;
    $('#talep-ozet').textContent = satirlar.length
      ? `${sektor ? `${sektorAdi} sektöründe` : 'Tüm sektörlerde'} en çok istenen yetkinlik: ${satirlar[0].yetkinlik} (${satirlar[0].talep_eden_staj} ilan).`
      : '';
  } catch (hata) {
    hataGoster(hata.message);
  }
}

// ---------------------------------------------------------------------
// Rapor 2 · Sektöre göre yetkinlik boşluğu (FR-12)
// ---------------------------------------------------------------------
async function boslukRaporu() {
  const sektor = $('#bosluk-sektor').value;
  if (!sektor) return;
  try {
    const satirlar = await apiGetir(`/api/raporlar/sektor-boslugu?${new URLSearchParams({ sektor_id: sektor })}`);
    $('#eksik-bolumu').hidden = true;
    $('#bosluk-satirlari').replaceChildren(...satirlar.map((r) => {
      const satir = document.createElement('tr');
      const oran = Number(r.eksik_orani);
      // Satır seçilince o yetkinlikte eksik öğrenciler listelenir (AC-12.3)
      satir.className = 'secilebilir';
      satir.tabIndex = 0;
      satir.title = 'Eksik öğrencileri göster';
      const ac = () => eksikOgrenciler(satir, r);
      satir.addEventListener('click', ac);
      satir.addEventListener('keydown', (olay) => { if (olay.key === 'Enter') ac(); });
      satir.insertCell().textContent = r.yetkinlik;
      satir.insertCell().textContent = `${r.en_dusuk_min} / 5`;
      satir.insertCell().textContent = `${r.eksik_ogrenci} / ${r.toplam_ogrenci}`;
      // Eksik oranı yüksekse kırmızı, ortaysa turuncu, düşükse yeşil çubuk
      const sinif = oran >= 75 ? 'cubuk-kotu' : oran >= 50 ? 'cubuk-orta' : 'cubuk-iyi';
      cubukluHucre(satir, `%${oran.toLocaleString('tr-TR')}`, oran, sinif);
      return satir;
    }));
    $('#bosluk-bos').hidden = satirlar.length > 0;
    const sektorAdi = $('#bosluk-sektor').selectedOptions[0].textContent;
    $('#bosluk-ozet').textContent = satirlar.length
      ? `${sektorAdi} sektöründe en büyük açık: ${satirlar[0].yetkinlik} · beklentiyi karşılamayan öğrenci oranı %${Number(satirlar[0].eksik_orani).toLocaleString('tr-TR')}.`
      : '';
  } catch (hata) {
    hataGoster(hata.message);
  }
}

// Seçilen rapor satırının eksik öğrenci listesi (AC-12.3)
let yetkinlikKimlikleri = null;
async function eksikOgrenciler(satir, rapor) {
  try {
    yetkinlikKimlikleri ??= new Map((await apiGetir('/api/yetkinlikler')).map((y) => [y.ad, y.yetkinlik_id]));
    const parametreler = new URLSearchParams({
      sektor_id: $('#bosluk-sektor').value, yetkinlik_id: yetkinlikKimlikleri.get(rapor.yetkinlik),
    });
    const ogrenciler = await apiGetir(`/api/raporlar/sektor-boslugu/eksik-ogrenciler?${parametreler}`);
    for (const tr of document.querySelectorAll('#bosluk-satirlari tr')) tr.classList.toggle('secili', tr === satir);
    $('#eksik-basligi').textContent = `${rapor.yetkinlik} · eksik öğrenciler`;
    $('#eksik-ozet').textContent = `Beklenen en düşük düzey ${rapor.en_dusuk_min}. Bu düzeyin altında olan ya da yetkinliği hiç olmayan ${ogrenciler.length} öğrenci.`;
    $('#eksik-satirlari').replaceChildren(...ogrenciler.map((o) => {
      const tr = document.createElement('tr');
      const no = tr.insertCell();
      const baglanti = document.createElement('a');
      baglanti.href = `/ogrenci.html?no=${encodeURIComponent(o.ogrenci_no)}`;
      baglanti.textContent = o.ogrenci_no;
      no.append(baglanti);
      tr.insertCell().textContent = o.ad_soyad;
      tr.insertCell().textContent = o.bolum;
      tr.insertCell().textContent = o.sinif;
      tr.insertCell().textContent = o.ogrenci_duzeyi === null ? 'Yok' : `${o.ogrenci_duzeyi} / 5`;
      return tr;
    }));
    $('#eksik-bolumu').hidden = false;
    $('#eksik-bolumu').scrollIntoView({ behavior: 'smooth' });
  } catch (hata) {
    hataGoster(hata.message);
  }
}

// ---------------------------------------------------------------------
// Başlangıç: sektör listelerini doldur, iki raporu da yükle
// ---------------------------------------------------------------------
(async () => {
  try {
    const sektorler = await apiGetir('/api/sektorler');
    const secenekler = () => sektorler.map((s) => new Option(s.ad, s.sektor_id));
    $('#talep-sektor').append(...secenekler());
    $('#bosluk-sektor').append(...secenekler());
    // Boşluk raporu bir sektör ister; ilk açılışta Finans (yoksa ilk sektör)
    const finans = sektorler.find((s) => s.ad === 'Finans') ?? sektorler[0];
    if (finans) $('#bosluk-sektor').value = finans.sektor_id;
  } catch (hata) {
    hataGoster(hata.message);
    return;
  }
  $('#talep-sektor').addEventListener('change', talepRaporu);
  $('#bosluk-sektor').addEventListener('change', boslukRaporu);
  talepRaporu();
  boslukRaporu();
})();

const form = document.querySelector('#ogrenci-ara');
const ogrenciNo = document.querySelector('#ogrenci-no');
const gonder = form.querySelector('button');
const profil = document.querySelector('#profil');
const hataKutusu = document.querySelector('#profil-hatasi');
const satirlar = document.querySelector('#yetkinlik-satirlari');
const bosYetkinlik = document.querySelector('#bos-yetkinlik');
const yetkinlikListesi = document.querySelector('#yetkinlik-listesi');

form.addEventListener('submit', async (olay) => {
  olay.preventDefault();
  if (gonder.disabled) return;
  gonder.disabled = true;
  profil.hidden = true;
  hataKutusu.hidden = true;
  try {
    const yanit = await fetch(`/api/ogrenciler/${encodeURIComponent(ogrenciNo.value.trim())}`);
    const veri = await yanit.json();
    if (!yanit.ok) throw new Error(veri.hata || 'Profil getirilemedi.');

    document.querySelector('#ogrenci-adi').textContent = `${veri.ad} ${veri.soyad}`;
    document.querySelector('#ogrenci-detay').textContent = `${veri.ogrenci_no} · ${veri.bolum} · ${veri.sinif}. sınıf`;
    satirlar.replaceChildren(...veri.yetkinlikler.map(({ ad, duzey }) => {
      const satir = document.createElement('tr');
      satir.insertCell().textContent = ad;
      satir.insertCell().textContent = `${duzey} / 5`;
      return satir;
    }));
    bosYetkinlik.hidden = veri.yetkinlikler.length !== 0;
    yetkinlikListesi.hidden = veri.yetkinlikler.length === 0;
    profil.hidden = false;
  } catch (hata) {
    hataKutusu.textContent = hata instanceof TypeError ? 'Sunucuya ulaşılamadı.' : 'Profil getirilemedi.';
    if (hata instanceof Error && hata.message === 'Öğrenci bulunamadı.') hataKutusu.textContent = hata.message;
    hataKutusu.hidden = false;
  } finally {
    gonder.disabled = false;
  }
});

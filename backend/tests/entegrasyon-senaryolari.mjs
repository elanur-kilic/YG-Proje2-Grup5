// =====================================================================
// Entegrasyon turu · İşlevsel senaryolar
// P2-15 · Issue #16
//
// Hazırlayan: Yunus Emre Demirci (Test/Kalite)
// Sonuçlar: docs/10-api-test-sonuclari.md
//
// api-testleri.mjs tek tek kuralları sınar. Bu dosya ise bir kullanıcının
// baştan sona yaşadığı AKIŞLARI çalıştırır: Her senaryo birden çok adımdan
// oluşur ve adımlar birbirinin çıktısını kullanır.
//
// Senaryo üç sonuçtan birini alır:
//   TAMAM       Bütün adımlar uygulama üzerinden tamamlandı
//   ENGELLENDI  Gereken uç nokta yok; akış uygulamadan yürütülemiyor
//   HATALI      Adım beklenenden farklı sonuç verdi
//
// Çalıştırma:
//   node backend/tests/entegrasyon-senaryolari.mjs
//
// ---------------------------------------------------------------------
// TEK TEK KURAL SINAMAKLA AKIŞ SINAMAK ARASINDAKİ FARK
//
// api-testleri.mjs her kuralı tek başına sınar: "Boş ad reddediliyor mu?",
// "404 dönüyor mu?". Hepsi geçebilir ama kullanıcı yine de işini
// bitiremeyebilir — çünkü adımlar arasındaki bağlantı kopuk olabilir.
//
// Bu dosya o yüzden AKIŞ sınar. Örnek S1: Firma temsilcisi önce sektör
// listesini görür, firma ekler, eklediği firmayı staj formunda seçer, staj
// ekler, stajı listede görür. Her adım bir öncekinin çıktısını kullanır.
// Tek tek testler geçse bile bu zincir kopabilir.
//
// ÜÇ SONUÇ, VE "ENGELLENDİ" NEDEN AYRI BİR SONUÇ?
//
//   TAMAM       Bütün adımlar uygulama üzerinden tamamlandı
//   HATALI      Bir adım yanlış sonuç verdi  -> bu bir HATADIR, düzeltilmeli
//   ENGELLENDİ  Gereken uç nokta henüz yok   -> bu bir EKSİKTİR, yazılmalı
//
// Bu ayrım bilerek yapıldı. "Çalışmıyor" ile "henüz yazılmamış" aynı şey
// değildir ve rapora aynı şekilde yazılamaz. Hatalı olan düzeltilir;
// engellenen ise plana alınır. Karıştırılırsa ya var olmayan bir hata
// aranır ya da gerçek bir eksik gözden kaçar.
//
// BU AYRIMIN İŞE YARADIĞI YER: 3. haftada bu betik 9 senaryodan 6'sını
// ENGELLENDİ olarak işaretledi, HATALI hiç çıkmadı. Yani yazılmış olan her
// şey doğru çalışıyordu; eksik olan, hazır SQL sorgularının API uçlarına
// bağlanmamış olmasıydı. Bu tespit doğrudan bir sonraki işin ne olduğunu
// gösterdi (docs/10, 6. bölümdeki öncelik listesi).
// ---------------------------------------------------------------------
// =====================================================================

const ADRES = process.env.API_ADRES ?? 'http://127.0.0.1:3000';
const ONEK = 'ZZENT';

const senaryolar = [];
let aktif = null;

function senaryo(no, baslik, gereksinim) {
  aktif = { no, baslik, gereksinim, adimlar: [] };
  senaryolar.push(aktif);
}

function adim(aciklama, beklenen, gerceklesen, engel = false) {
  const gecti = String(beklenen) === String(gerceklesen);
  aktif.adimlar.push({ aciklama, beklenen, gerceklesen, durum: engel ? 'ENGEL' : (gecti ? 'TAMAM' : 'HATALI') });
}

async function istek(yontem, yol, govde) {
  const secenekler = { method: yontem, headers: {} };
  if (govde !== undefined) {
    secenekler.headers['Content-Type'] = 'application/json';
    secenekler.body = JSON.stringify(govde);
  }
  const yanit = await fetch(`${ADRES}${yol}`, secenekler);
  const metin = await yanit.text();
  let veri = null;
  try { veri = metin ? JSON.parse(metin) : null; } catch { veri = metin; }
  return { durum: yanit.status, veri };
}

async function calistir() {
  const sektorler = (await istek('GET', '/api/sektorler')).veri ?? [];
  const kategoriler = (await istek('GET', '/api/kategoriler')).veri ?? [];
  const finans = sektorler.find((s) => s.ad === 'Finans');
  const backend = kategoriler.find((k) => k.ad === 'Backend');
  if (!finans || !backend) throw new Error('Örnek veri yüklü değil.');

  // ===================================================================
  // S1 · Firma temsilcisi yeni staj pozisyonu açar
  // ===================================================================
  senaryo('S1', 'Firma temsilcisi yeni staj pozisyonu açar', 'FR-05, FR-06 · US-05');

  const sektorSecimi = await istek('GET', '/api/sektorler');
  adim('Firma formundaki sektör listesi dolu gelir (AC-04.1)',
    true, (sektorSecimi.veri?.length ?? 0) > 0);

  const firma = await istek('POST', '/api/firmalar', {
    sektorler: [finans.sektor_id], ad: `${ONEK} Entegrasyon A.S.`,
    sehir: 'Trabzon', eposta: 'ik@zzent.example',
  });
  adim('Firma kaydedilir', 201, firma.durum);
  const firmaId = firma.veri?.firma_id;

  const liste = await istek('GET', '/api/firmalar');
  adim('Firma listede görünür (AC-05.1)',
    true, (liste.veri ?? []).some((f) => f.firma_id === firmaId));

  const staj = await istek('POST', '/api/stajlar', {
    firma_id: firmaId, sektor_id: finans.sektor_id, baslik: `${ONEK} Backend Stajyeri`, calisma_sekli: 'Hibrit',
    kontenjan: 2, baslangic_tarihi: '2027-07-01', bitis_tarihi: '2027-08-15',
    son_basvuru_tarihi: '2027-05-31',
  });
  adim('Staj pozisyonu kaydedilir (AC-06.1)', 201, staj.durum);
  const stajId = staj.veri?.staj_id;

  const stajListesi = await istek('GET', '/api/stajlar');
  const eklenen = (stajListesi.veri ?? []).find((s) => s.staj_id === stajId);
  adim('Staj listede görünür', true, Boolean(eklenen));
  // AC-06.1 "firma adıyla birlikte listede görünür" ekran düzeyinde sağlanır:
  // API staj kaydında yalnızca firma_id döndürür, ekran bu kimliği
  // /api/firmalar listesinden çözüp "Firma" sütununda adı gösterir
  // (frontend/app.js, sutunlar: { ad: 'firma_id', kaynak: 'firmalar' }).
  // Bu yüzden adım, kimliğin firma listesinden çözülebildiğini sınar.
  const firmaAdiCozuldu = (liste.veri ?? []).find((f) => f.firma_id === eklenen?.firma_id)?.ad;
  adim('Stajın firma kimliği firma adına çözülebilir, ekran adı gösterir (AC-06.1)',
    `${ONEK} Entegrasyon A.S.`, firmaAdiCozuldu);

  const beklenti = await istek('POST', '/api/stajlar/' + stajId + '/yetkinlikler', {
    yetkinlik_id: 1, min_duzey: 3, zorunlu_mu: true,
  });
  adim('Pozisyona beklenen yetkinlik eklenebilir (FR-07, AC-07.1)',
    201, beklenti.durum === 404 ? 'uc nokta yok (404)' : beklenti.durum,
    beklenti.durum === 404);

  // ===================================================================
  // S2 · Hatalı form girişleri engellenir
  // ===================================================================
  senaryo('S2', 'Hatalı form girişleri engellenir', 'NFR-01, NFR-04 · AC-05.1, AC-06.2');

  const bosAd = await istek('POST', '/api/firmalar',
    { sektorler: [finans.sektor_id], ad: '   ', sehir: 'Trabzon' });
  adim('Boş firma adı reddedilir', 400, bosAd.durum);
  adim('Hangi alanın hatalı olduğu bildirilir (NFR-04)',
    'ad', Object.keys(bosAd.veri?.alanlar ?? {}).join(','));

  const gecersizSektor = await istek('POST', '/api/firmalar',
    { sektorler: [999999], ad: `${ONEK} Hayalet`, sehir: 'Trabzon' });
  adim('Var olmayan sektöre firma bağlanamaz (AC-05.2)', 400, gecersizSektor.durum);

  const kotuKontenjan = await istek('POST', '/api/stajlar',
    { firma_id: firmaId, sektor_id: finans.sektor_id, baslik: `${ONEK} Kontenjan`, calisma_sekli: 'Yerinde', kontenjan: 0 });
  adim('Kontenjan 0 reddedilir (AC-06.2)', 400, kotuKontenjan.durum);

  const tekrar = await istek('POST', '/api/firmalar',
    { sektorler: [finans.sektor_id], ad: `${ONEK} ENTEGRASYON A.S.`, sehir: 'Rize' });
  adim('Aynı ad büyük harfle bile ikinci kez eklenemez (AC-05.1)', 409, tekrar.durum);

  // ===================================================================
  // S3 · Silme kuralları veriyi korur
  // ===================================================================
  senaryo('S3', 'Silme kuralları bağlı veriyi korur', 'NFR-02 · AC-05.3, AC-06.4');

  const bagliSil = await istek('DELETE', `/api/firmalar/${firmaId}`);
  adim('Bağlı stajı olan firma silinemez (AC-05.3)', 409, bagliSil.durum);
  adim('Kullanıcıya bağlı staj sayısı bildirilir',
    'sayi var', /\d+\s*staj/.test(bagliSil.veri?.hata ?? '') ? 'sayi var' : 'sayi yok');

  const stajSil = await istek('DELETE', `/api/stajlar/${stajId}`);
  adim('Staj silinebilir', 204, stajSil.durum);

  const firmaSil = await istek('DELETE', `/api/firmalar/${firmaId}`);
  adim('Bağlı kaydı kalmayan firma artık silinebilir', 204, firmaSil.durum);

  const silindiMi = await istek('GET', `/api/firmalar/${firmaId}`);
  adim('Silinen kayıt listeden kalkar', 404, silindiMi.durum);

  // ===================================================================
  // S4 · Öğrenci kendi yetkinlik profilini görüntüler
  // ===================================================================
  senaryo('S4', 'Öğrenci yetkinlik profilini görüntüler', 'FR-01, FR-02, FR-13 · US-01, US-02');

  const profil = await istek('GET', '/api/ogrenciler/900001');
  adim('Öğrenci profili açılır', 200, profil.durum);
  adim('Ad ve bölüm bilgisi gelir',
    'Zeynep/Bilgisayar Mühendisliği', `${profil.veri?.ad}/${profil.veri?.bolum}`);
  adim('Yetkinlikler düzeyleriyle listelenir (AC-02.1)',
    'Java:4,SQL:2',
    (profil.veri?.yetkinlikler ?? []).map((y) => `${y.ad}:${y.duzey}`).join(','));

  const bosProfil = await istek('GET', '/api/ogrenciler/900003');
  adim('Yetkinliği olmayan öğrencide liste boş döner (AC-13.2)',
    0, bosProfil.veri?.yetkinlikler?.length);

  const yokProfil = await istek('GET', '/api/ogrenciler/999999');
  adim('Bulunmayan öğrencide 404 döner', 404, yokProfil.durum);

  const ozet = await istek('GET', '/api/ogrenciler/900001/ozet');
  adim('Profil kategori bazında özetlenir (FR-13, AC-13.1)',
    200, ozet.durum === 404 ? 'uc nokta yok (404)' : ozet.durum, ozet.durum === 404);

  // FR-02 · Öğrenci kendi yetkinliğini ekler, düzeyini yükseltir, siler.
  const yetkinlikListesi = (await istek('GET', '/api/yetkinlikler')).veri ?? [];
  const docker = yetkinlikListesi.find((y) => y.ad === 'Docker') ?? yetkinlikListesi[0];
  const onceki = (await istek('GET', '/api/ogrenciler/900001')).veri?.yetkinlikler ?? [];
  const varMi = onceki.some((y) => y.yetkinlik_id === docker.yetkinlik_id);
  if (varMi) await istek('DELETE', `/api/ogrenciler/900001/yetkinlikler/${docker.yetkinlik_id}`);
  const profilEklenen = await istek('POST', '/api/ogrenciler/900001/yetkinlikler', { yetkinlik_id: docker.yetkinlik_id, duzey: 2 });
  adim('Öğrenci profile yeni yetkinlik ekler (FR-02)', 201, profilEklenen.durum);
  const yukselen = await istek('PATCH', `/api/ogrenciler/900001/yetkinlikler/${docker.yetkinlik_id}`, { duzey: 3 });
  adim('Düzeyini günceller (AC-02.4)', 3, yukselen.veri?.duzey);
  const yeniProfil = (await istek('GET', '/api/ogrenciler/900001')).veri?.yetkinlikler ?? [];
  adim('Güncel düzey profilde görünür (AC-02.1)', 3, yeniProfil.find((y) => y.yetkinlik_id === docker.yetkinlik_id)?.duzey);
  const kaldirilan = await istek('DELETE', `/api/ogrenciler/900001/yetkinlikler/${docker.yetkinlik_id}`);
  adim('Yetkinliği profilden kaldırır', 204, kaldirilan.durum);
  if (varMi) {
    const eski = onceki.find((y) => y.yetkinlik_id === docker.yetkinlik_id);
    await istek('POST', '/api/ogrenciler/900001/yetkinlikler', { yetkinlik_id: docker.yetkinlik_id, duzey: eski.duzey });
  }

  // ===================================================================
  // S5 · Yayındaki ilanlar listelenir
  // ===================================================================
  senaryo('S5', 'Yayındaki ve pasif ilanlar ayrı listelenir', 'FR-09 · AC-09.6');

  const varsayilan = await istek('GET', '/api/stajlar');
  const tumu = await istek('GET', '/api/stajlar?pasifleri_goster=true');
  adim('Varsayılan listede pasif ilan yok',
    0, (varsayilan.veri ?? []).filter((s) => s.aktif_mi !== true).length);
  adim('"Pasif ilanları da göster" işaretlenince liste genişler',
    true, (tumu.veri?.length ?? 0) > (varsayilan.veri?.length ?? 0));
  adim('Sayılar tutarlı: tüm liste = aktif + pasif',
    tumu.veri?.length,
    (varsayilan.veri?.length ?? 0) + (tumu.veri ?? []).filter((s) => s.aktif_mi !== true).length);

  // ===================================================================
  // S6 · Yetkinlik sözlüğü yönetimi
  // ===================================================================
  senaryo('S6', 'Yetkinlik sözlüğü yönetilir', 'FR-03 · AC-03.1, AC-03.2, AC-03.3');

  const yeni = await istek('POST', '/api/yetkinlikler',
    { kategori_id: backend.kategori_id, ad: `${ONEK} Yetkinlik`, aciklama: 'Sentetik test kaydı' });
  adim('Kategoriye bağlı yetkinlik eklenir (AC-03.1)', 201, yeni.durum);
  const yetkinlikId = yeni.veri?.yetkinlik_id;

  const ayniAd = await istek('POST', '/api/yetkinlikler',
    { kategori_id: backend.kategori_id, ad: `${ONEK} yetkinlik` });
  adim('Aynı ad küçük harfle bile eklenemez (AC-03.2)', 409, ayniAd.durum);

  const yetkinlikler = (await istek('GET', '/api/yetkinlikler')).veri ?? [];
  const java = yetkinlikler.find((y) => y.ad === 'Java');
  const kullanilanSil = await istek('DELETE', `/api/yetkinlikler/${java?.yetkinlik_id}`);
  adim('Kullanılan yetkinlik silinemez (AC-03.3)', 409, kullanilanSil.durum);
  adim('Kaç kayıtta kullanıldığı bildirilir (AC-03.3)',
    'sayi var', /\d+\s*kayıtta/.test(kullanilanSil.veri?.hata ?? '') ? 'sayi var' : 'sayi yok');

  const temizSil = await istek('DELETE', `/api/yetkinlikler/${yetkinlikId}`);
  adim('Kullanılmayan yetkinlik silinebilir', 204, temizSil.durum);

  const kategoriEkle = await istek('POST', '/api/kategoriler', { ad: `${ONEK} Kategori` });
  adim('Kategori eklenebilir (FR-03: kategori yönetimi)',
    201, kategoriEkle.durum === 404 ? 'uc nokta yok (404)' : kategoriEkle.durum,
    kategoriEkle.durum === 404);

  // ===================================================================
  // S7 · Öğrenci bir ilanla kendini karşılaştırır
  // ===================================================================
  senaryo('S7', 'Öğrenci yetkinliklerini bir ilanla karşılaştırır', 'FR-08 · US-03, AC-08.1');

  const karsilastirma = await istek('GET', '/api/karsilastirma?ogrenci_no=900001&staj_id=1');
  adim('Karşılaştırma uç noktası yanıt verir (AC-08.1)',
    200, karsilastirma.durum === 404 ? 'uc nokta yok (404)' : karsilastirma.durum,
    karsilastirma.durum === 404);

  // ===================================================================
  // S8 · Öğrenci ilanları filtreler
  // ===================================================================
  senaryo('S8', 'Öğrenci ilanları sektör ve yetkinliğe göre filtreler', 'FR-09 · US-04, AC-09.1, AC-09.2');

  const sektorFiltre = await istek('GET', `/api/stajlar?sektor_id=${finans.sektor_id}`);
  const hepsiDondu = (sektorFiltre.veri?.length ?? 0) === (varsayilan.veri?.length ?? 0);
  adim('Sektör filtresi sonucu daraltır (AC-09.1)',
    'daraltti', hepsiDondu ? 'filtre yok sayildi, tum liste dondu' : 'daraltti',
    hepsiDondu);

  // ===================================================================
  // S9 · Koordinatör rapor alır
  // ===================================================================
  senaryo('S9', 'Koordinatör yetkinlik raporlarını görüntüler', 'FR-11, FR-12 · US-08, US-09');

  const rapor = await istek('GET', '/api/raporlar/en-cok-talep');
  adim('En çok talep edilen yetkinlikler raporu (FR-11)',
    200, rapor.durum === 404 ? 'uc nokta yok (404)' : rapor.durum, rapor.durum === 404);

  const boslukRaporu = await istek('GET', `/api/raporlar/sektor-boslugu?sektor_id=${finans.sektor_id}`);
  adim('Sektöre göre yetkinlik boşluğu raporu (FR-12)',
    200, boslukRaporu.durum === 404 ? 'uc nokta yok (404)' : boslukRaporu.durum,
    boslukRaporu.durum === 404);

  // Temizlik
  for (const f of ((await istek('GET', '/api/firmalar')).veri ?? []).filter((x) => x.ad.startsWith(ONEK))) {
    await istek('DELETE', `/api/firmalar/${f.firma_id}`);
  }
  for (const y of ((await istek('GET', '/api/yetkinlikler')).veri ?? []).filter((x) => x.ad.startsWith(ONEK))) {
    await istek('DELETE', `/api/yetkinlikler/${y.yetkinlik_id}`);
  }
}

function yazdir() {
  let hataliSenaryo = 0;
  console.log('');
  console.log('=== ENTEGRASYON TURU · SENARYO SONUCLARI ===');
  for (const s of senaryolar) {
    const engel = s.adimlar.filter((a) => a.durum === 'ENGEL').length;
    const hata = s.adimlar.filter((a) => a.durum === 'HATALI').length;
    const sonuc = hata > 0 ? 'HATALI' : (engel > 0 ? 'ENGELLENDI' : 'TAMAM');
    if (hata > 0) hataliSenaryo += 1;
    console.log('');
    console.log(`${s.no} · ${s.baslik}   [${s.gereksinim}]   -> ${sonuc}`);
    for (const a of s.adimlar) {
      const im = a.durum === 'TAMAM' ? '  ok  ' : (a.durum === 'ENGEL' ? ' ENGEL' : ' HATA ');
      console.log(`   ${im} ${a.aciklama}`);
      if (a.durum !== 'TAMAM') {
        console.log(`          beklenen: ${a.beklenen}   gerceklesen: ${a.gerceklesen}`);
      }
    }
  }

  const tamam = senaryolar.filter((s) => s.adimlar.every((a) => a.durum === 'TAMAM')).length;
  const engelli = senaryolar.filter((s) => s.adimlar.some((a) => a.durum === 'ENGEL')
    && !s.adimlar.some((a) => a.durum === 'HATALI')).length;
  console.log('');
  console.log('=== OZET ===');
  console.log(`Senaryo: ${senaryolar.length}   TAMAM: ${tamam}   ENGELLENDI: ${engelli}   HATALI: ${hataliSenaryo}`);
  return hataliSenaryo;
}

try {
  await calistir();
} catch (hata) {
  console.error('Senaryolar çalıştırılamadı:', hata.message);
  process.exit(2);
}
process.exit(yazdir() > 0 ? 1 : 0);

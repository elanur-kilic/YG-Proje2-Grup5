// =====================================================================
// API veri doğrulama ve referans bütünlüğü testleri
// P2-13 · Issue #14   ·   P2-14 · Issue #15   ·   P2-15 · Issue #16
//
// Hazırlayan: Yunus Emre Demirci (Test/Kalite)
// Test planı: docs/06-test-plani.md · Sonuçlar: docs/10-api-test-sonuclari.md
//
// database/tests/01 ve 02 numaralı betikler kuralların VERİ TABANI
// seviyesinde çalıştığını gösterir. Bu dosya aynı kuralların UYGULAMA
// (REST API) seviyesinde de uygulandığını ve kullanıcıya doğru HTTP
// durum kodu ile Türkçe mesaj döndüğünü sınar.
//
// Bağımlılık yoktur: Node 22+ içindeki fetch ve test çıktısı yeterlidir.
//
// Çalıştırma:
//   1) PostgreSQL ayakta, schema.sql + seed.sql yüklü olmalı
//   2) backend/ içinde `npm start` ile uygulama çalışıyor olmalı
//   3) node backend/tests/api-testleri.mjs
//
// Adres değiştirmek için:  API_ADRES=http://127.0.0.1:3000 node ...
//
// Betik oluşturduğu her kaydı sonunda siler (temizlik bölümü). Örnek veri
// üzerinde kalıcı değişiklik bırakmaz.
//
// ---------------------------------------------------------------------
// NEDEN AYRI BİR API TEST DOSYASI VAR?
//
// Veri tabanı testleri (01 ve 02) kuralın veri tabanında çalıştığını
// gösteriyor. Ama kullanıcı veri tabanıyla konuşmuyor; uygulamayla
// konuşuyor. Arada bir çeviri katmanı var ve o katman bozulabilir:
//
//   * Veri tabanı kaydı reddeder ama uygulama bunu 500 "sunucu hatası"
//     diye gösterirse, kullanıcı neyi yanlış yaptığını anlamaz (NFR-04).
//   * Veri tabanı "ck_staj_sehir ihlal edildi" der; uygulamanın bunu
//     "sehir" alanına çevirip formda o alanın yanında göstermesi gerekir.
//   * Veri tabanı silmeyi engeller ama uygulamanın "bu firmaya bağlı 3
//     staj var" diye SAYIYI da söylemesi isteniyor (AC-05.3).
//
// Bu dosya tam olarak o çeviriyi sınar: Doğru HTTP durum kodu dönüyor mu,
// doğru alan işaretleniyor mu, mesaj Türkçe ve anlaşılır mı.
//
// ÖRNEK — TC-API-02e: Staj şehrine '   ' gönderiliyor. Zincir şu:
//   form -> API -> veri tabanı (ck_staj_sehir reddeder)
//        -> API hatayı 'sehir' alanına eşler -> 400 + alan adı
// Zincirin herhangi bir halkası kopsa test kalır.
//
// NEDEN NODE İLE YAZILDI, POWERSHELL/BASH İLE DEĞİL?
// Ekipte hem Windows hem macOS kullanılıyor. Node zaten projenin bağımlılığı
// ve 22. sürümden beri `fetch` içinde geliyor; ek paket kurulmadan herkeste
// aynı şekilde çalışıyor.
//
// ÇIKIŞ KODU: Tüm testler geçerse 0, bir tanesi bile kalırsa 1 döner.
// Böylece ileride otomatik çalıştırılmak istenirse (CI) hazırdır.
// ---------------------------------------------------------------------
// =====================================================================

const ADRES = process.env.API_ADRES ?? 'http://127.0.0.1:3000';

// Testlerin ürettiği kayıtlar bu önekle adlandırılır; temizlikte kullanılır.
const ONEK = 'ZZTEST';

const sonuclar = [];
/** Oluşturulan kayıtlar; ters sırayla silinir. */
const temizlenecek = [];

function kaydet(no, grup, aciklama, beklenen, gerceklesen) {
  const gecti = String(beklenen) === String(gerceklesen);
  sonuclar.push({ no, grup, aciklama, beklenen, gerceklesen, sonuc: gecti ? 'GECTI' : 'BASARISIZ' });
}

/**
 * Uç nokta henüz yazılmamışsa testi BAŞARISIZ değil ATLANDI sayar.
 *
 * Neden böyle bir ayrım var? "Yanlış çalışıyor" ile "henüz yazılmamış" aynı
 * şey değildir. Birincisi düzeltilmesi gereken bir hatadır, ikincisi plana
 * alınacak bir eksiktir. Rapor ikisini karıştırırsa ya olmayan bir hata
 * aranır ya da gerçek bir eksik hata sanılıp gözden kaçar.
 *
 * Pratik faydası: Bu paket, bir uç nokta eklenmeden önce de eklendikten
 * sonra da çalışır. Testler önce yazılıp uç nokta sonra geldiğinde paket
 * kırmızıya dönmez; uç nokta geldiği anda ATLANDI satırları kendiliğinden
 * GECTI'ye döner.
 */
function atla(no, grup, aciklama, sebep) {
  sonuclar.push({ no, grup, aciklama, beklenen: '(uc nokta gerekli)', gerceklesen: sebep, sonuc: 'ATLANDI' });
}

async function istek(yontem, yol, govde) {
  const secenekler = { method: yontem, headers: {} };
  if (govde !== undefined) {
    secenekler.headers['Content-Type'] = 'application/json';
    secenekler.body = typeof govde === 'string' ? govde : JSON.stringify(govde);
  }
  const yanit = await fetch(`${ADRES}${yol}`, secenekler);
  const metin = await yanit.text();
  let veri = null;
  try { veri = metin ? JSON.parse(metin) : null; } catch { veri = metin; }
  return { durum: yanit.status, veri, basliklar: yanit.headers };
}

/** Yanıtın HTTP durum kodunu sınar. */
async function durumBekle(no, grup, aciklama, yontem, yol, govde, beklenenDurum) {
  const { durum, veri } = await istek(yontem, yol, govde);
  kaydet(no, grup, aciklama, beklenenDurum, durum);
  return veri;
}

/** Hatalı istekte beklenen alanın hata mesajı döndüğünü sınar. */
async function alanHatasiBekle(no, grup, aciklama, yol, govde, beklenenAlan) {
  const { durum, veri } = await istek('POST', yol, govde);
  const alanlar = veri && typeof veri === 'object' ? (veri.alanlar ?? {}) : {};
  const gercek = durum !== 400
    ? `HTTP ${durum}`
    : (Object.hasOwn(alanlar, beklenenAlan) ? beklenenAlan : `alanlar=${Object.keys(alanlar).join(',') || 'yok'}`);
  kaydet(no, grup, aciklama, beklenenAlan, gercek);
}

async function calistir() {
  // -------------------------------------------------------------------
  // 0 · Ön koşullar
  // -------------------------------------------------------------------
  const saglik = await durumBekle('TC-API-00', '0 · Ön koşul',
    'Uygulama ayakta ve veri tabanına bağlı', 'GET', '/api/saglik', undefined, 200);
  kaydet('TC-API-00b', '0 · Ön koşul', 'Sağlık yanıtı "hazır" döner',
    'hazır', saglik?.durum);

  const sektorler = await istek('GET', '/api/sektorler');
  const kategoriler = await istek('GET', '/api/kategoriler');
  const finans = sektorler.veri?.find((s) => s.ad === 'Finans');
  const backend = kategoriler.veri?.find((k) => k.ad === 'Backend');
  // SQL yetkinliği filtre testlerinde kullanılır. Kimlik numarası sabit
  // yazılmaz, addan bulunur; örnek veri değişse de test çalışmaya devam eder.
  const sqlId = (await istek('GET', '/api/yetkinlikler')).veri?.find((y) => y.ad === 'SQL')?.yetkinlik_id;

  kaydet('TC-API-00c', '0 · Ön koşul', 'Örnek veri yüklü (Finans sektörü, Backend kategorisi, SQL yetkinliği)',
    'ucu de var', finans && backend && sqlId ? 'ucu de var' : 'eksik');

  if (!finans || !backend || !sqlId) {
    console.error('Ön koşul sağlanmadı: schema.sql + seed.sql yüklü değil. Testler durduruldu.');
    return;
  }

  // -------------------------------------------------------------------
  // A · Geçerli kayıt senaryosu — CRUD uçtan uca (AC-05.1)
  //     Issue #14: "En az bir geçerli kayıt senaryosunu da doğrula."
  // -------------------------------------------------------------------
  const firmaAdi = `${ONEK} Gecerli Firma A.S.`;
  const olustur = await istek('POST', '/api/firmalar', {
    sektorler: [finans.sektor_id], ad: firmaAdi, sehir: 'Trabzon',
    web_sitesi: 'zztest.example', eposta: 'ik@zztest.example',
  });
  kaydet('TC-API-01a', 'A · Geçerli kayıt', 'Geçerli firma kaydı 201 döner (AC-05.1)',
    201, olustur.durum);
  const firmaId = olustur.veri?.firma_id;
  if (firmaId) temizlenecek.push(['/api/firmalar/', firmaId]);

  kaydet('TC-API-01b', 'A · Geçerli kayıt', 'Yanıtta Location başlığı bulunur',
    `/api/firmalar/${firmaId}`, olustur.basliklar.get('location'));

  const okuma = await istek('GET', `/api/firmalar/${firmaId}`);
  kaydet('TC-API-01c', 'A · Geçerli kayıt', 'Kayıt sayfa yenilendiğinde listede görünür (AC-05.1)',
    firmaAdi, okuma.veri?.ad);

  const guncelle = await istek('PATCH', `/api/firmalar/${firmaId}`, { sehir: 'Rize' });
  kaydet('TC-API-01d', 'A · Geçerli kayıt', 'Kayıt güncellenir ve yeni değer döner',
    'Rize', guncelle.veri?.sehir);

  // -------------------------------------------------------------------
  // B · Boş ve eksik zorunlu alan (AC-01.3, AC-05.1, NFR-04)
  // -------------------------------------------------------------------
  await alanHatasiBekle('TC-API-02a', 'B · Zorunlu alan',
    'Boş firma adı reddedilir ve hatalı alan bildirilir (AC-05.1)',
    '/api/firmalar', { sektorler: [finans.sektor_id], ad: '', sehir: 'Trabzon' }, 'ad');

  await alanHatasiBekle('TC-API-02b', 'B · Zorunlu alan',
    'Yalnızca boşluktan oluşan ad reddedilir (AC-05.1)',
    '/api/firmalar', { sektorler: [finans.sektor_id], ad: '   ', sehir: 'Trabzon' }, 'ad');

  await alanHatasiBekle('TC-API-02c', 'B · Zorunlu alan',
    'Eksik zorunlu alan (sehir) reddedilir',
    '/api/firmalar', { sektorler: [finans.sektor_id], ad: `${ONEK} Sehirsiz` }, 'sehir');

  await alanHatasiBekle('TC-API-02d', 'B · Zorunlu alan',
    'Boş şehir reddedilir (AC-05.1)',
    '/api/firmalar', { sektorler: [finans.sektor_id], ad: `${ONEK} Bos Sehir`, sehir: '  ' }, 'sehir');

  // staj.sehir isteğe bağlıdır ama doluysa boş metin olamaz (ck_staj_sehir).
  // Bu kural veri tabanından gelir; API'nin kısıt adını doğru alana
  // eşlediğini sınar (backend/app.ts constraintFields).
  await alanHatasiBekle('TC-API-02e', 'B · Zorunlu alan',
    'Staj şehri boş metin olamaz, hata "sehir" alanına eşlenir (ck_staj_sehir)',
    '/api/stajlar', { firma_id: firmaId, sektor_id: finans.sektor_id, baslik: `${ONEK} Staj`, calisma_sekli: 'Uzaktan', sehir: '   ' },
    'sehir');

  // -------------------------------------------------------------------
  // C · Geçersiz yabancı anahtar (AC-05.2, AC-03.1)
  //     Issue #14: "Geçersiz yabancı anahtar ... senaryolarını sına."
  // -------------------------------------------------------------------
  await alanHatasiBekle('TC-API-03a', 'C · Geçersiz FK',
    'Var olmayan sektör kimliğiyle firma eklenemez (AC-05.2)',
    '/api/firmalar', { sektorler: [999999], ad: `${ONEK} Hayalet Sektor`, sehir: 'Trabzon' }, 'sektorler');

  await alanHatasiBekle('TC-API-03b', 'C · Geçersiz FK',
    'Var olmayan firma kimliğiyle staj eklenemez',
    '/api/stajlar', { firma_id: 999999, sektor_id: finans.sektor_id, baslik: `${ONEK} Hayalet Staj`, calisma_sekli: 'Yerinde' }, 'firma_id');

  await alanHatasiBekle('TC-API-03c', 'C · Geçersiz FK',
    'Var olmayan kategori kimliğiyle yetkinlik eklenemez (AC-03.1)',
    '/api/yetkinlikler', { kategori_id: 999999, ad: `${ONEK} Hayalet Yetkinlik` }, 'kategori_id');

  // -------------------------------------------------------------------
  // D · Tekrarlı kayıt (AC-03.2, AC-05.1)
  //     Issue #14: "... tekrarlı kayıt senaryolarını sına."
  // -------------------------------------------------------------------
  await durumBekle('TC-API-04a', 'D · Tekrarlı kayıt',
    'Aynı adla ikinci firma eklenemez (AC-05.1)', 'POST', '/api/firmalar',
    { sektorler: [finans.sektor_id], ad: firmaAdi, sehir: 'Ankara' }, 409);

  await durumBekle('TC-API-04b', 'D · Tekrarlı kayıt',
    'Büyük/küçük harf farkı aynı ad sayılır (AC-05.1)', 'POST', '/api/firmalar',
    { sektorler: [finans.sektor_id], ad: firmaAdi.toLowerCase(), sehir: 'Ankara' }, 409);

  await durumBekle('TC-API-04c', 'D · Tekrarlı kayıt',
    'Sözlükte var olan yetkinlik adı küçük harfle eklenemez (AC-03.2)',
    'POST', '/api/yetkinlikler', { kategori_id: backend.kategori_id, ad: 'java' }, 409);

  // -------------------------------------------------------------------
  // E · Silme kısıtları ve mesajları (AC-03.3, AC-05.3)
  // -------------------------------------------------------------------
  const stajOlustur = await istek('POST', '/api/stajlar', {
    firma_id: firmaId, sektor_id: finans.sektor_id, baslik: `${ONEK} Bagli Staj`, calisma_sekli: 'Hibrit', kontenjan: 2,
  });
  const stajId = stajOlustur.veri?.staj_id;
  if (stajId) temizlenecek.unshift(['/api/stajlar/', stajId]);
  kaydet('TC-API-05a', 'E · Silme kısıtı', 'Firmaya bağlı staj oluşturulabilir (AC-06.1)',
    201, stajOlustur.durum);

  const firmaSil = await istek('DELETE', `/api/firmalar/${firmaId}`);
  kaydet('TC-API-05b', 'E · Silme kısıtı',
    'Bağlı stajı olan firma silinemez, 409 döner (AC-05.3)', 409, firmaSil.durum);
  kaydet('TC-API-05c', 'E · Silme kısıtı',
    'Mesaj bağlı staj sayısını içerir (AC-05.3)',
    'sayi var', /\d+\s*staj/.test(firmaSil.veri?.hata ?? '') ? 'sayi var' : (firmaSil.veri?.hata ?? 'mesaj yok'));

  // Kullanımda olan yetkinlik silinemez ve mesaj kaç kayıtta kullanıldığını
  // söylemelidir (AC-03.3). Örnek veride Java hem öğrencilerde hem stajlarda var.
  const yetkinlikler = await istek('GET', '/api/yetkinlikler');
  const java = yetkinlikler.veri?.find((y) => y.ad === 'Java');
  const yetkinlikSil = await istek('DELETE', `/api/yetkinlikler/${java?.yetkinlik_id}`);
  kaydet('TC-API-05d', 'E · Silme kısıtı',
    'Kullanılan yetkinlik silinemez, 409 döner (AC-03.3)', 409, yetkinlikSil.durum);
  kaydet('TC-API-05e', 'E · Silme kısıtı',
    'Mesaj kaç kayıtta kullanıldığını söyler (AC-03.3)',
    'sayi var', /\d+\s*kayıtta/.test(yetkinlikSil.veri?.hata ?? '') ? 'sayi var' : (yetkinlikSil.veri?.hata ?? 'mesaj yok'));

  // -------------------------------------------------------------------
  // F · Alan kuralları: aralık, liste, tarih (AC-06.2, AC-06.3)
  // -------------------------------------------------------------------
  await alanHatasiBekle('TC-API-06a', 'F · Alan kuralı',
    'Kontenjan 1\'den küçük olamaz (AC-06.2)', '/api/stajlar',
    { firma_id: firmaId, sektor_id: finans.sektor_id, baslik: `${ONEK} Kontenjan`, calisma_sekli: 'Yerinde', kontenjan: 0 }, 'kontenjan');

  await alanHatasiBekle('TC-API-06b', 'F · Alan kuralı',
    'Çalışma şekli yalnızca Yerinde/Uzaktan/Hibrit olabilir (AC-06.3)', '/api/stajlar',
    { firma_id: firmaId, sektor_id: finans.sektor_id, baslik: `${ONEK} Calisma`, calisma_sekli: 'Karma' }, 'calisma_sekli');

  await alanHatasiBekle('TC-API-06c', 'F · Alan kuralı',
    'Bitiş tarihi başlangıçtan önce olamaz (AC-06.2)', '/api/stajlar',
    { firma_id: firmaId, sektor_id: finans.sektor_id, baslik: `${ONEK} Tarih`, calisma_sekli: 'Yerinde',
      baslangic_tarihi: '2027-07-01', bitis_tarihi: '2027-06-01' }, 'bitis_tarihi');

  await alanHatasiBekle('TC-API-06d', 'F · Alan kuralı',
    'Son başvuru tarihi başlangıçtan sonra olamaz (AC-06.2)', '/api/stajlar',
    { firma_id: firmaId, sektor_id: finans.sektor_id, baslik: `${ONEK} Basvuru`, calisma_sekli: 'Yerinde',
      baslangic_tarihi: '2027-07-01', son_basvuru_tarihi: '2027-07-15' }, 'son_basvuru_tarihi');

  await alanHatasiBekle('TC-API-06e', 'F · Alan kuralı',
    'Geçersiz tarih biçimi reddedilir', '/api/stajlar',
    { firma_id: firmaId, sektor_id: finans.sektor_id, baslik: `${ONEK} Bicim`, calisma_sekli: 'Yerinde',
      baslangic_tarihi: '01.07.2027' }, 'baslangic_tarihi');

  await alanHatasiBekle('TC-API-06f', 'F · Alan kuralı',
    'Tanınmayan alan gönderilemez (yalnızca izin verilen alanlar yazılır)',
    '/api/firmalar',
    { sektorler: [finans.sektor_id], ad: `${ONEK} Fazla Alan`, sehir: 'Trabzon', firma_id: 5 }, 'firma_id');

  // -------------------------------------------------------------------
  // G · Varsayılan liste filtresi (AC-09.6)
  //     database/tests/02 içindeki TC-09.6a bu kuralı veri tabanı
  //     seviyesinde sınar; burada gerçek listeleme ucu sınanır.
  // -------------------------------------------------------------------
  const varsayilan = await istek('GET', '/api/stajlar');
  const tumu = await istek('GET', '/api/stajlar?pasifleri_goster=true');
  const varsayilanPasif = (varsayilan.veri ?? []).filter((s) => s.aktif_mi !== true).length;
  kaydet('TC-API-07a', 'G · Liste filtresi',
    'Varsayılan listede pasif ilan bulunmaz (AC-09.6)', 0, varsayilanPasif);
  kaydet('TC-API-07b', 'G · Liste filtresi',
    '"Pasifleri göster" seçeneği daha çok kayıt döndürür (AC-09.6)',
    true, (tumu.veri?.length ?? 0) > (varsayilan.veri?.length ?? 0));
  kaydet('TC-API-07c', 'G · Liste filtresi',
    'Tüm liste = aktif liste + pasif ilanlar (AC-09.6)',
    tumu.veri?.length,
    (varsayilan.veri?.length ?? 0) + (tumu.veri ?? []).filter((s) => s.aktif_mi !== true).length);

  // -------------------------------------------------------------------
  // H · Öğrenci profili ucu (FR-01, FR-13, AC-13.2)
  // -------------------------------------------------------------------
  const zeynep = await istek('GET', '/api/ogrenciler/900001');
  kaydet('TC-API-08a', 'H · Öğrenci profili', 'Var olan öğrenci 200 döner', 200, zeynep.durum);
  kaydet('TC-API-08b', 'H · Öğrenci profili', 'Yetkinlikler düzeyleriyle listelenir (AC-02.1)',
    'Java:4', (zeynep.veri?.yetkinlikler ?? [])
      .filter((y) => y.ad === 'Java').map((y) => `${y.ad}:${y.duzey}`).join(',') || 'yok');

  const deniz = await istek('GET', '/api/ogrenciler/900003');
  kaydet('TC-API-08c', 'H · Öğrenci profili',
    'Hiç yetkinliği olmayan öğrencide dizi boş döner (AC-13.2)',
    0, deniz.veri?.yetkinlikler?.length);

  await durumBekle('TC-API-08d', 'H · Öğrenci profili',
    'Bulunmayan öğrenci 404 döner', 'GET', '/api/ogrenciler/999999', undefined, 404);
  await durumBekle('TC-API-08e', 'H · Öğrenci profili',
    'Rakam olmayan öğrenci numarası 400 döner', 'GET', '/api/ogrenciler/abc', undefined, 400);

  // -------------------------------------------------------------------
  // I · Hatalı istek biçimleri (NFR-04)
  // -------------------------------------------------------------------
  await durumBekle('TC-API-09a', 'I · İstek biçimi',
    'Bulunmayan kayıt 404 döner', 'GET', '/api/firmalar/999999', undefined, 404);
  await durumBekle('TC-API-09b', 'I · İstek biçimi',
    'Rakam olmayan kimlik 400 döner', 'GET', '/api/firmalar/abc', undefined, 400);
  await durumBekle('TC-API-09c', 'I · İstek biçimi',
    'Bozuk JSON 400 döner', 'POST', '/api/firmalar', '{bozuk', 400);
  await durumBekle('TC-API-09d', 'I · İstek biçimi',
    'Bilinmeyen uç nokta 404 döner', 'GET', '/api/bilinmeyen', undefined, 404);
  await durumBekle('TC-API-09e', 'I · İstek biçimi',
    'Boş gövdeli güncelleme 400 döner', 'PATCH', `/api/firmalar/${firmaId}`, {}, 400);

  // -------------------------------------------------------------------
  // J · NFR-05 · SQL enjeksiyonu denemeleri (P2-14 · Issue #15)
  //     Girdiler parametre olarak gönderiliyorsa bu değerler yalnızca
  //     birer metindir: ne hata üretirler ne de kayıt silerler.
  // -------------------------------------------------------------------
  const oncekiFirmaSayisi = (await istek('GET', '/api/firmalar')).veri?.length ?? 0;

  const enjeksiyon = await istek('POST', '/api/firmalar', {
    sektorler: [finans.sektor_id],
    ad: `${ONEK} ' OR '1'='1`,
    sehir: "Trabzon'; DROP TABLE staj; --",
  });
  kaydet('TC-API-10a', 'J · NFR-05',
    'SQL içeren metin normal bir değer olarak kaydedilir, hata üretmez',
    201, enjeksiyon.durum);
  if (enjeksiyon.veri?.firma_id) temizlenecek.push(['/api/firmalar/', enjeksiyon.veri.firma_id]);
  kaydet('TC-API-10b', 'J · NFR-05',
    'Değer olduğu gibi saklanır, yorumlanmaz',
    "Trabzon'; DROP TABLE staj; --", enjeksiyon.veri?.sehir);

  const stajHala = await istek('GET', '/api/stajlar?pasifleri_goster=true');
  kaydet('TC-API-10c', 'J · NFR-05',
    'staj tablosu duruyor, DROP çalışmadı',
    true, (stajHala.veri?.length ?? 0) > 0);

  const enjeksiyonId = await istek('GET', "/api/firmalar/1 OR 1=1");
  kaydet('TC-API-10d', 'J · NFR-05',
    'Kimlik alanına SQL yazılamaz, 400 döner', 400, enjeksiyonId.durum);

  const sonrakiFirmaSayisi = (await istek('GET', '/api/firmalar')).veri?.length ?? 0;
  kaydet('TC-API-10e', 'J · NFR-05',
    'Enjeksiyon denemeleri kayıt silmedi (yalnızca 1 kayıt eklendi)',
    oncekiFirmaSayisi + 1, sonrakiFirmaSayisi);

  // -------------------------------------------------------------------
  // K · NFR-06 · Veri minimizasyonu (P2-14 · Issue #15)
  //     API yanıtlarında gereksiz kişisel alan bulunmamalıdır.
  // -------------------------------------------------------------------
  const ogrenciAlanlari = Object.keys(zeynep.veri ?? {});
  kaydet('TC-API-11a', 'K · NFR-06',
    'Öğrenci profili yanıtında e-posta döndürülmez',
    'eposta yok', ogrenciAlanlari.includes('eposta') ? 'eposta var' : 'eposta yok');
  kaydet('TC-API-11b', 'K · NFR-06',
    'Öğrenci profili yanıtı yalnızca gerekli alanları içerir',
    'ogrenci_no,ad,soyad,bolum,sinif,yetkinlikler,ozet', ogrenciAlanlari.join(','));

  const ornekOgrenci = await istek('GET', '/api/ogrenciler/900136');
  kaydet('TC-API-11c', 'K · NFR-06',
    'Öğrenci numarası sentetik aralıkta (900000+)',
    true, Number(ornekOgrenci.veri?.ogrenci_no) >= 900000);

  // Firma listesi e-posta ve web sitesi döndürür. Bu alanların gerçek bir
  // adrese işaret etmediğini, ayrılmış .example alan adını kullandığını
  // doğrular (RFC 2606). Tek bir gerçek alan adı bile NFR-06'yı ihlal eder.
  const firmalar = (await istek('GET', '/api/firmalar')).veri ?? [];
  const sahteOlmayan = firmalar.filter((f) => {
    const adresler = [f.eposta, f.web_sitesi].filter((a) => a && String(a).trim() !== '');
    return adresler.some((a) => !/\.example$/.test(String(a)));
  });
  kaydet('TC-API-11d', 'K · NFR-06',
    'Firma e-posta ve web adreslerinin tamamı ayrılmış .example alan adını kullanır',
    '0 gercek adres', `${sahteOlmayan.length} gercek adres`);
  kaydet('TC-API-11e', 'K · NFR-06',
    'Denetim boş küme üzerinde yapılmadı (firma listesi dolu)',
    true, firmalar.length > 0);

  // -------------------------------------------------------------------
  // Ara temizlik: Yukarıdaki testlerin oluşturduğu kayıtlar silinir.
  //
  // Bundan sonraki bölümler (L–P) filtre ve rapor sayılarını KESİN
  // değerlerle karşılaştırır (ör. "Finans sektöründe 10 aktif staj").
  // Test kayıtları duruyorken bu sayılar kayar. Bu yüzden temizlik
  // buraya alındı: L–P bölümleri bozulmamış örnek veri üzerinde çalışır.
  // -------------------------------------------------------------------
  for (const [yol, id] of temizlenecek) {
    await istek('DELETE', `${yol}${id}`);
  }
  temizlenecek.length = 0;
  const kalan = (await istek('GET', '/api/firmalar')).veri?.filter((f) => f.ad.startsWith(ONEK)) ?? [];
  kaydet('TC-API-12', 'L · Ara temizlik',
    'Önceki bölümlerin kayıtları silindi, örnek veri bozulmadı', 0, kalan.length);

  // ===================================================================
  // L–P · 3. HAFTA SORGU UÇLARI  (PR #23 ile eklendi)
  //
  // Bu uçlar database/sorgular.sql'deki hazır sorguları sunar:
  //   GET /api/stajlar?<filtreler>          FR-09   (S-01)
  //   GET /api/karsilastirma                FR-08   (S-02 + S-03)
  //   GET /api/karsilastirma/sektor         AC-08.5 (S-04)
  //   GET /api/raporlar/en-cok-talep        FR-11   (S-06)
  //   GET /api/raporlar/sektor-boslugu      FR-12   (S-07)
  //
  // UÇ NOKTA YOKSA NE OLUR? Bu bölümler BAŞARISIZ değil ATLANDI sayılır.
  // Böylece paket, uçlar eklenmeden önce de sonra da yeşil kalır; uçlar
  // geldiği anda ATLANDI satırları kendiliğinden GECTI'ye döner.
  //
  // Beklenen sayılar bozulmamış seed.sql verisinden gelir ve ayrıca
  // doğrudan SQL ile bağımsız sayımla doğrulanmıştır
  // (docs/09-sorgular.md 4–6. bölümler).
  // ===================================================================

  // Uçların varlığı tek seferde yoklanır. Uygulamanın /api yakalayıcısı
  // tanımsız uçlar için {"hata":"Uç nokta bulunamadı."} döndürür; gerçek
  // uç ise öğrenci/staj yoksa farklı bir 404 mesajı verir. Ayrım bu mesaja
  // bakılarak yapılır.
  const karsProbe = await istek('GET', '/api/karsilastirma?ogrenci_no=900001&staj_id=1');
  const karsilastirmaVar = !(karsProbe.durum === 404 && karsProbe.veri?.hata === 'Uç nokta bulunamadı.');

  // Filtre desteği ayrı yoklanır: Filtre uçları yokken /api/stajlar isteği
  // sorgu parametrelerini yok sayıp eski CRUD listesine düşer. Fark, yeni
  // ucun yanıta firma ve sektör ADINI eklemesidir.
  const filtreProbe = await istek('GET', `/api/stajlar?sektor_id=${finans.sektor_id}`);
  const filtreVar = (filtreProbe.veri?.length ?? 0) > 0
    && filtreProbe.veri.every((s) => typeof s.sektor === 'string');

  const YOK = 'uc nokta henuz yok (404)';

  // -------------------------------------------------------------------
  // L · Staj filtreleme (FR-09 · AC-09.1–AC-09.5)
  // -------------------------------------------------------------------
  if (!filtreVar) {
    atla('TC-API-13', 'L · Filtre (FR-09)', 'Sektör, yetkinlik ve düzey filtreleri', YOK);
  } else {
    const finansStaj = filtreProbe.veri;
    kaydet('TC-API-13a', 'L · Filtre (FR-09)',
      'Sektör filtresi 10 aktif staj döndürür (AC-09.1)', 10, finansStaj.length);
    kaydet('TC-API-13b', 'L · Filtre (FR-09)',
      'Dönen kayıtların tamamı Finans sektöründendir',
      0, finansStaj.filter((s) => s.sektor !== 'Finans').length);
    kaydet('TC-API-13c', 'L · Filtre (FR-09)',
      'Filtreli yanıt firma adını da içerir (AC-06.1)',
      true, finansStaj.every((s) => typeof s.firma === 'string' && s.firma.length > 0));

    const sql = await istek('GET', `/api/stajlar?yetkinlik_id=${sqlId}`);
    kaydet('TC-API-13d', 'L · Filtre (FR-09)',
      'Yetkinlik filtresi 9 staj döndürür (AC-09.2)', 9, sql.veri?.length);

    const sqlDuzey = await istek('GET', `/api/stajlar?yetkinlik_id=${sqlId}&duzey=3`);
    kaydet('TC-API-13e', 'L · Filtre (FR-09)',
      'Yetkinlik + düzey 3 filtresi 7 staj döndürür (AC-09.5)', 7, sqlDuzey.veri?.length);
    kaydet('TC-API-13f', 'L · Filtre (FR-09)',
      'Düzey filtresi sonucu daraltır, alt küme üretir (AC-09.3)',
      true, (sqlDuzey.veri?.length ?? 0) < (sql.veri?.length ?? 0));

    const duzeyYalniz = await istek('GET', '/api/stajlar?duzey=3');
    kaydet('TC-API-13g', 'L · Filtre (FR-09)',
      'Yetkinlik seçilmeden gönderilen düzey yok sayılır (AC-09.5)',
      54, duzeyYalniz.veri?.length);

    const bos = await istek('GET', `/api/stajlar?sektor_id=${finans.sektor_id}&sehir=OlmayanSehir`);
    kaydet('TC-API-13h', 'L · Filtre (FR-09)',
      'Hiçbir kaydın uymadığı filtre boş dizi döndürür (AC-09.4)', 0, bos.veri?.length);

    const pasifli = await istek('GET', `/api/stajlar?sektor_id=${finans.sektor_id}&pasifleri_goster=true`);
    kaydet('TC-API-13i', 'L · Filtre (FR-09)',
      'Pasifleri göster seçeneği filtreyle birlikte çalışır (AC-09.6)',
      true, (pasifli.veri?.length ?? 0) > finansStaj.length);
  }

  // -------------------------------------------------------------------
  // M · Öğrenci–staj karşılaştırması (FR-08 · AC-08.1–AC-08.4)
  //     Projenin ana işlevi. Beklenen değerler AC-08.1'deki örnekten gelir.
  // -------------------------------------------------------------------
  if (!karsilastirmaVar) {
    atla('TC-API-14', 'M · Karşılaştırma (FR-08)', 'Öğrenci–staj yetkinlik karşılaştırması', YOK);
  } else {
    const k = karsProbe.veri;
    const satirlar = k?.yetkinlikler ?? [];
    kaydet('TC-API-14a', 'M · Karşılaştırma (FR-08)',
      'Karşılaştırma 200 döner ve stajın 3 beklentisini listeler', 3, satirlar.length);
    kaydet('TC-API-14b', 'M · Karşılaştırma (FR-08)',
      'Üç durum doğru ayrılır: Java karşılanan, SQL yetersiz, Git eksik (AC-08.1)',
      'Java:Karşılanan|SQL:Düzeyi yetersiz|Git:Eksik',
      satirlar.map((y) => `${y.yetkinlik}:${y.durum}`).join('|'));
    kaydet('TC-API-14c', 'M · Karşılaştırma (FR-08)',
      'Zorunlu yetkinlikler listede önce gelir (ekranda öncelik)',
      true, satirlar.length > 0 && satirlar[0].zorunlu_mu === true);
    kaydet('TC-API-14d', 'M · Karşılaştırma (FR-08)',
      'Uyum oranı tam sayıya yuvarlanmış %33 döner (AC-08.3)',
      '33', String(k?.ozet?.uyum_orani));
    kaydet('TC-API-14e', 'M · Karşılaştırma (FR-08)',
      'Zorunlu yetkinlik eksikse uyarı bayrağı doğrudur (AC-08.4)',
      true, k?.ozet?.zorunlu_eksik_var);
    kaydet('TC-API-14f', 'M · Karşılaştırma (FR-08)',
      'Beklenen ve karşılanan sayıları özet içinde döner',
      '3/1', `${k?.ozet?.beklenen}/${k?.ozet?.karsilanan}`);

    // Cihan'ın PR #17'de bıraktığı G-03 bulgusu: Bulunmayan öğrenci no ile
    // sorgu hata vermez, her satırı "Eksik" gösterirdi. API'nin önce
    // varlık denetimi yapıp 404 döndürmesi gerekiyordu.
    kaydet('TC-API-14g', 'M · Karşılaştırma (FR-08)',
      'Bulunmayan öğrenci 404 döner, "her şey eksik" sonucu dönmez (G-03)',
      404, (await istek('GET', '/api/karsilastirma?ogrenci_no=999999&staj_id=1')).durum);
    kaydet('TC-API-14h', 'M · Karşılaştırma (FR-08)',
      'Bulunmayan staj 404 döner',
      404, (await istek('GET', '/api/karsilastirma?ogrenci_no=900001&staj_id=999999')).durum);
    kaydet('TC-API-14i', 'M · Karşılaştırma (FR-08)',
      'Eksik zorunlu parametre 400 döner',
      400, (await istek('GET', '/api/karsilastirma?ogrenci_no=900001')).durum);
  }

  // -------------------------------------------------------------------
  // N · Öğrenci–sektör karşılaştırması (AC-08.5)
  // -------------------------------------------------------------------
  if (!karsilastirmaVar) {
    atla('TC-API-15', 'N · Sektör karşılaştırması (AC-08.5)', 'Öğrenci–sektör karşılaştırması', YOK);
  } else {
    const s = await istek('GET', `/api/karsilastirma/sektor?ogrenci_no=900136&sektor_id=${finans.sektor_id}`);
    const d = s.veri?.yetkinlikler ?? [];
    kaydet('TC-API-15a', 'N · Sektör karşılaştırması (AC-08.5)',
      'Finans sektörünün beklediği 24 yetkinlik listelenir', 24, d.length);
    kaydet('TC-API-15b', 'N · Sektör karşılaştırması (AC-08.5)',
      '900136 için dağılım 8 karşılanan / 2 yetersiz / 14 eksik',
      '8/2/14',
      `${d.filter((x) => x.durum === 'Karşılanan').length}/`
      + `${d.filter((x) => x.durum === 'Düzeyi yetersiz').length}/`
      + `${d.filter((x) => x.durum === 'Eksik').length}`);
    kaydet('TC-API-15c', 'N · Sektör karşılaştırması (AC-08.5)',
      'Her satır yetkinliği isteyen staj sayısını içerir',
      0, d.filter((x) => !(Number(x.talep_eden_staj) >= 1)).length);
    kaydet('TC-API-15d', 'N · Sektör karşılaştırması (AC-08.5)',
      'Bulunmayan sektör 404 döner',
      404, (await istek('GET', '/api/karsilastirma/sektor?ogrenci_no=900001&sektor_id=999999')).durum);
  }

  // -------------------------------------------------------------------
  // O · Raporlar (FR-11, FR-12)
  // -------------------------------------------------------------------
  const raporProbe = await istek('GET', '/api/raporlar/en-cok-talep');
  if (raporProbe.durum === 404 && raporProbe.veri?.hata === 'Uç nokta bulunamadı.') {
    atla('TC-API-16', 'O · Raporlar (FR-11, FR-12)', 'En çok talep ve sektör boşluğu raporları', YOK);
  } else {
    const r = raporProbe.veri ?? [];
    kaydet('TC-API-16a', 'O · Raporlar (FR-11)',
      'Rapor 34 yetkinliğin tamamını kapsar', 34, r.length);
    kaydet('TC-API-16b', 'O · Raporlar (FR-11)',
      'En çok talep edilen yetkinlik Git, 10 staj (AC-11.1)',
      'Git/10', `${r[0]?.yetkinlik}/${r[0]?.talep_eden_staj}`);
    kaydet('TC-API-16c', 'O · Raporlar (FR-11)',
      'Rapor talep sayısına göre azalan sıralıdır',
      true, r.every((x, i) => i === 0 || Number(r[i - 1].talep_eden_staj) >= Number(x.talep_eden_staj)));

    const rFinans = await istek('GET', `/api/raporlar/en-cok-talep?sektor_id=${finans.sektor_id}`);
    kaydet('TC-API-16d', 'O · Raporlar (FR-11)',
      'Sektöre daraltılan rapor 24 yetkinlik döner, alt kümedir (AC-11.2)',
      24, rFinans.veri?.length);

    const bosluk = await istek('GET', `/api/raporlar/sektor-boslugu?sektor_id=${finans.sektor_id}`);
    const b = bosluk.veri ?? [];
    kaydet('TC-API-16e', 'O · Raporlar (FR-12)',
      'Boşluk raporu 24 satır döner', 24, b.length);
    kaydet('TC-API-16f', 'O · Raporlar (FR-12)',
      'En büyük boşluk C#, %87.0 · eksik oranına göre azalan sıralı (AC-12.2)',
      'C#/87.0', `${b[0]?.yetkinlik}/${b[0]?.eksik_orani}`);
    kaydet('TC-API-16g', 'O · Raporlar (FR-12)',
      'Toplam öğrenci sayısı tüm öğrencileri kapsar: 123 (AC-12.1)',
      0, b.filter((x) => Number(x.toplam_ogrenci) !== 123).length);
    kaydet('TC-API-16h', 'O · Raporlar (FR-12)',
      'Zorunlu sektor_id parametresi eksikse 400 döner',
      400, (await istek('GET', '/api/raporlar/sektor-boslugu')).durum);
  }

  // -------------------------------------------------------------------
  // P · Yeni uçlarda hata yönetimi ve güvenlik (NFR-04, NFR-05)
  // -------------------------------------------------------------------
  if (!filtreVar) {
    atla('TC-API-17', 'P · Yeni uç güvenliği', 'Filtre parametrelerinin doğrulanması', YOK);
  } else {
    kaydet('TC-API-17a', 'P · Yeni uç güvenliği',
      'Aralık dışı düzey (9) 400 döner',
      400, (await istek('GET', `/api/stajlar?yetkinlik_id=${sqlId}&duzey=9`)).durum);
    const alanHata = await istek('GET', `/api/stajlar?yetkinlik_id=${sqlId}&duzey=9`);
    kaydet('TC-API-17b', 'P · Yeni uç güvenliği',
      'Hata yanıtı hangi parametrenin hatalı olduğunu söyler (NFR-04)',
      'duzey', Object.keys(alanHata.veri?.alanlar ?? {}).join(','));
    kaydet('TC-API-17c', 'P · Yeni uç güvenliği',
      'Rakam olmayan sektor_id 400 döner',
      400, (await istek('GET', '/api/stajlar?sektor_id=abc')).durum);
    kaydet('TC-API-17d', 'P · Yeni uç güvenliği',
      'Listede olmayan çalışma şekli 400 döner',
      400, (await istek('GET', '/api/stajlar?calisma_sekli=Karma')).durum);
    kaydet('TC-API-17e', 'P · Yeni uç güvenliği',
      'Geçersiz pasifleri_goster değeri 400 döner',
      400, (await istek('GET', '/api/stajlar?pasifleri_goster=xyz')).durum);
    kaydet('TC-API-17f', 'P · Yeni uç güvenliği',
      'Aynı parametre iki kez gönderilirse (dizi) 400 döner',
      400, (await istek('GET', '/api/stajlar?sehir=a&sehir=b')).durum);

    // NFR-05: Filtre değerleri SQL metnine eklenmiyorsa bu girdiler
    // yalnızca birer metindir; eşleşme bulunmaz ve hata da üretmezler.
    const enj = await istek('GET', `/api/stajlar?sehir=${encodeURIComponent("' OR '1'='1")}`);
    kaydet('TC-API-17g', 'P · Yeni uç güvenliği',
      'Şehir filtresine SQL yazılınca 0 satır döner, hata üretmez (NFR-05)',
      0, enj.veri?.length);
    kaydet('TC-API-17h', 'P · Yeni uç güvenliği',
      'Rapor parametresine SQL yazılamaz (NFR-05)',
      400, (await istek('GET', `/api/raporlar/sektor-boslugu?sektor_id=${encodeURIComponent('1; DROP TABLE staj')}`)).durum);
    kaydet('TC-API-17i', 'P · Yeni uç güvenliği',
      'Denemelerden sonra staj tablosu duruyor',
      true, ((await istek('GET', '/api/stajlar')).veri?.length ?? 0) > 0);
  }

  if (karsilastirmaVar) {
    kaydet('TC-API-17j', 'P · Yeni uç güvenliği',
      'Öğrenci numarası alanına SQL yazılamaz (NFR-05)',
      400, (await istek('GET',
        `/api/karsilastirma?ogrenci_no=${encodeURIComponent("900001' OR '1'='1")}&staj_id=1`)).durum);
  }

  // -------------------------------------------------------------------
  // AC-08.3 uç durumu: Beklenen yetkinliği olmayan staj
  //
  // Örnek veride her stajın en az bir beklentisi var, bu yüzden test
  // kendi kaydını üretir. Sıfıra bölme olmamalı; oran yerine mesaj dönmeli.
  // -------------------------------------------------------------------
  if (karsilastirmaVar) {
    const gFirma = await istek('POST', '/api/firmalar', {
      sektorler: [finans.sektor_id], ad: `${ONEK} Beklentisiz Firma`, sehir: 'Trabzon',
    });
    const gStaj = await istek('POST', '/api/stajlar', {
      firma_id: gFirma.veri?.firma_id, sektor_id: finans.sektor_id, baslik: `${ONEK} Beklentisiz Staj`, calisma_sekli: 'Uzaktan',
    });
    const bosKars = await istek('GET',
      `/api/karsilastirma?ogrenci_no=900001&staj_id=${gStaj.veri?.staj_id}`);
    kaydet('TC-API-18a', 'P · Yeni uç güvenliği',
      'Beklentisiz stajda yetkinlik listesi boş döner (AC-08.3)',
      0, bosKars.veri?.yetkinlikler?.length);
    kaydet('TC-API-18b', 'P · Yeni uç güvenliği',
      'Beklentisiz stajda uyum oranı hesaplanmaz, sıfıra bölme hatası yok (AC-08.3)',
      'null', String(bosKars.veri?.ozet?.uyum_orani));
    kaydet('TC-API-18c', 'P · Yeni uç güvenliği',
      'Oran yerine kullanıcıya gösterilecek mesaj döner (AC-08.3)',
      'Bu staj için beklenen yetkinlik tanımlanmamış', bosKars.veri?.mesaj);

    await istek('DELETE', `/api/stajlar/${gStaj.veri?.staj_id}`);
    await istek('DELETE', `/api/firmalar/${gFirma.veri?.firma_id}`);
  }

  // -------------------------------------------------------------------
  // R · Firma ↔ sektör çoktan çoğa (FR-05, AC-05.4, AC-05.5)
  //     Bir firma birden fazla sektörde olabilir; stajın sektörü firmanın
  //     sektörlerinden biri olmalıdır (fk_staj_firma_sektor).
  // -------------------------------------------------------------------
  {
    const saglik = sektorler.veri?.find((s) => s.ad === 'Sağlık');
    const oyun = sektorler.veri?.find((s) => s.ad === 'Oyun');
    const ikiSektor = [finans.sektor_id, oyun.sektor_id].sort((x, y) => x - y);

    const nmFirma = await istek('POST', '/api/firmalar', {
      sektorler: ikiSektor, ad: `${ONEK} Iki Sektorlu`, sehir: 'Rize',
    });
    const nmId = nmFirma.veri?.firma_id;
    kaydet('TC-API-20a', 'R · Firma–sektör',
      'Firma iki sektörle oluşturulur, yanıtta iki sektör de döner (AC-05.4)',
      ikiSektor.join(','), (nmFirma.veri?.sektorler ?? []).join(','));

    await alanHatasiBekle('TC-API-20b', 'R · Firma–sektör',
      'Sektör listesi boş gönderilirse firma eklenemez',
      '/api/firmalar', { sektorler: [], ad: `${ONEK} Sektorsuz`, sehir: 'Rize' }, 'sektorler');

    await alanHatasiBekle('TC-API-20c', 'R · Firma–sektör',
      'Staj, firmanın faaliyet göstermediği sektöre açılamaz (AC-05.4)',
      '/api/stajlar', { firma_id: nmId, sektor_id: saglik.sektor_id,
        baslik: `${ONEK} Yanlis Sektor`, calisma_sekli: 'Uzaktan' }, 'sektor_id');

    const nmStaj = await istek('POST', '/api/stajlar', {
      firma_id: nmId, sektor_id: oyun.sektor_id, baslik: `${ONEK} Oyun Staji`, calisma_sekli: 'Uzaktan',
    });
    kaydet('TC-API-20d', 'R · Firma–sektör',
      'Firmanın ikinci sektöründe staj açılabilir (AC-05.4)', 201, nmStaj.durum);

    const cikar = await istek('PATCH', `/api/firmalar/${nmId}`, { sektorler: [finans.sektor_id] });
    kaydet('TC-API-20e', 'R · Firma–sektör',
      'Stajı bulunan sektör firmadan çıkarılamaz, 409 döner (AC-05.5)', 409, cikar.durum);

    const degistir = await istek('PATCH', `/api/firmalar/${nmId}`, { sektorler: [oyun.sektor_id, saglik.sektor_id] });
    kaydet('TC-API-20f', 'R · Firma–sektör',
      'Stajı olmayan sektör çıkarılır, yeni sektör eklenir',
      [oyun.sektor_id, saglik.sektor_id].sort((x, y) => x - y).join(','),
      (degistir.veri?.sektorler ?? []).join(','));

    await istek('DELETE', `/api/stajlar/${nmStaj.veri?.staj_id}`);
    await istek('DELETE', `/api/firmalar/${nmId}`);
  }

  // -------------------------------------------------------------------
  // S · Öğrenci, sektör ve kategori yönetimi (FR-01, FR-03, FR-04)
  // -------------------------------------------------------------------
  {
    const no = '991234567';
    const yeni = await istek('POST', '/api/ogrenciler', {
      ogrenci_no: no, ad: 'Test', soyad: 'Ogrenci', eposta: 'zztest.ogrenci@ornek.edu.tr', bolum: 'Bilgisayar Mühendisliği', sinif: 3,
    });
    kaydet('TC-API-21a', 'S · Öğrenci (FR-01)', 'Öğrenci eklenir ve numarasıyla adreslenir (AC-01.1)',
      `201 /api/ogrenciler/${no}`, `${yeni.durum} ${yeni.basliklar.get('location')}`);
    const liste = await istek('GET', '/api/ogrenciler');
    kaydet('TC-API-21b', 'S · Öğrenci (FR-01)', 'Eklenen öğrenci listede görünür (AC-01.1)',
      1, liste.veri?.filter((o) => o.ogrenci_no === no).length);
    const ayniNo = await istek('POST', '/api/ogrenciler', {
      ogrenci_no: no, ad: 'B', soyad: 'C', eposta: 'baska@ornek.edu.tr', bolum: 'X', sinif: 1 });
    kaydet('TC-API-21c', 'S · Öğrenci (FR-01)', 'Aynı numarayla ikinci kayıt 409 ve hangi alan olduğu döner (AC-01.2)',
      '409 ogrenci_no', `${ayniNo.durum} ${Object.keys(ayniNo.veri?.alanlar ?? {}).join(',')}`);
    const ayniEposta = await istek('POST', '/api/ogrenciler', {
      ogrenci_no: '991234568', ad: 'B', soyad: 'C', eposta: 'ZZTEST.Ogrenci@ornek.edu.tr', bolum: 'X', sinif: 1 });
    kaydet('TC-API-21d', 'S · Öğrenci (FR-01)', 'Büyük harfle yazılmış aynı e-posta da tekrar sayılır (AC-01.2)',
      '409 eposta', `${ayniEposta.durum} ${Object.keys(ayniEposta.veri?.alanlar ?? {}).join(',')}`);
    await alanHatasiBekle('TC-API-21e', 'S · Öğrenci (FR-01)', 'Sınıf 1–4 dışında olamaz (AC-01.3)',
      '/api/ogrenciler', { ogrenci_no: '991234569', ad: 'B', soyad: 'C', eposta: 'x@y.z', bolum: 'X', sinif: 5 }, 'sinif');
    const guncel = await istek('PATCH', `/api/ogrenciler/${no}`, { bolum: 'Yazılım Mühendisliği' });
    kaydet('TC-API-21f', 'S · Öğrenci (FR-01)', 'Öğrenci bilgisi güncellenir', 'Yazılım Mühendisliği', guncel.veri?.bolum);

    // FR-02 · Öğrencinin yetkinlikleri
    const yetkinlikler = (await istek('GET', '/api/yetkinlikler')).veri ?? [];
    const sql = yetkinlikler.find((y) => y.ad === 'SQL');
    const python = yetkinlikler.find((y) => y.ad === 'Python');
    const yol = `/api/ogrenciler/${no}/yetkinlikler`;
    const ekle = await istek('POST', yol, { yetkinlik_id: sql.yetkinlik_id, duzey: 3 });
    kaydet('TC-API-22a', 'S · Öğrenci yetkinliği (FR-02)', 'Yetkinlik ve düzey eklenir', 201, ekle.durum);
    const tekrar = await istek('POST', yol, { yetkinlik_id: sql.yetkinlik_id, duzey: 4 });
    kaydet('TC-API-22b', 'S · Öğrenci yetkinliği (FR-02)', 'Aynı yetkinlik ikinci kez eklenemez, güncelleme istenir (AC-02.2)',
      '409 yetkinlik_id', `${tekrar.durum} ${Object.keys(tekrar.veri?.alanlar ?? {}).join(',')}`);
    await alanHatasiBekle('TC-API-22c', 'S · Öğrenci yetkinliği (FR-02)', 'Düzey 1–5 dışında kaydedilmez (AC-02.3)',
      yol, { yetkinlik_id: python.yetkinlik_id, duzey: 6 }, 'duzey');
    const ilkTarih = ekle.veri?.guncelleme_tarihi;
    await new Promise((coz) => setTimeout(coz, 20));
    const yukselt = await istek('PATCH', `${yol}/${sql.yetkinlik_id}`, { duzey: 4 });
    kaydet('TC-API-22d', 'S · Öğrenci yetkinliği (FR-02)', 'Düzey güncellenir ve güncelleme tarihi yenilenir (AC-02.4)',
      '4 yenilendi', `${yukselt.veri?.duzey} ${yukselt.veri?.guncelleme_tarihi !== ilkTarih ? 'yenilendi' : 'aynı'}`);
    await istek('POST', yol, { yetkinlik_id: python.yetkinlik_id, duzey: 2 });
    const profil = await istek('GET', `/api/ogrenciler/${no}`);
    kaydet('TC-API-22e', 'S · Öğrenci yetkinliği (FR-02)', 'Eklenen yetkinlikler profilde düzeyleriyle listelenir (AC-02.1)',
      'Python:2,SQL:4', (profil.veri?.yetkinlikler ?? []).map((y) => `${y.ad}:${y.duzey}`).join(','));
    kaydet('TC-API-22f', 'S · Profil özeti (FR-13)', 'Kategori başına yetkinlik sayısı ve ortalama düzey döner (AC-13.1)',
      2, (profil.veri?.ozet ?? []).reduce((t, k) => t + Number(k.yetkinlik_sayisi), 0));
    const sil = await istek('DELETE', `${yol}/${python.yetkinlik_id}`);
    kaydet('TC-API-22g', 'S · Öğrenci yetkinliği (FR-02)', 'Öğrencinin yetkinliği silinir', 204, sil.durum);
    const yine = await istek('DELETE', `${yol}/${python.yetkinlik_id}`);
    kaydet('TC-API-22h', 'S · Öğrenci yetkinliği (FR-02)', 'Kayıtlı olmayan yetkinliği silmek 404 döner', 404, yine.durum);

    const ogrenciSil = await istek('DELETE', `/api/ogrenciler/${no}`);
    const sonra = await istek('GET', `/api/ogrenciler/${no}`);
    kaydet('TC-API-21g', 'S · Öğrenci (FR-01)', 'Öğrenci, yetkinlik kayıtlarıyla birlikte silinir (AC-01.4)',
      '204 404', `${ogrenciSil.durum} ${sonra.durum}`);

    // FR-04 · Sektör yönetimi
    const sektor = await istek('POST', '/api/sektorler', { ad: `${ONEK} Sektor`, aciklama: 'Test' });
    kaydet('TC-API-23a', 'S · Sektör (FR-04)', 'Sektör eklenir ve seçim listesinde görünür (AC-04.1)',
      '201 1', `${sektor.durum} ${(await istek('GET', '/api/sektorler')).veri?.filter((x) => x.ad === `${ONEK} Sektor`).length}`);
    const sektorTekrar = await istek('POST', '/api/sektorler', { ad: `${ONEK} sektor`.toLocaleLowerCase('tr') });
    kaydet('TC-API-23b', 'S · Sektör (FR-04)', 'Büyük/küçük harf farkıyla aynı ad eklenemez (AC-04.2)',
      '409 ad', `${sektorTekrar.durum} ${Object.keys(sektorTekrar.veri?.alanlar ?? {}).join(',')}`);
    const finansSil = await istek('DELETE', `/api/sektorler/${finans.sektor_id}`);
    kaydet('TC-API-23c', 'S · Sektör (FR-04)', 'Firması olan sektör silinemez, firma sayısı söylenir (AC-04.3)',
      '409 firma', `${finansSil.durum} ${/\d+ firma/.test(finansSil.veri?.hata ?? '') ? 'firma' : finansSil.veri?.hata}`);
    await durumBekle('TC-API-23d', 'S · Sektör (FR-04)', 'Bağlı firması olmayan sektör silinir',
      'DELETE', `/api/sektorler/${sektor.veri?.sektor_id}`, undefined, 204);

    // FR-03 · Kategori yönetimi
    const kategoriler = (await istek('GET', '/api/kategoriler')).veri ?? [];
    const kategori = await istek('POST', '/api/kategoriler', { ad: `${ONEK} Kategori` });
    kaydet('TC-API-24a', 'S · Kategori (FR-03)', 'Kategori eklenir', 201, kategori.durum);
    const kategoriTekrar = await istek('POST', '/api/kategoriler', { ad: `${ONEK} KATEGORİ` });
    kaydet('TC-API-24b', 'S · Kategori (FR-03)', 'Türkçe büyük harfle yazılmış aynı ad eklenemez: KATEGORİ (AC-03.2)', 409, kategoriTekrar.durum);
    const doluKategori = kategoriler.find((k) => k.kategori_id === sql.kategori_id);
    const doluSil = await istek('DELETE', `/api/kategoriler/${doluKategori.kategori_id}`);
    kaydet('TC-API-24c', 'S · Kategori (FR-03)', 'Yetkinliği olan kategori silinemez (AC-03.3)',
      '409 yetkinlik', `${doluSil.durum} ${/\d+ yetkinlik/.test(doluSil.veri?.hata ?? '') ? 'yetkinlik' : doluSil.veri?.hata}`);
    await durumBekle('TC-API-24d', 'S · Kategori (FR-03)', 'Boş kategori silinir',
      'DELETE', `/api/kategoriler/${kategori.veri?.kategori_id}`, undefined, 204);
  }

  // -------------------------------------------------------------------
  // T · Staj beklentileri (FR-07), öğrenci filtresi (FR-10), rapor ayrıntısı (AC-12.3)
  // -------------------------------------------------------------------
  {
    const yetkinlikler = (await istek('GET', '/api/yetkinlikler')).veri ?? [];
    const sql = yetkinlikler.find((y) => y.ad === 'SQL');
    const python = yetkinlikler.find((y) => y.ad === 'Python');
    const firma = (await istek('GET', '/api/firmalar')).veri?.find((f) => f.sektorler.includes(finans.sektor_id));
    const staj = await istek('POST', '/api/stajlar', {
      firma_id: firma.firma_id, sektor_id: finans.sektor_id, baslik: `${ONEK} Beklenti Staji`, calisma_sekli: 'Hibrit' });
    const yol = `/api/stajlar/${staj.veri?.staj_id}/yetkinlikler`;
    const ekle = await istek('POST', yol, { yetkinlik_id: sql.yetkinlik_id, min_duzey: 3, zorunlu_mu: true });
    kaydet('TC-API-25a', 'T · Staj beklentisi (FR-07)', 'Staja yetkinlik, en düşük düzey ve zorunluluk eklenir', 201, ekle.durum);
    const tekrar = await istek('POST', yol, { yetkinlik_id: sql.yetkinlik_id, min_duzey: 2 });
    kaydet('TC-API-25b', 'T · Staj beklentisi (FR-07)', 'Aynı staja aynı yetkinlik iki kez eklenemez (AC-07.2)', 409, tekrar.durum);
    await alanHatasiBekle('TC-API-25c', 'T · Staj beklentisi (FR-07)', 'En düşük düzey 1–5 dışında olamaz (AC-07.3)',
      yol, { yetkinlik_id: python.yetkinlik_id, min_duzey: 0 }, 'min_duzey');
    await istek('POST', yol, { yetkinlik_id: python.yetkinlik_id, min_duzey: 2, zorunlu_mu: false });
    const liste = await istek('GET', yol);
    kaydet('TC-API-25d', 'T · Staj beklentisi (FR-07)', 'Beklentiler düzey ve zorunluluk bilgisiyle listelenir (AC-07.1)',
      'SQL:3:true,Python:2:false', (liste.veri ?? []).map((b) => `${b.ad}:${b.min_duzey}:${b.zorunlu_mu}`).join(','));
    await istek('PATCH', `${yol}/${sql.yetkinlik_id}`, { min_duzey: 4, zorunlu_mu: false });
    await istek('DELETE', `${yol}/${python.yetkinlik_id}`);
    const sonra = await istek('GET', yol);
    kaydet('TC-API-25e', 'T · Staj beklentisi (FR-07)', 'Güncelleme ve silme hemen listede görünür (AC-07.4)',
      'SQL:4:false', (sonra.veri ?? []).map((b) => `${b.ad}:${b.min_duzey}:${b.zorunlu_mu}`).join(','));
    const kars = await istek('GET', `/api/karsilastirma?ogrenci_no=900001&staj_id=${staj.veri?.staj_id}`);
    kaydet('TC-API-25f', 'T · Staj beklentisi (FR-07)', 'Eklenen beklenti karşılaştırmada kullanılır (FR-08)',
      1, kars.veri?.yetkinlikler?.length);
    await istek('DELETE', `/api/stajlar/${staj.veri?.staj_id}`);
    await durumBekle('TC-API-25g', 'T · Staj beklentisi (FR-07)', 'Var olmayan stajın beklentileri 404 döner',
      'GET', yol, undefined, 404);

    const filtre = await istek('GET', `/api/ogrenci-filtresi?yetkinlik_id=${python.yetkinlik_id}&duzey=3`);
    const satirlar = filtre.veri ?? [];
    kaydet('TC-API-26a', 'T · Öğrenci filtresi (FR-10)', 'Yalnızca Python düzeyi 3 ve üstü olanlar listelenir (AC-10.1)',
      'hepsi ≥ 3', satirlar.length && satirlar.every((o) => o.duzey >= 3) ? 'hepsi ≥ 3' : `${satirlar.length} satır`);
    kaydet('TC-API-26b', 'T · Öğrenci filtresi (FR-10)', 'Liste düzeye göre büyükten küçüğe sıralı, e-posta yok (AC-10.2)',
      'sıralı eposta yok', `${satirlar.every((o, i) => i === 0 || satirlar[i - 1].duzey >= o.duzey) ? 'sıralı' : 'sırasız'} ${satirlar.some((o) => 'eposta' in o) ? 'eposta var' : 'eposta yok'}`);
    await durumBekle('TC-API-26c', 'T · Öğrenci filtresi (FR-10)', 'Yetkinlik seçilmeden filtre 400 döner',
      'GET', '/api/ogrenci-filtresi?duzey=3', undefined, 400);

    const bosluk = (await istek('GET', `/api/raporlar/sektor-boslugu?sektor_id=${finans.sektor_id}`)).veri ?? [];
    const ilk = bosluk[0];
    const ilkYetkinlik = yetkinlikler.find((y) => y.ad === ilk?.yetkinlik);
    const eksik = await istek('GET',
      `/api/raporlar/sektor-boslugu/eksik-ogrenciler?sektor_id=${finans.sektor_id}&yetkinlik_id=${ilkYetkinlik?.yetkinlik_id}`);
    kaydet('TC-API-27a', 'T · Rapor ayrıntısı (AC-12.3)', `Rapordaki ${ilk?.yetkinlik} satırının eksik öğrenci sayısı listeyle tutar`,
      ilk?.eksik_ogrenci, eksik.veri?.length);
  }

  // -------------------------------------------------------------------
  // Son denetim: Hiçbir test kaydı geride kalmamalı.
  // -------------------------------------------------------------------
  const sonKalan = (await istek('GET', '/api/firmalar')).veri?.filter((f) => f.ad.startsWith(ONEK)) ?? [];
  kaydet('TC-API-99', 'Z · Temizlik',
    'Testlerin oluşturduğu kayıtların tamamı silindi, örnek veri bozulmadı', 0, sonKalan.length);
}

function yazdir() {
  const genislik = [10, 20, 76, 34, 34, 9];
  const basliklar = ['no', 'grup', 'aciklama', 'beklenen', 'gerceklesen', 'sonuc'];
  const satir = (h) => h.map((d, i) => String(d ?? '').slice(0, genislik[i]).padEnd(genislik[i])).join(' | ');

  console.log('');
  console.log('=== API TESTLERI · AYRINTI ===');
  console.log(satir(basliklar));
  console.log(genislik.map((g) => '-'.repeat(g)).join('-+-'));
  for (const s of sonuclar) {
    console.log(satir([s.no, s.grup, s.aciklama, s.beklenen, s.gerceklesen, s.sonuc]));
  }

  const gecen = sonuclar.filter((s) => s.sonuc === 'GECTI').length;
  const atlanan = sonuclar.filter((s) => s.sonuc === 'ATLANDI').length;
  const kalan = sonuclar.filter((s) => s.sonuc === 'BASARISIZ').length;
  console.log('');
  console.log('=== OZET ===');
  console.log(`Toplam: ${sonuclar.length}   GECTI: ${gecen}   BASARISIZ: ${kalan}   ATLANDI: ${atlanan}`);

  // Atlanan testler sessizce geçmemeli: Hangi uç nokta eksik olduğu için
  // atlandıkları açıkça yazılır, yoksa "her şey yolunda" izlenimi doğar.
  if (atlanan > 0) {
    console.log('');
    console.log('=== ATLANANLAR (uc nokta henuz yok, hata degil) ===');
    for (const s of sonuclar.filter((x) => x.sonuc === 'ATLANDI')) {
      console.log(`${s.no} · ${s.aciklama}  ->  ${s.gerceklesen}`);
    }
  }

  if (kalan > 0) {
    console.log('');
    console.log('=== BASARISIZ OLANLAR ===');
    for (const s of sonuclar.filter((x) => x.sonuc === 'BASARISIZ')) {
      console.log(`${s.no} · ${s.aciklama}`);
      console.log(`    beklenen   : ${s.beklenen}`);
      console.log(`    gerceklesen: ${s.gerceklesen}`);
    }
  }
  return kalan;
}

try {
  await calistir();
} catch (hata) {
  console.error('Testler çalıştırılamadı:', hata.message);
  console.error(`Uygulamanın ${ADRES} adresinde çalıştığından emin ol.`);
  process.exit(2);
}
process.exit(yazdir() > 0 ? 1 : 0);

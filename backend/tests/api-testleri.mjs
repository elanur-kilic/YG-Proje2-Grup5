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
  kaydet('TC-API-00c', '0 · Ön koşul', 'Örnek veri yüklü (Finans sektörü ve Backend kategorisi var)',
    'ikisi de var', finans && backend ? 'ikisi de var' : 'eksik');

  if (!finans || !backend) {
    console.error('Ön koşul sağlanmadı: schema.sql + seed.sql yüklü değil. Testler durduruldu.');
    return;
  }

  // -------------------------------------------------------------------
  // A · Geçerli kayıt senaryosu — CRUD uçtan uca (AC-05.1)
  //     Issue #14: "En az bir geçerli kayıt senaryosunu da doğrula."
  // -------------------------------------------------------------------
  const firmaAdi = `${ONEK} Gecerli Firma A.S.`;
  const olustur = await istek('POST', '/api/firmalar', {
    sektor_id: finans.sektor_id, ad: firmaAdi, sehir: 'Trabzon',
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
    '/api/firmalar', { sektor_id: finans.sektor_id, ad: '', sehir: 'Trabzon' }, 'ad');

  await alanHatasiBekle('TC-API-02b', 'B · Zorunlu alan',
    'Yalnızca boşluktan oluşan ad reddedilir (AC-05.1)',
    '/api/firmalar', { sektor_id: finans.sektor_id, ad: '   ', sehir: 'Trabzon' }, 'ad');

  await alanHatasiBekle('TC-API-02c', 'B · Zorunlu alan',
    'Eksik zorunlu alan (sehir) reddedilir',
    '/api/firmalar', { sektor_id: finans.sektor_id, ad: `${ONEK} Sehirsiz` }, 'sehir');

  await alanHatasiBekle('TC-API-02d', 'B · Zorunlu alan',
    'Boş şehir reddedilir (AC-05.1)',
    '/api/firmalar', { sektor_id: finans.sektor_id, ad: `${ONEK} Bos Sehir`, sehir: '  ' }, 'sehir');

  // staj.sehir isteğe bağlıdır ama doluysa boş metin olamaz (ck_staj_sehir).
  // Bu kural veri tabanından gelir; API'nin kısıt adını doğru alana
  // eşlediğini sınar (backend/app.ts constraintFields).
  await alanHatasiBekle('TC-API-02e', 'B · Zorunlu alan',
    'Staj şehri boş metin olamaz, hata "sehir" alanına eşlenir (ck_staj_sehir)',
    '/api/stajlar', { firma_id: firmaId, baslik: `${ONEK} Staj`, calisma_sekli: 'Uzaktan', sehir: '   ' },
    'sehir');

  // -------------------------------------------------------------------
  // C · Geçersiz yabancı anahtar (AC-05.2, AC-03.1)
  //     Issue #14: "Geçersiz yabancı anahtar ... senaryolarını sına."
  // -------------------------------------------------------------------
  await alanHatasiBekle('TC-API-03a', 'C · Geçersiz FK',
    'Var olmayan sektör kimliğiyle firma eklenemez (AC-05.2)',
    '/api/firmalar', { sektor_id: 999999, ad: `${ONEK} Hayalet Sektor`, sehir: 'Trabzon' }, 'sektor_id');

  await alanHatasiBekle('TC-API-03b', 'C · Geçersiz FK',
    'Var olmayan firma kimliğiyle staj eklenemez',
    '/api/stajlar', { firma_id: 999999, baslik: `${ONEK} Hayalet Staj`, calisma_sekli: 'Yerinde' }, 'firma_id');

  await alanHatasiBekle('TC-API-03c', 'C · Geçersiz FK',
    'Var olmayan kategori kimliğiyle yetkinlik eklenemez (AC-03.1)',
    '/api/yetkinlikler', { kategori_id: 999999, ad: `${ONEK} Hayalet Yetkinlik` }, 'kategori_id');

  // -------------------------------------------------------------------
  // D · Tekrarlı kayıt (AC-03.2, AC-05.1)
  //     Issue #14: "... tekrarlı kayıt senaryolarını sına."
  // -------------------------------------------------------------------
  await durumBekle('TC-API-04a', 'D · Tekrarlı kayıt',
    'Aynı adla ikinci firma eklenemez (AC-05.1)', 'POST', '/api/firmalar',
    { sektor_id: finans.sektor_id, ad: firmaAdi, sehir: 'Ankara' }, 409);

  await durumBekle('TC-API-04b', 'D · Tekrarlı kayıt',
    'Büyük/küçük harf farkı aynı ad sayılır (AC-05.1)', 'POST', '/api/firmalar',
    { sektor_id: finans.sektor_id, ad: firmaAdi.toLowerCase(), sehir: 'Ankara' }, 409);

  await durumBekle('TC-API-04c', 'D · Tekrarlı kayıt',
    'Sözlükte var olan yetkinlik adı küçük harfle eklenemez (AC-03.2)',
    'POST', '/api/yetkinlikler', { kategori_id: backend.kategori_id, ad: 'java' }, 409);

  // -------------------------------------------------------------------
  // E · Silme kısıtları ve mesajları (AC-03.3, AC-05.3)
  // -------------------------------------------------------------------
  const stajOlustur = await istek('POST', '/api/stajlar', {
    firma_id: firmaId, baslik: `${ONEK} Bagli Staj`, calisma_sekli: 'Hibrit', kontenjan: 2,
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
    { firma_id: firmaId, baslik: `${ONEK} Kontenjan`, calisma_sekli: 'Yerinde', kontenjan: 0 }, 'kontenjan');

  await alanHatasiBekle('TC-API-06b', 'F · Alan kuralı',
    'Çalışma şekli yalnızca Yerinde/Uzaktan/Hibrit olabilir (AC-06.3)', '/api/stajlar',
    { firma_id: firmaId, baslik: `${ONEK} Calisma`, calisma_sekli: 'Karma' }, 'calisma_sekli');

  await alanHatasiBekle('TC-API-06c', 'F · Alan kuralı',
    'Bitiş tarihi başlangıçtan önce olamaz (AC-06.2)', '/api/stajlar',
    { firma_id: firmaId, baslik: `${ONEK} Tarih`, calisma_sekli: 'Yerinde',
      baslangic_tarihi: '2027-07-01', bitis_tarihi: '2027-06-01' }, 'bitis_tarihi');

  await alanHatasiBekle('TC-API-06d', 'F · Alan kuralı',
    'Son başvuru tarihi başlangıçtan sonra olamaz (AC-06.2)', '/api/stajlar',
    { firma_id: firmaId, baslik: `${ONEK} Basvuru`, calisma_sekli: 'Yerinde',
      baslangic_tarihi: '2027-07-01', son_basvuru_tarihi: '2027-07-15' }, 'son_basvuru_tarihi');

  await alanHatasiBekle('TC-API-06e', 'F · Alan kuralı',
    'Geçersiz tarih biçimi reddedilir', '/api/stajlar',
    { firma_id: firmaId, baslik: `${ONEK} Bicim`, calisma_sekli: 'Yerinde',
      baslangic_tarihi: '01.07.2027' }, 'baslangic_tarihi');

  await alanHatasiBekle('TC-API-06f', 'F · Alan kuralı',
    'Tanınmayan alan gönderilemez (yalnızca izin verilen alanlar yazılır)',
    '/api/firmalar',
    { sektor_id: finans.sektor_id, ad: `${ONEK} Fazla Alan`, sehir: 'Trabzon', firma_id: 5 }, 'firma_id');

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
    sektor_id: finans.sektor_id,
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
    'ogrenci_no,ad,soyad,bolum,sinif,yetkinlikler', ogrenciAlanlari.join(','));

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
  // Temizlik: Testlerin oluşturduğu kayıtlar silinir.
  // -------------------------------------------------------------------
  for (const [yol, id] of temizlenecek) {
    await istek('DELETE', `${yol}${id}`);
  }
  const kalan = (await istek('GET', '/api/firmalar')).veri?.filter((f) => f.ad.startsWith(ONEK)) ?? [];
  kaydet('TC-API-99', 'Z · Temizlik',
    'Testlerin oluşturduğu kayıtlar silindi, örnek veri bozulmadı', 0, kalan.length);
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
  const kalan = sonuclar.length - gecen;
  console.log('');
  console.log('=== OZET ===');
  console.log(`Toplam: ${sonuclar.length}   GECTI: ${gecen}   BASARISIZ: ${kalan}`);

  if (kalan > 0) {
    console.log('');
    console.log('=== BASARISIZ OLANLAR ===');
    for (const s of sonuclar.filter((x) => x.sonuc !== 'GECTI')) {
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

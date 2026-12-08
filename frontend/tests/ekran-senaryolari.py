# =====================================================================
# Ekran üzerinden işlevsel senaryolar · Issue #12, #13, #16
# Hazırlayan: Murat Can Akyol (Dokümantasyon/Sunum)
#
# Uygulamayı gerçek bir tarayıcıda (Chromium) kullanıcı gibi kullanır:
# formları doldurur, düğmelere basar, ekranda görüneni okur. Karşılaştırma
# ve rapor senaryolarında ekrandaki sonucu database/sorgular.sql'deki SQL
# sorgusunun çıktısıyla karşılaştırır. Ekran görüntülerini
# docs/ekran-goruntuleri/ klasörüne kaydeder (kullanıcı kılavuzunda kullanılır).
#
# Ön koşullar (isteğe bağlı araç; proje bağımlılığı değildir):
#   pip install playwright && python -m playwright install chromium
#   Veri tabanı schema.sql + seed.sql ile yeni kurulmuş, backend çalışıyor olmalı.
#
# Çalıştırma (proje kökünden):
#   python3 frontend/tests/ekran-senaryolari.py
#   Ortam değişkenleri: API_ADRES (varsayılan http://127.0.0.1:3000),
#   PGDATABASE (varsayılan staj_yetkinlik) ve psql'in diğer PG* değişkenleri.
#
# Betik örnek veriye kayıt ekler ve siler; sonunda eklediklerini temizler.
# Çıkış kodu: tüm senaryolar geçerse 0, aksi hâlde 1.
# =====================================================================
import os, subprocess, sys
from playwright.sync_api import sync_playwright
OUT="docs/ekran-goruntuleri/"
B=os.environ.get("API_ADRES","http://127.0.0.1:3000")
sonuc=[]
def kaydet(no, ad, beklenen, gercek):
    sonuc.append({"no":no,"ad":ad,"beklenen":str(beklenen),"gercek":str(gercek),"durum":"Geçti" if str(beklenen)==str(gercek) else "Kaldı"})
def sql(q):
    return subprocess.run(["psql","-d",os.environ.get("PGDATABASE","staj_yetkinlik"),"-At","-F","|","-q","-c","\\o /dev/null","-c","\\i database/sorgular.sql","-c","\\o","-c",q],capture_output=True,text=True).stdout.strip().splitlines()
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1200,"height":900}, timezone_id="Europe/Istanbul")
    hatalar=[]; pg.on("pageerror", lambda e: hatalar.append(str(e)))
    msg=lambda: pg.inner_text("#mesaj") if pg.is_visible("#mesaj") else ""
    son=lambda: pg.locator("#kayit-tablosu tbody tr").last.inner_text().split("\t")
    sat=lambda: pg.locator("#kayit-tablosu tbody tr").count()
    gonder=lambda: (pg.click("#kaydet-butonu"), pg.wait_for_timeout(500))
    def sektor_ekle(ad): pg.select_option("#alan-sektorler-liste", label=ad); pg.click(".coklu-ekle button")

    # E1 · Firma CRUD (iki sektörlü)
    pg.goto(B+"/#firmalar"); pg.wait_for_selector("#kayit-tablosu tbody tr")
    pg.fill("#alan-ad","Demo Bilişim A.Ş."); pg.fill("#alan-sehir","Trabzon"); sektor_ekle("Finans"); sektor_ekle("E-ticaret")
    pg.screenshot(path=OUT+"01-firma-formu.png")
    gonder(); kaydet("E1.1","İki sektörlü firma eklenir","Firma eklendi.",msg())
    kaydet("E1.2","Tabloda iki sektör görünür","Finans, E-ticaret",son()[1])
    pg.reload(); pg.wait_for_selector("#kayit-tablosu tbody tr"); kaydet("E1.3","Sayfa yenilenince kayıt kalır","Demo Bilişim A.Ş.",son()[0])
    pg.locator("#kayit-tablosu tbody tr:last-child button", has_text="Düzenle").click(); pg.fill("#alan-sehir","Rize"); gonder()
    kaydet("E1.4","Şehir güncellenir","Rize",son()[2])
    pg.screenshot(path=OUT+"02-firma-listesi.png")

    # E2 · Veri doğrulama
    pg.click("#kaydet-butonu"); pg.wait_for_timeout(300)
    kaydet("E2.1","Boş formda alan hataları","Firma adı zorunludur. / En az bir sektör seçin.",
           pg.inner_text('.alan[data-alan="ad"] .alan-hatasi')+" / "+pg.inner_text('.alan[data-alan="sektorler"] .alan-hatasi'))
    pg.screenshot(path=OUT+"03-form-hatalari.png")
    pg.fill("#alan-ad","demo bilişim a.ş."); pg.fill("#alan-sehir","Rize"); sektor_ekle("Finans"); gonder()
    kaydet("E2.2","Aynı ad (küçük harfle) eklenemez","Bu değerle bir kayıt zaten var.",pg.inner_text("#hata-modali-metin"))
    pg.click("#hata-modali button"); pg.click("#iptal-butonu") if pg.is_visible("#iptal-butonu") else None
    pg.goto(B+"/#stajlar"); pg.wait_for_timeout(800)
    pg.fill("#alan-baslik","Demo Stajyeri"); pg.select_option("#alan-firma_id",label="Demo Bilişim A.Ş."); pg.wait_for_timeout(100)
    kaydet("E2.3","Staj formunda yalnızca firmanın sektörleri","Seçin…, E-ticaret, Finans",", ".join(pg.locator("#alan-sektor_id option").all_inner_texts()))
    pg.select_option("#alan-sektor_id",label="E-ticaret"); pg.select_option("#alan-calisma_sekli","Hibrit")
    pg.fill("#alan-baslangic_tarihi","2027-07-01"); pg.fill("#alan-bitis_tarihi","2027-06-01"); pg.fill("#alan-kontenjan","0"); gonder()
    kaydet("E2.4","Tarih ve kontenjan kuralları","Bitiş tarihi başlangıçtan önce olamaz. / Kontenjan en az 1 olmalıdır.",
           pg.inner_text('.alan[data-alan="bitis_tarihi"] .alan-hatasi')+" / "+pg.inner_text('.alan[data-alan="kontenjan"] .alan-hatasi'))
    pg.fill("#alan-bitis_tarihi","2027-08-15"); pg.fill("#alan-kontenjan","2"); gonder()
    kaydet("E2.5","Düzeltilen staj eklenir, sektörüyle listelenir","Staj eklendi. / E-ticaret",msg()+" / "+son()[2])

    # E3 · Silme ve sektör kuralları
    pg.goto(B+"/#firmalar"); pg.wait_for_selector("#kayit-tablosu tbody tr")
    pg.locator("#kayit-tablosu tbody tr:last-child button", has_text="Sil").click(); pg.click("#onay-modali-evet"); pg.wait_for_timeout(500)
    kaydet("E3.1","Stajı olan firma silinemez","Bu firmaya bağlı 1 staj var. Önce bağlı kayıtları silin.",pg.inner_text("#hata-modali-metin"))
    pg.screenshot(path=OUT+"04-silme-engeli.png"); pg.click("#hata-modali button")
    pg.locator("#kayit-tablosu tbody tr:last-child button", has_text="Düzenle").click()
    pg.click('.secili-etiketler li:has-text("E-ticaret") .etiket-cikar'); gonder()
    kaydet("E3.2","Stajı olan sektör firmadan çıkarılamaz","Firmanın E-ticaret sektöründe 1 stajı var. Bu sektörü çıkarmadan önce stajların sektörünü değiştirin.",pg.inner_text("#hata-modali-metin"))
    pg.click("#hata-modali button"); pg.click("#iptal-butonu")
    pg.goto(B+"/#stajlar"); pg.wait_for_timeout(800)
    pg.locator("#kayit-tablosu tbody tr", has_text="Demo Stajyeri").locator("button", has_text="Sil").click(); pg.click("#onay-modali-evet"); pg.wait_for_timeout(500)
    pg.goto(B+"/#firmalar"); pg.wait_for_selector("#kayit-tablosu tbody tr")
    pg.locator("#kayit-tablosu tbody tr:last-child button", has_text="Sil").click(); pg.click("#onay-modali-evet"); pg.wait_for_timeout(500)
    kaydet("E3.3","Stajı silinen firma silinir","Firma silindi.",msg())

    # E4 · Staj filtreleri (Issue #12)
    pg.goto(B+"/#stajlar"); pg.wait_for_timeout(800)
    pg.select_option("#filtre-sektor",label="Finans"); pg.click("#staj-filtre-formu button[type=submit]"); pg.wait_for_timeout(500)
    sek={r.split("\t")[2] for r in pg.locator("#kayit-tablosu tbody tr").all_inner_texts()}
    kaydet("E4.1","Sektör = Finans","10 staj, hepsi Finans",f"{sat()} staj, hepsi {'/'.join(sek)}")
    pg.screenshot(path=OUT+"05-staj-filtresi.png", full_page=False)
    pg.click("#filtre-temizle"); pg.wait_for_timeout(400)
    pg.select_option("#filtre-yetkinlik",label="SQL"); pg.select_option("#filtre-duzey","3"); pg.click("#staj-filtre-formu button[type=submit]"); pg.wait_for_timeout(500)
    beklenen=sql("EXECUTE staj_filtrele(NULL, NULL, NULL, NULL, NULL, 13, 3::smallint, false);")
    kaydet("E4.2","Yetkinlik = SQL, düzeyim = 3 (SQL ile aynı sayı)",len(beklenen),sat())
    pg.click("#filtre-temizle"); pg.wait_for_timeout(400)
    pg.select_option("#filtre-sektor",label="Finans"); pg.select_option("#filtre-calisma","Uzaktan"); pg.fill("#filtre-sehir","Olmayan Şehir"); pg.click("#staj-filtre-formu button[type=submit]"); pg.wait_for_timeout(500)
    kaydet("E4.3","Hiçbir kayda uymayan filtre","0 / Bu filtrelere uyan staj bulunamadı.",f"{sat()} / "+pg.inner_text("#filtre-ozeti").split(" Filtreleri")[0])

    # E5 · Karşılaştırma (Issue #13) — ekran ile SQL aynı mı?
    pg.goto(B+"/karsilastirma.html?ogrenci_no=900001&staj_id=1"); pg.wait_for_timeout(900)
    ekran=[r.split("\t") for r in pg.locator("#yetkinlik-satirlari tr").all_inner_texts()]
    ekran_ozet=[(r[0],r[-1].split(" ",1)[1]) for r in ekran]
    sqlsat=[(l.split("|")[0], l.split("|")[-1]) for l in sql("EXECUTE staj_karsilastir('900001', 1);")]
    kaydet("E5.1","900001 × Backend Stajyeri: ekran = SQL (staj_karsilastir)",sqlsat,ekran_ozet)
    kaydet("E5.2","Uyum oranı","Uyum: %33",pg.inner_text("#ozet").split("\n")[0])
    pg.screenshot(path=OUT+"06-karsilastirma-staj.png", full_page=True)
    pg.goto(B+"/karsilastirma.html?ogrenci_no=900136&sektor_id=1"); pg.wait_for_timeout(900)
    d=[r.split("\t")[-1].split(" ",1)[1] for r in pg.locator("#yetkinlik-satirlari tr").all_inner_texts()]
    s=[l.split("|")[-1] for l in sql("EXECUTE sektor_karsilastir('900136', 1);")]
    kaydet("E5.3","900136 × Finans sektörü: ekran = SQL (sektor_karsilastir)",
           f"{len(s)}/{s.count('Karşılanan')}/{s.count('Düzeyi yetersiz')}/{s.count('Eksik')}",
           f"{len(d)}/{d.count('Karşılanan')}/{d.count('Düzeyi yetersiz')}/{d.count('Eksik')}")
    pg.screenshot(path=OUT+"07-karsilastirma-sektor.png", full_page=False)

    # E6 · Raporlar (Issue #13)
    pg.goto(B+"/raporlar.html"); pg.wait_for_timeout(1000)
    ilk=sql("EXECUTE rapor_en_cok_talep(NULL);")[0].split("|")
    kaydet("E6.1","En çok talep: ilk satır ekran = SQL",f"{ilk[0]} {ilk[2]} ilan",
           " ".join(pg.locator("#talep-satirlari tr").first.inner_text().split("\t")[1:4:2]).replace("\n",""))
    bilk=sql("EXECUTE rapor_sektor_boslugu(1);")[0].split("|")
    kaydet("E6.2","Finans boşluk raporu: ilk satır ekran = SQL",f"{bilk[1]} {bilk[4]} / {bilk[3]} %{float(bilk[5]):g}",
           " ".join(c.strip() for i,c in enumerate(pg.locator("#bosluk-satirlari tr").first.inner_text().split("\t")) if i in (0,2,3)).replace("\n",""))
    pg.screenshot(path=OUT+"08-raporlar.png", full_page=False)
    pg.locator("#bosluk-basligi").scroll_into_view_if_needed(); pg.screenshot(path=OUT+"09-bosluk-raporu.png", full_page=False)

    # E7 · Öğrenci profili
    pg.goto(B+"/ogrenci.html"); pg.fill("#ogrenci-no","900001"); pg.click("button[type=submit]"); pg.wait_for_timeout(500)
    kaydet("E7.1","Öğrenci profili ve yetkinlikleri","Zeynep Arslan",pg.inner_text("#ogrenci-adi"))
    pg.screenshot(path=OUT+"10-ogrenci-profili.png", full_page=False)
    kaydet("E0","Tarayıcıda JavaScript hatası yok","[]",hatalar)
    b.close()
for r in sonuc: print(f'{r["durum"]:6} {r["no"]:5} {r["ad"]} | {r["gercek"][:90]}')
gecen = sum(r["durum"] == "Geçti" for r in sonuc)
print(f"\n=== OZET ===\nSenaryo adımı: {len(sonuc)}   GECTI: {gecen}   KALDI: {len(sonuc) - gecen}")
sys.exit(0 if gecen == len(sonuc) else 1)

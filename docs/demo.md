# Uygulama Demosu

**Canlı uygulama:** https://staj-yetkinlik-haritasi.vercel.app/ — giriş gerekmez, eklenen kayıtlar kalıcıdır. Aşağıdaki adımlar canlı adreste denenebilir.

Kayıt, son sürümün gerçek PostgreSQL veri tabanı ve örnek veriyle (`seed.sql`) çalışırken alınmış ekran görüntülerinden oluşur (83 sn). Bütün kişi ve firma verileri sentetiktir.

![Uygulama demosu: firma ekleme, veri bütünlüğü, staj filtresi, karşılaştırma, öğrenci profili ve yetkinlik boşluğu raporu](ekran-goruntuleri/demo.gif)

| Adım | Gösterilen | Sonuç |
| --- | --- | --- |
| 1 | İki sektörlü firma ekleme, sayfayı yenileme, güncelleme | Kayıt kalıcı |
| 2 | Aynı adla ikinci firma ve stajı olan firmayı silme | İkisi de engellenir |
| 3 | Staj filtresi: Sektör = Finans | 10 staj |
| 4 | 900001 Zeynep Arslan × Backend Stajyeri | Uyum %33 |
| 5 | Zeynep'in profiline Git (düzey 3) ekleme | Uyum %67 |
| 6 | Finans yetkinlik boşluğu raporu | En büyük açık C#: 107 / 123 öğrenci |

Video dosyası: [Proje_2_Demo_Grup5.mp4](Proje_2_Demo_Grup5.mp4) · Kendi bilgisayarınızda çalıştırmak için: [kurulum ve kullanım kılavuzu](kurulum-ve-kullanim-kilavuzu.md)

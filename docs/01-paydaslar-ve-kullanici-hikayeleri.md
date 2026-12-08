# Paydaşlar, Personalar ve Kullanıcı Hikâyeleri

**Görev:** P2-01 · [Issue #3](https://github.com/elanur-kilic/YG-Proje2-Grup5/issues/3)
**Hazırlayan:** Muhammet Cihan Bayram (Analist)
**Sürüm:** v1 · 1. hafta

Bu belge, Staj ve Sektör Yetkinlik Haritası'nı kimin, hangi amaçla kullanacağını tanımlar. Buradaki kullanıcı hikâyeleri [gereksinimler belgesindeki](02-gereksinimler.md) işlevsel gereksinimlere (FR) bağlanır.

## 1. Paydaşlar

| Paydaş | Tür | Sistemden beklentisi | Sistemi nasıl etkiler |
| --- | --- | --- | --- |
| Öğrenci | Birincil kullanıcı | Kendi yetkinliklerini kaydetmek, staj beklentileriyle karşılaştırmak, eksiklerini görmek | Kendi profilini ve yetkinlik düzeylerini girer |
| Staj koordinatörü / danışman | Birincil kullanıcı | Öğrencilerin hangi yetkinliklerde güçlü veya eksik olduğunu toplu görmek | Raporları ve filtreleri kullanır, öğrencilere yönlendirme yapar |
| Firma / sektör temsilcisi | Birincil kullanıcı (senaryo paydaşı) | Staj pozisyonunu ve beklediği yetkinlikleri tanımlamak | Firma, staj ve beklenen yetkinlik kayıtlarını girer |
| Öğretim elemanı | İkincil paydaş | Veri modelinin, sorguların ve raporların doğruluğunu değerlendirmek | Kapsamı ve kabul koşullarını belirler |
| Geliştirme ekibi (Grup 5) | İkincil paydaş | Sistemi geliştirmek, test etmek ve belgelemek | Teknik kararları alır |

> **Not:** Firma temsilcisi bu projede gerçek bir dış kullanıcı değil, "senaryo paydaşı"dır. Firma ve staj kayıtları sentetik veridir.

## 2. Personalar

Personalar kurgusaldır. Gerçek kişileri temsil etmez.

### Persona 1 · Zeynep Arslan — Öğrenci

| | |
| --- | --- |
| **Profil** | Bilgisayar Mühendisliği 3. sınıf, 21 yaşında |
| **Hedef** | Yaz dönemi için backend alanında staj bulmak |
| **Bildikleri** | Java ve SQL'i orta düzeyde biliyor, Git'i yeni öğreniyor |
| **Sorunu** | Staj ilanlarında istenen teknolojilerin hangilerini yeterince bildiğini, hangilerinde eksik olduğunu bilmiyor |
| **Sistemden beklentisi** | Yetkinliklerini düzeyleriyle girmek, bir ilan seçince "şunlar tamam, şunlar eksik" listesini görmek |
| **Başarı ölçüsü** | Hangi yetkinliğe çalışması gerektiğini birkaç tıklamada görebilmek |

### Persona 2 · Dr. Öğr. Üyesi Kemal Yıldırım — Staj Koordinatörü

| | |
| --- | --- |
| **Profil** | Bölüm staj koordinatörü, yaklaşık 120 öğrenciden sorumlu |
| **Hedef** | Öğrencileri uygun stajlara yönlendirmek, bölümün eksik kaldığı yetkinlikleri tespit etmek |
| **Sorunu** | Öğrenci yetkinlikleri dağınık. Hangi sektörün ne istediğini ve öğrencilerin bunu ne kadar karşıladığını toplu göremiyor |
| **Sistemden beklentisi** | Yetkinlik ve düzeye göre öğrenci filtrelemek, "en çok talep edilen yetkinlikler" ve "yetkinlik boşluğu" raporlarını görmek |
| **Başarı ölçüsü** | Bir sektör seçtiğinde öğrencilerin hangi yetkinliklerde geride kaldığını tek ekranda görmek |

### Persona 3 · Burak Demir — Firma Temsilcisi

| | |
| --- | --- |
| **Profil** | Orta ölçekli bir yazılım firmasında teknik ekip lideri |
| **Hedef** | Stajyer pozisyonu açmak ve beklentilerini net tanımlamak |
| **Sorunu** | İlan metinlerinde yetkinlikler serbest yazıldığı için beklenen düzey belirsiz kalıyor |
| **Sistemden beklentisi** | Pozisyon için gerekli yetkinlikleri ve minimum düzeyleri listeden seçerek tanımlamak |
| **Başarı ölçüsü** | Pozisyon beklentisinin sistemde yapılandırılmış (ölçülebilir) biçimde saklanması |

## 3. Kullanıcı hikâyeleri

Biçim: *"Bir [persona] olarak, [ne] istiyorum, böylece [neden]."*

| Kimlik | Persona | Kullanıcı hikâyesi | İlgili FR |
| --- | --- | --- | --- |
| US-01 | Öğrenci | Bir öğrenci olarak profilimi oluşturup güncellemek istiyorum, böylece sistemde beni tanımlayan doğru bilgiler bulunur. | FR-01 |
| US-02 | Öğrenci | Bir öğrenci olarak bildiğim yetkinlikleri 1–5 düzeyiyle eklemek ve güncellemek istiyorum, böylece yetkinlik profilim güncel kalır. | FR-02, FR-03, FR-13 |
| US-03 | Öğrenci | Bir öğrenci olarak bir staj ilanı seçip benim yetkinliklerimle karşılaştırmak istiyorum, böylece hangi yetkinliklerde eksik olduğumu görürüm. | FR-08 |
| US-04 | Öğrenci | Bir öğrenci olarak stajları sektöre, firmaya, şehre ve istenen yetkinliğe göre filtrelemek istiyorum, böylece bana uygun ilanları hızlıca bulurum. | FR-09 |
| US-05 | Firma temsilcisi | Bir firma temsilcisi olarak firmamı ve staj pozisyonumu kaydetmek istiyorum, böylece öğrenciler pozisyonu görebilir. | FR-04, FR-05, FR-06 |
| US-06 | Firma temsilcisi | Bir firma temsilcisi olarak pozisyon için gerekli yetkinlikleri ve minimum düzeyleri tanımlamak istiyorum, böylece beklentim ölçülebilir olur. | FR-07 |
| US-07 | Koordinatör | Bir koordinatör olarak belirli bir yetkinliğe belirli düzeyde sahip öğrencileri listelemek istiyorum, böylece uygun öğrencileri stajlara yönlendirebilirim. | FR-10 |
| US-08 | Koordinatör | Bir koordinatör olarak stajlarda en çok talep edilen yetkinlikleri görmek istiyorum, böylece bölümde hangi konulara ağırlık verilmesi gerektiğini bilirim. | FR-11 |
| US-09 | Koordinatör | Bir koordinatör olarak seçtiğim sektörün beklediği yetkinliklerde öğrencilerin ne kadarının eksik olduğunu görmek istiyorum, böylece destek gereken alanları belirlerim. | FR-12 |

## 4. Kullanım senaryoları (hoca belgesindeki 7.1–7.3 ile eşleşir)

**S1 · Öğrenci yetkinlik profili** (US-01, US-02)
1. Öğrenci profilini açar.
2. Yetkinlik sözlüğünden yetkinlik seçip düzeyini girer veya mevcut düzeyi günceller.
3. Sistem profili kategori bazında özetler (FR-13).

**S2 · Staj / pozisyon beklentisi** (US-05, US-06)
1. Firma kaydı (yoksa) oluşturulur ve faaliyet gösterdiği bir veya birden fazla sektöre bağlanır.
2. Staj pozisyonu oluşturulur.
3. Pozisyonun beklediği yetkinlikler ve minimum düzeyler eklenir. Kayıtlar veri tabanında saklanır.

**S3 · Yetkinlik boşluğu analizi** (US-03, US-09)
1. Bir öğrenci ve bir staj seçilir.
2. Sistem karşılanan, düzeyi yetersiz ve eksik yetkinlikleri veri tabanındaki kayıtlara göre listeler.
3. Sonuç filtrelenebilir. Koordinatör aynı analizi sektör düzeyinde toplu rapor olarak görebilir.

## 5. Kapsam dışı (1. hafta varsayımı)

Aşağıdakiler ekip onayına kadar kapsam dışı kabul edilmiştir:

- Kullanıcı girişi, şifre ve rol bazlı yetkilendirme. Ekranlar tek bir uygulama içinde personaya göre ayrılır.
- Öğrencinin stajlara gerçek başvuru yapması ve başvuru takibi.
- E-posta veya bildirim gönderimi.
- Gerçek kişi veya gerçek firma verisi. Yalnızca sentetik veri kullanılır.

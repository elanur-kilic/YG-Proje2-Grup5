# Güncel ER Diyagramı

Bu diyagram PostgreSQL şemasındaki sekiz tabloyu gösterir. `staj` kendi `staj_id` anahtarına sahip bir varlıktır. Her staj bir firmaya, her firma bir sektöre, her yetkinlik bir kategoriye bağlıdır. Stajın sektörü firması üzerinden bulunur.

```mermaid
erDiagram
    SEKTOR ||..o{ FIRMA : icerir
    FIRMA ||..o{ STAJ : acar
    KATEGORI ||..o{ YETKINLIK : gruplar
    OGRENCI ||--o{ OGRENCI_YETKINLIK : kaydeder
    YETKINLIK ||--o{ OGRENCI_YETKINLIK : tanimlar
    STAJ ||--o{ STAJ_YETKINLIK : gerektirir
    YETKINLIK ||--o{ STAJ_YETKINLIK : tanimlar

    SEKTOR {
        int sektor_id PK
    }
    FIRMA {
        int firma_id PK
        int sektor_id FK
    }
    STAJ {
        int staj_id PK
        int firma_id FK
    }
    KATEGORI {
        int kategori_id PK
    }
    YETKINLIK {
        int yetkinlik_id PK
        int kategori_id FK
    }
    OGRENCI {
        int ogrenci_id PK
    }
    OGRENCI_YETKINLIK {
        int ogrenci_id PK, FK
        int yetkinlik_id PK, FK
        smallint duzey
    }
    STAJ_YETKINLIK {
        int staj_id PK, FK
        int yetkinlik_id PK, FK
        smallint min_duzey
        boolean zorunlu_mu
    }
```

Öğrenci–yetkinlik ve staj–yetkinlik çoktan çoğa ilişkileri, kendi birleşik anahtarları olan ara tablolarla gösterilir. Alanların ve kısıtların tam listesi [ilişkisel şema belgesinde](04-iliskisel-sema.md) yer alır.

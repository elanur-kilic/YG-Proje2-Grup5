# Güncel ER Diyagramı

Bu diyagram PostgreSQL şemasındaki dokuz tabloyu gösterir. `staj` kendi `staj_id` anahtarına sahip bir varlıktır. Bir firma birden fazla sektörde faaliyet gösterebilir (`FIRMA_SEKTOR` ara tablosu, çoktan çoğa). Her staj bir firmaya ve o firmanın sektörlerinden birine bağlıdır: `STAJ`'ın `(firma_id, sektor_id)` ikilisi `FIRMA_SEKTOR`'e bileşik yabancı anahtarla bağlanır. Her yetkinlik bir kategoriye bağlıdır.

```mermaid
erDiagram
    FIRMA ||--|{ FIRMA_SEKTOR : faaliyet_gosterir
    SEKTOR ||--o{ FIRMA_SEKTOR : icerir
    FIRMA ||..o{ STAJ : acar
    FIRMA_SEKTOR ||..o{ STAJ : sektorunde_acilir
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
    }
    FIRMA_SEKTOR {
        int firma_id PK, FK
        int sektor_id PK, FK
    }
    STAJ {
        int staj_id PK
        int firma_id FK
        int sektor_id FK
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

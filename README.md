# DEMO-01 fotoğraf gözlemleyici

**Bu repodaki iki plaka görseli sentetik demo görselidir. Gerçek fabrika fotoğrafı değildir.** Yalnızca fotoğraftan vida sayısı ve A/B etiketini çıkaran küçük bir örnektir. Şartname, form, karşılaştırma ve web arayüzü içermez. Eğitilmiş yapay zekâ modeli kullanılmaz; yöntem klasik görüntü işlemedir.

## Tek komutla demo

Node.js 20 veya üzeri yeterlidir; `npm install` ve harici paket gerekmez.

**Windows PowerShell:** `node` komutu tanınmıyorsa [Node.js resmî indirme sayfasından](https://nodejs.org/en/download/) Windows Installer (`.msi`) ile Node.js LTS sürümünü kurun. Kurulumdan sonra PowerShell'i kapatıp yeniden açın. Önce `node --version` ile komutun çalıştığını doğrulayın; ardından bu repo klasörüne geçip aşağıdaki demo komutunu çalıştırın. `gh` ayrı bir araçtır ve yalnızca GitHub'a yükleme için gerekir; gerekirse [GitHub CLI resmî sayfasından](https://cli.github.com/) kurulabilir.

```bash
node src/demo.js
```

Bu komut `examples/good.png` ve `examples/faulty.png` sentetik demo görsellerini yeniden oluşturur; `results/` içine JSON, işaretli PNG ve yan yana demo ekran görüntüsü yazar. Beklenen terminal çıktısı:

```text
good: 4 vida, etiket B, uncertain=false
faulty: 3 vida, etiket A, uncertain=false
```

Testler: `node --test`.

Mevcut, aynı açıdaki bir PNG için:

```bash
node src/cli.js --image examples/good.png --json results/custom.json --marked results/custom.png --product-code DEMO-01
```

## Sonuçlar

| Görsel | Vida | Etiket | JSON | İşaretli görsel |
| --- | ---: | :---: | --- | --- |
| Sentetik doğru örnek | 4 | B | [observed_good.json](results/observed_good.json) | [marked_good.png](results/marked_good.png) |
| Sentetik hatalı örnek | 3 | A | [observed_faulty.json](results/observed_faulty.json) | [marked_faulty.png](results/marked_faulty.png) |

![İki sentetik demo görselinin işaretli ekran görüntüsü](results/demo_overview.png)

Yeşil kutular bulunan vidaları, mavi kutu etiket bölgesini gösterir. Eksik vida konumu bir vida bölgesi olarak raporlanmaz. Koordinatlar `[x, y, genişlik, yükseklik]` biçimindedir ve sol üst köşe `(0,0)` kabul edilir. Örnek JSON:

```json
{
  "product_code": "DEMO-01",
  "screw_count": 3,
  "label": "A",
  "evidence": {
    "image": "faulty.png",
    "screw_regions": [[121, 116, 39, 39], [481, 116, 39, 39], [121, 286, 39, 39]],
    "label_region": [275, 165, 90, 95]
  },
  "uncertain": false
}
```

## Yöntem

1. 640×440 piksel, sabit kamera açısı ve iyi ışık varsayılır. Dört beklenen vida konumunun çevresinde koyu pikseller ölçülür. Eşik ve boyut ölçütleriyle vida varlığı belirlenir; görülen koyu disklerin kutuları kanıt olarak kaydedilir.
2. Sabit etiket alanındaki koyu şekil 5×7 hücreye örneklenir ve A/B şablonlarıyla karşılaştırılır. Yeterli yakınlık ve iki sınıf arasında yeterli fark yoksa `label: null` döner.
3. Kararsız vida gözleminde `screw_count: null`; okunamayan etikette `label: null` ve her iki durumda `uncertain: true` döner. Boyutu farklı görselde iki değer de `null` olur.

## Sınırlamalar

- Kod yalnızca tek ürün, bu kamera geometrisi, 640×440 çözünürlük, PNG biçimi ve A/B etiketi için tasarlandı. Genel amaçlı OCR veya vida dedektörü değildir.
- Etiket sınıflandırıcısı blok harf biçimine dayanır; farklı yazı tipi, dönme, bulanıklık, parlama veya örtülme sonucu belirsizlik üretebilir. Gerçek kamera fotoğraflarında doğrulanmadı.
- Vida kararındaki eşikler sentetik örneğe ayarlandı. Gerçek veride eksik vida ile yoğun gölge veya parlama karışabilir. Gerçek veri için ölçüm ve yeniden ayar gerekir.
- Başarı oranı iddia edilmez. Testler iki istenen sentetik örneği ve bir okunamayan etiket durumunu kapsar.

## Dosyalar

- `src/generate.js`: iki sentetik demo görseli.
- `src/observe.js`: vida ve etiket gözlemi; JSON ve işaretli PNG üretimi.
- `src/png.js`: harici paket kullanmadan PNG okuma ve yazma.
- `test/observe.test.js`: anlamlı örnek ve belirsizlik testleri.

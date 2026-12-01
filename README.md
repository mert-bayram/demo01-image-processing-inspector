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

Yeşil kutular bulunan vidaları, mavi kutu etiket bölgesini gösterir. Eksik vida konumu bir vida bölgesi olarak raporlanmaz. Koordinatlar `[x, y, genişlik, yükseklik]` biçimindedir ve sol üst köşe `(0,0)` kabul edilir. `evidence.image`, JSON dosyasının bulunduğu klasöre göreli yoldur; böylece başka bir uygulama görseli doğrudan açabilir. Örnek JSON:

```json
{
  "product_code": "DEMO-01",
  "screw_count": 3,
  "label": "A",
  "evidence": {
    "image": "../examples/faulty.png",
    "screw_regions": [[121, 116, 39, 39], [481, 116, 39, 39], [121, 286, 39, 39]],
    "label_region": [275, 165, 90, 95]
  },
  "uncertain": false
}
```

## Yöntem

1. 640×440 piksel ve yaklaşık sabit kamera açısı varsayılır. Plakanın kenarı iki tarama çizgisinde bulunur; böylece küçük kadraj kaymalarında vida ve etiket bölgeleri birlikte taşınır.
2. Her vida konumunda yerel arka plana göre koyu pikseller ölçülür. Eşik ve boyut ölçütleriyle vida varlığı belirlenir; görülen koyu disklerin kutuları kanıt olarak kaydedilir.
3. Etiket bölgesindeki koyu şekil yerel zemin parlaklığına göre ayrılır, 5×7 hücreye örneklenir ve A/B şablonlarıyla karşılaştırılır. Yeterli yakınlık ve iki sınıf arasında yeterli fark yoksa `label: null` döner.
4. Plaka bulunamazsa veya vida gözlemi kararsızsa `screw_count: null`; okunamayan etikette `label: null` döner. Bu durumlarda `uncertain: true` olur.

## Uzman ekranıyla birlikte kullanım

İki repo yan yana klonlandıysa önce bu repoda `node src/demo.js` çalıştırın. Sonra [API ve uzman ekranı reposunda](https://github.com/HamerOfficial/API_ve_uzman_ekran) şu komutu çalıştırın:

```bash
python app.py --expected examples/hatali/expected.json --observed ../demo01-image-processing-inspector/results/observed_faulty.json
```

Bu komutun `expected.json` dosyası uzman ekranı reposunun örnek verisidir; gerçek PDF çıkarımı değildir. Bu repodaki JSON, görseli `../examples/faulty.png` yoluyla işaret eder. Uzman ekranı bu yolu `observed.json` konumuna göre çözer. Hatalı örnekte iki çelişki ve işaretli fotoğraf görünmelidir.

## Sınırlamalar

- Kod yalnızca tek ürün, bu kamera geometrisi, 640×440 çözünürlük, PNG biçimi ve A/B etiketi için tasarlandı. Plaka kayması ve parlaklık değişimi küçük aralıklarda test edildi; genel amaçlı OCR veya vida dedektörü değildir.
- Etiket sınıflandırıcısı blok harf biçimine dayanır; farklı yazı tipi, dönme, bulanıklık, parlama veya örtülme sonucu belirsizlik üretebilir. Gerçek kamera fotoğraflarında doğrulanmadı.
- Vida kararındaki eşikler sentetik örneğe ayarlandı. Gerçek veride eksik vida ile yoğun gölge veya parlama karışabilir. Gerçek veri için ölçüm ve yeniden ayar gerekir.
- Başarı oranı iddia edilmez. Testler iki sentetik örneği, kayma ve ışık değişimiyle oluşturulan varyasyonları, plakanın bulunamamasını ve okunamayan etiketi kapsar. Bu testler bağımsız gerçek fotoğraf doğrulaması değildir.

## Dosyalar

- `src/generate.js`: iki sentetik demo görseli.
- `src/observe.js`: vida ve etiket gözlemi; JSON ve işaretli PNG üretimi.
- `src/png.js`: harici paket kullanmadan PNG okuma ve yazma.
- `test/observe.test.js`: anlamlı örnek ve belirsizlik testleri.

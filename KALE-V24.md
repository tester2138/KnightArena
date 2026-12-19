# Kale Savaşları V24 · Chrome ölçümleri

WebGL destekliyorsa sabit haritanın görünür parçaları tek toplu komutla çiziliyor. Aynı kamera ve görüş açısında önceki liste kullanılıyor. Kamera hareket ettiğinde 192 köşelik bloklar dört kenara göre sınanıyor. Gökyüzü korunuyor. Bitki rüzgârı ve uzaklık etkisi için pay bırakılıyor. Karakter yüzeylerinde köşe yazımı ve normal uzunluğu hesabı sadeleşti.

## Son karşılaştırma

1280 × 720, her sahnede 72 kare, sürelerde ilk sekiz kare hariç. Komut ve köşe sayıları sadece drawArrays ve multiDrawArraysWEBGL çağrılarını içerir. İndeksli karakter ve çim komutları dahil değildir. Komut azalması FPS artış yüzdesi değildir.

| Konum | Komut V23 → V24 | Köşe V23 → V24 | Ortalama kare aralığı ms V23 → V24 |
|---|---|---|---|
| Kale çıkışı | 15 → 5 | 447354 → 426234 | 16,67 → 17,46 |
| Köprü | 26 → 5 | 307649 → 285569 | 16,67 → 16,67 |
| Merkez | 32 → 5 | 345201 → 317361 | 16,66 → 16,97 |
| Rakip kapısı | 24 → 5 | 203494 → 176998 | 16,67 → 16,67 |
| 20 bot ve dönen kamera | 28 → 5 | 350518 → 326902 | 17,60 → 17,73 |

Dört tekrarda kalabalık sahnenin ortalama kare aralığı eski sürümde 17,60–22,49 ms, yeni sürümde 17,73–21,70 ms. Sürekli bir FPS artışı gözlenmedi. Tarayıcı testleri yerel sahne tekrarıdır. Ağ gecikmesini ölçmez. Son turda beş arayüz görüntüsünün özeti eşleşti. 3B görüntülerde sahne başına 0–15 piksel farklıydı. Aynı sürüm tekrarında da fark oluşabiliyor.

## Tekrar

V23 dist/index.html dosyasını yedek/v23/index.html olarak sakla. node web-build.js ve node siege-bench.cjs yedek/v23/index.html çalıştır. Önce /before ardından /after aç. node siege-range-test.cjs ile 144 görünümde toplu ve klasik çizim yollarını denetle. node performance-test.js ile 84 sahnenin geometri özetini karşılaştır. Her iki sürümde 779c835b44ab26ff73141257c3f41e73a05c5de30a6e294cd2e02443d945be4d elde edildi.

# Kale Savaşları tarayıcı ve ağ ölçümleri

Savaş alanı, çözünürlük ayarları, modeller, gölgeler, savaş hızı, güncelleme sıklığı ve NP kuralları korunuyor. Kapı geometrisi hasar desenine göre saklanır. Dalgalanan sancaklarda ortak köşe hesapları ve çayırda görüş alanı dışında kalan otların çizim listesi tekrar kullanılır.

## Ağ

Yeni tarayıcılar Kale Savaşları'na girerken değişiklik paketlerini ister. İlk iletim, kadro değişikliği, kaçırılan yayın veya 160 yayın aralığında tam durum gönderilir. Eskiden açık tarayıcılar eski yöntemi kullanabilir. Tarayıcı son doğrulanmış oyuncu konumları arasında hareketi yumuşatır. Sunucu hasar ve ödülleri belirlemeye devam eder.

node siege-stream-test.js ile 20 bot yanında 2, 20 ve 100 oyunculu 45 saniyelik üç simülasyon çalıştırılır. Her güncelleme eski yöntemle alan alan karşılaştırılır. İkinci bağlantıda bazı yayınlar kasıtlı olarak atlanır. Z_SYNC_FLUSH ile sıkıştırılmış uygulama verileri aşağıdadır. Protokol başlıkları, TLS ve tarayıcının yüklediği dosyalar dahil değildir.

| Oyuncu | Önce (bayt) | Sonra (bayt) |
|---|---:|---:|
| 2 | 232866 | 190872 |
| 20 | 413138 | 329368 |
| 100 | 1167391 | 842845 |

node siege-latency-test.js yerel iki WebSocket istemcisiyle üç kısa kuşatma sonu oynatır. Botlar merkezden, saldırgan kapıdan başlar. Kapı canı sadece bu testte 320 olur. Gidiş dönüş 40, 180 ve 350 ms olarak taklit edilir. Son turda bir oyuncunun gelen mesajlarına 650 ms bekleme eklenir.

## Çizim

node web-build.js sonrasında node siege-bench.cjs yedek/v22/index.html ile başlat. Önce /before ardından /after aç. Karşılaştırma için aynı bilgisayarda alınan 1280 × 720 boyutlu dört sahne bellekte tutulur. Kare süreleri yaklaşık 16,7 ms kaldı. Aynı görüntü tekrar çizildiğinde de fark görülebiliyor. Referansa göre fark eski sürüm tekrarlarında en fazla 21, yeni sürümde 22 pikseldi. Bunlar bir cihazdaki ölçümlerdir. Canlı sunucunun 100 eşzamanlı kullanıcı kapasitesini göstermez.

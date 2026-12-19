# KnightArena Online

[Oyunu aç](https://knightarena.vercel.app)

Tek Render süreci tüm savaş alanlarını yönetir. Hesap başına tek bağlantı kabul edilir. Üç seçenek aynı NP bakiyesini ve envanteri kullanır. Birden fazla süreç ayrı dünyalar oluşturur. İkinci sunucuya geçmeden önce oyuncuları ortak bir savaş sunucusuna yönlendirmek gerekir.

- 1v1 Arena ilk bekleyen rakiple eşleştirir. Beş muhafızdan biri de seçilebilir. Muhafız dövüşü sunucuda çalışır.
- Arena, 12 bot ve en fazla 20 gerçek oyuncuyla mevcut ortak haritadır.
- Kale Savaşları için tek ortak oda ve takım başına 10 bot vardır. Kodda oyuncu sınırı yoktur. Kapasiteyi sunucu, ağ ve istemciler belirler. Girişte mavi veya kırmızı seçilir. Avlularda hasar engellenir. Sadece karşı kapı hasar alır. Kapı başına 300.000 can vardır. Bir savaşta kapılar iyileşmez. Kapı düşünce o anda bağlı olan kazanan taraftaki gerçek oyuncular birer kez 500 NP alır. Savaş sona erer. Tüm oyuncuların kayıtları onaylandığında yedi saniyelik sonuç ekranı sonrasında aynı bağlantı üzerinden lobiye dönülür. Lobi bağlantısı 15 dakika açık kalabilir. Kapı hasarı iki saniyelik aralıklarla ve son oyuncu ayrıldığında kaydedilir. Tur geçişi ve zaferde kayıt hemen başlatılır. Ödüller hesap bazında yazılır. Ani sunucu kaybında tüm hesaplara ve kapıya aynı anda yazma garantisi yoktur.

## Yayın

Node.js 24 ile npm install, npm test ve node web-build.js çalıştır. Vercel kök dizinindeki api/account.js ve api/progress.js işlevlerini, dist içindeki sayfayı ve varlıkları yayımla. Vercel'de özel Blob deposu, BLOB_READ_WRITE_TOKEN ve ARENA_SIGNING_KEY gerekir. Render GAME_ORIGIN değeri https://knightarena.vercel.app olmalı. Arena adresi değişirse web-build.js ve api/progress.js birlikte güncellenmeli. Giriş belgesi anahtarının herkese açık karşılığı tickets.js içindedir.

Önce kayıt işlevini, sonra Render üzerinde world-server.js sürecini, ardından tarayıcı sürümünü yayımla. Sunucu adresinde progress alanının 1 olduğunu doğrula. Otomatik Render yayınına güvenme.

## Kayıt ve doğrulama

Bakiye, sahiplik ve takılı ekipman sunucudan imzalı olarak ayrı bir özel hesap kaydına gider. Sunucu anahtarı her başlangıçta yenilenir. Kayıt değişiklikleri sırayla yazılır. Normal çıkışta sunucu kaydı onaylayana kadar beklenir. Ani sunucu kaybında henüz yazılmamış değişiklikler kaybolabilir. Eski oturumların kayıtları yoktur.

node world-test.js yerel testi çalıştırır. node live-world-test.cjs --live iki kalıcı test hesabı oluşturur ve gerçek arenada iki yönlü görünürlük, yetenek, NP kazanımı, alışveriş ve yeniden girişi sınar.

Kale testleri için node siege-test.js ve node citadel-test.js çalıştır. node siege-live-test.cjs --live iki yeni test hesabı oluşturur, kale çıkışlarını, karşılıklı görünürlüğü, düelloyu, muhafızı, ortak arenayı ve geri dönüşte taraf değiştirmeyi kontrol eder. Canlıda kapıları yıkmaz.

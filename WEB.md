# KnightArena Online

[Oyunu aç](https://knightarena.vercel.app)

Tek bir Render süreci tüm oyuncuları 12 botla aynı dünyada buluşturur. Aynı hesap bir defa bağlanır. Kapasite 20 gerçek oyuncudur. İkinci sunucu örneği ayrı bir arena oluşturacağı için yatay ölçekleme kullanma.

## Yayın

Node.js 24 ile npm install, npm test ve node web-build.js çalıştır. Vercel kök dizinindeki api/account.js ve api/progress.js işlevlerini, dist içindeki sayfayı ve varlıkları yayımla. Vercel'de özel Blob deposu, BLOB_READ_WRITE_TOKEN ve ARENA_SIGNING_KEY gerekir. Render GAME_ORIGIN değeri https://knightarena.vercel.app olmalı. Arena adresi değişirse web-build.js ve api/progress.js birlikte güncellenmeli. Giriş belgesi anahtarının herkese açık karşılığı tickets.js içindedir.

Önce kayıt işlevini, sonra Render üzerinde world-server.js sürecini, ardından tarayıcı sürümünü yayımla. Sunucu adresinde progress alanının 1 olduğunu doğrula. Otomatik Render yayınına güvenme.

## Kayıt ve doğrulama

Bakiye, sahiplik ve takılı ekipman sunucudan imzalı olarak ayrı bir özel hesap kaydına gider. Sunucu anahtarı her başlangıçta yenilenir. Kayıt değişiklikleri sırayla yazılır. Normal çıkışta sunucu kaydı onaylayana kadar beklenir. Ani sunucu kaybında henüz yazılmamış değişiklikler kaybolabilir. Eski oturumların kayıtları yoktur.

node world-test.js yerel testi çalıştırır. node live-world-test.cjs --live iki kalıcı test hesabı oluşturur ve gerçek arenada iki yönlü görünürlük, yetenek, NP kazanımı, alışveriş ve yeniden girişi sınar.

# KnightArena Online

[Oyunu aç](https://knightarena.vercel.app)

Tek Render süreci tüm savaş alanlarını yönetir. Hesap başına tek bağlantı kabul edilir. Üç seçenek aynı NP bakiyesini ve envanteri kullanır. Birden fazla süreç ayrı dünyalar oluşturur. İkinci sunucuya geçmeden önce oyuncuları ortak bir savaş sunucusuna yönlendirmek gerekir.

- Kayıt ve girişten sonra bu tarayıcıda oturum açık kalır. Tekrar açılışta yeni bir bağlantı bileti alınır ve karakter şehre döner. Oturum çerezinin ömrü 365 gündür. Son yenilemeden en az bir gün sonra siteye dönüldüğünde süre yenilenir. Çerezleri silmek veya gizli pencereyi kapatmak otomatik girişi durdurur. Şehirde Hesaptan çık seçildiğinde sunucu oturum kaydını siler. Ortak cihazlarda çıkış yap. Hesap başına tek aktif oyun bağlantısı kuralı sürer.
- Şehirde sağ üstteki dişliyle FPS ve çözünürlük, yanındaki simgeyle tam ekran ayarlanır.
- Taç Avı sırasında en az üçlük serideki Arena liderine H ile kilitlen. Mobilde av kartına dokun. Onu yenen oyuncu normal 3 NP yerine toplam 5 NP alır.
- Kale Savaşları’nda üç köprünün ortasındaki çizgiler arasında 6 saniye kal. Rakip varsa ilerleme durur. Alanı terk etmek devam eden ele geçirmeyi sıfırlar. Her köprü düşman kapısına verilen hasarı %12 artırır. Sahiplik savaş boyunca kalır. Kale kapısındaki pencerede iki kapının sağlığını ve takım bonuslarını görebilirsin.
- Şehri keşfet düğmesi oturum açmadan yerel bir önizleme başlatır. Bu önizlemede sohbet kapalıdır ve kapılar giriş ekranına yönlendirir.
- V32 Divan’a şehirde G ile veya şehir armasından ulaş. Klanların 20 kişilik açık kadroları vardır. Kurucu ayrılırsa yönetim kalan üyelerden birine geçer. Son üye ayrılırsa klan kapanır. Kazanan tarafta temsil edilen her klan kale başına 10 puan alır. Pazartesi 00.00 UTC’de ilk sıradaki klan bir haftalığına şehri temsil eder. Eşitlikte ad sırası geçerlidir.
- Arena kapısından 3v3 dereceliye gir. Altı oyuncu puanlarına göre takımlara ayrılır. 3 dakikada 9 skor veya süre sonundaki üstünlük zafer getirir. Başlayan maçtan ayrılmak takım için hükmen yenilgidir. Zafer +24, mağlubiyet −20, beraberlik 0 puan. Dört haftada bir puanlar 1000’e döner. Lig zaferi 8 şöhret, 12 altın ve Ejder özü verir. Kale zaferi 12 şöhret, 20 altın ve Ejder özü verir.
- Arena, düello ve kaledeki her skor 3 altın, 1 şöhret ve bir cevher verir. Unvan eşikleri 1, 10, 40, 100. İlk üç savaşçı meydanda heykelle temsil edilir. Ocakta kuşanılan silah +6’ya kadar geliştirilir. Her kademe Arena ve Kale’de doğrudan hasarı yüzde bir artırır. Pazar sadece cevher içindir. Oyuncu başına en çok üç ilan. İlk altı ilan fiziksel tezgâhlarda da görünür.
- Klanlar, lig, şöhret ve ticaret aynı sürümlü özel kayıttadır. Bir satış iki bakiyeyi ve ilanı aynı yazımda değiştirir. Tek süreç için tasarlanmıştır. Kayıt 1,8 MB sınırına ulaşmadan işlemsel veritabanına taşınmalıdır.
- Gündoğumu, kayıt ve girişten sonra herkesin doğduğu tek ortak şehirdir. Sunucu ilk bağlantıda savaş seçimini kabul etmez. Şehrin 130 × 105,5 metrelik surları içinde Gül Bahçesi, İpek Pazarı, Üç Köprü ve Yel Değirmenleri bulunur. Mini haritaya tıklayarak bir noktaya yürüyebilirsin. WASD veya dokunmatik çubuk ile yürü, boşluk tuşu veya ok ile zıpla. Q ve E veya sürükleme ile kamerayı çevir. Şehirde hasar, yetenek, hedefleme kapalıdır. Enter ile sohbete yaz, tekrar Enter ile gönder. Mesajlar yalnızca aynı anda şehirde bulunanlara gider. Baloncuklar 5,6 saniye görünür. Son 60 satır şehirden çıkınca silinir. Sunucu iki mesaj arasında en az 900 ms ister.
- Arven meydanın doğusundaki tezgâhta durur. Yeşil tabelayı seçerek ona yürü. Yeni eşyalar için en fazla 2,65 metre uzakta olmalısın. Konuşmayı kapatırsan Arven’e tekrar tıkla veya yanında R tuşuna bas. Envanter düğmesi ya da I tuşuyla şehirde sana ait eşyaları kuşanabilirsin. Savaşta yalnızca Şehre dön, şehirde Hesaptan çık kullanılabilir. Kale sonucu kaydedilince şehre otomatik dönersin.
- Batıda mavi düello, kuzeyde altın arena, doğuda kızıl kale kapısı bulunur. Tabelaya tıklarsan karakterin kapıya yürür. Yön tuşları veya dokunmatik çubuk yürüyüşü keser. Eşiğe yaklaş, seçim yap ve katıl. İptalden sonra yeniden açmak için eşikten geri çekil. Şehre dönüşte hesap, ekipman ve NP aynı bağlantıda korunur.
- Şehrin 20 sakini sunucuda ortak hareket eder. Kalıcı isimler ve eşya dağılımı arena.js içinde citizens dizisindedir. Beş tam set ve 15 karışık takım toplam 36 parçayı kapsar. Bu karakterler sohbet yazmaz ve çevrimiçi hesap sayısına eklenmez.
- Düello çağrısına dokunursan mavi kapıya yürürsün. İlk iki raundu kazanan seriyi alır. 35 saniye sonra çember daralmaya başlar. Son şampiyonun Anka’sı, yeni bir şampiyon çıkana kadar en fazla beş dakika şehirde ona eşlik eder.
- PvP, Arena ve Kale Savaşları sırasında 6. yeteneğin ilk 420 milisaniyesinde gelen ilk doğrudan vuruşu savuşturursun. 3,2 saniye içinde 5 veya 7 ile güçlendirilmiş karşılık ver. Kalan kalkan süresinde normal koruma devam eder. Arena’da en az üçlük serisi olan lider taç taşır.
- 1v1 Arena ilk bekleyen rakiple eşleştirir. Beş muhafızdan biri de seçilebilir. Muhafız dövüşü sunucuda çalışır.
- Arena, 12 şehir sakini ve en fazla 20 oyuncuyla mevcut ortak haritadır.
- Kale Savaşları için tek ortak oda ve takım başına 10 şehir sakini vardır. Kodda oyuncu sınırı yoktur. Kapasiteyi sunucu, ağ ve istemciler belirler. Girişte mavi veya kırmızı seçilir. Avlularda hasar engellenir. Sadece karşı kapı hasar alır. Kapı başına 300.000 can vardır. Bir savaşta kapılar iyileşmez. Kapı düşünce o anda bağlı olan kazanan taraftaki gerçek oyuncular birer kez 500 NP alır. Savaş sona erer. Tüm oyuncuların kayıtları onaylandığında yedi saniyelik sonuç ekranı sonrasında aynı bağlantı üzerinden şehre dönülür. Kapı hasarı iki saniyelik aralıklarla ve son oyuncu ayrıldığında kaydedilir. Tur geçişi ve zaferde kayıt hemen başlatılır. Ödüller hesap bazında yazılır. Ani sunucu kaybında tüm hesaplara ve kapıya aynı anda yazma garantisi yoktur.

## Yayın

Node.js 24 ile npm install, npm test ve node web-build.js çalıştır. Vercel kök dizinindeki api/account.js ve api/progress.js işlevlerini, dist içindeki sayfayı ve varlıkları yayımla. Vercel'de özel Blob deposu, BLOB_READ_WRITE_TOKEN ve ARENA_SIGNING_KEY gerekir. Render GAME_ORIGIN değeri https://knightarena.vercel.app olmalı. Arena adresi değişirse web-build.js ve api/progress.js birlikte güncellenmeli. Giriş belgesi anahtarının herkese açık karşılığı tickets.js içindedir.

Önce kayıt işlevini, sonra Render üzerinde world-server.js sürecini, ardından tarayıcı sürümünü yayımla. Sunucu adresinde progress alanının 1, version alanının 31 olduğunu doğrula. Otomatik Render yayınına güvenme.

## Kayıt ve doğrulama

Bakiye, sahiplik ve takılı ekipman sunucudan imzalı olarak ayrı bir özel hesap kaydına gider. Sunucu anahtarı her başlangıçta yenilenir. Kayıt değişiklikleri sırayla yazılır. Normal çıkışta sunucu kaydı onaylayana kadar beklenir. Ani sunucu kaybında henüz yazılmamış değişiklikler kaybolabilir. Eski oturumların kayıtları yoktur.

node world-test.js yerel testi çalıştırır. node live-world-test.cjs --live iki kalıcı test hesabı oluşturur ve şehirde karşılıklı görünürlük, arenada yetenek ve NP kazanımı, Arven’in yanında alışveriş ve yeniden girişi sınar.

Kale testleri için node siege-test.js ve node citadel-test.js çalıştır. node siege-live-test.cjs --live iki yeni test hesabı oluşturur, kale çıkışlarını, karşılıklı görünürlüğü, düelloyu, muhafızı, ortak arenayı ve geri dönüşte taraf değiştirmeyi kontrol eder. Canlıda kapıları yıkmaz.

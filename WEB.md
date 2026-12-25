# KnightArena Online

## V51 · Test ve canlı yayın

[KnightArena test alanı](https://knightarena.vercel.app) aynı Vercel projesinde `staging` dalının son başarılı önizlemesini açar. [Dagger Online](https://daggeronline.com) `main` dalını kullanır. İki adres arasındaki yönlendirmeyi geri getirme.

1. Geliştirmeyi `staging` üzerinde yap. Node 24 ile `npm test`, `VERCEL_ENV=preview node web-build.js` ve `node web-build.js` çalıştır. İkinci derlemede test sayfaları silinir.
2. Staging dağıtımı hazır olunca Vercel üzerinden iki alan adının dağıtım kimliklerini karşılaştır. [Test sürümündeki](https://knightarena.vercel.app/release.json) `environment`, `branch` ve `commit` alanlarını doğrula. Tüm tarayıcı kontrolleri yalnızca test adresinde yapılır.
3. Test galerisinde Check all ile bütün sahneleri ve on bossun saldırı ve ödül durumlarını kontrol et. Görsel inceleme için boss seç. Cast hazırlığı, Impact vuruşu, Echo ikinci saldırıyı, Victory son vuruşu ve Assist kişisel asist ödülünü gösterir. Fight yerel simülasyonda karşılaşma başlatır. Finisher tek vuruşluk boss provasıdır. [Noxar](https://knightarena.vercel.app/landscapes.html?boss=Noxar) ve [düşük grafik modu](https://knightarena.vercel.app/landscapes-low.html) doğrudan açılabilir. Şehir, Arena, Düello, köprü ve bölgeler de sahne menüsündedir.
4. Oyuncu hareketini, görselleri, WebGL durumunu ve değişen akışı doğrula. Başarısızsa düzeltip yeniden test et. Başarıdan sonra aynı SHA'yı fast-forward ile main'e taşı. Üretim derlemesi `release-gate.cjs` ile test adresinin aynı sürümü sunduğunu doğrular. Önizleme oturum koruması etkinse GitHub üzerinde staging dalı ve ilgili Vercel kontrolü birlikte aranır. Tarayıcı incelemesi ayrı bir adımdır.
5. Üretimde doğru SHA, READY durumu ve iki adresin hâlâ ayrı dağıtımlarda olduğunu Vercel üzerinden doğrula. Gerekirse önceki çalışan üretim dağıtımına dön. Test adresinin dalını ve kayıt sunucusunu değiştirme.

Test galerisinde hesap açılmaz. Dövüş, kayıt onayı ve ödüller tarayıcı belleğindedir. Sayfayı yenilemek provayı sıfırlar. Test sürümü canlı WebSocket adresi içermez. Önizlemede hesap ve ilerleme uçları kapalıdır. Bu ortam gerçek ağ gecikmesini veya kalıcı üretim kayıtlarını sınamaz. Sunucu değişiklikleri için ayrıca yalıtılmış oturum, ağ, kayıt ve ekonomi testlerini çalıştır. Render üzerinde hem `GAME_ORIGIN` hem de `PROGRESS_ORIGIN` değeri `https://daggeronline.com` olmalıdır.

## Oyun sunucusu

Tek Render süreci tüm savaş alanlarını yönetir. Hesap başına tek bağlantı kabul edilir. Üç seçenek aynı NP bakiyesini ve envanteri kullanır. Birden fazla süreç ayrı dünyalar oluşturur. İkinci sunucuya geçmeden önce oyuncuları ortak bir savaş sunucusuna yönlendirmek gerekir.

- Kayıt ve girişten sonra bu tarayıcıda oturum açık kalır. Tekrar açılışta yeni bir bağlantı bileti alınır ve karakter şehre döner. Oturum çerezinin ömrü 365 gündür. Son yenilemeden en az bir gün sonra siteye dönüldüğünde süre yenilenir. Çerezleri silmek veya gizli pencereyi kapatmak otomatik girişi durdurur. Şehirde Hesaptan çık seçildiğinde sunucu oturum kaydını siler. Ortak cihazlarda çıkış yap. Hesap başına tek aktif oyun bağlantısı kuralı sürer.
- Şehirde sağ üstteki dişliyle FPS ve çözünürlük, yanındaki simgeyle tam ekran ayarlanır.
- Taç Avı sırasında en az üçlük serideki Arena liderine H ile kilitlen. Mobilde av kartına dokun. Onu yenen oyuncu normal 3 NP yerine toplam 5 NP alır.
- Kale Savaşları’nda üç köprünün ortasındaki çizgiler arasında 6 saniye kal. Rakip varsa ilerleme durur. Alanı terk etmek devam eden ele geçirmeyi sıfırlar. Her köprü düşman kapısına verilen hasarı %12 artırır. Sahiplik savaş boyunca kalır. Kale kapısındaki pencerede iki kapının sağlığını ve takım bonuslarını görebilirsin.
- Şehri keşfet düğmesi oturum açmadan yerel bir önizleme başlatır. Bu önizlemede sohbet kapalıdır ve kapılar giriş ekranına yönlendirir.
- V33 Gündoğumu, kayıt ve girişten sonra herkesin doğduğu tek ortak şehirdir. Sunucu ilk bağlantıda savaş seçimini kabul etmez. Şehrin 130 × 105,5 metrelik surları içinde Gül Bahçesi, İpek Pazarı, Üç Köprü ve Yel Değirmenleri bulunur. Mini haritaya tıklayarak bir noktaya yürüyebilirsin. WASD veya dokunmatik çubuk ile yürü, boşluk tuşu veya ok ile zıpla. Q ve E veya sürükleme ile kamerayı çevir. Şehirde hasar, yetenek, hedefleme kapalıdır. Enter ile sohbete yaz, tekrar Enter ile gönder. Mesajlar yalnızca aynı anda şehirde bulunanlara gider. Baloncuklar 5,6 saniye görünür. Son 60 satır şehirden çıkınca silinir. Sunucu iki mesaj arasında en az 900 ms ister.
- Arven meydanın doğusundaki tezgâhta durur. Yeşil tabelayı seçerek ona yürü. Yeni eşyalar için en fazla 2,65 metre uzakta olmalısın. Konuşmayı kapatırsan Arven’e tekrar tıkla veya yanında R tuşuna bas. Envanter düğmesi ya da I tuşuyla şehirde sana ait eşyaları kuşanabilirsin. Savaşta yalnızca Şehre dön, şehirde Hesaptan çık kullanılabilir. Kale sonucu kaydedilince şehre otomatik dönersin.
- Batıda mavi düello, kuzeyde altın arena, doğuda kızıl kale kapısı bulunur. Tabelaya tıklarsan karakterin kapıya yürür. Yön tuşları veya dokunmatik çubuk yürüyüşü keser. Eşiğe yaklaş, seçim yap ve katıl. İptalden sonra yeniden açmak için eşikten geri çekil. Şehre dönüşte hesap, ekipman ve NP aynı bağlantıda korunur.
- Şehrin 20 sakini sunucuda ortak hareket eder. Kalıcı isimler ve eşya dağılımı arena.js içinde citizens dizisindedir. Beş tam set ve 15 karışık takım toplam 36 parçayı kapsar. Bu karakterler sohbet yazmaz ve çevrimiçi hesap sayısına eklenmez.
- Düello çağrısına dokunursan mavi kapıya yürürsün. İlk iki raundu kazanan seriyi alır. 35 saniye sonra çember daralmaya başlar. Son şampiyonun Anka’sı, yeni bir şampiyon çıkana kadar en fazla beş dakika şehirde ona eşlik eder.
- PvP, Arena ve Kale Savaşları sırasında 6. yeteneğin ilk 420 milisaniyesinde gelen ilk doğrudan vuruşu savuşturursun. 3,2 saniye içinde 5 veya 7 ile güçlendirilmiş karşılık ver. Kalan kalkan süresinde normal koruma devam eder. Arena’da en az üçlük serisi olan lider taç taşır.
- 1v1 Arena ilk bekleyen rakiple eşleştirir. Beş muhafızdan biri de seçilebilir. Muhafız dövüşü sunucuda çalışır.
- Arena, 12 şehir sakini ve en fazla 20 oyuncuyla mevcut ortak haritadır.
- Kale Savaşları için tek ortak oda ve takım başına 10 şehir sakini vardır. Kodda oyuncu sınırı yoktur. Kapasiteyi sunucu, ağ ve istemciler belirler. Girişte mavi veya kırmızı seçilir. Avlularda hasar engellenir. Sadece karşı kapı hasar alır. Kapı başına 300.000 can vardır. Bir savaşta kapılar iyileşmez. Kapı düşünce o anda bağlı olan kazanan taraftaki gerçek oyuncular birer kez 500 NP alır. Savaş sona erer. Tüm oyuncuların kayıtları onaylandığında yedi saniyelik sonuç ekranı sonrasında aynı bağlantı üzerinden şehre dönülür. Kapı hasarı iki saniyelik aralıklarla ve son oyuncu ayrıldığında kaydedilir. Tur geçişi ve zaferde kayıt hemen başlatılır. Ödüller hesap bazında yazılır. Ani sunucu kaybında tüm hesaplara ve kapıya aynı anda yazma garantisi yoktur.

## Yayın

Node.js 24 ile npm install, npm test ve node web-build.js çalıştır. Vercel kök dizinindeki api/account.js ve api/progress.js işlevlerini, dist içindeki sayfayı ve varlıkları yayımla. Vercel'de özel Blob deposu, BLOB_READ_WRITE_TOKEN ve ARENA_SIGNING_KEY gerekir. Render ortamındaki iki origin değeri canlı alan adına bağlı kalmalı. Arena adresi değişirse web-build.js ve api/progress.js birlikte güncellenmeli. Giriş belgesi anahtarının herkese açık karşılığı tickets.js içindedir.

Önce kayıt işlevini, sonra Render üzerinde world-server.js sürecini, ardından tarayıcı sürümünü yayımla. Sunucu sürümünü ve protokol uyumunu yayımlanan sunucu paketiyle karşılaştır. Otomatik Render yayınına güvenme.

## Kayıt ve doğrulama

Bakiye, sahiplik ve takılı ekipman sunucudan imzalı olarak ayrı bir özel hesap kaydına gider. Sunucu anahtarı her başlangıçta yenilenir. Kayıt değişiklikleri sırayla yazılır. Normal çıkışta sunucu kaydı onaylayana kadar beklenir. Ani sunucu kaybında henüz yazılmamış değişiklikler kaybolabilir. Eski oturumların kayıtları yoktur.

Dünya, kale ve geometri doğrulaması için `node world-test.js`, `node siege-test.js` ve `node citadel-test.js` çalıştır. Tarihî canlı test betikleri yalnız yalıtılmış .test uçlarını kabul eder.

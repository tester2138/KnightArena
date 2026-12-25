# Dagger Online · Kül Hisarı

**V52 · 25 Aralık 2026**

[Canlı oyun](https://daggeronline.com) · [Test alanı](https://knightarena.vercel.app) · [Yayın ve geri dönüş adımları](WEB.md)

Dört sınıfın yüz ve saç ışığı, zırh kaplamaları, pelerin armaları, kanatları ve silahları güncellendi. Beceri ışıkları 28 saldırı ve savunma hareketinin mevcut zamanlamasını izler. Silahlar eldeki konuma taşınmadan önce bir kez oluşturulur. Uzak karakterlerin küçük zırh parçaları sadeleştirilir.

[Karakter galerisi](https://knightarena.vercel.app/?heroes=1) yalnız test ortamında çalışır. Hero test düğmesi 44 ekipman görünümünü iki açıdan, 28 beceriyi üç aşamada denetler. Hero FPS düğmesi 1280×720 çözünürlükte portre, beceri ve 13 karakterli sahne sırasıyla kare hızını ve kare başına ortanca çizim çağrısı süresini gösterir. Karşılaştırmayı aynı tarayıcıda, sekme öndeyken üç kez tekrarlayın.

**V51 · 24 Aralık 2026**

On World PvP bossu için yeni model ayrıntıları, özel saldırılar ve kişisel ödül armaları eklendi. Son vuruş bossun KP ödülünü, geçerli bir asist ise 1 KP gösterir. Kum saati kalıcı kayıt onaylanana kadar görünür.

Tüm geliştirmeler önce staging dalında ve yalnız test adresinde denenir. Onaylanan SHA aynı haliyle main dalına alınır. Adresler tek Vercel projesinde ayrı dağıtımlarda kalır. Test hesabı ve KP kalıcı olarak kaydedilmez.

**V40 · 20 Aralık 2026**

[Oyuna gir](https://daggeronline.com). Şehirde bir isme dokun veya Sosyal bölümünde adla ara. Parti lideri Arena veya Kale için hazır kontrolünü başlatır. Beş kişilik partide aynı savaştaki uygun üyeler, mesafeden bağımsız olarak, son vuruş başına birer asist kazanır. Aynı kişiye iki asist yazılmaz. Arven'de bir parçayı denemek, satın almak ve eksik seti tamamlamak ayrı seçimlerdir.

Node 24 ile `npm test` ve `node web-build.js`. Canlı katalog ka4, ilerleme protokolü ka3. Üretim geri dönüşünde kayıtları koruyun. Satışları durdurmak için dünya servisinde `DAGGER_SALES_OFF=1` kullanılabilir.

## Geçmiş sürümler

**V21 · Kale Savaşları**

[Canlı oyunda](https://daggeronline.com) giriş yaptıktan sonra 1v1 Arena, Arena veya Kale Savaşları seç. Kaleni korumak için kırmızı ya da mavi safta yer al. Üç yolun ortasında takımınla birleş, karşı kapıyı yık. Kazanan taraftaki her bağlı oyuncu 500 NP alır. [Yayın ve test notları](WEB.md).

**V19 · Görünürlük ve çizim performansı**

Çayırın görünür bölümü rüzgâr, uzaklık ve yansıma paylarıyla hesaplanır. Kamera çok az hareket ettiğinde aynı liste tekrar kullanılır. 32 bit indeks desteği olmayan tarayıcılar eski çizim yolunu kullanır. Mermer zeminin yansıması yalnızca okunabilecek bölgede çizilir. Hareketli gölgeler için konuma özel bir program kullanılır. Tek ekleme bağlı karakter noktalarında gereksiz ağırlık hesabı atlanır. Çözünürlük, ışık örnekleri, görüş uzaklığı ve oyun kuralları korunur.

- `node visibility-test.js` ile atlanan çimleri, küçük kamera hareketlerinde liste kullanımını ve yansıma sınırlarını kontrol et.
- `node web-build.js` sonrasında `node render-bench.cjs` çalıştır ve yazdırılan yerel adresi tarayıcıda aç. Bu sayfa yalnızca ölçüm içindir. Canlı sürümde ölçüm kodu çalışmaz.
- Karşılaştırma 1280 × 720 çözünürlükte 12 kez aynı sahneyi iki yöntemle çizer. `changes` farklı RGBA bileşenlerinin sayısını, `maxDelta` en büyük kanal farkını verir. Aynı sahnenin tekrarlı çiziminde de sürücüye göre küçük farklar oluşabilir. Ardından sabit sahnede eski ve yeni çizim yollarını dönüşümlü olarak dörder kez 40 kare boyunca ölçer. `old` ve `new` değerleri kare başına milisaniyedir. İki yol aynı karakter hesaplarını kullanır. Sonuçları çevrimiçi maçın FPS değeri olarak yorumlama.

**V18 · Performans**

Grafik dosyaları, gölgelendiriciler, kalite eşikleri ve oyun kuralları V17 ile aynı. Uzak iskeletlerde yalnızca çizilecek noktalar işlenir. Sabit sahne grupları kamera ve yansıma için ayrı kontrol edilir. Savaşta değişmeyen arayüz parçaları ve üçgen sıraları tekrar oluşturulmaz.

Çevrimiçi yürüyüşte tarayıcı, iki doğrulanmış konum arasını en fazla 70 ms boyunca yumuşatır. Bu kısa görsel gecikme komutlara veya sunucunun vuruş hesabına uygulanmaz. İlk adım, duruş, ölüm ve büyük sıçramalar doğrudan gösterilir. Oyuncu girdileri değiştiğinde erken gönderilir.

- `node performance-test.js` ile 13 karakterli sahnenin 84 geometri örneğini ve işlemci sürelerini kontrol et. Eski sürümün kaynak dizinini ilk argüman olarak vererek aynı koşullarda karşılaştır. Örnekler GPU ve tarayıcı sürelerini içermez.
- `node range-test.js` ile ana görüntü ve yansımada kamera dışındaki üçgenlerin sınırlarını doğrula. Aynı Node sürümünde eski ve yeni harita özetleri eşleşmeli.
- `node realtime-test.js` ile komut kuyruğunu, konum geçişlerini ve çizim tamponlarını denetle.

**V17 · Telefon kontrolleri**

Telefonda yatay oyna. Soldaki çubuk hareket eder, boş alanda sürüklemek kamerayı döndürür. Rakibe dokunarak saldır, nişangâhla yakındaki üç rakip arasında geçiş yap. Üstteki hedef adına dokunarak kilidi açıp kapat. Büyük saldırı düğmesini basılı tutarak tekrar vur. Sağ üstteki menüden mağaza ve envantere ulaş.

İlk girişte tarayıcının desteklenen ilk dili seçilir. Eşleşme yoksa İngilizce açılır. Manuel seçim önceliklidir. Telefonlarda tarayıcı izin verdiğinde arenaya girişte tam ekran ve yatay yön kilidi istenir.

**V16 · 12 dil**

Girişte dil listesini kullan. Seçim bu tarayıcıda saklanır. Savaşta değiştirilemez. Fotoğraf modu, yakın inceleme ve tekerlekle yakınlaştırma kaldırıldı.

**V15 · [Hesaplı ortak arena](https://daggeronline.com)**

Hesap aç, nick ve şifreni gir, ardından dört sınıftan birini kalıcı olarak seç. Sonraki girişlerde aynı karakterle başlarsın. NP ve çevrimiçi alışverişler oturumluk.

**V14 · [Web sürümü](https://daggeronline.com) · [Ortak sunucu kurulumu](WEB.md)**

Tab en yakın üç rakip arasında dolaşır. İlk seçimde, bu üçlüdeyse son 4 saniye içinde sana vuran son kişi önceliklidir. İki saniye ara verirsen öncelik yeniden hesaplanır.

**V13 · [Hedef takibi ve alan kontrolü](renders/v13/index.html)**

İlk saldırıda kamera hedefi izler. ◎ kilidi gösterir. Tab yakındaki üç rakipten birini, Z en yakın rakibi seçer. C kilidi açar veya kapatır. Sağ tuşla sürükleyerek geçici olarak etrafa bakabilirsin.

4 ile Okçu Zehir Kapanı kurar (1,6 sn sabitleme, 3 zehir darbesi, 12 sn bekleme). Büyücü Ayaz Mührü uygular (1,1 sn donma, ardından 1,5 sn %48 yavaşlama, 14 sn bekleme). İki etki 10 sn ortak dirence tabidir. Kalkan yeni etkileri engeller. Muhafızlar donmadan yavaşlar.

**V12 · [Vuruş Sanatı ve 28 yetenek](renders/v12/index.html)**

* **1 → 2 → 7** ile ilk zincirini dene. 1, 2 ve 3 içinden iki farklı yetenekle 3,2 saniye içinde isabet ettirince 5 ve 7 güçlenir. Sonraki 3,2 saniye içinde bu ikisinden birini kullan. Bitiriş ıskalarsa da zincir tüketilir. Kostümler, NP ve mağaza kuralları aynı kaldı.
* Menüde yeteneği seç, **Vuruş anı** ile dondur. Alt çubuktan zamanı değiştir, sahneyi sürükleyerek döndür. 5 ve 7 için **Zincirli** ile farklı etkiyi karşılaştır. **Tekrar** yeniden oynatır, **Esc** çıkış yapar. Önizlemelerde alan ve hareketler kadraja sığacak ölçüye indirilir.
* Alan saldırılarının sınırı hazırlık sırasında görünür. Dışarı çıkabilir veya **6** ile korunabilirsin. Kalkanlı vuruşun yanında ◇ görünür. Yakın saldırıları mesafe açarak boşa çıkarabilirsin. Hedefe kilitlenen tekil mermiler rakibini takip eder.
* Önceki sürüm yedek/v11 klasöründe. Kaynakta arts.js hareket efektlerini ve ses katmanlarını içerir. Denge değişikliklerinden sonra node arts-guide.js rehberi yeniler. node arts-test.js zincirleri ve temas kurallarını sınar.

**V11 · [İki Mevsim ve oyun içi karşılaştırma](renders/v11/index.html)**

Sınıf seçiminde **Kuzey Işıkları** ile karlı avluya geç. **Bahara dön** ile ilk görünümü geri getir. Seçimin serbest arenaya taşınır. Arenada **N** ile döngü, gündüz, tutulma ve kış arasında geçiş yapabilirsin. Seferde her bölüm kendi ışığını kullanır.

* **Güneş Tahtı’nı dene** ile son seti ücretsiz önizle. Önizleme envanteri değiştirmez.
* Sınıf seçiminde 1–7 ile bir yeteneği izle, Boşluk ile dondur, P ile arayüzsüz kaydet. Savaşçı 5 ve Büyücü 7 ile başla.
* Mermer yansıması desteklenen cihazlarda avluda ve arena merkezi yakınında çalışır. Önceki sürüm yedek/v10 klasöründe.

**V10 · [Tutulma Seferi ve yeni kontroller](TUTULMA.md)** · Seferde Shift ile kaç, serbest arenada H ile ava çık. V9 yedeği yedek/v9 klasöründe.

KnightArena.html dosyasını Chrome ile aç. Kurulum, internet ve hesap gerekmez.
Bir sınıf seç ve Arenaya Gir düğmesine bas. Herkes rakip. Düşünce 3 saniye içinde geri dönersin.

## Kontroller

* WASD ile yürü. Sağ fare tuşunu basılı tutup sürükleyerek kamerayı çevir. Tekerlek ile uzaklığı değiştir.
* Z en yakın savaşçıyı seçer ve kamerayı çevirir. Tab en yakın üç rakip arasında döner. Sol tıklama talim hedefi dahil karakter seçer ve ilk saldırıyı dener.
* 1, 2, 3 hızlı saldırılar. 3 yavaşlatır. 4 yaklaşma veya tuzak, 5 alan saldırısı, 6 iyileşme ve koruma, 7 ulti. Tuşları basılı tutabilir veya art arda basabilirsin. Boşluk ilk yeteneği kullanır.
* L sıralama, B mağaza, I envanter, Esc kapat, M ses. Tek oyuncuda mağaza ve envanter savaşı durdurur.
* Savaşçı ve suikastçı 4 ile düşmana yaklaşır. Okçu ve Büyücü 4 ile hedefin bulunduğu zemine tuzak kurar. Yakın dövüş alan saldırıları kendinde, menzilli alan saldırıları hedefte patlar.
* Oyuncu ve savaş botu +3 NP, ölüm −1 NP, talim 0 NP. Cüzdan her girişte sıfırlanır. Tek oyuncuda alınan parçalar aynı savaşçı adıyla tarayıcıda saklanır. [Beş Ocak rehberi](BES-OCAK.md).

## Çok oyunculu test

Mac'te Baslat.command yerel bilgisayarda sunucuyu başlatır. İki ayrı tarayıcı penceresinde http://127.0.0.1:8080/arena adresini aç. Farklı isimler seç. Aynı bilgisayarda her pencere ayrı oyuncudur. Terminalde Ctrl+C sunucuyu kapatır.

Aynı güvenilir WiFi ağında başka cihazlar için proje klasöründe Node.js 20+ ile `node server.js --lan` çalıştır. Terminaldeki LAN adresini diğer cihazlarda aç. İnternete port açma. En fazla 20 oyuncu, 12 bot, 6 talim hedefi. Sunucu hareket, hasar, bekleme süresi ve NP hesaplar. LAN modu hesap veya kalıcı kayıt içermez. Bağlantı 15 saniye kesilirse oyuncu kaldırılır. Bu sürüm genel internet sunucusu için tasarlanmadı.

## Geliştirme

arena.js savaş ve botlar, render.js WebGL, client.js kontroller ve efektler, layout.html arayüz, server.js ortak simülasyon. Harici paket gerekmez. Kaynakları değiştirdikten sonra `node build.js` ile KnightArena.html üret. `node test.js` ile sınıfları, NP ve iki oyunculu sunucu mantığını test et. Sunucuyu yeniden başlatınca da HTML güncellenir.

## Görsel sürüm 2

F ile FPS sayacını aç veya kapat. Yoğun sahnelerde çözünürlük otomatik ayarlanır. model.js karakterin eklemlerini, kumaş, zırh ve kanatlarını oluşturur. impact.js büyü ışığı, silah izi ve darbe efektlerini çizer. render.js araziyi ve malzemeleri işler. Geliştirmeden sonra node build.js çalıştır.

## Görsel sürüm 3 · Gün ışığı

Oyunu doğrudan KnightArena.html ile açabilirsin. V kendi kanatlarını gizler veya gösterir. Düşmana yaklaştığında kamera yükselir ve kanatlar kapanır. Geriye dönmek için yedek/v2 altında önceki kaynaklar ve oynanabilir HTML bulunur. Farklı klasörden açılan eski sürüm aynı yerel kaydı görmeyebilir.

grove.js doku paketini ve çevreyi, motion.js hareket ve kılıç izlerini yönetir. assets klasörünü kaynaklarla birlikte sakla. Derleme bütün JPEG dosyalarını HTML içine gömer. Oyun dış ağdan doku indirmez. node visual-test.js dört sınıfta her yetenek için yedi anda üçgen verilerini denetler. Görüntü kalitesi ve FPS tarayıcıdan ayrıca kontrol edilir.

### Kullanılan CC0 varlıklar

[Poly Haven lisansı](https://polyhaven.com/license) kapsamında kullanılan panorama, zemin, duvar ve yaprak dokuları aşağıda listelenmiştir. Oyundaki karakter ve çevre geometrisi kodla oluşturulur.

- [Alps Field](https://polyhaven.com/a/alps_field)
- [Grass Path 2](https://polyhaven.com/a/grass_path_2)
- [Rocky Terrain 02](https://polyhaven.com/a/rocky_terrain_02)
- [Cobblestone Floor 08](https://polyhaven.com/a/cobblestone_floor_08)
- [Stone Wall 02](https://polyhaven.com/a/stone_wall_02)
- [Tree Small 02](https://polyhaven.com/a/tree_small_02) yaprak rengi ve saydamlık maskesi

## Görsel sürüm 4 · İnsan karakterler

Dört sınıfın oyuncuları, botları ve talim hedefleri sekiz yetişkin insan modelini kullanır. Karakter seçiminde modelin üzerinde sürükleyerek döndür. Kanatları gizle tercihi arenaya taşınır. Oyun içinde V ile değişir. Önceki sürüm yedek/v3 altında saklanır.

Gövde ve yüzler [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) koleksiyonunun [Avatar Studio](https://github.com/memoriesrohit/avatar-studio) uyarlamasından alınmıştır. Kaynak modeller ryan_smart, mei_casual, hannah_casual, andre_casual, james_formal, sophia_formal, aisha_formal ve kenji_formal. İki MIT bildirimi assets/actors/LICENSE.txt dosyasında ve derlenmiş HTML içinde bulunur. Deri dokusu [Poly Haven Brown Leather](https://polyhaven.com/a/brown_leather) (CC0).

actors.js iskelet, yüz dokuları ve eklem hareketlerini yönetir. model.js zırhları, pelerinleri ve silahları oluşturur. Hareketler kodla hesaplanır. Model arşivinin hazır hareket klipleri dahil edilmez. assets/actors içindeki işlenmiş modeller derleme için yeterlidir. Orijinal GLB dosyalarından tekrar dönüştürmek gerekirse node import-actors.cjs <model-dizini> kullanılır. node build.js tek dosya üretir. node test.js ve node visual-test.js ile denetimleri çalıştırabilirsin.

## Görsel sürüm 5 · Kül Hisarı

Seçim ekranında 1–7 tuşları veya yetenek simgeleri hareketi yavaş çekimde gösterir. Boşluk ile durdurup devam edebilirsin. Durdurduğunda fareyle sahneyi döndür, Esc ile normal duruşa dön.

Savaşçı kılıcı iki elle kavrar. Suikastçının iki hançeri farklı açılarda süpürür. Okçu kiriş gerer, büyücü asa ve boş eliyle büyüyü yönlendirir. Açılış ekranındaki gösterim menzilleri kadraja göre kısaltılır. V12 ile birlikte isabet hesabı saldırının temas anında yapılır. Görsel darbe, kamera tepkisi, ses ve sayı hareketin temas anına bağlanır. Seri kullanımda yeni saldırı önceki toparlanmayı kesebilir.

Kül Hisarı çevresine kuleler, taş meydan işlemeleri, nemli zemin, sis ve rüzgârda uçuşan közler eklendi. Önceki oynanabilir paket yedek/v4 altında. interface.js karakter seçimini, önizlemeyi ve 28 yetenek simgesini içerir. cinema.js çevre ayrıntıları, silah hareketi efektleri, ses ve kare kaydını yönetir. Sahne ve modeller oyunda gerçek zamanlı çizilir. Hareketler iskelet üzerinden hesaplanır. Yüz ve vücutlar sürüm 4 ile gelen aynı sekiz modeldir.

### Görsel inceleme notları

* [Black Desert savaşçı görüntülerinde](https://www.youtube.com/watch?v=zQr23RGEVdk) kılıcın izlediği geniş yay ile gövdenin dönüşünü birlikte inceledim. KnightArena'da bilekler ortak kabzaya yaklaşır, kılıcın konumlarından iz üretilir.
* [Crimson Desert savaş tanıtımında](https://crimsondesert.pearlabyss.com/EN-US/News/Notice/Detail?_boardNo=58) temasın zemin ve parçacıklara yayılmasını inceledim. Ağır darbelerde tozun, taşların ve ışığın farklı zamanlarda sönmesini kullandım.
* [Black Myth Wukong oynanışında](https://www.youtube.com/watch?v=oRLhCxC886o) esas alınan ayrıntılar alçalan ağırlık merkezi, silahın dönüşü ve hareketin etrafındaki boşluk oldu. Yakın dövüşte kanat açıklığı azalır. Yetenekler ekranın altına yerleşir.

Bu oyunların görüntüleri ve hareket kayıtları pakete dahil edilmedi.

## Görsel sürüm 6 · Silah tutuşları

Modeli sürükleyerek farklı açılardan görebilirsin.

### Görsel analiz ve uygulama

| Öncelik | Gözlem ve yapılan değişiklik | Kalan sınır |
|---|---|---|
| El teması | Kabza ile parmak yönleri ayrı hesaplanıyordu. Artık kabzanın ekseni, kol erişimi, bilek dönüşü ve beş parmağın kavisi birlikte hesaplanıyor. | Eldiven zırhı ve silahın birbirine değdiği yerlerde küçük kesişmeler olabilir. |
| Sınıf duruşu | Savaşçı beklerken de iki elle tutuyor. Suikastçı bir hançeri yukarıda tutuyor. Yayın kirişi çekiş elini izliyor. Asa avuçla aynı açıda. | Parmak hareketleri kayıtlı oyuncu performansı yerine eklem hesabına dayanıyor. |
| Ağırlık | Diz açıklığı, gövde aktarımı ve dirsek yönü değişti. Kılıç ucuna zemin sınırı geldi. | Fiziksel çarpışma ve hasar hesabı ayrı. |
| Malzeme | Ten ve saç ışığı, metal yansımaları, kumaş örgüsü, eldiven plakaları ve ayak altı gölgesi güncellendi. | Mevcut yüz geometrisi, saç kartları ve kıyafetler yakın çekimde sınırlı. |
| Kadraj | Seçimde kanat açıklığı azaldı. Silaha ayrı kamera, yeteneklere ve cana belirgin çerçeveler geldi. | Referanslardaki ayrıntı için taranmış yüzler, özel dikilmiş giysi modelleri, hareket yakalama ve dinamik gölgeler gerekir. |

node grip-test.js ile 4 sınıf × 7 yetenek × 2 duruş × 55 zaman örneği kontrol edilir. Kol erişimi, avuç konumu, iki elin kabza üzerindeki aralığı ve büyük kılıcın zemin açıklığı ölçülür. Bu denetim tüm yüzeylerin çarpışma testi değildir. node visual-test.js ve node test.js diğer görsel ve oynanış kontrollerini çalıştırır.

## V7 · Karakter ve ışık

[Karşılaştırma](renders/v7/index.html) · [Motor kararı ve grafik planı](GRAFIK-PLANI.md)

Yeni katmanlı zırh, hareketli gölgeler ve derinliğe bağlı kamera efektleri eklendi. Seçim ekranındaki arka plan yumuşatma maçta kapanır. V6 yedeği yedek/v6 içinde.

## V8 · Portre ve ağır vuruşlar

[Portre](renders/v8/portre.png) · [Güncel plan](GRAFIK-PLANI.md)

Tam boy görünümünde Ezici ve Kıyamet ile ağır vuruşları dene. Zeminin darbe tepkisini görmek için meydanda, yolda ve çimde aynı yeteneği kullan. V7 yedeği yedek/v7 içinde.

## V9 · Hisar Çarşısı

[Görünümleri karşılaştır](renders/v9/index.html) · [Beş Ocak rehberi](BES-OCAK.md)

arena.js fiyatları ve satın alma kurallarını, forge.js deneme ve kayıt akışını, model.js ekipman çizimini yönetir. Ekonomi testleri için node economy-test.js çalıştır. V8 yedeği yedek/v8 içinde.

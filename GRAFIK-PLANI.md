# KnightArena · Gerçekçilik planı

[Önceki ve yeni savaşçı](renders/v7/index.html) · [Oyunu aç](KnightArena.html)

## V7 kararı

Web ve çevrimdışı kullanım hedefleri için mevcut WebGL çizicisini korudum. [Unity 6 karşılaştırmasında](https://docs.unity3d.com/6000.0/Documentation/Manual/render-pipelines-feature-comparison.html) web hedefinde URP destekleniyor, HDRP desteklenmiyor. URP’ye geçiş, şu anki özel çizim ve animasyon sisteminin uyarlanmasını gerektirir. Yüz modellerinin ayrıntısı aynı kalır.

[Three.js SSAOPass](https://threejs.org/docs/pages/SSAOPass.html) ve [Babylon.js görüntü işleme zinciri](https://doc.babylonjs.com/features/featuresDeepDive/postProcesses/defaultRenderingPipeline) derinlik gölgesi ve kamera efektleri için teknik referans oldu. Bu sürümde harici motor kurulmadı. Kütüphaneler arasında çalışma hızı karşılaştırması yapılmadı.

## Uygulananlar

- model.js yakın karakterlere katmanlı omuz zırhı, yaka, zincir ve deri aksesuarlar ekliyor. Savaşçı ve okçuda kürk bulunuyor.
- optics.js ve render.js hareketli ekipman ve gövde için 1536 × 1536 gölge haritası kullanıyor. Yakın çevredeki gölge dokuz örnekle yumuşatılıyor. Yüzde etki azaltıldı.
- Ekrandaki derinlik farkları dar aralıkları koyulaştırıyor. Parlak bölgeler hafifçe ışık saçıyor. Seçim ekranı arka planı yumuşatıyor. Maç kamerası uzaktaki hedefleri net tutuyor.
- Derinlik dokusu veya yeterli doku birimi bulunmayan cihazlarda bazı efektler devre dışı kalabilir. Gölge haritası yakın çevreyle sınırlı. Ekran dışındaki ayrıntılar ekran tabanlı gölgelendirmeye katılamaz.

## Sonraki geliştirmeler, öncelik sırasıyla

1. **İnsan yüzü ve el.** [Black Desert](https://www.youtube.com/watch?v=zQr23RGEVdk) için aldığımız yakın dövüş notlarından hareketle bir savaşçı üzerinde yüksek ayrıntılı baş, göz, saç ve eklemli el modeli dene. import-actors.cjs içinde parmak kemiklerini koru. actors.js içinde kılıç kabzasını iki el için ayrı temas noktalarına bağla. Portre ve silah kamerasında tam dönüş boyunca göz, saç çizgisi ve parmak temasını kontrol et.
2. **Malzeme ve çevre.** [Crimson Desert](https://crimsondesert.pearlabyss.com/EN-US/News/Notice/Detail?_boardNo=58) için hedef, darbenin zemine ve malzemeye göre değişmesi. render.js içinde fiziksel tabanlı metal, pürüzlülük ve normal haritalarını çevre yansımalarıyla birleştir. grove.js içinde yakındaki ağaçlara dallar ve yaprak kümeleri ekle. impact.js içinde taş ve toprak darbelerini ayır. Aynı ışıkta mat deri, cilalı çelik ve taş ayrı okunmalı.
3. **Ağırlık ve hareket.** [Black Myth Wukong](https://www.youtube.com/watch?v=oRLhCxC886o) için odak, vuruş öncesi ağırlık aktarımı ve toparlanma. motion.js içinde kaydedilmiş özgün hareketleri iskelete uyarla, yere basan ayağı sabitle ve mevcut hasar zamanını koru. Önce ağır kılıçta yavaş çekimle sınayıp diğer sınıflara yay.
4. **Kontrol.** Portre, kabza, tam boy ve kalabalık arena karelerini sabit kamerayla karşılaştır. Her değişiklikte node test.js, node grip-test.js ve node visual-test.js çalıştır. Sayısal testlerin yanında parmak kesişmesi ve ayak kaymasını gözle incele.

## V8 · Uygulama sonucu

- **Portre ve eller.** Oyuncu ve seçim ekranındaki karakterin yüz üçgenleri, hareket hesaplandıktan sonra dört parçaya ayrılıyor. Ortak kenarlar aynı noktayı kullanıyor. Desteklenen cihazlarda cilt kabartısı yüzün yönünü takip ediyor. Eldivende eklemlere bağlı yeni metal parçalar var. Temel modeller ve yüz dokuları korunuyor.
- **Işık ve orman.** Zırh yansımalarında bakış açısı, yüzey pürüzlülüğü ve mikro yüzeylerin birbirini gölgelemesi hesaba katılıyor. Ağaç dalları uçlarda çatallanıyor ve yeni yaprak kümeleri taşıyor.
- **Dövüş.** Duran savaşçı ağır darbede gövdesini alçaltıyor. Arka ayak dönüş sırasında daha sabit kalıyor. Hasar zamanlaması korunuyor. Hareketler kodla hesaplanıyor.
- **Zemin.** Ağır darbelerde taş kırıkları, toprak tozu ve savrulan otlar farklılaşıyor. Zemin türü alanın yarıçapı ve yol eksenlerinden tahmin edildiği için dokuların geçişlerinde küçük farklar görülebilir.
- **Doğrulama.** Oynanış, iskelet, kavrama ve efekt testleri geçti. Chrome’da savaşçı portresi, silah, Ezici önizlemesi ve arena kontrol edildi.

Kalan işler arasında yeni göz ve saç modelleri, her malzeme için ayrı fiziksel doku setleri ve kaydedilmiş insan hareketlerinin iskeletlere aktarılması var.

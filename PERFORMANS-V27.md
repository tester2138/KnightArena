# KnightArena V27 • Görüntüyü koruyan performans çalışması

19 Aralık 2026 · Başlangıç sürümü [V26](https://github.com/tester2138/KnightArena/commit/fe9c92dd803d32b7eb78bbc9b3f25999cd5ffcca)

## Sonuç

Chrome'da tek bilgisayarda, 1.282 × 647 sabit çizim boyutunda, 20 botla yerel tekrar yaptım. Kale çıkışı, lav köprüsü, merkez çatışması, kamera dönüşü ve envanter rotalarını eski / yeni / yeni / eski sırasıyla üçer defa çalıştırdım. Her sahnede ilk 30 kare ısınma, sonraki 120 kare ölçüm içindi. Bu seride piksel okuma kapalıydı. Her satırda sürüm başına 3.600 kare var. Süreler tarayıcının kabul edilen çizim zamanları arasındaki farktır. Fiziksel paneldeki sunumu veya ağ gecikmesini ölçmez.

| Hedef | Medyan, ms | p95, ms | p99, ms | 50 ms üstü |
|---|---:|---:|---:|---:|
| 30 FPS · varsayılan | 33,3 → 33,3 | 48,6 → 34,3 | 50,1 → 35,2 | 44 → 1 |
| 60 FPS · önceki zamanlama korundu | 16,7 → 16,7 | 17,2 → 17,5 | 32,5 → 33,3 | 0 → 0 |

30 FPS'de karelerin %95'inin tamamlandığı süre %29,4 azaldı. 50 ms'yi aşan kare sayısı %97,7 düştü. İki sonuç da belgedeki %15 ve %30 hedeflerini geçti. 60 FPS'de p95 0,3 ms uzadı. Bu ayarda akıcılık kazanımı kanıtlanmadı. Yeni zamanlama 60 FPS'de de denendiğinde p95 iki sürümde 17,2 ms oldu ama 50 ms üstü kare sayısı 0'dan 4'e çıktı. Bu yüzden 60 FPS'de önceki zamanlamayı bıraktım. Tablodaki 60 FPS serisi bu karar öncesinde ölçülen, aynı çizim kodunu ve önceki zamanlamayı kullanan seridir. 30 FPS serisinin ilk dört çalıştırması, 60 FPS yolu ayrılmadan önce alınmıştır. Yayın derlemesinde ayrıca kısa görüntü tekrarında 60 FPS'de iki tarafta p95 16,8 ms, 50 ms üstü 0 çıktı.

### 30 FPS'de sahne başına sonuçlar

| Sahne | Çizime hazırlık p95, ms | Ekran kartına gönderilen bayt/kare | Azalma | 50 ms üstü |
|---|---:|---:|---:|---:|
| Kale çıkışı | 6,1 → 5,8 | 2.671.920 → 2.154.696 | %19,4 | 10 → 0 |
| Köprü | 6,0 → 5,3 | 2.520.720 → 1.792.176 | %28,9 | 9 → 0 |
| Merkez çatışması | 8,0 → 7,5 | 6.397.760 → 5.138.520 | %19,7 | 6 → 1 |
| Kamera dönüşü | 6,5 → 6,1 | 2.657.832 → 1.734.336 | %34,7 | 7 → 0 |
| Envanter | 5,2 → 5,0 | 1.900.680 → 1.758.216 | %7,5 | 12 → 0 |

Kare aralıkları bütün örneklerden, hazırlık p95 ve aktarım medyanı her çalıştırmanın ilgili değerlerinin alt medyanından hesaplandı. Hazırlık süresi tarayıcıda çizim komutlarını göndermeyi de içeriyor. Aktarım, WebGL tamponlarına gönderilen veridir. İnternet kullanımı veya ekran kartının toplam bellek tüketimi farklı ölçütlerdir.

Kamera dönüşünde indeks aktarımı medyanı 144.192 → 107.904 bayt, yazma medyanı 1 → 1 oldu. Ekran kartındaki gölge p95 1,176 → 1,245 ms, ana sahne 10,836 → 10,442 ms, son efekt 12,942 → 12,460 ms. Merkezde son efekt p95 14,624 → 15,019 ms. Bazı aşamalar hâlâ pahalı. Paralel çalışan CPU ve GPU süreleri toplanmadı. Ek tampon denemesi çatışma hazırlık p95'inde belirgin bir düşüş sağlamadı ve yayına alınmadı.

### Görsel kontrol ve sınırlar

- İlk doğrulamada iki sürümden 60'ar ardışık kontrol karesi alındı. Arayüz ve gölge özetleri eşleşti. 829.454 pikselde aynı sürüm tekrarında en fazla 7, sürümler arasında en fazla 11 RGB pikseli farklıydı. Son derlemede ayrıca 10 çift kontrol karesinde arayüz ve gölge farkı sıfır, renk farkı en fazla 7 piksel oldu. Bu sonuç her cihazda bit düzeyinde eşitlik garantisi vermez.
- İlk kısa testte görsel okumadan sonraki 48 karelik ölçümlerde 60 FPS'de p95 iki tarafta 33,3 ms, 50 ms üstü 7 → 11 çıktı. 30 FPS'de zamanlama düzeltmesinden önce uzun tekrarda 1.200'er karede 28 → 38 görüldü. Bunlar iyileştirme kararı için kullanıldı. Sonuç tablosu ayrı ve görüntü okumasız serileri gösterir. Otomatik çözünürlükte 1.780 × 899'dan 1.531 × 773'e geçiş gözlendi ve eşit kalite karşılaştırmasına dahil edilmedi.
- Çizim değişiklikleri ile önceki 60 FPS zamanlamasında 601 saniye, 59 tur, 29.500 kare ve sıfır WebGL hatası kaydedildi. p95 33,3 ms, p99 34,4 ms, 50 ms üstü 163 kare ve 232 uzun tarayıcı görevi görüldü. İlk ve son 2.500 karede p95 32,3 ve 33,3 ms idi. Tarayıcının bildirdiği JS bellek aralığı ilk pencerede 456–483 MB, sonda 98–112 MB idi. Eşzamanlı yerel testler de çalıştığından bu tek taraflı testten hız kazancı veya bellek sızıntısı olmadığı sonucu çıkarılamaz. Çöp toplama ayrı ölçülmedi.
- 20 FPS, fiziksel telefonlar ve gerçek internet oturumları için karşılaştırmalı hız iddiası yok. 20 FPS zamanlama ve kontrol testlerine dahil edildi. Ekran yenilemesinin yapay olarak dalgalandığı 60 Hz testinde eski 60 FPS zamanlayıcısı 900 fırsatın 838'ini kullandı. Bu uç durumda kayıp devam ediyor.

## Neler değişti?

| Rapordaki başlık | Karar ve doğrulama |
|---|---|
| B1 · Ölçüm | Yerel tarayıcı testinde karakter, kale ayrıntıları, etiketler, çizim gönderimi ve kare aralıkları ayrı tutuluyor. Desteklenen cihazda GPU gölge, sahne ve son efekt süreleri gecikmeli okunuyor. Geçersiz zamanlayıcı örnekleri atılıyor. Piksel okuma yalnızca ayrı kontrol karelerinde yapılıyor. |
| B2 · Ekran ve lav | Savaş için sabit odak ve açılmış parlama döngüsü ile kıyıda hesap atlama denendi. Son efekt için güvenilir bir hız kazancı görülmedi. Birleşik denemede bir köprü karesinde 1.084 piksel değişti. Bu denemeler çıkarıldı. Asıl renk, örnekleme, lav ve parlama hesapları korunuyor. |
| B3 · Görünürlük | Kale parçaları için üst sınır kutuları, çimler için 32 tutamlık gruplar eklendi. Kısmen görülen gruplarda tek tek kontrol sürüyor. Tek çizim ve 32 bit sıra korundu. Yeterli tampon alanı varsa yalnız değişen ilk ve son indeks arasını gönderiyoruz. Çizimi bölen 16 bit deneme sürümü çıkarıldı. |
| B4 · İnsanlar | Tek ekleme bağlı köşeler başlangıçta ekleme göre gruplanıyor. Çoklu ağırlıklarda işlem sırası korunuyor. Hareketli köşe başına 40 yerine 24 bayt gönderiliyor. Kalan 16 bayt, yüzey ve indeks yerleşimi değiştiğinde yenileniyor. Bir karakterin tüm masrafı %40 azalmıyor. 16 bit sınırı, yakın ve uzak modeller, portre, manken ve düşme yolu kontrol edildi. |
| B5 · Kale | Kapılar ve değirmen milleri sabit tamponlarda duruyor. Kapı kırılması ve takım görünümü ayrı kontrol ediliyor. Kanat açısı ve arma hareketi aynı. Sancak sütunları ile lav kıvılcımlarının sabit değerleri önceden hazırlanıyor. Ekran ve gölge hacmi bağımsız sınanıyor. Ateşin ekran parlaması ayrıca korunuyor. |
| B6 · Arayüz | Kalabalık yayınlarda kimlik dizini oyuncu listesine bağlı. Sunucu ve ara görüntü ayrı dizin alıyor. TAB seçimi en yakın üç kişiyi tek taramada buluyor. Radar rotaları ölçeğe göre yeniden oluşturuluyor. Yazıyı resme çevirip keskinlik kaybetmemek için sadece çeviri ve yerleşim çalışma alanı tekrar kullanılıyor. |
| B7 · Zamanlama | 20 ve 30 FPS'de ekran yenileme aralığı izleniyor. En fazla 4 ms ve en fazla yarım yenileme aralığı kadar erken gelen kare kabul ediliyor. Sonraki hedef mutlak takvime bağlı. 30 FPS ve Otomatik varsayılanları korundu. Girdi, hedef kilidi ve kamera 60, 75, 90, 120, 144 ve 165 Hz senaryolarında, zamanlama dalgalanması 240 Hz'e kadar sınandı. Sunucu 25 ms adım ve üç adımda bir yayın yapıyor. Tahmin, ek bekletme ve yayın sıklığı değişmedi. |
| İlk yükleme | Aynı 27 içerik adresli dosya, beş indirme işçisi ve aynı dokular korunuyor. Sırası gelen bloklar son indirme beklenmeden açılıyor. Geciken ilk parça ve indirme hatası sınandı. Savaşa yeni indirme veya derleme eklenmedi. |

Önden arkaya genel sıralama, eş derinlikteki yüzeyler ve yarı saydam malzemelerde görüntüyü değiştirebilir. Bu sürüm üçgen sırasını koruyor. İskeletin GPU'ya taşınması ek hesap ve farklı yuvarlama gerektireceğinden bu sürüme alınmadı.

## Doğruluk ve bağlantı

- 84 animasyon ve efekt sahnesinin açılmış geometri özeti iki sürümde aynı. 216 sabit sahnenin geometri özeti de değişmedi.
- 144 vadi görünümüne ek 144 açıda çim indeksleri, kamera ve ışık hacmindeki üçgenler kontrol edildi. İkinci testte çim aktarımı 18.813.264 bayttan 18.541.632 bayta indi. Kazanç kamera yoluna bağlı.
- 8 insan modeli ve 6 farklı çizim düzeninde ekran kartına giden konum, normal ve yüzey verileri açılarak karşılaştırıldı. Dizi küçülmesi, boşalması, yeniden sıralanması ve birden fazla çizim grubunda birebir eşleşti.
- İki yerel bağlantı, 20 bot ve 15,5 saniyelik ölçümde 384 aralığın simülasyon farkı 75 ms. Gerçek paket geliş aralığı medyan 78,6 ms, p95 98,7 ms. Yerel sunucu oda hesabı p95 0,557 ms, kodlama 0,476 ms, çözme 0,257 ms. İlk hareketler 44 ve 49 ms'de onaylandı. Bu testte gönderim kuyruğunda birikme gözlenmedi.
- 40, 180 ve 350 ms yapay gidiş dönüş gecikmesiyle üç maç tamamlandı. Kazananın bakiyesi 60 → 560 → 1.060 → 1.560 NP oldu. Ayrı bir testte üç katılımcı için geç kayıt, ödül ve lobiye dönüş kontrol edildi.
- 100 simüle oyuncu ve 20 botla savaş kuralı testi geçti. 45 saniyelik 100 oyuncu akış testinde tek alıcı için 813.361 bayt ölçüldü. Bu, 100 gerçek internet bağlantısının kapasite testi değildir.

## Tekrar ölçmek için

Ana süre testi için aşağıdaki iki adreste `?diff` yerine `?timing&rate=30` ve ayrı bir seride `?timing&rate=60` kullanın. Her iki seride aynı dörtlü sırayı üç kez tekrarlayın. Her derleme için yeni günlük başlatın.

V26 web derlemesini ayrı saklayın. Aynı varlık dosyalarıyla güncel sürümü `node web-build.js` ile üretin. `node replay-bench.cjs /eski/index.html > replay.log` ile yalnızca yerel test sunucusunu başlatın. Chrome’da `http://127.0.0.1:4187/before?diff` ve `http://127.0.0.1:4187/after?diff` adreslerini eski, yeni, yeni, eski sırasıyla çalıştırın. Her turda tamamlanma işaretini bekleyin. Fark karşılaştırmasında her zaman aynı kare hızıyla başlayın. `?long` uzun rotayı, `?rate=30` ayrı tavanı, `?auto` otomatik boyutlandırmayı, `?rotate` yalnızca test sürümünde çift çizim tamponunu seçer. `node replay-report.cjs replay.log` tamamlanmış sabit çözünürlük turlarını özetler.

Diğer doğrulamalar için `node performance-test.js`, `node render-equivalence-test.cjs`, `node actor-stream-test.cjs`, `node frame-control-test.cjs`, `node loading-test.cjs` ve `node timing-bench.cjs` kullanılabilir. Tarayıcı tekrarında oyuncu konumları kontrollüdür. Gerçek çevrimiçi maç, mobil cihaz ve üretim sunucusu ölçümleriyle karıştırılmamalıdır. Test kodu canlı sayfaya eklenmez.

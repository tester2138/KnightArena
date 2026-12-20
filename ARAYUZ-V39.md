# KnightArena V39 · Savaş ekranı ve arayüz

20 Aralık 2026 · Başlangıç sürümü [V38 / d97d833](https://github.com/tester2138/KnightArena/commit/d97d8331f82c7021576c538acd9640002934fa55)

Arayüz değişiklikleri istemci tarafında. Karakterler, ekipman, savaş dengesi, fiyatlar, sunucu protokolü ve grafik paketi korundu. Referans oyunlardan görsel alınmadı. Rehberdeki BOT etiketi korunuyor.

## Aynı köprü, iki sürüm

**1366 × 768 · V38**

![Köprü, eski sürüm](renders/regalia/old.jpg)

**1366 × 768 · V39**

![Köprü, yeni sürüm](renders/regalia/web.jpg)

**568 × 320 · V38 ve V39**

![Dar yatay ekran, önce](renders/regalia/smallOld.jpg)

![Dar yatay ekran, sonra](renders/regalia/mobile.jpg)

## Tasarım kararları

- **Savaş.** Masaüstünde sol üstte 248 × 56 piksel boyutunda iki kart arasında 8 piksel var. Kalan can, seviye, mesafe ve etkin durumlar yer değiştirmiyor. Kalede ortadaki 360 × 44 piksel alanda iki kapı, köprüler ve takım sayıları bulunuyor. Hasar yalnız ilgili kapıda parlıyor. [Arenada](renders/regalia/arena.jpg) üst orta alan boş.
- **Hedef.** Seçilen rakibin altın halkası, oku ve kartı aynı renkte. Bir isim başka bir etiketle veya bilgi paneliyle çakışırsa önce kısalıyor, sonra rozete iniyor. Hiç yer kalmazsa seçili rakibin oku korunuyor.
- **Yetenekler.** Masaüstünde 48 piksel çap ve 8 piksel aralık kullanıldı. Hazırlık süresi, bekleme sayacı ve menzil uyarısı ayrıldı. Uzun açıklamalar soru işaretinde. Ayarlarda düşük canı, uzun adı ve iki kapıyı birlikte gösteren bir önizleme var.
- **Telefon.** [667 × 375](renders/regalia/en.jpg) görünümünde birinci yetenek 64 piksel, diğerleri 46 piksel. 568 × 320 ve [320 × 568](renders/regalia/ar.jpg) görünümünde sağda 44 piksel ve 4 piksel aralıklı ızgara var. Kamera sürüklemesi tuşların üstüne geçince saldırı üretmiyor. Ekran dönüşü hareketi bırakıyor. Dönüş önerisi oturum içinde kapatılabiliyor.
- **Şehir ve sıralama.** [Kapıların ve satıcının](renders/regalia/town.jpg) tabelaları isimlere göre öncelikli. Sohbet alanı klavye yüksekliğini izliyor. [Sıralamada](renders/regalia/ranks.jpg) bakiye ile kazanılan KP ayrı. [Yatay düzende](renders/regalia/rankWide.jpg) arama ile sayfalama görünür kalıyor.
- **Savaş kaydı.** [Geçmişte](renders/regalia/history.jpg) 8 KP onaylı, 3 KP bekliyor. Aynı kayıt tekrar gelince toplam değişmiyor. Zaman ve asistler aynı satır grubunda.
- **Hisar Çarşısı.** [Parçayı seç](renders/regalia/shop.jpg), [pelerini arkadan gör](renders/regalia/cape.jpg), [seti yatay ekranda dene](renders/regalia/shopWide.jpg). Altın çizgi ve onay işareti seçimi gösteriyor. Tek parçaya dönünce önceki açı yükleniyor. Satın alma onayında toplam ve kalan bakiye var.

## Kabul durumu

Mac (Apple Silicon, macOS 26.6.2) · Chrome 159 · yerel WebGL sahnesi. Mobil ölçüler Chrome içinde CSS pikseliyle oluşturuldu. Mobil işletim sistemi, ekran çentiği, gerçek çoklu dokunma ve ekran klavyesi fiziksel cihaz gerektiriyor.

| Senaryo | Web / Chrome | iOS Safari | Android Chrome |
|---|---|---|---|
| Köprüde sekiz savaşçı, değişen hedef, kapı hasarı, uyarı | Geçti | Engelli | Engelli |
| 568 × 320, 667 × 375 ve dikey 320, 390, 430 piksel tuş sınırları | Geçti | Engelli | Engelli |
| Hareket, kamera, 7 yetenek, zıplama, hedef ve bırakma, sentetik olaylar | Geçti | Engelli | Engelli |
| Savaş, sıralama ve mağazada iki yön değişimi, seçimi koruma | Geçti | Engelli | Engelli |
| Sanal klavye ve fiziksel çoklu dokunma | Engelli | Engelli | Engelli |
| Türkçe, İngilizce ve Arapça savaş ekranları | Geçti | Engelli | Engelli |
| Yedi basamaklı KP ile üç dilin tüm panelleri | Denenmedi | Engelli | Engelli |
| 20 karakteri ada göre bulma ve seviye karşılaştırması | Geçti | Engelli | Engelli |
| Ödül onayını tekrar gönderme ve kaydırma konumunu koruma | Geçti | Engelli | Engelli |
| Canlı hesapla gerçek ürün satın alma | Denenmedi | Denenmedi | Denenmedi |
| Üçer 60 saniyelik kare süresi kaydı | Geçti | Engelli | Engelli |

[Dokunma tekrarı](renders/regalia/touch.html) yerelde tarayıcıda açılır. Üretim kodunun giriş işleyicilerine verilen sentetik olay sırasını sabit ekran görüntüsü üzerinde gösterir. Fiziksel cihaz videosu alınmadı. Olay doğrulaması için `node regalia-test.cjs`, 29 test dosyası için `node run-checks.cjs` kullanılır.

## Köprü ölçümü

1366 × 768, 60 FPS sınırı ve aynı varlıklar. İlk 2,5 saniye ısınma süresi. Sekiz savaşçı hareket ederken hedef, can, kapı, yetenek ve bildirimler değişiyor. Yerel tekrar, sunucunun ağ gecikmesini ölçmüyor. P95, karelerin %95’inin altında kaldığı süreyi gösterir. Her hücrede sırasıyla P95 (ms), 50 ms üzerindeki kare adedi ve en uzun kare (ms) yer alıyor.

| Sürüm | 1. dakika | 2. dakika | 3. dakika |
|---|---|---|---|
| V38 | 33.3 / 9 / 183.3 | 17.4 / 2 / 99.9 | 17.4 / 0 / 33.9 |
| V39 ilk ölçüm | 18.3 / 5 / 733.4 | 18.3 / 2 / 165.4 | 18.3 / 0 / 33.4 |
| V39 panel sınırları | 18.3 / 8 / 133.4 | 18.2 / 5 / 101.4 | 18.6 / 19 / 284.2 |
| V39 son ölçüm | 18.3 / 4 / 83.3 | 18.2 / 1 / 116.6 | 18.3 / 11 / 416.7 |

İlk ölçümdeki 733,4 ms sıçrama sonraki seride tekrarlanmadı. Panel sınırlarını kontrol eden sürümde ise son dakikada 19 uzun kare görüldü. Bunun üzerine isim genişliklerini ve bildirim içeriklerini önbelleğe aldım. Dar ekranda gizli haritanın konumu her karede okunmuyor. Son ölçümde sahne, isimler ve arayüz işlevlerini ayrı izledim. Eşzamanlı derleme ve test koşucusu çalıştırmadım.

[Ölçüm verileri](renders/regalia/metrics.json) · “slow” 50 ms üzerindeki karelerin sayısıdır. “costs” JavaScript çağrısında geçen süreyi ölçer. Sahne süresine isimler dahildir. Tarayıcının “stalls” kayıtları yükleme sırasında oluşan uzun görevleri de içerebilir. Bu nedenle uzun görev ve uzun kare sayıları ayrı değerlendirilir.

**Sonuç.** V38’de 10.401 karede 11, V39 son ölçümünde 10.666 karede 16 uzun kare var. Üç turun ortanca P95 değeri 17,4 ms’den 18,3 ms’ye çıktı. Son seride HUD güncellemesi en fazla 13 ms, isim çizimi 31,4 ms sürdü. Bu iki işlevde 50 ms üstü çağrı görülmedi. En uzun karede tam sahne çizimi 416,2 ms’ye ulaştı. Tek makinede ayrı zamanlarda alınan bu sonuçlar dalgalı. Bu ölçüm takılmanın kaynağını bir grafik sürücüsüne, belirli bir nesneye ya da arayüze bağlamak için yeterli değil. Akıcılık iyileşmesi doğrulanmadı.

### Yerel tekrar

1. Proje kökünde `node web-build.js` çalıştır. Test aracı üretim paketine eklenmez.
2. `node renders/regalia/server.cjs` ile yalnızca bu bilgisayardan erişilen test sunucusunu aç. Eski sürümü karşılaştırmak için komutun sonuna V38 ile oluşturulan KnightArena.html dosyasının yolunu ekle.
3. Chrome’da `http://127.0.0.1:8787/?bench&profile&w=1366&h=768` adresini ön planda en az 185 saniye çalıştır. Eski dosya için sorguya `&old` ekle. Kayıtlar terminalde ve `/logs` adresinde görünür.
4. Telefon görünümü için `/?phone&measure&w=568&h=320`, mağaza için `/?phone&scene=city&shop&w=320&h=568` kullan. Dil seçimi için `&l=ar` veya `&l=en` ekle. Sunucuyu Ctrl+C ile kapat.

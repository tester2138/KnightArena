# KnightArena V10 · Tutulma Seferi

[Oyunu aç](KnightArena.html) · [Ayaz muhafızı](renders/v10/ayaz.png) · [Düello fotoğrafı](renders/v10/duello.png)

Kül Hisarı'nın beş ocağı aynı gece söndü. Eskiden ocağını koruyan her muhafız şimdi alevi hapsediyor. Bir mührü kırdığında ocağın rengine bürünen Anka sana katılır. Beşinci zafer Güneş Tahtı'nı özgür bırakır.

## İlk sefer

1. Savaşçı adını ve sınıfını seç. **Tutulma Seferi** ile beş muhafızın bulunduğu ekrana geç. İlk düello Varan'a karşı. Tamamladığın kapıları daha iyi süre için tekrar oynayabilirsin.
2. WASD ile hareket et. Kamera rakibi izler. 1–7 ile saldır, 6 ile korun ve iyileş. Kırmızı alanın dışına çık veya tehlike sarıya döndüğünde **Shift** ile kaç. Yön vermediğinde yana kaçarsın. Kaçış 0,32 saniye sürer, 2,15 saniyede yenilenir.
3. Tehlike bölgesindeyken son 0,28 saniyede kaçışa başlarsan muhafız 1,25 saniye sersemler. Başarılı düellolardaki kusursuz kaçışların ve en iyi sürelerin kaydedilir. Canı yarıya indiğinde muhafız hızlanır ve saldırı düzeni değişir.
4. **Esc** ile seferi duraklat. Serbest arenaya dönersen o oturumdaki eşyaların ve NP'n seninle gelir. Seferden çıkmadan önce yarım kalan düelloyu tamamlamak zorunda değilsin. Sonraki girişte son açılan kapıdan yeni düelloya başlayabilirsin.
5. Zaferden sonra Anka otomatik olarak kuşanılır. Ana menüde Anka düğmesiyle açtığın renkleri gezebilir veya kuşu gizleyebilirsin.

| Ocak | Muhafız | İlk saldırıya karşı taktik |
|---|---|---|
| Kor Ocağı | Varan | Köz Darbesi'nin işaretli dairesinden çık. |
| Ayaz | Meyra | Buz Koridoru boyunca koşma, çizgiye dik kaç. |
| Zümrüt Yemin | Saren | Diken Çemberi'nin iç boşluğu ve dışı güvenli. |
| Gece Mührü | Liva | Gölge Haçı'nın kolları arasındaki açıklığa yönel. |
| Güneş Tahtı | Aren | Merkez ve çevresindeki altı patlama arasından geç. Sonraki şekli izle. |

## Hisar Avı

**Arenaya gir** ile serbest savaş başlar. Tek oyunculu arenada av hedefi 45 saniye boyunca altın işaret taşır. H ile onu seç. Öldürme yine 3 NP getirir. İlk avdan sonra ayaklarının çevresinde bir yıldız belirir. Beş ava kadar her başarıda bir yıldız daha eklenir. J ile izi gizle veya göster.

**N** ile üç dakikalık ışık döngüsü, gündüz ve tutulma arasında geç. Seferin aydınlatması muhafıza bağlıdır.

## Fotoğraf modu

Tek oyunculu savaşta veya düelloda **O** ile zamanı durdur. Sürükleyerek kamerayı döndür. Tekerlek ile yaklaş, Shift + tekerlek ile yüksekliği ayarla. Karşı açı ve rakibe odaklan seçeneklerini dene. **P** arayüzsüz PNG kaydeder. O veya Esc ile devam et.

## Kayıt ve test

NP her girişte sıfırlanır. Zafer +3, ölüm −1, talim 0. Sefer ödülleri yalnızca görünümü etkiler. Eşyalar ve sefer kayıtları aynı savaşçı adıyla aynı tarayıcıda ve aynı dosya konumunda tutulur. Ad bir kimlik doğrulama yöntemi değildir. Tarayıcı verilerini silmek ilerlemeyi silebilir.

Mevcut yerel ağ modu serbest savaşı korur. Sefer, av ödülleri ve zamanı durduran fotoğraf modu tek oyuncuya özeldir. Genel erişime açık bir sunucu kurulmadı.

Testler için node test.js, node trials-test.js, node economy-test.js, node grip-test.js ve node visual-test.js çalıştır. Kaynaklar değişince node build.js ile tek dosyalık sürümü yenile.

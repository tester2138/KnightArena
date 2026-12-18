# KnightArena Web

[Oyunu aç](https://knightarena.vercel.app)

İlk yüklemede tarayıcı 27 parçayı indirir. Model ve doku verisini açtıktan sonra sahneyi hazırlar. İçeriği değişmeyen parçalar önbellekten kullanılabilir.

## Kurulum

Node.js 24 ile `npm install` ve `npm test` çalıştır. `node build.js` çevrimdışı tek dosyayı üretir. `node web-build.js` ise web sürümünü dist klasörüne yazar. Bu klasördeki dosyaları HTTP üzerinden sun.

## Ortak dünya

Render üzerinde render.yaml dosyasını kullanarak Frankfurt bölgesinde tek ücretsiz servis oluştur. GAME_ORIGIN tarayıcıdaki tam site adresi olmalıdır. Sunucu adresini wss protokolüyle, sonunda eğik çizgi olmadan ARENA_SOCKET olarak tanımlayıp web sürümünü yeniden derle. Varsayılan sunucu knightarena-kul-hisari.onrender.com ve izin verilen alan knightarena.vercel.app. Farklı bir alan adı için client.js içindeki alan kontrolünü ve sunucunun GAME_ORIGIN değerini birlikte güncelle. ARENA_SOCKET boşken web sürümü yalnızca botlarla çalışır. Dolu olduğunda ?solo=1 ile tek oyuncu moduna geçilir.

Tek sunucu 40 Hz hızında savaşı hesaplar ve her üç adımda bir durumu yayınlar. 20 bağlantı üst sınırdır. İkinci sunucu örneği bağımsız bir dünya oluşturur. Ücretsiz sunucu uyuduktan sonra ilk bağlantı için yeniden denemek gerekebilir.

Hesap doğrulama ve kalıcı çevrimiçi envanter bu sürümde yok. Her girişte NP sıfırdır. Çevrimiçi eşyalar oturum sonuna kadar saklanır. Bağlantı kapanırsa karakter çıkar. Tek oyuncuda eşyalar tarayıcıda kalır. Gelecekte kalıcı envanter için Supabase Auth ve Postgres kullanılabilir. Satın alımları sunucu doğrulamalı ve tek işlemde kaydetmeli.

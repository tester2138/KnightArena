# Dagger Online · Ana sayfa

## Tasarım ve akış

- İlk ekranı yazısız oyun çekimleri doldurur. Gri perde, altın ayrıntılar ve sağdaki hesap kutusu savaşın önüne geçmez. İzleyici görüntüyü durdurabilir, sahne değiştirebilir veya arayüzü gizleyebilir.
- Giriş ve kayıt aynı kutudadır. Kayıtta tek kalıcı karakter için sınıf seçilir. Geçerli oturumda kullanıcı adı, şifre veya karakter bilgisi gösterilmeden devam seçeneği çıkar. Kişisel cihazda hatırlama isteğe bağlıdır. Her giriş ayrı bir HttpOnly oturum çerezi alır. Hatırlama kapalıysa çerez tarayıcı oturumu boyunca, sunucudaki kayıt en fazla sekiz saat geçerlidir. Aynı tarayıcı profilini paylaşanlar ayrılmadan önce çıkış yapmalıdır.
- Başarılı işlemden sonra oyun /game üzerinde şehirde açılır. Ana sayfa oyun motorunu veya 3B varlık paketini yüklemez.
- Aşağıda dönüşümlü metin ve video bölümleri World PvP, boss avı, Arena, düello, sınıflar, parti ve arkadaşlar, KP, mağaza ve sıralamaları tanıtır. Play-to-Earn terimi açıklanır. Uygun ödüller için kripto çekim taleplerinin ekip tarafından incelendiği belirtilir.
- Telefonda sahne üstte görünür kalır. Hareketi azaltmayı seçen ziyaretçiler videoları kendileri başlatır. Görünmeyen sahneler durur.

## Önizleme

knightarena.vercel.app adresinde hesap servisi kullanılmaz. Örnek oyuncu ve sınıf seçimi ile /game üzerinde çevrimdışı şehir gezisi açılır. Test galerisi /landscapes.html ve karakterler /landscapes.html?heroes=1 adresindedir. /practice.html ile savaş provası yapılır.

Klipler proje sahibinin Dagger-Online-Battle-Reels/Wide ve 02-Savas-Kayitlari/Arena kayıtlarından alınmıştır. Açılışta tam kadraj 1920 × 1080, 30 fps H.264 klipler kullanılır. İkinci video, ilk klip oynarken sıradaki sahneyi hazırlar. Oyun görüntülerine tanıtım yazısı eklenmez.

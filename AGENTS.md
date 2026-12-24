# KnightArena

## Tarayıcı testleri

Dagger Online için tarayıcı testlerini her zaman [knightarena.vercel.app](https://knightarena.vercel.app) üzerinden yap. Mevcut KnightArena Vercel projesini kullan. Test için yeni bir Vercel projesi oluşturma.

Yayın öncesinde test adresinin hangi sürümü sunduğunu kontrol et. `daggeronline.com` ile aynı dağıtıma bağlıysa iki adres de canlı sürümü gösterir. Ayrı dalda yapılan kontrolleri koru ve test etmek için doğrulanmamış değişiklikleri canlıya çıkarma.

## Kalıcı yayın sırası

- Tüm değişiklikleri önce mevcut `tester2138/KnightArena` deposunun `staging` dalına gönder. Vercel projesi `knightarena` içinde test adresi yalnız Preview / staging dalına, [Dagger Online](https://daggeronline.com) yalnız Production / main dalına bağlı kalır.
- Node 24 ile `npm test` ve iki web derlemesini çalıştır. Bağlantı noktası açılamıyorsa `KA_TEST_TRANSPORT=memory npm test` kullan ve bu kapsamı belirt. Test istemcisinde hesap, KP veya canlı sunucu bağlantısı kullanma.
- Vercel dağıtım kimliklerinin farklı olduğunu ve [sürüm bilgisinin](https://knightarena.vercel.app/release.json) aday SHA ile eşleştiğini doğrula. Test alanında ilgili akışları gerçek tarayıcıda dene. Hata varsa staging üzerinde düzelt ve yeniden test et.
- Yalnızca test edilen SHA'yı main dalına fast-forward ile al. Kaynak değiştiyse, testler eksikse veya ortamlar birleştiyse dur. Üretim dağıtımını Vercel üzerinden SHA, READY ve alan adıyla doğrula. Geri dönüşte son çalışan üretim dağıtımını kullan ve test adresini taşıma.
- Render GAME_ORIGIN ve PROGRESS_ORIGIN değerleri her zaman https://daggeronline.com olmalı. Testlerden canlı hesaba kayıt gönderme. Gerçek çok oyunculu sunucu değişikliklerini yalnızca tarayıcı provası ile onaylama.

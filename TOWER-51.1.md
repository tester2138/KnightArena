# Yankı Kulesi • Savaş ve hareket incelemesi

1 Ocak 2027 • Web, iOS ve Android ortak istemcisi

## Oynarken görülenler

Chrome üzerinde test sürümü 2144108 ile birinci, dördüncü ve yedinci katlara girdim. Savaşta görülen sorunlara göre öncelikler aşağıda. Oyuncu davranışıyla ilgili kararlar bir tasarım denemesidir. Henüz geniş oyuncu grubundan ölçüm alınmadı.

| Sahne | Gözlem | Karar ve kabul ölçütü |
| --- | --- | --- |
| Cinder Watch | Orvath'ın yakın vuruşuyla arkadan gelen ok hattı aynı beyaz halkaları kullanıyor. | Hasar alanında ilk gelecek darbeyi ve kalan süreyi göster. Sınırdan çıkınca uyarı kalksın. Renk görmeden de zaman okunabilsin. |
| Magma Court | Balthor kameranın önüne sıçradığında okçu ve Dromek aynı çizgide kayboluyor. | Yakında kamerayı yumuşakça kaldır. Araya giren devin gövdesini ince çizgilerle göster. Adı ve saldırı alanı kalsın. |
| Eclipse Throne | Kanatların arası siyah üçgen, yere vuran beyaz dikenler hedefi kapatıyor. | Tüyler ayrı ayrı açılsın. Darbe alçaktan dağılsın. Ortası güvenli halkanın içi boş kalsın. |
| Kat kimliği | Zemin ve mimari benziyor. Aynı katta zırhlar aynı renk. | Pencerelere kata özgü motif, her yaratığa ayrı renk vurgusu ve saldırı duruşu ver. Yakın planda tam adı için yer ara. |
| Av temposu | İlk katta iki sayaç aynı rakamları tekrarlıyor. Son vuruştan sonra yeni hedef için görsel teşvik az. | Kat ve sıradaki KP ayrı okunsun. Arka arkaya avları say. Geçişte yeni katın adını göster. Yedinci katta döngü sürsün. |

## Sınırlar

- Seri kişisel son vuruşları izler. Sekiz saniyelik ara, ölüm veya kat değişimi seriyi bitirir. Ek KP, hasar veya zorunlu görev yoktur.
- Sıçrama yerdeki önceden sabitlenmiş hedefe yönelir. Görsel iz ve havalanma sunucudaki konumu, darbe anını veya alanını değiştirmez.
- Her kat için tek statik salon tamponu tutulur. Mobilde uzak yaratıklarda ayrıntı azalır. Yerdeki uyarılar ve kamera koruması kalır.
- Sunucu kuralları, odalar, ödeme oranları ve kayıtlar değişmez. Denge tablosu önceki kontrollü denemeyi gösterir.

## İkinci kontrol

İlk denemede Balthor oyuncuyla tam aynı konuma indiğinde görüş doğrultusuna göre yapılan kontrol yetersiz kaldı. 0,95 metreden yakında karakteri açıkta bırakan çizim devreye giriyor. Dıştaki boynuzlar ve kanatlar yaratığın yönünü gösteriyor. Hareketli ad etiketleri kat paneli, tehlike sayacı ve geçiş düğmesinin alanından uzak duruyor.

Tamamlanmış katla başlatılan prova artık başlangıç sayısını seri olarak göstermiyor. Sadece test alanında ready=last ve finish=1 birlikte kullanıldığında kalan son av ile geçiş, düğme ve KP bölmeleri sınanabiliyor.

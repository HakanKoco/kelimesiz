# Kelimesiz

**Bugün nasılsın? Kelimesiz anlat.**

Kelimesiz, gününü yazı yazmadan, yalnızca resimli kartlarla paylaştığın küçük bir sosyal akıştır. Kartları seçersin, Jev her resmin o paylaşımda ne anlama geldiğini seçer, sabit kurallar bunu tek cümleye bağlar ve paylaşım herkesin gördüğü akışa düşer. Beğenilen paylaşımlara fırça verilir; son 24 saatin en çok fırça alanları öne çıkar.

![Gündelik ve mesaj okuması, fırça](docs/ekran/6-mesaj-firca.png)

## Motivasyon

Konuşamayan ya da konuşmakta zorlanan pek çok insan her gün resimli kartlarla iletişim kurar (alternatif ve destekleyici iletişim, AAC). Kelimeleri, birinin onlara kart eklemesiyle sınırlıdır; anlaşılmak da çoğu zaman karşısındakinin tahminine kalır.

Bazen de kelimeler yasaktır: söylemek istediğin şeyi doğrudan söyleyemezsin. Resimler o zaman da konuşur. Koyun, bir gündelik paylaşımda "uyuyamadım, koyun saydım" demektir; başka resimlerle birlikte "sorgusuz takip"e gönderme olabilir.

Kelimesiz bu deneyimi, konuşabilen insanlara bir paylaşımlığına yaşatır:

- Kartlar sınırlıdır; günlük paylaşım hakkı ve paylaşım başına resim sayısı kotalıdır.
- Kotayı aşmak için bağış yapılır. Bağışlar **göstermeliktir**: bu bir ders projesidir, gerçek ödeme alınmaz, kart bilgisi istenmez. Toplanan tutar yalnızca yönetici panelinde, bir sayaç olarak görünür.

## Jev nasıl kullanılıyor (deterministik, üretken model yok)

Sitede üretken yapay zekâ **yoktur**. Jev (TypeSafe System One) yalnızca önceden yazılmış seçenekler arasından seçim yapar ve her seçeneğin olasılığını döner. Jev'in üç görevi var:

1. **Sıradaki resmi önermek.** Seçilen kartlara göre kurallar 12 aday kart çıkarır; Jev bunları olasılığa göre sıralar, ilk 4'ü yüzdesiyle gösterilir.
2. **Paylaşımın türünü okumak.** Paylaşımda gönderme taşıyabilen bir resim (koyun, terazi, gazete, para…) varsa Jev, paylaşımın gündelik mi yoksa doğrudan söylenemeyen bir şeye gönderme mi olduğunu olasılıkla seçer. İki tür akışta aynı görünür; yalnızca Jev'in yorumu değişir ve diğer okumanın olasılığı küçük bir notla kalır ("%30 gündelik okuma da olabilir").
3. **Her resmin anlamını seçmek.** Her kartın 2–4 sabit gündelik anlamı vardır (ör. kahve: "kahve içtim" / "kahve iyi geldi" / "kahveye ihtiyacım var"); gönderme taşıyan kartların ayrıca genel temaları vardır (para: "haksız kazanç" / "yolsuzluk" / "pahalılık"). Jev, diğer resimlere bakarak her kart için en olası anlamı seçer.

Bu üç seçim Jev'e tek istekte sorulur. Mesaj temaları her zaman geneldir: kart setinde gerçek kişi adı ya da fotoğrafı yoktur ve site hiçbir kişi hakkında cümle kurmaz. Bağlantıyı okuyan kurar.

Cümleyi Jev değil kod kurar (`public/shared/cumle.js`). Mesaj okumasında temalar sıralanır ("Bir mesaj gibi okunuyor: sorgusuz takip, basın özgürlüğü ve adalet."). Gündelik okumada önek kartlar ("sabah", "çok") sonraki parçaya eklenir, bağlaç kartlar ("ama", "çünkü", "sonra") parçaları bağlar, olumlu–olumsuz duygu arasına "ama", son parçanın önüne "ve" gelir.

Aynı resim dizisi her zaman aynı sonucu verir: Jev'in cevabı dizinin özetiyle 30 gün önbelleğe alınır. Jev'e ulaşılamazsa başka bir model denenmez; anlamları ve önerileri sabit kurallar seçer ve paylaşımda bu belirtilir.

## Özellikler

- 7 kategori, 87 kart (renkler AAC'deki Fitzgerald anahtarına göre: kişi sarı, duygu mavi, eylem yeşil, yer mor, şey turuncu…); gönderme taşıyan kartlar ayrı bir kategoride değil, diğerlerinin arasında
- Farkındalık kartları: tekerlekli sandalye, işitme cihazı, beyaz baston, işaret dili
- Fırça (beğeni): cihaz başına paylaşım başına bir, geri alınabilir; "Öne çıkanlar" son 24 saatin en çok fırça alanlarını, "En yeni" en son paylaşımları gösterir
- Paylaşımda her kartın altında Jev'in seçtiği anlam ve yüzdesi, altında "Jev'in yorumu"
- Varsayılan kota: günde 3 paylaşım, paylaşım başına 5 resim; bağış başına +3 paylaşım, +3 resim (yönetici panelinden değişir)
- Hesap yok: kota cihaz başına; sunucuda yalnızca cihaz kimliğinin özeti tutulur
- Yönetici paneli (sağda, yalnızca yöneticiye görünür): göstermelik bakiye, bağış/paylaşım/fırça sayıları, gündelik/mesaj okuma sayıları, son bağışlar, kota ayarları, paylaşım silme

![Yönetici paneli](docs/ekran/4-yonetici.png)

## Yayına alma (Vercel)

1. Depoyu Vercel'e içe aktar (Framework: Other; derleme komutu gerekmez).
2. **Storage → Upstash Redis** ekleyip projeye bağla. Bağlanınca `KV_REST_API_URL` ve `KV_REST_API_TOKEN` kendiliğinden eklenir. Bağlanmazsa veriler bellekte kalır ve sunucu yeniden başlayınca silinir.
3. **Settings → Environment Variables**:
   - `JEV_API_KEY`: Jev API anahtarı
   - `ADMIN_SIFRE`: yönetici şifresi (en az 8 karakter)
   - İsteğe bağlı: `JEV_MODEL` (varsayılan `jev-latest`), `JEV_URL`, `JEV_TIMEOUT_MS`
4. Yeniden dağıt (Redeploy).

## Geliştirme

```bash
npm run dev        # http://localhost:3000 (Upstash yoksa bellek deposu)
npm test           # birim + API testleri (sahte Jev ile)
npm run test:e2e   # tarayıcıda uçtan uca (Playwright gerekir)
```

## Yapay zekâ kullanımı

- **Jev (TypeSafe, System One):** Sitenin çalışırken kullandığı tek model. Yalnızca sabit seçenekler arasından seçim yapar (sıradaki resim, paylaşımın türü, her resmin anlamı); metin yazmaz.
- **Claude (Anthropic):** Sitenin kodu, testleri, kart setindeki anlam ve tema metinleri ve bu README Claude ile sohbet içinde yazıldı. Fikir ve kapsam kararları (resimli kartlarla gün anlatma, kota ve göstermelik bağış, mesaj katmanı, fırça ile beğeni) bana aittir; site adı ve arayüz tasarımı Claude'un önerileri arasından seçildi.
- Sitede çalışma anında üretken bir model kullanılmaz.

## Lisanslar

- Resimler: [OpenMoji](https://openmoji.org), CC BY-SA 4.0 (`public/semboller/LICENSE-OpenMoji.txt`)
- Yazı tipi: Atkinson Hyperlegible Next, Braille Institute, SIL Open Font License 1.1 (`public/yazi/LICENSE-OFL.txt`)

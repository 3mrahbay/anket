# anket

anket.bircicekkoleji.com — Bir Çiçek Koleji Anaokulu veli geri bildirim sitesi.
Barındırma: GitHub Pages (`main` dalı, `CNAME`). Veri: Firebase `bcka-site` (Firestore + Auth).

## Sayfalar
- `index.html` — ZEKY Anket tanıtım sayfası (okullara yönelik; `anasayfa/` klasöründeki css/js ile, canlı örnek anket gerçek anket motorunu kullanır)
- `gorusme.html` — görüşme sonrası veli anketi (Google girişi)
- `404.html` — kişiye özel bağlantıyla memnuniyet anketi (`/anket/<token>`)
- `admin.html` — yönetim paneli

## Anket oluşturucu (`olusturucu/`)
Yönetim panelindeki "🧩 Anket Oluşturucu" sekmesi.
- `anket-ikonlar.js` — Lucide ikonları (ZEKY ile aynı aile), dosyaya gömülü.
- `anket-soru-tipleri.js` — 13 soru tipi + bölüm başlığı, koşullu gösterim, doğrulama ve form çizici.
  İki görünüm: soru soru (`ayarlar.gorunum: 'adim'`, ilerleme çubuğu, Enter/harf kısayolları, otomatik geçiş)
  ve tek sayfa. Renk dili: mavi yazılı yanıt, mor seçim, turuncu puanlama, pembe tarih.
  Veli sayfası da ileride bu dosyayı kullanacak (önizleme ile birebir aynı görünüm).
- `anket-sablonlari.js` — okula özel hazır şablonlar (yıl sonu, dönem sonu, uyum, hızlı nabız, orman okulu, branş dersleri, beslenme, etkinlik).
- `anket-depo.js` — Firestore kaydı. Formlar `anket_kampanyalari` koleksiyonunda `tur: 'form'`,
  okulun şablonları `tur: 'sablon'` olarak ve her zaman `aktif: false` tutulur; mevcut kurallarla çalışır
  (yazma: admin / müdür / eğitim koordinatörü).
- `anket-olusturucu.js`, `anket-olusturucu.css`, `anket-form.css` — arayüz.

Alerji/sağlık gibi özel nitelikli veriler anketle toplanmaz (KVKK).

Sorulara isteğe bağlı `boyut` alanı verilebilir (`donem`, `sinif`, `ogretmen`, `iletisim`, `hizmet`).
Sonuç analizinde puanlar bu başlıklar altında ve sınıf bazında toplanır. Dönem sonu şablonu öğretmeni
adını anmadan, velinin sınıfa dair gözlemleriyle dolaylı olarak değerlendirir (`ogretmen` başlığı).

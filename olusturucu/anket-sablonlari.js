/* ============================================================
   Bir Çiçek Koleji — Hazır anket şablonları
   ------------------------------------------------------------
   Okulun programlarına göre hazırlanmış başlangıç şablonları.
   Şablon seçilince kopyası oluşturulur; şablonun kendisi değişmez.
   Okulun kendi kaydettiği şablonlar Firestore'da (tur: 'sablon') tutulur.
   ============================================================ */
(function (kok) {
  'use strict';

  // Kısa yazım yardımcıları — her şablon kullanıldığında yeni id'ler üretilir
  let sayac = 0;
  function id() { sayac++; return 'q' + sayac; }

  const S = {
    bolum: (baslik, aciklama) => ({ id: id(), tip: 'bolum', baslik, aciklama: aciklama || '', kosul: null }),
    kisa: (baslik, o) => Object.assign({ id: id(), tip: 'kisaMetin', baslik, aciklama: '', zorunlu: false, kosul: null }, o),
    uzun: (baslik, o) => Object.assign({ id: id(), tip: 'uzunMetin', baslik, aciklama: '', zorunlu: false, kosul: null }, o),
    tek: (baslik, secenekler, o) => Object.assign({ id: id(), tip: 'tekSecim', baslik, aciklama: '', zorunlu: false, kosul: null, secenekler, digerSecenegi: false }, o),
    acilir: (baslik, secenekler, o) => Object.assign({ id: id(), tip: 'acilirListe', baslik, aciklama: '', zorunlu: false, kosul: null, secenekler, digerSecenegi: false }, o),
    coklu: (baslik, secenekler, o) => Object.assign({ id: id(), tip: 'cokluSecim', baslik, aciklama: '', zorunlu: false, kosul: null, secenekler, digerSecenegi: false, enFazlaSecim: 0 }, o),
    evetHayir: (baslik, o) => Object.assign({ id: id(), tip: 'evetHayir', baslik, aciklama: '', zorunlu: false, kosul: null }, o),
    yildiz: (baslik, o) => Object.assign({ id: id(), tip: 'yildiz', baslik, aciklama: '', zorunlu: false, kosul: null, yildizSayisi: 5 }, o),
    ifade: (baslik, o) => Object.assign({ id: id(), tip: 'ifade', baslik, aciklama: '', zorunlu: false, kosul: null }, o),
    olcek: (baslik, min, max, sol, sag, o) => Object.assign({ id: id(), tip: 'olcek', baslik, aciklama: '', zorunlu: false, kosul: null, olcek: { min, max, solEtiket: sol, sagEtiket: sag } }, o),
    nps: (o) => Object.assign({ id: id(), tip: 'nps', baslik: 'Bir Çiçek Koleji\'ni bir yakınınıza önerme olasılığınız nedir?', aciklama: '', zorunlu: true, kosul: null, olcek: { min: 0, max: 10, solEtiket: 'Hiç önermem', sagEtiket: 'Kesinlikle öneririm' } }, o),
    matris: (baslik, satirlar, sutunlar, o) => Object.assign({ id: id(), tip: 'matris', baslik, aciklama: '', zorunlu: false, kosul: null, satirlar, sutunlar: sutunlar || MEMNUNIYET.slice() }, o),
    sirala: (baslik, secenekler, o) => Object.assign({ id: id(), tip: 'siralama', baslik, aciklama: '', zorunlu: false, kosul: null, secenekler }, o)
  };

  const MEMNUNIYET = ['Hiç memnun değilim', 'Memnun değilim', 'Kararsızım', 'Memnunum', 'Çok memnunum'];
  const KATILIM = ['Kesinlikle katılmıyorum', 'Katılmıyorum', 'Kararsızım', 'Katılıyorum', 'Kesinlikle katılıyorum'];
  const YAS = ['2 yaş', '3 yaş', '4 yaş', '5 yaş'];
  const PROGRAM = ['Tam gün', 'Yarım gün'];
  // Okulun sınıfları (değişirse buradan güncellenir; şablondan açılan formlarda ayrıca düzenlenebilir)
  const SINIFLAR = ['Lavanta Çiçekleri Sınıfı', 'Mimoza Çiçekleri Sınıfı', 'Yasemin Çiçekleri Sınıfı'];

  /** Anonim anketlerde analiz için kimlik açmayan iki gruplama sorusu */
  function tanimSorulari() {
    return [
      S.bolum('Sizi tanıyalım', 'Bu bilgiler yalnızca sonuçları yaş grubu ve programa göre karşılaştırmak için kullanılır.'),
      S.tek('Çocuğunuzun yaşı', YAS.slice(), { zorunlu: true }),
      S.tek('Çocuğunuzun programı', PROGRAM.slice(), { zorunlu: true })
    ];
  }

  // Şablonun soru listesini her çağrıda yeniden üreten fonksiyonlar
  const TANIMLAR = [
    {
      kod: 'yil-sonu',
      ad: 'Yıl Sonu Veli Memnuniyeti',
      simge: '🌻', ikon: 'sun',
      ozet: 'Eğitim, iletişim, ortam ve hizmetleri kapsayan yıllık kapsamlı anket.',
      sure: '~6 dk',
      uret: () => ({
        baslik: 'Yıl Sonu Veli Memnuniyet Anketi',
        aciklama: 'Değerli velimiz, bu yıl birlikte geçirdiğimiz süreci sizin gözünüzden görmek istiyoruz. Yanıtlarınız okulumuzun gelişim planına doğrudan yansıyacak. Anket yaklaşık 6 dakika sürer.',
        sorular: [
          S.bolum('Genel değerlendirme'),
          S.yildiz('Bu yıl okulumuzdan genel olarak ne kadar memnun kaldınız?', { zorunlu: true }),
          S.nps(),
          S.bolum('Eğitim programı'),
          S.matris('Aşağıdaki alanlardan memnuniyetinizi değerlendirin.', [
            'Montessori sınıf uygulamaları',
            'Orman okulu çalışmaları',
            'Milli ve manevi değerler eğitimi',
            'İngilizce',
            'Branş dersleri (robotik kodlama, drama, jimnastik)',
            'Çocuğumun gelişimine dair paylaşılan gözlemler'
          ], MEMNUNIYET.slice(), { zorunlu: true }),
          S.coklu('Çocuğunuzda bu yıl en çok hangi alanlarda gelişim gözlemlediniz?', [
            'Öz bakım ve bağımsızlık', 'Dil ve iletişim', 'Sosyal ilişkiler ve paylaşım', 'Dikkat ve odaklanma',
            'Motor beceriler', 'Doğaya ve çevreye ilgi', 'Duygularını ifade etme', 'Özgüven'
          ], { enFazlaSecim: 3, aciklama: 'En fazla 3 seçenek işaretleyin.' }),
          S.bolum('İletişim'),
          S.matris('Okulla iletişiminizi değerlendirin.', [
            'Öğretmenlerle iletişim',
            'Yönetime ulaşabilme',
            'ZEKY uygulaması üzerinden bilgilendirme',
            'Etkinlik ve duyuruların zamanında iletilmesi',
            'Sorun ve taleplerin çözüme kavuşturulması'
          ], MEMNUNIYET.slice(), { zorunlu: true, boyut: 'iletisim' }),
          S.bolum('Ortam ve hizmetler'),
          S.matris('Okul ortamı ve hizmetleri nasıl buluyorsunuz?', [
            'Temizlik ve hijyen',
            'Güvenlik',
            'Yemekler ve beslenme',
            'Sınıf ortamı ve materyaller',
            'Bahçe ve açık alanlar'
          ], MEMNUNIYET.slice(), { zorunlu: true, boyut: 'hizmet' }),
          S.bolum('Görüşleriniz'),
          S.coklu('Okulumuzda en çok neyi beğeniyorsunuz?', [
            'Montessori yaklaşımı', 'Orman okulu', 'Öğretmenler', 'Değerler eğitimi', 'Sıcak ve aile gibi ortam',
            'Küçük sınıf mevcudu', 'Beslenme', 'İletişim'
          ], { digerSecenegi: true }),
          S.uzun('Geliştirmemizi istediğiniz bir konu var mı?'),
          S.uzun('Eklemek istediğiniz öneri veya düşünceleriniz'),
          ...tanimSorulari()
        ],
        ayarlar: { anonim: true, gorunum: 'tek-sayfa', tesekkurMesaji: 'Katkınız için çok teşekkür ederiz. Görüşleriniz yeni dönem planımıza yansıyacak.' }
      })
    },
    {
      // Dönem sonu: dönemi, sınıf süreçlerini ve öğretmeni DOLAYLI değerlendirir.
      // Öğretmen adı geçmez; sorular velinin gözlemine dayanır. "boyut" alanı
      // sonuç analizinde puanların gruplanması içindir (sınıf bazında).
      kod: 'donem-sonu',
      ad: 'Dönem Sonu Değerlendirmesi',
      simge: '🍂', ikon: 'calendar-check',
      ozet: 'Dönemi, sınıf süreçlerini ve öğretmeni dolaylı olarak sınıf bazında değerlendirir.',
      sure: '~5 dk',
      uret: () => {
        const rahatsiz = S.evetHayir('Bu dönem çocuğunuzun sınıfıyla ilgili sizi rahatsız eden bir durum oldu mu?', { boyut: 'sinif' });
        return {
          baslik: 'Dönem Sonu Değerlendirme Anketi',
          aciklama: 'Değerli velimiz, bu dönemi birlikte değerlendirmek istiyoruz. Sınıfınızdaki süreçlere dair gözlemleriniz, yeni dönemde çocuklarımıza daha iyi bir sınıf ortamı hazırlamamıza yardımcı olacak. Anket yaklaşık 5 dakika sürer.',
          sorular: [
            S.bolum('Sınıfınız', 'Sonuçlar sınıf bazında, tek tek veliler görünmeden değerlendirilir.'),
            S.tek('Çocuğunuzun sınıfı', SINIFLAR.slice(), { zorunlu: true }),

            S.bolum('Dönemi değerlendirme'),
            S.yildiz('Bu dönemi genel olarak nasıl değerlendirirsiniz?', { zorunlu: true, boyut: 'donem' }),
            S.ifade('Çocuğunuz bu dönemi nasıl geçirdi?', { zorunlu: true, boyut: 'donem' }),
            S.matris('Bu dönem aşağıdaki alanlardan memnuniyetiniz', [
              'Montessori sınıf çalışmaları',
              'Orman okulu çalışmaları',
              'Değerler eğitimi',
              'İngilizce',
              'Branş dersleri',
              'Etkinlikler ve kutlamalar'
            ], MEMNUNIYET.slice(), { zorunlu: true, boyut: 'donem' }),
            S.coklu('Bu dönem çocuğunuzda en belirgin gelişimi hangi alanlarda gözlemlediniz?', [
              'Öz bakım ve bağımsızlık', 'Dil ve iletişim', 'Arkadaşlık ve paylaşım', 'Dikkat ve odaklanma',
              'Motor beceriler', 'Duygularını ifade etme', 'Özgüven', 'Merak ve öğrenme isteği'
            ], { enFazlaSecim: 3, aciklama: 'En fazla 3 seçenek işaretleyin.', boyut: 'donem' }),

            S.bolum('Sınıf süreçleri', 'Sınıfta günün nasıl işlediğine dair gözlemleriniz.'),
            S.matris('Aşağıdaki ifadelere ne kadar katılıyorsunuz?', [
              'Sınıf ortamı düzenli, sakin ve çocuğa göre hazırlanmış.',
              'Çocuğum sınıfta kendi seçtiği çalışmalarla uğraşabiliyor.',
              'Sınıfta yapılan çalışmalardan düzenli bilgi alıyorum.',
              'Sınıf içi kurallar ve günlük akış tutarlı.',
              'Çocuklar arası anlaşmazlıklar yapıcı biçimde çözülüyor.',
              'Sınıfın temizliği ve öz bakım rutinlerine özen gösteriliyor.'
            ], KATILIM.slice(), { zorunlu: true, boyut: 'sinif' }),
            S.tek('Sınıftaki gelişmelerden ne sıklıkla haberdar oldunuz?', ['Her gün', 'Haftada birkaç kez', 'Haftada bir', 'Daha seyrek'], { boyut: 'sinif' }),
            rahatsiz,
            S.uzun('Kısaca anlatır mısınız?', { aciklama: 'Yanıtınız yalnızca yönetim tarafından okunur.', kosul: { soruId: rahatsiz.id, deger: 'evet' }, boyut: 'sinif' }),

            S.bolum('Çocuğunuz ve sınıf ekibi', 'Çocuğunuzun sınıfındaki ilişkilerine dair gözlemleriniz.'),
            S.matris('Aşağıdaki ifadelere ne kadar katılıyorsunuz?', [
              'Çocuğum sınıfına giderken istekli ve mutlu.',
              'Çocuğum evde sınıfından ve öğretmenlerinden sevgiyle bahsediyor.',
              'Çocuğumun kendine özgü ihtiyaçları ve hızı dikkate alınıyor.',
              'Çocuğumun duygularına ve sınırlarına saygı gösteriliyor.',
              'Çocuğumun gelişimine dair gözlemler somut ve anlaşılır biçimde paylaşılıyor.',
              'Bir sorumu ya da endişemi ilettiğimde ilgiyle karşılanıyor ve geri dönüş alıyorum.'
            ], KATILIM.slice(), { zorunlu: true, boyut: 'ogretmen' }),
            S.olcek('Çocuğunuzu sınıfına bırakırken kendinizi ne kadar içiniz rahat hissediyorsunuz?', 1, 10, 'Hiç rahat değilim', 'Tamamen rahatım', { zorunlu: true, boyut: 'ogretmen' }),

            S.bolum('Yeni döneme bakış'),
            S.uzun('Sınıfta yeni dönemde de devam etmesini istediğiniz şey nedir?', { boyut: 'sinif' }),
            S.uzun('Sınıfta yeni dönemde değişmesini ya da gelişmesini istediğiniz şey nedir?', { boyut: 'sinif' }),
            S.tek('Çocuğunuzun programı', PROGRAM.slice())
          ],
          ayarlar: { anonim: true, gorunum: 'tek-sayfa', tesekkurMesaji: 'Teşekkür ederiz! Görüşleriniz sınıf ekiplerimizle birlikte yeni dönem planına yansıyacak.' }
        };
      }
    },
    {
      kod: 'uyum',
      ad: 'Uyum (Oryantasyon) Süreci',
      simge: '🌱', ikon: 'sprout',
      ozet: '4 haftalık uyum sürecinden sonra yeni ailelere.',
      sure: '~3 dk',
      uret: () => {
        const destek = S.evetHayir('Uyum sürecinde sizi zorlayan bir durum oldu mu?');
        const destekAciklama = S.uzun('Sizi neyin zorladığını kısaca anlatır mısınız?', { kosul: { soruId: destek.id, deger: 'evet' } });
        return {
          baslik: 'Uyum Süreci Değerlendirmesi',
          aciklama: 'Okulumuza hoş geldiniz! Çocuğunuzun ilk haftalarını sizinle birlikte değerlendirmek istiyoruz.',
          sorular: [
            S.ifade('Çocuğunuz uyum sürecini genel olarak nasıl geçirdi?', { zorunlu: true }),
            S.tek('4 haftalık kademeli uyum süresi sizce nasıldı?', ['Kısaydı', 'Uygundu', 'Uzundu'], { zorunlu: true }),
            S.matris('Aşağıdaki ifadelere ne kadar katılıyorsunuz?', [
              'Uyum süreci öncesinde yeterince bilgilendirildim.',
              'Öğretmen çocuğumun ihtiyaçlarına duyarlı davrandı.',
              'Süreç boyunca gün gün bilgi aldım.',
              'Çocuğum okula gelmekten mutlu.'
            ], KATILIM.slice(), { zorunlu: true }),
            destek,
            destekAciklama,
            S.uzun('Yeni gelecek ailelere uyum süreci için ne tavsiye edersiniz?'),
            S.tek('Çocuğunuzun programı', PROGRAM.slice())
          ],
          ayarlar: { anonim: true, gorunum: 'adim', tesekkurMesaji: 'Teşekkür ederiz! Görüşleriniz bir sonraki uyum dönemini daha iyi planlamamıza yardımcı olacak.' }
        };
      }
    },
    {
      kod: 'nabiz',
      ad: 'Hızlı Nabız',
      simge: '💬', ikon: 'zap',
      ozet: '1 dakikalık dönem içi kısa yoklama (NPS + 2 soru).',
      sure: '~1 dk',
      uret: () => ({
        baslik: 'Hızlı Nabız Anketi',
        aciklama: 'Yalnızca 3 soru — 1 dakikanızı ayırabilir misiniz?',
        sorular: [
          S.nps(),
          S.uzun('Bu dönem en çok neyi beğendiniz?'),
          S.uzun('Bir şeyi değiştirebilseydik, ne olmasını isterdiniz?')
        ],
        ayarlar: { anonim: true, gorunum: 'adim', tesekkurMesaji: 'Teşekkürler! Kısa ama çok değerli bir katkı oldu.' }
      })
    },
    {
      kod: 'orman-okulu',
      ad: 'Orman Okulu Programı',
      simge: '🌳', ikon: 'trees',
      ozet: 'Orman okulu çalışmalarının çocuğa ve aileye yansıması.',
      sure: '~3 dk',
      uret: () => {
        const endise = S.evetHayir('Orman okulu çalışmalarıyla ilgili bir endişeniz var mı?');
        return {
          baslik: 'Orman Okulu Programı Değerlendirmesi',
          aciklama: 'Orman okulu çalışmalarımızın çocuğunuza ve ailenize yansımalarını öğrenmek istiyoruz.',
          sorular: [
            S.tek('Çocuğunuz evde orman okulu günlerinden ne sıklıkla bahsediyor?', ['Hemen her seferinde', 'Ara sıra', 'Nadiren', 'Hiç'], { zorunlu: true }),
            S.coklu('Orman okulu çalışmalarının çocuğunuzda hangi alanlara katkı sağladığını düşünüyorsunuz?', [
              'Özgüven ve risk alabilme', 'Merak ve keşif', 'Kaba motor beceriler', 'Doğaya ve canlılara saygı',
              'Arkadaşlarıyla iş birliği', 'Hava koşullarına uyum', 'Problem çözme'
            ], { digerSecenegi: true }),
            S.yildiz('Kıyafet ve hazırlık konusunda yapılan bilgilendirmeler yeterli mi?'),
            S.olcek('Orman okulu, okul seçiminizde ne kadar etkili oldu?', 1, 5, 'Hiç etkili olmadı', 'Belirleyiciydi'),
            endise,
            S.uzun('Endişenizi bizimle paylaşır mısınız?', { kosul: { soruId: endise.id, deger: 'evet' } }),
            S.uzun('Orman okulu için öneri veya fikirleriniz'),
            S.tek('Çocuğunuzun yaşı', YAS.slice())
          ],
          ayarlar: { anonim: true, gorunum: 'adim', tesekkurMesaji: 'Teşekkürler! Doğada buluşmaya devam!' }
        };
      }
    },
    {
      kod: 'brans',
      ad: 'Branş Dersleri',
      simge: '🎨', ikon: 'palette',
      ozet: 'Robotik kodlama, drama, jimnastik, İngilizce ve piyano.',
      sure: '~2 dk',
      uret: () => {
        const piyano = S.evetHayir('Çocuğunuz piyano dersi alıyor mu?');
        return {
          baslik: 'Branş Dersleri Değerlendirmesi',
          aciklama: 'Branş derslerimizi sizin gözlemlerinizle geliştirmek istiyoruz.',
          sorular: [
            S.matris('Branş derslerinden memnuniyetinizi değerlendirin.', [
              'Robotik kodlama', 'Drama', 'Jimnastik', 'İngilizce'
            ], MEMNUNIYET.slice(), { zorunlu: true }),
            S.sirala('Çocuğunuzun en çok keyif aldığını düşündüğünüz dersleri sıralayın.', [
              'Robotik kodlama', 'Drama', 'Jimnastik', 'İngilizce'
            ]),
            piyano,
            S.yildiz('Piyano derslerinden memnuniyetiniz', { kosul: { soruId: piyano.id, deger: 'evet' } }),
            S.uzun('Branş dersleriyle ilgili öneriniz'),
            S.tek('Çocuğunuzun yaşı', YAS.slice())
          ],
          ayarlar: { anonim: true, gorunum: 'adim', tesekkurMesaji: 'Teşekkür ederiz!' }
        };
      }
    },
    {
      kod: 'beslenme',
      ad: 'Beslenme ve Yemekler',
      simge: '🍎', ikon: 'apple',
      ozet: 'Kahvaltı, öğle yemeği ve ikindi kahvaltısı değerlendirmesi.',
      sure: '~2 dk',
      uret: () => {
        // Not: Alerji/sağlık bilgisi anket ile toplanmaz (KVKK özel nitelikli veri); kayıt dosyasında tutulur.
        const keyif = S.tek('Çocuğunuz okulda yemek yemekten ne kadar keyif alıyor?', ['Çok keyif alıyor', 'Genellikle', 'Bazen', 'Pek almıyor'], { zorunlu: true });
        return {
          baslik: 'Beslenme ve Yemek Menüsü Anketi',
          aciklama: 'Çocuklarımızın sağlıklı ve keyifli beslenmesi için görüşlerinizi almak istiyoruz.',
          sorular: [
            S.matris('Öğünleri değerlendirin.', ['Kahvaltı', 'Öğle yemeği', 'İkindi kahvaltısı'], MEMNUNIYET.slice(), { zorunlu: true }),
            S.matris('Menü hakkında ne düşünüyorsunuz?', [
              'Menü çeşitliliği', 'Porsiyon miktarı', 'Sağlıklı ve dengeli içerik', 'Menünün önceden paylaşılması'
            ], MEMNUNIYET.slice()),
            keyif,
            S.uzun('Sizce neden keyif almıyor? Hangi yemekleri daha çok severdi?', { kosul: { soruId: keyif.id, deger: 'Pek almıyor' } }),
            S.uzun('Menüye eklenmesini istediğiniz yemekler'),
            S.tek('Çocuğunuzun yaşı', YAS.slice())
          ],
          ayarlar: { anonim: true, gorunum: 'adim', tesekkurMesaji: 'Teşekkürler! Menü planlamasında görüşlerinizi dikkate alacağız.' }
        };
      }
    },
    {
      kod: 'etkinlik',
      ad: 'Etkinlik / Veli Eğitimi Sonrası',
      simge: '📚', ikon: 'book-open',
      ozet: 'Anne eğitimleri, kitap kulübü ve etkinliklerden sonra.',
      sure: '~2 dk',
      uret: () => ({
        baslik: 'Etkinlik Değerlendirmesi',
        aciklama: 'Etkinliğimize katıldığınız için teşekkür ederiz. Bir sonraki buluşmayı daha iyi planlamak için görüşleriniz bizim için önemli.',
        sorular: [
          S.yildiz('Etkinliği genel olarak nasıl değerlendirirsiniz?', { zorunlu: true }),
          S.matris('Aşağıdaki ifadelere ne kadar katılıyorsunuz?', [
            'Konu ihtiyaçlarıma uygundu.',
            'Süre yeterliydi.',
            'Sorularıma yer ayrıldı.',
            'Öğrendiklerimi evde uygulayabilirim.'
          ], KATILIM.slice()),
          S.tek('Bir sonraki etkinliğe katılmayı düşünür müsünüz?', ['Kesinlikle', 'Muhtemelen', 'Emin değilim', 'Hayır'], { zorunlu: true }),
          S.tek('Sizin için en uygun gün ve saat', ['Hafta içi sabah', 'Hafta içi akşam', 'Hafta sonu'], { digerSecenegi: true }),
          S.uzun('Sonraki buluşmalarda hangi konuları konuşmak istersiniz?')
        ],
        ayarlar: { anonim: true, gorunum: 'adim', tesekkurMesaji: 'Teşekkürler, bir sonraki buluşmada görüşmek üzere!' }
      })
    }
  ];

  const BOS = {
    kod: 'bos',
    ad: 'Boş anket',
    simge: '➕', ikon: 'file-plus',
    ozet: 'Sıfırdan kendi sorularınızla başlayın.',
    sure: '',
    uret: () => ({ baslik: '', aciklama: '', sorular: [], ayarlar: { anonim: true, gorunum: 'adim', tesekkurMesaji: 'Katkınız için teşekkür ederiz.' } })
  };

  /** Şablondan yeni form verisi üretir; soru id'leri benzersiz yapılır ve koşullar yeni id'lere taşınır */
  function sablondanForm(sablonVeyaKod) {
    const tanim = typeof sablonVeyaKod === 'string'
      ? (sablonVeyaKod === 'bos' ? BOS : TANIMLAR.find(t => t.kod === sablonVeyaKod))
      : null;
    const kaynak = tanim ? tanim.uret() : JSON.parse(JSON.stringify(sablonVeyaKod));
    return idleriYenile(kaynak);
  }

  /** Formun kopyasını alır; tüm soru id'lerini yeniler, koşul bağlantılarını korur */
  function idleriYenile(form) {
    const kopya = JSON.parse(JSON.stringify(form));
    const yeni = kok.AnketSoruTipleri ? kok.AnketSoruTipleri.yeniId : () => 's_' + Math.random().toString(36).slice(2, 10);
    const esleme = {};
    (kopya.sorular || []).forEach(s => { const y = yeni(); esleme[s.id] = y; s.id = y; });
    (kopya.sorular || []).forEach(s => {
      if (s.kosul && s.kosul.soruId) s.kosul = esleme[s.kosul.soruId] ? { soruId: esleme[s.kosul.soruId], deger: s.kosul.deger } : null;
    });
    kopya.ayarlar = Object.assign({ anonim: true, gorunum: 'tek-sayfa', tesekkurMesaji: 'Katkınız için teşekkür ederiz.' }, kopya.ayarlar || {});
    return kopya;
  }

  function soruSayisi(form) {
    return (form.sorular || []).filter(s => s.tip !== 'bolum').length;
  }

  kok.AnketSablonlari = {
    liste: TANIMLAR,
    bos: BOS,
    sablondanForm,
    idleriYenile,
    soruSayisi,
    onizlemeFormu: (kod) => sablondanForm(kod)
  };
})(typeof window !== 'undefined' ? window : globalThis);

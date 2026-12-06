/* ============================================================
   Bir Çiçek Koleji — Anket soru tipleri ve form çizici
   ------------------------------------------------------------
   Bu dosya hem anket oluşturucudaki "Veli görünümü" önizlemesinde
   hem de ileride velinin anketi dolduracağı sayfada ortak kullanılır.
   Firebase'e bağımlı değildir.

   Yanıt biçimleri (yanitlar[soru.id]):
     kisaMetin, uzunMetin, tarih     → metin
     tekSecim, acilirListe            → seçilen seçeneğin metni ("__diger__" ise yanitlar[id + '__diger'] metni)
     cokluSecim                       → seçilen metinler dizisi ("__diger__" olabilir)
     evetHayir                        → 'evet' | 'hayir'
     yildiz, ifade, olcek, nps        → sayı
     matris                           → { satırSırası: 'sütun metni' }
     siralama                         → seçenek metinleri, kullanıcının sıraladığı düzende
   ============================================================ */
(function (kok) {
  'use strict';

  const DIGER = '__diger__';

  const MEMNUNIYET_SUTUNLARI = [
    'Hiç memnun değilim', 'Memnun değilim', 'Kararsızım', 'Memnunum', 'Çok memnunum'
  ];

  // Sonuç analizinde soruların gruplandığı başlıklar (isteğe bağlı "boyut" alanı)
  const BOYUTLAR = {
    donem:    { ad: 'Dönem', ikon: 'calendar-days' },
    sinif:    { ad: 'Sınıf süreçleri', ikon: 'school' },
    ogretmen: { ad: 'Öğretmen (dolaylı)', ikon: 'users' },
    iletisim: { ad: 'İletişim', ikon: 'message-square-text' },
    hizmet:   { ad: 'Ortam ve hizmetler', ikon: 'shield-check' }
  };

  // Yüz ifadeleri: kızgından gülene, kırmızıdan yeşile
  const IFADELER = [
    { deger: 1, ikon: 'angry', etiket: 'Çok kötü' },
    { deger: 2, ikon: 'frown', etiket: 'Kötü' },
    { deger: 3, ikon: 'meh',   etiket: 'Orta' },
    { deger: 4, ikon: 'smile', etiket: 'İyi' },
    { deger: 5, ikon: 'laugh', etiket: 'Çok iyi' }
  ];

  const YILDIZ_ETIKETLERI = { 1: 'Çok kötü', 2: 'Kötü', 3: 'Orta', 4: 'İyi', 5: 'Çok iyi' };

  // Renk grupları: her soru tipi grubuyla aynı renkte görünür (mavi metin, mor seçim, turuncu puan, pembe diğer)
  const GRUPLAR = {
    'Metin':    { kod: 'metin', renk: '#2F6BD8', zemin: '#EAF1FD' },
    'Seçim':    { kod: 'secim', renk: '#7454E8', zemin: '#F1EDFE' },
    'Puanlama': { kod: 'puan',  renk: '#D97706', zemin: '#FFF3E0' },
    'Diğer':    { kod: 'diger', renk: '#C43D72', zemin: '#FCEBF2' }
  };

  // ---------- Soru tipi tanımları ----------
  // grup: oluşturucudaki palet başlığı ve renk ailesi; ikon: Lucide ikon adı (anket-ikonlar.js)
  // secenekli: seçenek listesi düzenlenir; kosulKaynagi: başka bir sorunun koşulu olabilir
  const TIPLER = {
    kisaMetin:  { ad: 'Kısa yanıt',          ikon: 'type',               grup: 'Metin',    aciklama: 'Tek satırlık kısa yazı' },
    uzunMetin:  { ad: 'Uzun yanıt',          ikon: 'align-left',         grup: 'Metin',    aciklama: 'Görüş, öneri, açıklama' },
    tekSecim:   { ad: 'Tek seçim',           ikon: 'circle-dot',         grup: 'Seçim',    aciklama: 'Seçeneklerden yalnız biri', secenekli: true, kosulKaynagi: true },
    cokluSecim: { ad: 'Çoklu seçim',         ikon: 'list-checks',        grup: 'Seçim',    aciklama: 'Birden fazla seçenek', secenekli: true, kosulKaynagi: true },
    acilirListe:{ ad: 'Açılır liste',        ikon: 'square-chevron-down',grup: 'Seçim',    aciklama: 'Uzun seçenek listeleri için', secenekli: true, kosulKaynagi: true },
    evetHayir:  { ad: 'Evet / Hayır',        ikon: 'thumbs-up',          grup: 'Seçim',    aciklama: 'İki seçenekli hızlı soru', kosulKaynagi: true },
    siralama:   { ad: 'Sıralama',            ikon: 'list-ordered',       grup: 'Seçim',    aciklama: 'Seçenekleri önem sırasına dizme', secenekli: true },
    yildiz:     { ad: 'Yıldız puanı',        ikon: 'star',               grup: 'Puanlama', aciklama: 'Yıldızlarla genel değerlendirme' },
    ifade:      { ad: 'Yüz ifadeleri',       ikon: 'smile',              grup: 'Puanlama', aciklama: 'Beş yüz ifadesiyle duygu ölçümü' },
    olcek:      { ad: 'Doğrusal ölçek',      ikon: 'sliders-horizontal', grup: 'Puanlama', aciklama: 'İki uç etiketli sayı ölçeği' },
    nps:        { ad: 'Tavsiye puanı (NPS)', ikon: 'gauge',              grup: 'Puanlama', aciklama: '0–10, okulu önerme olasılığı' },
    matris:     { ad: 'Tablo (matris)',      ikon: 'grid-3x3',           grup: 'Puanlama', aciklama: 'Birden çok konuyu aynı ölçekle puanlama' },
    tarih:      { ad: 'Tarih',               ikon: 'calendar-days',      grup: 'Diğer',    aciklama: 'Takvimden gün seçimi' },
    bolum:      { ad: 'Bölüm başlığı',       ikon: 'heading',            grup: 'Diğer',    aciklama: 'Soruları gruplayan başlık ve not', soruDegil: true }
  };

  const GRUP_SIRASI = ['Metin', 'Seçim', 'Puanlama', 'Diğer'];

  function yeniId() {
    return 's_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
  }

  /** Yeni bir sorunun varsayılan alanları */
  function varsayilanSoru(tip) {
    const s = { id: yeniId(), tip, baslik: '', aciklama: '', zorunlu: false, kosul: null };
    switch (tip) {
      case 'tekSecim':
      case 'cokluSecim':
      case 'acilirListe':
        s.secenekler = ['Seçenek 1', 'Seçenek 2', 'Seçenek 3'];
        s.digerSecenegi = false;
        if (tip === 'cokluSecim') s.enFazlaSecim = 0; // 0 = sınırsız
        break;
      case 'siralama':
        s.secenekler = ['Seçenek 1', 'Seçenek 2', 'Seçenek 3'];
        break;
      case 'yildiz':
        s.yildizSayisi = 5;
        break;
      case 'olcek':
        s.olcek = { min: 1, max: 10, solEtiket: 'Hiç', sagEtiket: 'Çok' };
        break;
      case 'nps':
        s.baslik = 'Okulumuzu bir yakınınıza önerme olasılığınız nedir?';
        s.olcek = { min: 0, max: 10, solEtiket: 'Hiç önermem', sagEtiket: 'Kesinlikle öneririm' };
        break;
      case 'matris':
        s.satirlar = ['Konu 1', 'Konu 2', 'Konu 3'];
        s.sutunlar = MEMNUNIYET_SUTUNLARI.slice();
        break;
      case 'bolum':
        s.baslik = 'Yeni bölüm';
        delete s.zorunlu;
        break;
    }
    return s;
  }

  /** Tip değiştirilirken ortak alanları koruyarak yeni soru üretir */
  function tipDegistir(soru, yeniTip) {
    const yeni = varsayilanSoru(yeniTip);
    yeni.id = soru.id;
    if (soru.baslik) yeni.baslik = soru.baslik;
    yeni.aciklama = soru.aciklama || '';
    if (yeniTip !== 'bolum') yeni.zorunlu = !!soru.zorunlu;
    yeni.kosul = soru.kosul || null;
    if (soru.boyut) yeni.boyut = soru.boyut;
    if (TIPLER[yeniTip].secenekli && Array.isArray(soru.secenekler) && soru.secenekler.length) {
      yeni.secenekler = soru.secenekler.slice();
    }
    if (TIPLER[yeniTip].secenekli && Array.isArray(soru.satirlar) && !soru.secenekler) {
      yeni.secenekler = soru.satirlar.slice();
    }
    if (yeniTip === 'matris' && Array.isArray(soru.secenekler) && soru.secenekler.length) {
      yeni.satirlar = soru.secenekler.slice();
    }
    return yeni;
  }

  /** Koşulun olası değerleri (oluşturucudaki "şu yanıt verilirse" listesi) */
  function kosulDegerleri(soru) {
    if (!soru) return [];
    if (soru.tip === 'evetHayir') return [{ deger: 'evet', etiket: 'Evet' }, { deger: 'hayir', etiket: 'Hayır' }];
    if (TIPLER[soru.tip] && TIPLER[soru.tip].kosulKaynagi) {
      const liste = (soru.secenekler || []).filter(Boolean).map(m => ({ deger: m, etiket: m }));
      if (soru.digerSecenegi) liste.push({ deger: DIGER, etiket: 'Diğer' });
      return liste;
    }
    return [];
  }

  /** Soru, verilen yanıtlara göre görünür mü? */
  function gorunurMu(soru, yanitlar, soruHaritasi, ziyaret) {
    if (!soru.kosul || !soru.kosul.soruId) return true;
    const kaynak = soruHaritasi[soru.kosul.soruId];
    if (!kaynak) return true; // kaynak silinmişse koşulu yok say
    ziyaret = ziyaret || {};
    if (ziyaret[soru.id]) return true; // döngü koruması
    ziyaret[soru.id] = true;
    if (!gorunurMu(kaynak, yanitlar, soruHaritasi, ziyaret)) return false;
    const y = yanitlar[kaynak.id];
    if (Array.isArray(y)) return y.indexOf(soru.kosul.deger) !== -1;
    return y === soru.kosul.deger;
  }

  function yanitBosMu(soru, y) {
    if (y === undefined || y === null || y === '') return true;
    if (Array.isArray(y)) return y.length === 0;
    if (soru.tip === 'matris') {
      return (soru.satirlar || []).some((_, i) => !y || y[i] === undefined || y[i] === '');
    }
    return false;
  }

  /** Yanıtları doğrular; [{soruId, mesaj}] döner */
  function dogrula(form, yanitlar) {
    const hatalar = [];
    const harita = soruHaritasi(form);
    (form.sorular || []).forEach(s => {
      if (s.tip === 'bolum' || !gorunurMu(s, yanitlar, harita)) return;
      const y = yanitlar[s.id];
      if (s.zorunlu && yanitBosMu(s, y)) {
        hatalar.push({ soruId: s.id, mesaj: s.tip === 'matris' ? 'Lütfen her satırı yanıtlayın.' : 'Bu soru zorunludur.' });
        return;
      }
      const digerSecili = y === DIGER || (Array.isArray(y) && y.indexOf(DIGER) !== -1);
      if (digerSecili && !String(yanitlar[s.id + '__diger'] || '').trim()) {
        hatalar.push({ soruId: s.id, mesaj: '"Diğer" için kısa bir açıklama yazın.' });
      }
      if (s.tip === 'cokluSecim' && s.enFazlaSecim > 0 && Array.isArray(y) && y.length > s.enFazlaSecim) {
        hatalar.push({ soruId: s.id, mesaj: 'En fazla ' + s.enFazlaSecim + ' seçenek işaretleyebilirsiniz.' });
      }
    });
    return hatalar;
  }

  /** Gizli (koşulu sağlanmayan) soruların yanıtlarını temizleyerek kaydedilecek yanıtları üretir */
  function temizYanitlar(form, yanitlar) {
    const harita = soruHaritasi(form);
    const sonuc = {};
    (form.sorular || []).forEach(s => {
      if (s.tip === 'bolum' || !gorunurMu(s, yanitlar, harita)) return;
      const y = yanitlar[s.id];
      if (yanitBosMu(s, y) && s.tip !== 'matris') return;
      if (s.tip === 'matris' && (!y || !Object.keys(y).length)) return;
      sonuc[s.id] = y;
      const d = yanitlar[s.id + '__diger'];
      if (d && (y === DIGER || (Array.isArray(y) && y.indexOf(DIGER) !== -1))) sonuc[s.id + '__diger'] = String(d).trim();
    });
    return sonuc;
  }

  function soruHaritasi(form) {
    const h = {};
    (form.sorular || []).forEach(s => { h[s.id] = s; });
    return h;
  }

  // ---------- Küçük DOM yardımcısı (kullanıcı metni her zaman textContent ile yazılır) ----------
  function el(etiket, ozellikler, cocuklar) {
    const d = document.createElement(etiket);
    if (ozellikler) {
      Object.keys(ozellikler).forEach(k => {
        const v = ozellikler[k];
        if (v === undefined || v === null || v === false) return;
        if (k === 'sinif') d.className = v;
        else if (k === 'metin') d.textContent = v;
        else if (k.slice(0, 2) === 'on') d.addEventListener(k.slice(2), v);
        else if (k === 'stil') d.setAttribute('style', v);
        else if (v === true) d.setAttribute(k, '');
        else d.setAttribute(k, v);
      });
    }
    [].concat(cocuklar || []).forEach(c => {
      if (c === null || c === undefined || c === false) return;
      d.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return d;
  }

  // ---------- Form çizici ----------
  function ikon(ad, sinif) {
    return kok.AnketIkonlari ? kok.AnketIkonlari.ikon(ad, sinif) : el('span', { sinif: 'ikon ' + (sinif || '') });
  }
  function grupKodu(tip) { return (GRUPLAR[(TIPLER[tip] || {}).grup] || GRUPLAR['Diğer']).kod; }
  const OTOMATIK_GECIS = { tekSecim: 1, evetHayir: 1, yildiz: 1, ifade: 1, olcek: 1, nps: 1, acilirListe: 1 };
  const HARFLER = 'ABCDEFGHJKLMNOPRSTUVYZ'; // I/İ karışmasın diye yok

  /**
   * formuCiz(kapsayici, form, secenekler)
   *  yanitlar        : başlangıç yanıtları (yerinde güncellenir)
   *  onDegisim       : (yanitlar) => void
   *  onizleme        : üstte "Önizleme" şeridi
   *  vurgula         : vurgulanacak / soru soru görünümde açılacak soru id'si
   *  gorunum         : 'adim' (soru soru) | 'tek-sayfa'; verilmezse form.ayarlar.gorunum
   *  onGonder        : async (temizYanitlar) => void; verilirse Gönder düğmesi ve teşekkür ekranı çizilir
   *  tesekkurNotu    : teşekkür ekranında ek not (ör. "Önizleme: kaydedilmedi")
   *  yenidenDoldur   : true ise teşekkür ekranında "Yeniden doldur" düğmesi
   *  girisEkrani     : soru soru görünümde başlangıç ekranı (varsayılan: açık)
   *  baslikGizle     : anket başlığı/giriş bloğunu çizme (tek soruluk gösterimler için)
   * Döner: { yanitlar, dogrula(), temizYanitlar(), yenile(), git(soruId) }
   */
  function formuCiz(kapsayici, form, secenekler) {
    secenekler = secenekler || {};
    const yanitlar = secenekler.yanitlar || {};
    const ayarlar = form.ayarlar || {};
    const adimMi = (secenekler.gorunum || ayarlar.gorunum) === 'adim';
    const ad = 'af_' + Math.random().toString(36).slice(2, 7);
    const sorular = (form.sorular || []).filter(s => TIPLER[s.tip]);
    const harita = soruHaritasi(form);
    let hatalar = {};
    let kartlar = {};
    let kok_ = null;
    let ilerleme = null;
    let altCubuk = null;
    let adim = -1; // -1: giriş ekranı
    let gonderildi = false;
    let gecisZamanlayici = null;

    if (adimMi) {
      adim = secenekler.girisEkrani === false || secenekler.vurgula ? 0 : -1;
    }

    function gorunenSorular() {
      return sorular.filter(s => s.tip !== 'bolum' && gorunurMu(s, yanitlar, harita));
    }

    function degisti(soru, otomatikGecebilir) {
      gorunurlukGuncelle();
      ilerlemeGuncelle();
      if (hatalar[soru.id] && !yanitBosMu(soru, yanitlar[soru.id])) { delete hatalar[soru.id]; hatalariGoster(); }
      if (secenekler.onDegisim) secenekler.onDegisim(yanitlar);
      if (adimMi && otomatikGecebilir && OTOMATIK_GECIS[soru.tip]) {
        clearTimeout(gecisZamanlayici);
        gecisZamanlayici = setTimeout(() => { if (gecerliSoru() === soru) ileri(); }, 420);
      }
    }

    // ----- İskelet -----
    function ciz() {
      kapsayici.innerHTML = '';
      kartlar = {};
      kok_ = el('div', { sinif: 'af-form' + (adimMi ? ' af-adim-gorunum' : ' af-sayfa-gorunum') });
      if (secenekler.onizleme) kok_.appendChild(el('div', { sinif: 'af-onizleme-serit' }, [ikon('eye'), el('span', { metin: 'Önizleme: yanıtlar kaydedilmez' })]));
      ilerleme = el('div', { sinif: 'af-ilerleme', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100' }, [el('i')]);
      kok_.appendChild(ilerleme);

      if (gonderildi) { tesekkurCiz(); kapsayici.appendChild(kok_); return; }

      // Başlık / giriş
      const anonim = ayarlar.anonim !== false;
      const n = sorular.filter(s => s.tip !== 'bolum').length;
      const giris = el('div', { sinif: 'af-giris', 'data-adim': 'giris' }, [
        el('h2', { sinif: 'af-form-baslik', metin: form.baslik || 'Başlıksız anket' }),
        form.aciklama ? el('p', { sinif: 'af-form-aciklama', metin: form.aciklama }) : null,
        el('div', { sinif: 'af-giris-bilgi' }, [
          n ? el('span', null, [ikon('list'), el('span', { metin: n + ' soru' })]) : null,
          n ? el('span', null, [ikon('clock'), el('span', { metin: 'yaklaşık ' + tahminiDakika(form) + ' dk' })]) : null,
          anonim ? el('span', null, [ikon('lock'), el('span', { metin: 'Yanıtlarınız anonimdir' })]) : null
        ]),
        adimMi && n ? el('button', { type: 'button', sinif: 'af-birincil', 'data-test': 'basla', onclick: () => { adim = 0; adimGoster(true); } }, [el('span', { metin: 'Başla' }), ikon('arrow-right')]) : null
      ]);
      if (!secenekler.baslikGizle) kok_.appendChild(giris);
      else kok_.classList.add('af-basliksiz');

      let bekleyenBolum = null;
      let no = 0;
      sorular.forEach(s => {
        if (s.tip === 'bolum') {
          bekleyenBolum = el('div', { sinif: 'af-bolum', 'data-soru': s.id }, [
            el('h3', { metin: s.baslik || 'Bölüm' }),
            s.aciklama ? el('p', { metin: s.aciklama }) : null
          ]);
          kartlar[s.id] = bekleyenBolum;
          kok_.appendChild(bekleyenBolum);
          return;
        }
        no++;
        const g = grupKodu(s.tip);
        const k = el('section', {
          sinif: 'af-kart af-soru af-g-' + g + ' af-t-' + s.tip + (secenekler.vurgula === s.id ? ' af-vurgu' : ''),
          'data-soru': s.id, 'aria-labelledby': ad + '_b_' + s.id
        });
        if (bekleyenBolum) { k.dataset.bolum = bekleyenBolum.dataset.soru; bekleyenBolum = null; }
        k.appendChild(el('div', { sinif: 'af-soru-baslik', id: ad + '_b_' + s.id }, [
          el('span', { sinif: 'af-no', metin: no + '.' }),
          el('span', { sinif: 'af-soru-metni', metin: s.baslik || '(Soru metni yazılmadı)' }),
          s.zorunlu ? el('span', { sinif: 'af-zorunlu', title: 'Zorunlu', 'aria-label': 'zorunlu', metin: '*' }) : null
        ]));
        if (s.aciklama) k.appendChild(el('p', { sinif: 'af-soru-aciklama', metin: s.aciklama }));
        k.appendChild(girdiCiz(s));
        k.appendChild(el('div', { sinif: 'af-hata', role: 'alert' }));
        kartlar[s.id] = k;
        kok_.appendChild(k);
      });

      if (!sorular.some(s => s.tip !== 'bolum')) {
        kok_.appendChild(el('div', { sinif: 'af-kart af-bos' }, [ikon('circle-help'), el('span', { metin: 'Henüz soru eklenmedi.' })]));
      }

      altCubuk = el('div', { sinif: 'af-alt-cubuk' });
      kok_.appendChild(altCubuk);
      kapsayici.appendChild(kok_);

      gorunurlukGuncelle();
      hatalariGoster();
      if (adimMi) {
        if (secenekler.vurgula) { const i = gorunenSorular().findIndex(s => s.id === secenekler.vurgula); adim = i === -1 ? 0 : i; }
        adimGoster(false);
      } else {
        altCubukCiz();
      }
      ilerlemeGuncelle();
    }

    function tahminiDakika(f) {
      let sn = 10;
      (f.sorular || []).forEach(s => {
        if (s.tip === 'uzunMetin') sn += 40; else if (s.tip === 'kisaMetin') sn += 15;
        else if (s.tip === 'matris') sn += 6 * (s.satirlar || []).length; else if (s.tip === 'siralama') sn += 20;
        else if (s.tip !== 'bolum') sn += 8;
      });
      return Math.max(1, Math.round(sn / 60));
    }

    function gorunurlukGuncelle() {
      let no = 0;
      sorular.forEach(s => {
        const k = kartlar[s.id];
        if (!k || s.tip === 'bolum') return;
        const gorunur = gorunurMu(s, yanitlar, harita);
        k.classList.toggle('af-gizli', !gorunur);
        if (secenekler.onizleme && s.kosul && s.kosul.soruId) k.classList.add('af-kosullu');
        const n = k.querySelector('.af-no');
        if (n && gorunur) n.textContent = String(++no);
      });
      // Bölüm başlığı, altındaki sorulardan en az biri görünüyorsa görünür
      sorular.forEach((s, i) => {
        if (s.tip !== 'bolum' || !kartlar[s.id]) return;
        let gorunen = false;
        for (let j = i + 1; j < sorular.length && sorular[j].tip !== 'bolum'; j++) {
          if (gorunurMu(sorular[j], yanitlar, harita)) { gorunen = true; break; }
        }
        kartlar[s.id].classList.toggle('af-gizli', !gorunen);
      });
    }

    function ilerlemeGuncelle() {
      if (!ilerleme) return;
      const liste = gorunenSorular();
      let oran;
      if (gonderildi) oran = 1;
      else if (adimMi) oran = liste.length ? Math.max(0, adim) / liste.length : 0;
      else oran = liste.length ? liste.filter(s => !yanitBosMu(s, yanitlar[s.id])).length / liste.length : 0;
      ilerleme.firstChild.style.width = Math.round(oran * 100) + '%';
      ilerleme.setAttribute('aria-valuenow', String(Math.round(oran * 100)));
    }

    function hatalariGoster() {
      Object.keys(kartlar).forEach(id => {
        const k = kartlar[id];
        const h = k.querySelector(':scope > .af-hata');
        if (!h) return;
        h.innerHTML = '';
        if (hatalar[id]) h.appendChild(el('span', null, [ikon('circle-help'), el('span', { metin: hatalar[id] })]));
        k.classList.toggle('af-hatali', !!hatalar[id]);
      });
    }

    // ----- Soru soru akış -----
    function gecerliSoru() { return adimMi && adim >= 0 ? gorunenSorular()[adim] : null; }

    function adimGoster(odakla) {
      const liste = gorunenSorular();
      if (adim > liste.length - 1) adim = liste.length - 1;
      const s = adim >= 0 ? liste[adim] : null;
      const girisEl = kok_.querySelector('.af-giris');
      if (girisEl) girisEl.classList.toggle('af-adim-disi', adim >= 0);
      sorular.forEach(x => {
        const k = kartlar[x.id];
        if (!k) return;
        let goster = false;
        if (s) goster = x.id === s.id || (x.tip === 'bolum' && kartlar[s.id].dataset.bolum === x.id);
        k.classList.toggle('af-adim-disi', !goster);
      });
      altCubukCiz();
      ilerlemeGuncelle();
      if (s && odakla) {
        const kart = kartlar[s.id];
        kart.classList.remove('af-giris-anim'); void kart.offsetWidth; kart.classList.add('af-giris-anim');
        const ilk = kart.querySelector('input:not([type=radio]):not([type=checkbox]), textarea, select, button, input');
        if (ilk && ilk.focus) ilk.focus({ preventScroll: true });
      }
      if (kok_.parentElement && kok_.parentElement.scrollTop !== undefined && odakla) kok_.parentElement.scrollTop = 0;
    }

    function ileri() {
      const s = gecerliSoru();
      if (!s) return;
      const h = dogrula({ sorular: [s] }, yanitlar).filter(x => x.soruId === s.id);
      if (h.length) { hatalar[s.id] = h[0].mesaj; hatalariGoster(); sars(kartlar[s.id]); return; }
      const liste = gorunenSorular();
      if (adim < liste.length - 1) { adim++; adimGoster(true); }
      else gonder();
    }

    function geri() {
      if (adim > 0) { adim--; adimGoster(true); }
      else if (adim === 0 && secenekler.girisEkrani !== false) { adim = -1; adimGoster(false); }
    }

    function sars(k) { if (!k) return; k.classList.remove('af-sars'); void k.offsetWidth; k.classList.add('af-sars'); }

    function altCubukCiz() {
      if (!altCubuk) return;
      altCubuk.innerHTML = '';
      const gonderilebilir = !!secenekler.onGonder;
      if (adimMi) {
        if (adim < 0) { altCubuk.style.display = 'none'; return; }
        altCubuk.style.display = '';
        const liste = gorunenSorular();
        const son = adim >= liste.length - 1;
        altCubuk.appendChild(el('button', { type: 'button', sinif: 'af-ikincil', 'aria-label': 'Önceki soru', 'data-test': 'geri', onclick: geri }, [ikon('chevron-left')]));
        altCubuk.appendChild(el('span', { sinif: 'af-sayac', metin: (adim + 1) + ' / ' + liste.length }));
        if (son && !gonderilebilir) return;
        altCubuk.appendChild(el('button', { type: 'button', sinif: 'af-birincil', 'data-test': son ? 'gonder' : 'ileri', onclick: ileri }, [
          el('span', { metin: son ? (secenekler.gonderMetni || 'Gönder') : 'İleri' }), ikon(son ? 'send' : 'arrow-right')
        ]));
        altCubuk.appendChild(el('span', { sinif: 'af-enter-ipucu' }, [el('span', { metin: 'veya Enter' }), ikon('corner-down-left')]));
      } else if (gonderilebilir && sorular.some(s => s.tip !== 'bolum')) {
        altCubuk.appendChild(el('button', { type: 'button', sinif: 'af-birincil af-genis', 'data-test': 'gonder', onclick: gonder }, [
          el('span', { metin: secenekler.gonderMetni || 'Anketi gönder' }), ikon('send')
        ]));
      }
    }

    async function gonder() {
      const liste = dogrula(form, yanitlar);
      hatalar = {};
      liste.forEach(h => { hatalar[h.soruId] = h.mesaj; });
      hatalariGoster();
      if (liste.length) {
        if (adimMi) { const i = gorunenSorular().findIndex(s => s.id === liste[0].soruId); if (i !== -1) { adim = i; adimGoster(true); } sars(kartlar[liste[0].soruId]); }
        else if (kartlar[liste[0].soruId] && kartlar[liste[0].soruId].scrollIntoView) kartlar[liste[0].soruId].scrollIntoView({ behavior: 'smooth', block: 'center' });
        return liste;
      }
      if (!secenekler.onGonder) return liste;
      try {
        await secenekler.onGonder(temizYanitlar(form, yanitlar));
        gonderildi = true;
        ciz();
      } catch (e) {
        altCubuk.appendChild(el('div', { sinif: 'af-hata af-gonder-hata', metin: 'Gönderilemedi: ' + ((e && e.message) || e) + '. Bağlantınızı kontrol edip tekrar deneyin.' }));
      }
      return liste;
    }

    function tesekkurCiz() {
      ilerlemeGuncelle();
      kok_.appendChild(el('div', { sinif: 'af-tesekkur' }, [
        el('div', { sinif: 'af-tesekkur-simge' }, [ikon('check')]),
        el('h2', { metin: 'Teşekkür ederiz!' }),
        el('p', { metin: ayarlar.tesekkurMesaji || 'Katkınız için teşekkür ederiz.' }),
        secenekler.tesekkurNotu ? el('p', { sinif: 'af-not', metin: secenekler.tesekkurNotu }) : null,
        secenekler.yenidenDoldur ? el('button', { type: 'button', sinif: 'af-ikincil af-yazili', 'data-test': 'yeniden', onclick: () => {
          Object.keys(yanitlar).forEach(k => delete yanitlar[k]);
          gonderildi = false; hatalar = {}; adim = adimMi ? -1 : 0; ciz();
          if (secenekler.onDegisim) secenekler.onDegisim(yanitlar);
        } }, [ikon('rotate-ccw'), el('span', { metin: 'Yeniden doldur' })]) : null
      ]));
    }

    // Klavye: Enter = ileri; harf = seçenek (soru soru görünümde)
    function klavye(e) {
      if (!adimMi || adim < 0 || gonderildi) return;
      const s = gecerliSoru();
      if (!s) return;
      const yazi = e.target && (e.target.tagName === 'TEXTAREA' || (e.target.tagName === 'INPUT' && /text|date|number/.test(e.target.type)));
      if (e.key === 'Enter' && !e.shiftKey) {
        if (e.target.tagName === 'TEXTAREA' && !(e.ctrlKey || e.metaKey)) return;
        if (e.target.tagName === 'BUTTON' && !e.target.classList.contains('af-birincil')) return;
        e.preventDefault(); ileri(); return;
      }
      if (yazi || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      const harf = e.key.toLocaleUpperCase('tr');
      const hedef = kartlar[s.id].querySelector('[data-harf="' + harf + '"]');
      if (hedef) { e.preventDefault(); hedef.click(); }
    }
    // Aynı kapsayıcıya yeniden çizimde dinleyici birikmesin
    if (kapsayici._afKlavye) kapsayici.removeEventListener('keydown', kapsayici._afKlavye);
    kapsayici._afKlavye = klavye;
    kapsayici.addEventListener('keydown', klavye);

    // ----- Her tip için girdi -----
    function girdiCiz(s) {
      switch (s.tip) {
        case 'kisaMetin': return kisaMetinCiz(s);
        case 'uzunMetin': return uzunMetinCiz(s);
        case 'tarih': return tarihCiz(s);
        case 'tekSecim': return secimCiz(s, false);
        case 'cokluSecim': return secimCiz(s, true);
        case 'acilirListe': return acilirCiz(s);
        case 'evetHayir': return evetHayirCiz(s);
        case 'yildiz': return yildizCiz(s);
        case 'ifade': return ifadeCiz(s);
        case 'olcek': return olcekCiz(s);
        case 'nps': return npsCiz(s);
        case 'matris': return matrisCiz(s);
        case 'siralama': return siralamaCiz(s);
      }
      return el('div');
    }

    function sayacli(girdi, sinir) {
      const sayac = el('span', { sinif: 'af-karakter', metin: (girdi.value || '').length + ' / ' + sinir });
      girdi.addEventListener('input', () => { sayac.textContent = girdi.value.length + ' / ' + sinir; });
      return sayac;
    }

    function kisaMetinCiz(s) {
      const g = el('input', {
        type: 'text', sinif: 'af-cizgi-girdi', maxlength: '300', placeholder: 'Yanıtınızı yazın', 'aria-labelledby': ad + '_b_' + s.id,
        value: yanitlar[s.id] || '', oninput: e => { yanitlar[s.id] = e.target.value; degisti(s); }
      });
      return el('div', { sinif: 'af-kisa' }, [g, sayacli(g, 300)]);
    }

    function uzunMetinCiz(s) {
      const t = el('textarea', {
        sinif: 'af-alan-girdi', rows: '4', maxlength: '3000', placeholder: 'Düşüncelerinizi buraya yazabilirsiniz…', 'aria-labelledby': ad + '_b_' + s.id,
        oninput: e => { yanitlar[s.id] = e.target.value; boyutla(); degisti(s); }
      });
      t.value = yanitlar[s.id] || '';
      function boyutla() { t.style.height = 'auto'; t.style.height = Math.min(320, Math.max(110, t.scrollHeight + 2)) + 'px'; }
      requestAnimationFrame(boyutla);
      return el('div', { sinif: 'af-uzun' }, [t, el('div', { sinif: 'af-uzun-alt' }, [
        adimMi ? el('span', { sinif: 'af-ipucu-kucuk', metin: 'Ctrl + Enter ile devam' }) : el('span'),
        sayacli(t, 3000)
      ])]);
    }

    function tarihCiz(s) {
      const g = el('input', {
        type: 'date', sinif: 'af-tarih-girdi', value: yanitlar[s.id] || '', 'aria-labelledby': ad + '_b_' + s.id,
        onchange: e => { yanitlar[s.id] = e.target.value; degisti(s); }
      });
      const bugun = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
      return el('div', { sinif: 'af-tarih' }, [
        el('label', { sinif: 'af-tarih-kutu' }, [ikon('calendar-days'), g]),
        el('button', { type: 'button', sinif: 'af-hap', onclick: () => { g.value = bugun(); yanitlar[s.id] = g.value; degisti(s); } }, ['Bugün'])
      ]);
    }

    function digerGirdisi(s) {
      return el('input', {
        type: 'text', sinif: 'af-cizgi-girdi af-diger-metin', placeholder: 'Lütfen belirtin', maxlength: '200',
        value: yanitlar[s.id + '__diger'] || '', oninput: e => { yanitlar[s.id + '__diger'] = e.target.value; degisti(s); }
      });
    }

    function secimCiz(s, coklu) {
      const kutu = el('div', { sinif: 'af-secenekler' + (coklu ? ' af-coklu' : ' af-tekli'), role: coklu ? 'group' : 'radiogroup', 'aria-labelledby': ad + '_b_' + s.id });
      const liste = (s.secenekler || []).filter(m => m !== '').map(m => ({ deger: m, etiket: m }));
      if (s.digerSecenegi) liste.push({ deger: DIGER, etiket: 'Diğer' });
      const diger = digerGirdisi(s);
      const sayacEl = coklu ? el('span', { sinif: 'af-secim-sayac' }) : null;
      function sec(deger) {
        const y = yanitlar[s.id];
        return coklu ? Array.isArray(y) && y.indexOf(deger) !== -1 : y === deger;
      }
      function guncelle() {
        satirlar.forEach(r => { const on = sec(r.dataset.deger); r.classList.toggle('af-secili', on); r.setAttribute('aria-checked', String(on)); });
        diger.style.display = sec(DIGER) ? '' : 'none';
        if (sayacEl) {
          const n = Array.isArray(yanitlar[s.id]) ? yanitlar[s.id].length : 0;
          sayacEl.textContent = n ? n + ' seçildi' + (s.enFazlaSecim > 0 ? ' (en fazla ' + s.enFazlaSecim + ')' : '') : (s.enFazlaSecim > 0 ? 'En fazla ' + s.enFazlaSecim + ' seçenek' : 'Birden fazla seçebilirsiniz');
        }
      }
      const satirlar = liste.map((sec_, i) => {
        const harf = HARFLER[i] || '';
        const r = el('button', {
          type: 'button', sinif: 'af-secenek', role: coklu ? 'checkbox' : 'radio', 'data-deger': sec_.deger, 'data-harf': harf,
          onclick: () => {
            if (coklu) {
              let dizi = Array.isArray(yanitlar[s.id]) ? yanitlar[s.id].slice() : [];
              if (dizi.indexOf(sec_.deger) === -1) {
                if (s.enFazlaSecim > 0 && dizi.length >= s.enFazlaSecim) {
                  hatalar[s.id] = 'En fazla ' + s.enFazlaSecim + ' seçenek işaretleyebilirsiniz.'; hatalariGoster(); sars(kartlar[s.id]); return;
                }
                dizi.push(sec_.deger);
              } else dizi = dizi.filter(d => d !== sec_.deger);
              const sira = liste.map(l => l.deger);
              dizi.sort((a, b) => sira.indexOf(a) - sira.indexOf(b));
              yanitlar[s.id] = dizi;
              if (hatalar[s.id]) { delete hatalar[s.id]; hatalariGoster(); }
              guncelle(); degisti(s, false);
              if (sec_.deger === DIGER && sec(DIGER)) diger.focus();
            } else {
              yanitlar[s.id] = sec_.deger;
              guncelle();
              if (sec_.deger === DIGER) { degisti(s, false); diger.focus(); }
              else degisti(s, true);
            }
          }
        }, [
          el('span', { sinif: 'af-harf', metin: harf }),
          el('span', { sinif: 'af-secenek-metin', metin: sec_.etiket }),
          el('span', { sinif: 'af-isaret' }, [ikon('check')])
        ]);
        return r;
      });
      satirlar.forEach(r => kutu.appendChild(r));
      if (s.digerSecenegi) kutu.appendChild(diger);
      if (sayacEl) kutu.appendChild(sayacEl);
      guncelle();
      return kutu;
    }

    function acilirCiz(s) {
      const sec = el('select', { sinif: 'af-acilir-sec', 'aria-labelledby': ad + '_b_' + s.id });
      sec.appendChild(el('option', { value: '', metin: 'Listeden seçin' }));
      (s.secenekler || []).filter(Boolean).forEach(m => sec.appendChild(el('option', { value: m, metin: m })));
      if (s.digerSecenegi) sec.appendChild(el('option', { value: DIGER, metin: 'Diğer' }));
      sec.value = yanitlar[s.id] || '';
      const diger = digerGirdisi(s);
      const kutu = el('div', { sinif: 'af-acilir' }, [el('div', { sinif: 'af-acilir-kutu' + (sec.value ? ' af-dolu' : '') }, [ikon('list'), sec, ikon('chevron-down', 'af-acilir-ok')])]);
      diger.style.display = sec.value === DIGER ? '' : 'none';
      sec.addEventListener('change', () => {
        yanitlar[s.id] = sec.value;
        if (!sec.value) delete yanitlar[s.id];
        kutu.firstChild.classList.toggle('af-dolu', !!sec.value);
        diger.style.display = sec.value === DIGER ? '' : 'none';
        degisti(s, sec.value && sec.value !== DIGER);
        if (sec.value === DIGER) diger.focus();
      });
      if (s.digerSecenegi) kutu.appendChild(diger);
      return kutu;
    }

    /** Tek değer seçilen düğme grupları (yıldız hariç) için ortak işleyiş */
    function degerDugmeleri(s, kutu, dugmeler) {
      function isaretle() {
        dugmeler.forEach(d => { const on = String(yanitlar[s.id]) === d.dataset.deger; d.classList.toggle('af-secili', on); d.setAttribute('aria-checked', String(on)); });
        kutu.classList.toggle('af-yanitli', yanitlar[s.id] !== undefined);
      }
      dugmeler.forEach(d => d.addEventListener('click', () => {
        const deger = d.dataset.tur === 'sayi' ? Number(d.dataset.deger) : d.dataset.deger;
        const kaldir = yanitlar[s.id] === deger && !s.zorunlu;
        if (kaldir) delete yanitlar[s.id]; else yanitlar[s.id] = deger;
        isaretle(); degisti(s, !kaldir);
      }));
      isaretle();
      return isaretle;
    }

    function evetHayirCiz(s) {
      const evet = el('button', { type: 'button', sinif: 'af-eh af-eh-evet', role: 'radio', 'data-deger': 'evet', 'data-harf': 'E' }, [
        el('span', { sinif: 'af-eh-ikon' }, [ikon('thumbs-up')]), el('span', { metin: 'Evet' }), el('kbd', { metin: 'E' })]);
      const hayir = el('button', { type: 'button', sinif: 'af-eh af-eh-hayir', role: 'radio', 'data-deger': 'hayir', 'data-harf': 'H' }, [
        el('span', { sinif: 'af-eh-ikon' }, [ikon('thumbs-down')]), el('span', { metin: 'Hayır' }), el('kbd', { metin: 'H' })]);
      const kutu = el('div', { sinif: 'af-evet-hayir', role: 'radiogroup', 'aria-labelledby': ad + '_b_' + s.id }, [evet, hayir]);
      degerDugmeleri(s, kutu, [evet, hayir]);
      return kutu;
    }

    function yildizCiz(s) {
      const n = Math.min(10, Math.max(3, parseInt(s.yildizSayisi, 10) || 5));
      const etiket = el('span', { sinif: 'af-yildiz-etiket' });
      const yildizlar = [];
      const kutu = el('div', { sinif: 'af-yildizlar', role: 'radiogroup', 'aria-labelledby': ad + '_b_' + s.id });
      function etiketMetni(i) { return n === 5 ? (YILDIZ_ETIKETLERI[i] || '') : (i ? i + ' / ' + n : ''); }
      function boya(deger, gecici) {
        yildizlar.forEach((y, i) => { y.classList.toggle('af-dolu', i < deger); y.setAttribute('aria-checked', String(i + 1 === yanitlar[s.id])); });
        etiket.textContent = deger ? etiketMetni(deger) : (gecici ? '' : 'Puan vermek için yıldıza dokunun');
        etiket.classList.toggle('af-soluk-etiket', !deger);
      }
      for (let i = 1; i <= n; i++) {
        const y = el('button', {
          type: 'button', sinif: 'af-yildiz', role: 'radio', 'aria-label': i + ' yıldız' + (n === 5 ? ', ' + YILDIZ_ETIKETLERI[i] : ''), 'data-deger': String(i), 'data-harf': String(i),
          onclick: () => { yanitlar[s.id] = i; boya(i); degisti(s, true); },
          onmouseenter: () => boya(i, true),
          onmouseleave: () => boya(yanitlar[s.id] || 0)
        }, [ikon('star')]);
        yildizlar.push(y);
        kutu.appendChild(y);
      }
      boya(yanitlar[s.id] || 0);
      return el('div', { sinif: 'af-yildiz-kutu' }, [kutu, etiket]);
    }

    function ifadeCiz(s) {
      const dugmeler = IFADELER.map(f => el('button', {
        type: 'button', sinif: 'af-ifade af-ifade-' + f.deger, role: 'radio', 'data-deger': String(f.deger), 'data-tur': 'sayi', 'data-harf': String(f.deger), 'aria-label': f.etiket
      }, [el('span', { sinif: 'af-ifade-yuz' }, [ikon(f.ikon)]), el('span', { sinif: 'af-ifade-etiket', metin: f.etiket })]));
      const kutu = el('div', { sinif: 'af-ifadeler', role: 'radiogroup', 'aria-labelledby': ad + '_b_' + s.id }, dugmeler);
      degerDugmeleri(s, kutu, dugmeler);
      return kutu;
    }

    function olcekAraligi(s) {
      const o = s.olcek || { min: 1, max: 10 };
      const min = parseInt(o.min, 10) || 0;
      const max = Math.max(min + 1, parseInt(o.max, 10) || 10);
      return { o, min, max };
    }

    function olcekCiz(s) {
      const { o, min, max } = olcekAraligi(s);
      const dugmeler = [];
      for (let i = min; i <= max; i++) {
        dugmeler.push(el('button', { type: 'button', sinif: 'af-olcek-adim', role: 'radio', 'data-deger': String(i), 'data-tur': 'sayi', 'aria-label': String(i), metin: String(i) }));
      }
      const serit = el('div', { sinif: 'af-olcek-serit', role: 'radiogroup', 'aria-labelledby': ad + '_b_' + s.id }, dugmeler);
      const kutu = el('div', { sinif: 'af-olcek' }, [serit]);
      if (o.solEtiket || o.sagEtiket) kutu.appendChild(el('div', { sinif: 'af-uc-etiketler' }, [el('span', { metin: o.solEtiket || '' }), el('span', { metin: o.sagEtiket || '' })]));
      const isaretle = degerDugmeleri(s, kutu, dugmeler);
      // Seçilene kadar olan adımlar dolu görünür (ölçek hissi)
      function doldur() { const v = yanitlar[s.id]; dugmeler.forEach(d => d.classList.toggle('af-dolu', v !== undefined && Number(d.dataset.deger) <= v)); }
      dugmeler.forEach(d => d.addEventListener('click', doldur));
      doldur(); isaretle();
      return kutu;
    }

    function npsCiz(s) {
      const { o } = olcekAraligi(s);
      const dugmeler = [];
      for (let i = 0; i <= 10; i++) {
        const bolge = i <= 6 ? 'elestiren' : i <= 8 ? 'pasif' : 'destekci';
        dugmeler.push(el('button', { type: 'button', sinif: 'af-dugme af-nps-' + bolge, role: 'radio', 'data-deger': String(i), 'data-tur': 'sayi', 'aria-label': String(i), metin: String(i) }));
      }
      const kutu = el('div', { sinif: 'af-nps' }, [
        el('div', { sinif: 'af-nps-dugmeler', role: 'radiogroup', 'aria-labelledby': ad + '_b_' + s.id }, dugmeler),
        el('div', { sinif: 'af-uc-etiketler' }, [el('span', { metin: o.solEtiket || 'Hiç önermem' }), el('span', { metin: o.sagEtiket || 'Kesinlikle öneririm' })])
      ]);
      degerDugmeleri(s, kutu, dugmeler);
      return kutu;
    }

    function matrisCiz(s) {
      const sutunlar = (s.sutunlar || []).filter(Boolean);
      const satirlar = (s.satirlar || []).filter(Boolean);
      const kutu = el('div', { sinif: 'af-matris', style: '--af-sutun:' + sutunlar.length });
      const ust = el('div', { sinif: 'af-matris-ust', 'aria-hidden': 'true' }, [el('span')].concat(sutunlar.map(c => el('span', { metin: c }))));
      kutu.appendChild(ust);
      const tamam = el('span', { sinif: 'af-matris-durum' });
      function durumYaz() {
        const y = yanitlar[s.id] || {};
        const n = satirlar.filter((_, i) => y[i] !== undefined).length;
        tamam.textContent = n + ' / ' + satirlar.length + ' satır yanıtlandı';
        tamam.classList.toggle('af-tamam', n === satirlar.length);
      }
      satirlar.forEach((satir, i) => {
        const y = yanitlar[s.id] && typeof yanitlar[s.id] === 'object' ? yanitlar[s.id] : {};
        const dugmeler = sutunlar.map((c, j) => el('button', {
          type: 'button', sinif: 'af-matris-hucre' + (y[i] === c ? ' af-secili' : ''), role: 'radio', 'aria-checked': String(y[i] === c), 'aria-label': satir + ': ' + c, 'data-sutun': String(j),
          onclick: e => {
            const yeni = Object.assign({}, yanitlar[s.id] || {});
            yeni[i] = c;
            yanitlar[s.id] = yeni;
            [...e.currentTarget.parentElement.children].forEach(b => { const on = b === e.currentTarget; b.classList.toggle('af-secili', on); b.setAttribute('aria-checked', String(on)); });
            satirEl.classList.add('af-satir-tamam');
            durumYaz(); degisti(s, false);
          }
        }, [el('span', { sinif: 'af-nokta' }), el('span', { sinif: 'af-hucre-metin', metin: c })]));
        const satirEl = el('div', { sinif: 'af-matris-satir' + (y[i] !== undefined ? ' af-satir-tamam' : ''), role: 'radiogroup', 'aria-label': satir }, [
          el('div', { sinif: 'af-matris-konu' }, [el('span', { sinif: 'af-satir-isaret' }, [ikon('check')]), el('span', { metin: satir })]),
          el('div', { sinif: 'af-matris-secimler' }, dugmeler)
        ]);
        kutu.appendChild(satirEl);
      });
      durumYaz();
      kutu.appendChild(tamam);
      return kutu;
    }

    function siralamaCiz(s) {
      const temel = (s.secenekler || []).filter(Boolean);
      let sira = Array.isArray(yanitlar[s.id]) ? yanitlar[s.id].filter(m => temel.indexOf(m) !== -1) : [];
      temel.forEach(m => { if (sira.indexOf(m) === -1) sira.push(m); });
      const liste = el('ol', { sinif: 'af-siralama', 'aria-labelledby': ad + '_b_' + s.id });
      let surukle = null;
      function kaydet() { yanitlar[s.id] = sira.slice(); degisti(s, false); }
      function yeniden(odakIndeks) {
        liste.innerHTML = '';
        sira.forEach((m, i) => {
          const li = el('li', {
            draggable: 'true',
            ondragstart: e => { surukle = i; li.classList.add('af-suruklenen'); try { e.dataTransfer.setData('text/plain', m); e.dataTransfer.effectAllowed = 'move'; } catch (x) { /* yok */ } },
            ondragend: () => { li.classList.remove('af-suruklenen'); surukle = null; },
            ondragover: e => { if (surukle !== null) e.preventDefault(); },
            ondrop: e => { e.preventDefault(); if (surukle === null || surukle === i) return; const [t] = sira.splice(surukle, 1); sira.splice(i, 0, t); surukle = null; yeniden(); kaydet(); }
          }, [
            el('span', { sinif: 'af-tutamac', title: 'Sürükleyin' }, [ikon('grip-vertical')]),
            el('span', { sinif: 'af-sira-no', metin: String(i + 1) }),
            el('span', { sinif: 'af-sira-metin', metin: m }),
            el('button', { type: 'button', sinif: 'af-sira-ok', 'aria-label': m + ' yukarı', disabled: i === 0, onclick: () => tasi(i, -1) }, [ikon('arrow-up')]),
            el('button', { type: 'button', sinif: 'af-sira-ok', 'aria-label': m + ' aşağı', disabled: i === sira.length - 1, onclick: () => tasi(i, 1) }, [ikon('arrow-down')])
          ]);
          liste.appendChild(li);
        });
        if (odakIndeks !== undefined) { const b = liste.children[odakIndeks] && liste.children[odakIndeks].querySelectorAll('.af-sira-ok'); if (b && b.length) (b[0].disabled ? b[1] : b[0]).focus(); }
      }
      function tasi(i, yon) {
        const j = i + yon;
        if (j < 0 || j >= sira.length) return;
        const t = sira[i]; sira[i] = sira[j]; sira[j] = t;
        yeniden(j); kaydet();
      }
      yeniden();
      return el('div', { sinif: 'af-siralama-kutu' }, [
        el('div', { sinif: 'af-ipucu' }, [ikon('grip-vertical'), el('span', { metin: 'En önemliden en aza doğru sıralayın: sürükleyin ya da okları kullanın.' })]),
        liste
      ]);
    }

    ciz();

    return {
      yanitlar,
      dogrula() {
        const liste = dogrula(form, yanitlar);
        hatalar = {};
        liste.forEach(h => { hatalar[h.soruId] = h.mesaj; });
        hatalariGoster();
        if (liste.length) {
          if (adimMi) { const i = gorunenSorular().findIndex(s => s.id === liste[0].soruId); if (i !== -1) { adim = i; adimGoster(true); } }
          else if (kartlar[liste[0].soruId] && kartlar[liste[0].soruId].scrollIntoView) kartlar[liste[0].soruId].scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return liste;
      },
      gonder,
      temizYanitlar() { return temizYanitlar(form, yanitlar); },
      yenile: ciz,
      git(soruId) {
        if (!adimMi) { if (kartlar[soruId] && kartlar[soruId].scrollIntoView) kartlar[soruId].scrollIntoView({ block: 'nearest' }); return; }
        const i = gorunenSorular().findIndex(s => s.id === soruId);
        if (i !== -1) { adim = i; adimGoster(false); }
      }
    };
  }

  kok.AnketSoruTipleri = {
    DIGER,
    TIPLER,
    GRUP_SIRASI,
    MEMNUNIYET_SUTUNLARI,
    IFADELER,
    BOYUTLAR,
    GRUPLAR,
    grupKodu,
    ikon,
    yeniId,
    varsayilanSoru,
    tipDegistir,
    kosulDegerleri,
    gorunurMu,
    dogrula,
    temizYanitlar,
    soruHaritasi,
    el,
    formuCiz
  };
})(typeof window !== 'undefined' ? window : globalThis);

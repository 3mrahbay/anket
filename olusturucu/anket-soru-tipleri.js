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
    donem:    { ad: 'Dönem', simge: '🍂' },
    sinif:    { ad: 'Sınıf süreçleri', simge: '🏫' },
    ogretmen: { ad: 'Öğretmen (dolaylı)', simge: '🧑‍🏫' },
    iletisim: { ad: 'İletişim', simge: '💬' },
    hizmet:   { ad: 'Ortam ve hizmetler', simge: '🍎' }
  };

  const IFADELER = [
    { deger: 1, simge: '😞', etiket: 'Çok kötü' },
    { deger: 2, simge: '🙁', etiket: 'Kötü' },
    { deger: 3, simge: '😐', etiket: 'Orta' },
    { deger: 4, simge: '🙂', etiket: 'İyi' },
    { deger: 5, simge: '😄', etiket: 'Çok iyi' }
  ];

  // ---------- Soru tipi tanımları ----------
  // grup: oluşturucudaki palet başlığı
  // secenekli: seçenek listesi düzenlenir
  // kosulKaynagi: başka bir sorunun koşulu olarak seçilebilir
  const TIPLER = {
    kisaMetin:  { ad: 'Kısa yanıt',        simge: '✏️', grup: 'Metin',    aciklama: 'Tek satırlık yazı (ad, kısa görüş)' },
    uzunMetin:  { ad: 'Uzun yanıt',        simge: '📝', grup: 'Metin',    aciklama: 'Görüş, öneri, açıklama' },
    tekSecim:   { ad: 'Tek seçim',         simge: '🔘', grup: 'Seçim',    aciklama: 'Seçeneklerden yalnız biri', secenekli: true, kosulKaynagi: true },
    cokluSecim: { ad: 'Çoklu seçim',       simge: '☑️', grup: 'Seçim',    aciklama: 'Birden fazla seçenek', secenekli: true, kosulKaynagi: true },
    acilirListe:{ ad: 'Açılır liste',      simge: '🔽', grup: 'Seçim',    aciklama: 'Uzun seçenek listeleri için', secenekli: true, kosulKaynagi: true },
    evetHayir:  { ad: 'Evet / Hayır',      simge: '👍', grup: 'Seçim',    aciklama: 'İki seçenekli hızlı soru', kosulKaynagi: true },
    siralama:   { ad: 'Sıralama',          simge: '🔢', grup: 'Seçim',    aciklama: 'Seçenekleri önem sırasına dizme', secenekli: true },
    yildiz:     { ad: 'Yıldız puanı',      simge: '⭐', grup: 'Puanlama', aciklama: '1–5 yıldız' },
    ifade:      { ad: 'Yüz ifadeleri',     simge: '😊', grup: 'Puanlama', aciklama: '5 yüz ifadesiyle hızlı değerlendirme' },
    olcek:      { ad: 'Doğrusal ölçek',    simge: '📏', grup: 'Puanlama', aciklama: 'Örn. 1–10 arası, iki uç etiketli' },
    nps:        { ad: 'Tavsiye puanı (NPS)', simge: '📣', grup: 'Puanlama', aciklama: '0–10, okulu önerme olasılığı' },
    matris:     { ad: 'Tablo (matris)',    simge: '▦',  grup: 'Puanlama', aciklama: 'Birden çok konuyu aynı ölçekle puanlama' },
    tarih:      { ad: 'Tarih',             simge: '📅', grup: 'Diğer',    aciklama: 'Gün seçimi' },
    bolum:      { ad: 'Bölüm başlığı',     simge: '📌', grup: 'Diğer',    aciklama: 'Soruları gruplamak için başlık ve not', soruDegil: true }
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
  /**
   * formuCiz(kapsayici, form, secenekler)
   *  secenekler.yanitlar   : başlangıç yanıtları (nesne; yerinde güncellenir)
   *  secenekler.onDegisim  : (yanitlar) => void
   *  secenekler.onizleme   : true ise üstte "Önizleme" şeridi gösterilir
   *  secenekler.vurgula    : vurgulanacak soru id'si (oluşturucuda seçili soru)
   * Döner: { yanitlar, dogrula(), temizYanitlar(), yenile() }
   */
  function formuCiz(kapsayici, form, secenekler) {
    secenekler = secenekler || {};
    const yanitlar = secenekler.yanitlar || {};
    const ad = 'af_' + Math.random().toString(36).slice(2, 7); // radio name çakışmasın
    let hatalar = {};

    function degisti() {
      gorunurlukGuncelle();
      if (secenekler.onDegisim) secenekler.onDegisim(yanitlar);
    }

    const kartlar = {};

    function ciz() {
      kapsayici.innerHTML = '';
      const kok = el('div', { sinif: 'af-form' });
      if (secenekler.onizleme) {
        kok.appendChild(el('div', { sinif: 'af-onizleme-serit', metin: 'Önizleme — yanıtlar kaydedilmez' }));
      }
      const baslik = el('div', { sinif: 'af-kart af-baslik-kart' }, [
        el('h2', { sinif: 'af-form-baslik', metin: form.baslik || 'Başlıksız anket' }),
        form.aciklama ? el('p', { sinif: 'af-form-aciklama', metin: form.aciklama }) : null,
        (form.ayarlar && form.ayarlar.anonim !== false)
          ? el('div', { sinif: 'af-rozet', metin: '🔒 Yanıtlarınız anonimdir; kimliğinizle eşleştirilmez.' })
          : null
      ]);
      kok.appendChild(baslik);

      (form.sorular || []).forEach(s => {
        const tip = TIPLER[s.tip];
        if (!tip) return;
        if (s.tip === 'bolum') {
          const k = el('div', { sinif: 'af-bolum', 'data-soru': s.id }, [
            el('h3', { metin: s.baslik || 'Bölüm' }),
            s.aciklama ? el('p', { metin: s.aciklama }) : null
          ]);
          kartlar[s.id] = k;
          kok.appendChild(k);
          return;
        }
        const k = el('div', { sinif: 'af-kart af-soru' + (secenekler.vurgula === s.id ? ' af-vurgu' : ''), 'data-soru': s.id });
        const etiket = el('div', { sinif: 'af-soru-baslik' }, [
          el('span', { sinif: 'af-no' }),
          el('span', { metin: s.baslik || '(Soru metni yazılmadı)' }),
          s.zorunlu ? el('span', { sinif: 'af-zorunlu', title: 'Zorunlu', metin: '*' }) : null
        ]);
        k.appendChild(etiket);
        if (s.aciklama) k.appendChild(el('p', { sinif: 'af-soru-aciklama', metin: s.aciklama }));
        k.appendChild(girdiCiz(s));
        k.appendChild(el('div', { sinif: 'af-hata' }));
        kartlar[s.id] = k;
        kok.appendChild(k);
      });

      if (!(form.sorular || []).some(s => s.tip !== 'bolum')) {
        kok.appendChild(el('div', { sinif: 'af-kart af-bos', metin: 'Henüz soru eklenmedi.' }));
      }
      kapsayici.appendChild(kok);
      gorunurlukGuncelle();
      hatalariGoster();
    }

    function gorunurlukGuncelle() {
      const harita = soruHaritasi(form);
      let no = 0;
      (form.sorular || []).forEach(s => {
        const k = kartlar[s.id];
        if (!k) return;
        const gorunur = gorunurMu(s, yanitlar, harita);
        k.classList.toggle('af-gizli', !gorunur);
        if (secenekler.onizleme && s.kosul && s.kosul.soruId) k.classList.add('af-kosullu');
        // numara yalnızca görünen sorulara verilir (gizli koşullu soru numara atlatmasın)
        const n = k.querySelector('.af-no');
        if (n && gorunur) n.textContent = (++no) + '.';
      });
    }

    function hatalariGoster() {
      Object.keys(kartlar).forEach(id => {
        const k = kartlar[id];
        const h = k.querySelector('.af-hata');
        if (!h) return;
        h.textContent = hatalar[id] || '';
        k.classList.toggle('af-hatali', !!hatalar[id]);
      });
    }

    // ----- Her tip için girdi -----
    function girdiCiz(s) {
      switch (s.tip) {
        case 'kisaMetin':
          return el('input', {
            type: 'text', sinif: 'af-metin', maxlength: '300', placeholder: 'Yanıtınız',
            value: yanitlar[s.id] || '',
            oninput: e => { yanitlar[s.id] = e.target.value; degisti(); }
          });
        case 'uzunMetin': {
          const t = el('textarea', {
            sinif: 'af-metin', rows: '4', maxlength: '3000', placeholder: 'Yanıtınız',
            oninput: e => { yanitlar[s.id] = e.target.value; degisti(); }
          });
          t.value = yanitlar[s.id] || '';
          return t;
        }
        case 'tarih':
          return el('input', {
            type: 'date', sinif: 'af-metin af-tarih', value: yanitlar[s.id] || '',
            onchange: e => { yanitlar[s.id] = e.target.value; degisti(); }
          });
        case 'tekSecim':
        case 'cokluSecim':
          return secimCiz(s, s.tip === 'cokluSecim');
        case 'acilirListe':
          return acilirCiz(s);
        case 'evetHayir':
          return dugmeGrubu(s, [{ deger: 'evet', etiket: 'Evet' }, { deger: 'hayir', etiket: 'Hayır' }], 'af-evet-hayir');
        case 'yildiz':
          return yildizCiz(s);
        case 'ifade':
          return ifadeCiz(s);
        case 'olcek':
        case 'nps':
          return olcekCiz(s);
        case 'matris':
          return matrisCiz(s);
        case 'siralama':
          return siralamaCiz(s);
      }
      return el('div');
    }

    function secimCiz(s, coklu) {
      const kutu = el('div', { sinif: 'af-secenekler' });
      const liste = (s.secenekler || []).filter(m => m !== '').map(m => ({ deger: m, etiket: m }));
      if (s.digerSecenegi) liste.push({ deger: DIGER, etiket: 'Diğer' });
      const digerGirdi = el('input', {
        type: 'text', sinif: 'af-metin af-diger-metin', placeholder: 'Lütfen belirtin', maxlength: '200',
        value: yanitlar[s.id + '__diger'] || '',
        oninput: e => { yanitlar[s.id + '__diger'] = e.target.value; degisti(); }
      });
      function digerGoster() {
        const y = yanitlar[s.id];
        const secili = coklu ? Array.isArray(y) && y.indexOf(DIGER) !== -1 : y === DIGER;
        digerGirdi.style.display = secili ? '' : 'none';
      }
      liste.forEach(sec => {
        const y = yanitlar[s.id];
        const isaretli = coklu ? Array.isArray(y) && y.indexOf(sec.deger) !== -1 : y === sec.deger;
        const girdi = el('input', {
          type: coklu ? 'checkbox' : 'radio', name: ad + '_' + s.id, checked: isaretli,
          onchange: e => {
            if (coklu) {
              let dizi = Array.isArray(yanitlar[s.id]) ? yanitlar[s.id].slice() : [];
              if (e.target.checked) {
                if (s.enFazlaSecim > 0 && dizi.length >= s.enFazlaSecim) {
                  e.target.checked = false;
                  hatalar[s.id] = 'En fazla ' + s.enFazlaSecim + ' seçenek işaretleyebilirsiniz.';
                  hatalariGoster();
                  return;
                }
                dizi.push(sec.deger);
              } else {
                dizi = dizi.filter(d => d !== sec.deger);
              }
              // seçenek sırasını koru
              const sira = liste.map(l => l.deger);
              dizi.sort((a, b) => sira.indexOf(a) - sira.indexOf(b));
              yanitlar[s.id] = dizi;
            } else {
              yanitlar[s.id] = sec.deger;
            }
            if (hatalar[s.id]) { delete hatalar[s.id]; hatalariGoster(); }
            digerGoster();
            degisti();
          }
        });
        kutu.appendChild(el('label', { sinif: 'af-secenek' }, [girdi, el('span', { metin: sec.etiket })]));
      });
      if (s.digerSecenegi) kutu.appendChild(digerGirdi);
      if (coklu && s.enFazlaSecim > 0) {
        kutu.appendChild(el('div', { sinif: 'af-ipucu', metin: 'En fazla ' + s.enFazlaSecim + ' seçenek işaretleyin.' }));
      }
      digerGoster();
      return kutu;
    }

    function acilirCiz(s) {
      const kutu = el('div');
      const sec = el('select', { sinif: 'af-metin af-acilir' });
      sec.appendChild(el('option', { value: '', metin: 'Seçiniz' }));
      (s.secenekler || []).filter(Boolean).forEach(m => sec.appendChild(el('option', { value: m, metin: m })));
      if (s.digerSecenegi) sec.appendChild(el('option', { value: DIGER, metin: 'Diğer' }));
      sec.value = yanitlar[s.id] || '';
      const diger = el('input', {
        type: 'text', sinif: 'af-metin af-diger-metin', placeholder: 'Lütfen belirtin', maxlength: '200',
        value: yanitlar[s.id + '__diger'] || '',
        oninput: e => { yanitlar[s.id + '__diger'] = e.target.value; degisti(); }
      });
      diger.style.display = sec.value === DIGER ? '' : 'none';
      sec.addEventListener('change', () => {
        yanitlar[s.id] = sec.value;
        diger.style.display = sec.value === DIGER ? '' : 'none';
        degisti();
      });
      kutu.appendChild(sec);
      if (s.digerSecenegi) kutu.appendChild(diger);
      return kutu;
    }

    function dugmeGrubu(s, secimler, ekSinif) {
      const kutu = el('div', { sinif: 'af-dugmeler ' + (ekSinif || '') });
      const dugmeler = [];
      function isaretle() {
        dugmeler.forEach(d => d.classList.toggle('af-secili', String(yanitlar[s.id]) === String(d.dataset.deger)));
      }
      secimler.forEach(sec => {
        const d = el('button', {
          type: 'button', sinif: 'af-dugme', 'data-deger': String(sec.deger), title: sec.ipucu || null,
          onclick: () => {
            yanitlar[s.id] = (yanitlar[s.id] === sec.deger && !s.zorunlu) ? undefined : sec.deger;
            if (yanitlar[s.id] === undefined) delete yanitlar[s.id];
            isaretle(); degisti();
          }
        }, sec.cocuk || [sec.etiket]);
        dugmeler.push(d);
        kutu.appendChild(d);
      });
      isaretle();
      return kutu;
    }

    function yildizCiz(s) {
      const n = Math.min(10, Math.max(3, parseInt(s.yildizSayisi, 10) || 5));
      const kutu = el('div', { sinif: 'af-yildizlar' });
      const yildizlar = [];
      function boya(deger) {
        yildizlar.forEach((y, i) => y.classList.toggle('af-dolu', i < deger));
      }
      for (let i = 1; i <= n; i++) {
        const y = el('button', {
          type: 'button', sinif: 'af-yildiz', 'aria-label': i + ' yıldız', metin: '★',
          onclick: () => { yanitlar[s.id] = i; boya(i); degisti(); },
          onmouseenter: () => boya(i),
          onmouseleave: () => boya(yanitlar[s.id] || 0)
        });
        yildizlar.push(y);
        kutu.appendChild(y);
      }
      boya(yanitlar[s.id] || 0);
      return kutu;
    }

    function ifadeCiz(s) {
      return dugmeGrubu(s, IFADELER.map(f => ({
        deger: f.deger, ipucu: f.etiket,
        cocuk: [el('span', { sinif: 'af-ifade-simge', metin: f.simge }), el('span', { sinif: 'af-ifade-etiket', metin: f.etiket })]
      })), 'af-ifadeler');
    }

    function olcekCiz(s) {
      const o = s.olcek || { min: 1, max: 10 };
      const min = parseInt(o.min, 10) || 0;
      const max = Math.max(min + 1, parseInt(o.max, 10) || 10);
      const secimler = [];
      for (let i = min; i <= max; i++) secimler.push({ deger: i, etiket: String(i) });
      const kutu = el('div', { sinif: 'af-olcek-kutu' });
      const grup = dugmeGrubu(s, secimler, 'af-olcek' + (s.tip === 'nps' ? ' af-nps' : ''));
      kutu.appendChild(grup);
      if (o.solEtiket || o.sagEtiket) {
        kutu.appendChild(el('div', { sinif: 'af-olcek-etiketler' }, [
          el('span', { metin: o.solEtiket || '' }), el('span', { metin: o.sagEtiket || '' })
        ]));
      }
      return kutu;
    }

    function matrisCiz(s) {
      const sutunlar = (s.sutunlar || []).filter(Boolean);
      const satirlar = (s.satirlar || []).filter(Boolean);
      const y = yanitlar[s.id] && typeof yanitlar[s.id] === 'object' ? yanitlar[s.id] : {};
      const tablo = el('table', { sinif: 'af-matris' });
      const bas = el('tr', null, [el('th')]);
      sutunlar.forEach(c => bas.appendChild(el('th', { metin: c })));
      tablo.appendChild(el('thead', null, [bas]));
      const govde = el('tbody');
      satirlar.forEach((satir, i) => {
        const tr = el('tr', null, [el('th', { scope: 'row', metin: satir })]);
        sutunlar.forEach(c => {
          tr.appendChild(el('td', { 'data-sutun': c }, [el('label', null, [el('input', {
            type: 'radio', name: ad + '_' + s.id + '_' + i, checked: y[i] === c, 'aria-label': satir + ': ' + c,
            onchange: () => {
              const yeni = Object.assign({}, yanitlar[s.id] || {});
              yeni[i] = c;
              yanitlar[s.id] = yeni;
              degisti();
            }
          }), el('span', { sinif: 'af-matris-sutun-etiket', metin: c })])]));
        });
        govde.appendChild(tr);
      });
      tablo.appendChild(govde);
      return el('div', { sinif: 'af-matris-kutu' }, [tablo]);
    }

    function siralamaCiz(s) {
      const temel = (s.secenekler || []).filter(Boolean);
      let sira = Array.isArray(yanitlar[s.id]) ? yanitlar[s.id].filter(m => temel.indexOf(m) !== -1) : [];
      temel.forEach(m => { if (sira.indexOf(m) === -1) sira.push(m); });
      const kutu = el('ol', { sinif: 'af-siralama' });
      function yeniden() {
        kutu.innerHTML = '';
        sira.forEach((m, i) => {
          kutu.appendChild(el('li', null, [
            el('span', { sinif: 'af-sira-no', metin: String(i + 1) }),
            el('span', { sinif: 'af-sira-metin', metin: m }),
            el('button', { type: 'button', sinif: 'af-sira-ok', 'aria-label': 'Yukarı taşı', metin: '↑', disabled: i === 0,
              onclick: () => { tasi(i, -1); } }),
            el('button', { type: 'button', sinif: 'af-sira-ok', 'aria-label': 'Aşağı taşı', metin: '↓', disabled: i === sira.length - 1,
              onclick: () => { tasi(i, 1); } })
          ]));
        });
      }
      function tasi(i, yon) {
        const j = i + yon;
        if (j < 0 || j >= sira.length) return;
        const t = sira[i]; sira[i] = sira[j]; sira[j] = t;
        yanitlar[s.id] = sira.slice();
        yeniden(); degisti();
      }
      yeniden();
      return el('div', null, [kutu, el('div', { sinif: 'af-ipucu', metin: 'Oklarla en önemliden en az önemliye doğru sıralayın.' })]);
    }

    ciz();

    return {
      yanitlar,
      dogrula() {
        const liste = dogrula(form, yanitlar);
        hatalar = {};
        liste.forEach(h => { hatalar[h.soruId] = h.mesaj; });
        hatalariGoster();
        if (liste.length && kartlar[liste[0].soruId] && kartlar[liste[0].soruId].scrollIntoView) {
          kartlar[liste[0].soruId].scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return liste;
      },
      temizYanitlar() { return temizYanitlar(form, yanitlar); },
      yenile: ciz
    };
  }

  kok.AnketSoruTipleri = {
    DIGER,
    TIPLER,
    GRUP_SIRASI,
    MEMNUNIYET_SUTUNLARI,
    IFADELER,
    BOYUTLAR,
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

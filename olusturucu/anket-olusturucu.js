/* ============================================================
   Bir Çiçek Koleji — Anket Oluşturucu (yönetim paneli)
   ------------------------------------------------------------
   Kullanım:
     AnketOlusturucu.baslat({ kapsayici: Element, depo: AnketDepo.firestoreDeposu(db, auth) })
   Gerekenler: anket-soru-tipleri.js, anket-sablonlari.js, anket-depo.js
   ============================================================ */
(function (kok) {
  'use strict';

  const T = kok.AnketSoruTipleri;
  const SB = kok.AnketSablonlari;
  const el = T.el;
  const ik = (ad, sinif) => T.ikon(ad, sinif);
  /** Soru tipinin renkli ikon karosu */
  function tipKarosu(tip, buyuk) {
    const t = T.TIPLER[tip] || { ikon: 'circle-help', grup: 'Diğer' };
    return el('span', { sinif: 'ao-tip-karo ao-g-' + T.grupKodu(tip) + (buyuk ? ' ao-tip-karo-buyuk' : ''), title: t.ad }, [ik(t.ikon)]);
  }
  function ikonDugme(ikon, baslik, ek) {
    return el('button', Object.assign({ type: 'button', sinif: 'ao-ikon', title: baslik, 'aria-label': baslik }, ek || {}), [ik(ikon)]);
  }

  const durum = {
    kapsayici: null,
    depo: null,
    gorunum: 'liste',     // 'liste' | 'duzenle'
    kayitlar: [],         // formlar + okul şablonları
    yukleniyor: false,
    aktifId: null,
    form: null,
    seciliId: null,
    degisti: false,
    kaydediliyor: false,
    sonKayit: null,
    sagPanel: 'onizleme', // 'onizleme' | 'ayarlar'
    onizlemeYanitlari: {},
    odak: null            // yeniden çizimden sonra odaklanacak öğe seçicisi
  };

  // ============================================================
  // Başlatma
  // ============================================================
  function baslat(ayar) {
    durum.kapsayici = ayar.kapsayici;
    durum.depo = ayar.depo;
    if (!durum.kapsayici.dataset.aoKuruldu) {
      durum.kapsayici.dataset.aoKuruldu = '1';
      document.addEventListener('keydown', e => {
        if (durum.gorunum === 'duzenle' && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
          if (!durum.kapsayici.offsetParent) return; // sekme görünmüyorsa
          e.preventDefault();
          kaydet();
        }
      });
      window.addEventListener('beforeunload', e => {
        if (durum.degisti) { e.preventDefault(); e.returnValue = ''; }
      });
    }
    listeyiYukle();
  }

  async function listeyiYukle() {
    durum.gorunum = 'liste';
    durum.yukleniyor = true;
    ciz();
    try {
      durum.kayitlar = await durum.depo.listele();
    } catch (err) {
      console.error(err);
      bildir('Anket formları yüklenemedi: ' + (err.message || err), 'hata');
      durum.kayitlar = [];
    }
    durum.yukleniyor = false;
    ciz();
  }

  function ciz() {
    const k = durum.kapsayici;
    k.innerHTML = '';
    k.classList.add('ao-kok');
    k.appendChild(durum.gorunum === 'duzenle' ? duzenleyiciCiz() : listeCiz());
    if (durum.odak) {
      const hedef = k.querySelector(durum.odak);
      durum.odak = null;
      if (hedef) { hedef.focus(); if (hedef.select && hedef.value && hedef.dataset.tumunuSec) hedef.select(); }
    }
  }

  // ============================================================
  // LİSTE GÖRÜNÜMÜ
  // ============================================================
  function listeCiz() {
    const sayfa = el('div', { sinif: 'ao-liste' });
    sayfa.appendChild(el('div', { sinif: 'ao-liste-ust' }, [
      el('div', null, [
        el('h2', { metin: 'Anket Oluşturucu' }),
        el('p', { metin: 'Okula özel anketlerinizi hazır şablonlardan ya da sıfırdan hazırlayın. Hazırladığınız formlar kampanyalarda velilere gönderilecek.' })
      ]),
      el('button', { sinif: 'btn btn-primary ao-ikonlu', onclick: () => sablonGalerisi() }, [ik('plus'), el('span', { metin: 'Yeni anket' })])
    ]));

    if (durum.yukleniyor) {
      sayfa.appendChild(el('div', { sinif: 'loading', metin: 'Yükleniyor…' }));
      return sayfa;
    }

    const formlar = durum.kayitlar.filter(r => r.tur === 'form');
    const sablonlar = durum.kayitlar.filter(r => r.tur === 'sablon');

    const formBolum = el('div', { sinif: 'section' }, [el('div', { sinif: 'section-header' }, [el('h2', { metin: 'Anket formları (' + formlar.length + ')' })])]);
    if (!formlar.length) {
      formBolum.appendChild(el('div', { sinif: 'ao-bos-durum' }, [
        el('p', { metin: 'Henüz anket formu yok. Aşağıdaki hazır şablonlardan biriyle hemen başlayabilirsiniz.' })
      ]));
      formBolum.appendChild(hazirSablonIzgarasi(kod => yeniFormBaslat(kod)));
    } else {
      const izgara = el('div', { sinif: 'ao-izgara' });
      formlar.forEach(f => izgara.appendChild(formKarti(f)));
      formBolum.appendChild(izgara);
    }
    sayfa.appendChild(formBolum);

    const sablonBolum = el('div', { sinif: 'section' }, [el('div', { sinif: 'section-header' }, [
      el('h2', { metin: 'Okulun şablonları (' + sablonlar.length + ')' }),
      el('span', { sinif: 'ao-ipucu', metin: 'Bir formu düzenlerken "Şablon olarak kaydet" ile buraya ekleyebilirsiniz.' })
    ])]);
    if (sablonlar.length) {
      const izgara = el('div', { sinif: 'ao-izgara' });
      sablonlar.forEach(f => izgara.appendChild(formKarti(f)));
      sablonBolum.appendChild(izgara);
    } else {
      sablonBolum.appendChild(el('p', { sinif: 'ao-ipucu', metin: 'Henüz okula özel şablon kaydedilmedi. Hazır şablonlar "+ Yeni anket" içinde her zaman kullanılabilir.' }));
    }
    sayfa.appendChild(sablonBolum);
    return sayfa;
  }

  function tarihYaz(v) {
    const ms = kok.AnketDepo.zamanMs(v);
    if (!ms) return '—';
    return new Date(ms).toLocaleString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function formKarti(f) {
    const sablonMu = f.tur === 'sablon';
    const kaynak = f.kaynakSablon && SB.liste.find(t => t.kod === f.kaynakSablon);
    return el('div', { sinif: 'ao-form-karti' + (sablonMu ? ' ao-sablon-karti' : '') }, [
      el('div', { sinif: 'ao-form-karti-ust' }, [
        el('span', { sinif: 'ao-etiket ' + (sablonMu ? 'ao-etiket-sablon' : 'ao-etiket-taslak'), metin: sablonMu ? 'Şablon' : 'Taslak' }),
        el('span', { sinif: 'ao-soru-sayisi', metin: SB.soruSayisi(f) + ' soru' })
      ]),
      el('h3', { metin: f.baslik || 'Başlıksız anket' }),
      f.aciklama ? el('p', { sinif: 'ao-form-aciklama', metin: f.aciklama }) : null,
      el('div', { sinif: 'ao-form-meta' }, [
        el('span', { metin: 'Güncelleme: ' + tarihYaz(f.guncelleme) }),
        kaynak ? el('span', { metin: 'Şablon: ' + kaynak.ad }) : null
      ]),
      el('div', { sinif: 'ao-form-eylemler' }, sablonMu ? [
        el('button', { sinif: 'btn btn-sm btn-primary', metin: 'Bu şablonla başla', onclick: () => sablondanYeniForm(f) }),
        el('button', { sinif: 'btn btn-sm btn-secondary', metin: 'Düzenle', onclick: () => formuAc(f.id) }),
        el('button', { sinif: 'btn btn-sm btn-secondary ao-tehlike', metin: 'Sil', onclick: () => kaydiSil(f) })
      ] : [
        el('button', { sinif: 'btn btn-sm btn-primary', metin: 'Düzenle', onclick: () => formuAc(f.id) }),
        el('button', { sinif: 'btn btn-sm btn-secondary', metin: 'Kopyala', onclick: () => kopyala(f) }),
        el('button', { sinif: 'btn btn-sm btn-secondary', metin: 'Şablon yap', onclick: () => sablonOlarakKaydet(f) }),
        el('button', { sinif: 'btn btn-sm btn-secondary ao-tehlike', metin: 'Sil', onclick: () => kaydiSil(f) })
      ])
    ]);
  }

  function hazirSablonIzgarasi(secildi, seciliKod) {
    const izgara = el('div', { sinif: 'ao-sablon-izgara' });
    [SB.bos].concat(SB.liste).forEach(t => {
      const form = t.kod === 'bos' ? null : SB.sablondanForm(t.kod);
      izgara.appendChild(el('button', {
        type: 'button', sinif: 'ao-sablon' + (seciliKod === t.kod ? ' ao-secili' : ''), 'data-kod': t.kod,
        onclick: () => secildi(t.kod)
      }, [
        el('span', { sinif: 'ao-sablon-simge' }, [ik(t.ikon || 'file-text')]),
        el('strong', { metin: t.ad }),
        el('span', { sinif: 'ao-sablon-ozet', metin: t.ozet }),
        el('span', { sinif: 'ao-sablon-alt', metin: form ? SB.soruSayisi(form) + ' soru, ' + t.sure.replace('~', 'yaklaşık ') : 'Boş başlangıç' })
      ]));
    });
    return izgara;
  }

  // ----- Şablon galerisi (önizlemeli pencere) -----
  function sablonGalerisi() {
    let seciliKod = SB.liste[0].kod;
    let seciliOzel = null;
    const ozelSablonlar = durum.kayitlar.filter(r => r.tur === 'sablon');

    const pencere = pencereAc('ao-galeri');
    function yenile() {
      pencere.icerik.innerHTML = '';
      const sol = el('div', { sinif: 'ao-galeri-sol' }, [
        el('h2', { metin: 'Yeni anket' }),
        el('p', { sinif: 'ao-ipucu', metin: 'Bir şablon seçin; sorularını dilediğiniz gibi değiştirebilirsiniz.' }),
        hazirSablonIzgarasi(kod => { seciliKod = kod; seciliOzel = null; yenile(); }, seciliOzel ? null : seciliKod)
      ]);
      if (ozelSablonlar.length) {
        sol.appendChild(el('h3', { sinif: 'ao-galeri-alt-baslik', metin: 'Okulun şablonları' }));
        const iz = el('div', { sinif: 'ao-sablon-izgara' });
        ozelSablonlar.forEach(s => iz.appendChild(el('button', {
          type: 'button', sinif: 'ao-sablon' + (seciliOzel === s.id ? ' ao-secili' : ''),
          onclick: () => { seciliOzel = s.id; yenile(); }
        }, [
          el('span', { sinif: 'ao-sablon-simge' }, [ik('school')]),
          el('strong', { metin: s.baslik || 'Başlıksız şablon' }),
          el('span', { sinif: 'ao-sablon-alt', metin: SB.soruSayisi(s) + ' soru' })
        ])));
        sol.appendChild(iz);
      }

      const onizlemeEkran = el('div', { sinif: 'ao-telefon-ekran' });
      const onizlemeKutu = el('div', { sinif: 'ao-telefon' }, [onizlemeEkran]);
      const formVerisi = seciliOzel
        ? SB.idleriYenile(ozelSablonlar.find(s => s.id === seciliOzel))
        : SB.sablondanForm(seciliKod);
      if (!formVerisi.baslik && seciliKod === 'bos') formVerisi.baslik = 'Yeni anket';
      T.formuCiz(onizlemeEkran, formVerisi, { onizleme: true, yanitlar: {}, gorunum: 'tek-sayfa' });

      const sag = el('div', { sinif: 'ao-galeri-sag' }, [
        el('div', { sinif: 'ao-galeri-sag-ust' }, [
          el('span', { sinif: 'ao-ipucu', metin: 'Veli görünümü' }),
          el('div', null, [
            el('button', { sinif: 'btn btn-secondary', metin: 'Vazgeç', onclick: () => pencere.kapat() }),
            el('button', {
              sinif: 'btn btn-primary', metin: 'Bu şablonla başla', 'data-test': 'sablonla-basla',
              onclick: () => {
                pencere.kapat();
                if (seciliOzel) sablondanYeniForm(ozelSablonlar.find(s => s.id === seciliOzel));
                else yeniFormBaslat(seciliKod);
              }
            })
          ])
        ]),
        onizlemeKutu
      ]);
      pencere.icerik.appendChild(el('div', { sinif: 'ao-galeri-govde' }, [sol, sag]));
    }
    yenile();
  }

  // ============================================================
  // Form işlemleri
  // ============================================================
  async function gecisOnayi() {
    if (!durum.degisti) return true;
    return onayIste('Kaydedilmemiş değişiklikler var', 'Bu formdaki son değişiklikler kaydedilmedi. Kaydetmeden çıkılsın mı?', 'Kaydetmeden çık', true);
  }

  function editorAc(form, id) {
    durum.form = form;
    durum.aktifId = id || null;
    durum.seciliId = null;
    durum.degisti = !id;
    durum.sonKayit = null;
    durum.onizlemeYanitlari = {};
    durum.sagPanel = 'onizleme';
    durum.gorunum = 'duzenle';
    if (!form.baslik) durum.odak = '[data-alan="form-baslik"]';
    ciz();
    window.scrollTo(0, 0);
  }

  function yeniFormBaslat(kod) {
    const form = SB.sablondanForm(kod);
    form.tur = 'form';
    form.kaynakSablon = kod === 'bos' ? null : kod;
    editorAc(form, null);
  }

  function sablondanYeniForm(sablon) {
    const form = SB.idleriYenile(sablon);
    delete form.id;
    form.tur = 'form';
    form.kaynakSablon = null;
    editorAc(form, null);
  }

  async function formuAc(id) {
    try {
      const f = await durum.depo.getir(id);
      if (!f) { bildir('Form bulunamadı.', 'hata'); return; }
      const form = { tur: f.tur, baslik: f.baslik || '', aciklama: f.aciklama || '', sorular: f.sorular || [], ayarlar: f.ayarlar || {}, kaynakSablon: f.kaynakSablon || null };
      form.ayarlar = Object.assign({ anonim: true, tesekkurMesaji: 'Katkınız için teşekkür ederiz.' }, form.ayarlar);
      editorAc(form, id);
    } catch (err) {
      console.error(err);
      bildir('Form açılamadı: ' + (err.message || err), 'hata');
    }
  }

  async function kaydet() {
    if (durum.kaydediliyor || !durum.form) return;
    if (!String(durum.form.baslik || '').trim()) {
      bildir('Kaydetmeden önce ankete bir başlık verin.', 'hata');
      durum.odak = '[data-alan="form-baslik"]';
      ciz();
      return;
    }
    durum.kaydediliyor = true;
    ustCubukGuncelle();
    try {
      durum.aktifId = await durum.depo.kaydet(durum.aktifId, durum.form);
      durum.degisti = false;
      durum.sonKayit = Date.now();
      bildir(durum.form.tur === 'sablon' ? 'Şablon kaydedildi.' : 'Anket kaydedildi.', 'basari');
    } catch (err) {
      console.error(err);
      bildir(durum.depo.hataMesaji(err), 'hata');
    }
    durum.kaydediliyor = false;
    ustCubukGuncelle();
  }

  async function kopyala(f) {
    try {
      const kaynak = await durum.depo.getir(f.id);
      const kopya = SB.idleriYenile(kaynak);
      kopya.tur = 'form';
      kopya.baslik = (kaynak.baslik || 'Başlıksız anket') + ' (kopya)';
      await durum.depo.kaydet(null, kopya);
      bildir('Kopya oluşturuldu.', 'basari');
      listeyiYukle();
    } catch (err) {
      console.error(err);
      bildir(durum.depo.hataMesaji(err), 'hata');
    }
  }

  async function sablonOlarakKaydet(f) {
    const kaynak = f ? await durum.depo.getir(f.id) : durum.form;
    if (!kaynak) return;
    const ad = await metinIste('Şablon olarak kaydet', 'Şablon adı (okulun şablonları arasında bu adla görünecek):', kaynak.baslik || '');
    if (ad === null) return;
    try {
      const sablon = SB.idleriYenile(kaynak);
      sablon.tur = 'sablon';
      sablon.baslik = ad.trim() || kaynak.baslik || 'Başlıksız şablon';
      sablon.kaynakSablon = null;
      await durum.depo.kaydet(null, sablon);
      bildir('"' + sablon.baslik + '" okulun şablonlarına eklendi.', 'basari');
      if (durum.gorunum === 'liste') listeyiYukle();
      else durum.kayitlar = await durum.depo.listele();
    } catch (err) {
      console.error(err);
      bildir(durum.depo.hataMesaji(err), 'hata');
    }
  }

  async function kaydiSil(f) {
    const tur = f.tur === 'sablon' ? 'şablon' : 'anket formu';
    const tamam = await onayIste('Silinsin mi?', '"' + (f.baslik || 'Başlıksız') + '" ' + tur + ' kalıcı olarak silinecek. Bu işlem geri alınamaz.', 'Sil', true);
    if (!tamam) return;
    try {
      await durum.depo.sil(f.id);
      bildir('Silindi.', 'basari');
      listeyiYukle();
    } catch (err) {
      console.error(err);
      bildir(durum.depo.hataMesaji(err), 'hata');
    }
  }

  // ============================================================
  // DÜZENLEYİCİ
  // ============================================================
  let ustCubuk = null;
  let onizlemeAlani = null;
  let onizlemeZamanlayici = null;
  let soruListesiKutu = null;

  function degistir(yapisal) {
    durum.degisti = true;
    ustCubukGuncelle();
    if (yapisal) soruListesiniYenile();
    onizlemeyiPlanla();
    denetimSayaciniGuncelle();
  }

  function denetimSayaciniGuncelle() {
    const dugme = durum.kapsayici && durum.kapsayici.querySelector('[data-test="ayarlar-sekmesi"]');
    if (!dugme) return;
    const eski = dugme.querySelector('.ao-sayac');
    if (eski) eski.remove();
    const yeni = denetimSayaci();
    if (yeni) dugme.appendChild(yeni);
  }

  function duzenleyiciCiz() {
    const form = durum.form;
    const sayfa = el('div', { sinif: 'ao-duzenleyici' });

    // --- Üst çubuk ---
    ustCubuk = el('div', { sinif: 'ao-ust-cubuk' });
    sayfa.appendChild(ustCubuk);
    ustCubukGuncelle();

    // --- Üç sütun ---
    const govde = el('div', { sinif: 'ao-govde' });
    govde.appendChild(paletCiz());

    const orta = el('div', { sinif: 'ao-orta' });
    orta.appendChild(el('div', { sinif: 'ao-kart ao-form-bilgi' }, [
      el('input', {
        type: 'text', sinif: 'ao-form-baslik-girdi', 'data-alan': 'form-baslik', maxlength: '200',
        placeholder: 'Anket başlığı (ör. 2026 Yıl Sonu Memnuniyet Anketi)', value: form.baslik || '',
        oninput: e => { form.baslik = e.target.value; degistir(false); }
      }),
      textareaOlustur({
        sinif: 'ao-form-aciklama-girdi', placeholder: 'Velilere gösterilecek kısa açıklama (isteğe bağlı)', maxlength: '2000',
        deger: form.aciklama || '', onDegisim: v => { form.aciklama = v; degistir(false); }
      })
    ]));
    soruListesiKutu = el('div', { sinif: 'ao-soru-listesi' });
    orta.appendChild(soruListesiKutu);
    orta.appendChild(el('div', { sinif: 'ao-alt-ekle' }, [
      el('span', { sinif: 'ao-ipucu', metin: 'Soru eklemek için soldaki listeden bir tip seçin ya da:' }),
      ...['tekSecim', 'yildiz', 'uzunMetin'].map(k => el('button', { type: 'button', sinif: 'ao-hizli-ekle', onclick: () => soruEkle(k) }, [tipKarosu(k), el('span', { metin: T.TIPLER[k].ad })]))
    ]));
    govde.appendChild(orta);
    soruListesiniYenile();

    const sag = el('div', { sinif: 'ao-sag' });
    sag.appendChild(el('div', { sinif: 'ao-sag-sekmeler' }, [
      el('button', { type: 'button', sinif: durum.sagPanel === 'onizleme' ? 'ao-aktif' : '', onclick: () => { durum.sagPanel = 'onizleme'; ciz(); } }, [ik('smartphone'), el('span', { metin: 'Veli görünümü' })]),
      el('button', { type: 'button', sinif: durum.sagPanel === 'ayarlar' ? 'ao-aktif' : '', 'data-test': 'ayarlar-sekmesi', onclick: () => { durum.sagPanel = 'ayarlar'; ciz(); } },
        [ik('settings-2'), el('span', { metin: 'Ayarlar ve denetim' }), denetimSayaci()])
    ]));
    onizlemeAlani = el('div', { sinif: 'ao-sag-icerik' });
    sag.appendChild(onizlemeAlani);
    govde.appendChild(sag);
    sayfa.appendChild(govde);

    if (durum.sagPanel === 'onizleme') onizlemeyiCiz(); else ayarlarCiz();
    return sayfa;
  }

  function denetimSayaci() {
    const n = denetle(durum.form).length;
    return n ? el('span', { sinif: 'ao-sayac', metin: String(n) }) : null;
  }

  function ustCubukGuncelle() {
    if (!ustCubuk || durum.gorunum !== 'duzenle') return;
    const sablonMu = durum.form.tur === 'sablon';
    let durumMetni, durumSinifi;
    if (durum.kaydediliyor) { durumMetni = 'Kaydediliyor…'; durumSinifi = 'ao-durum-bekle'; }
    else if (durum.degisti) { durumMetni = durum.aktifId ? 'Kaydedilmemiş değişiklikler' : 'Henüz kaydedilmedi'; durumSinifi = 'ao-durum-uyari'; }
    else if (durum.sonKayit) { durumMetni = 'Kaydedildi, saat ' + new Date(durum.sonKayit).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); durumSinifi = 'ao-durum-tamam'; }
    else { durumMetni = 'Kayıtlı'; durumSinifi = 'ao-durum-tamam'; }
    ustCubuk.innerHTML = '';
    ustCubuk.appendChild(el('button', { sinif: 'btn btn-secondary ao-ikonlu', onclick: async () => { if (await gecisOnayi()) { durum.degisti = false; listeyiYukle(); } } }, [ik('chevron-left'), el('span', { metin: 'Formlar' })]));
    ustCubuk.appendChild(el('div', { sinif: 'ao-ust-baslik' }, [
      el('span', { sinif: 'ao-etiket ' + (sablonMu ? 'ao-etiket-sablon' : 'ao-etiket-taslak'), metin: sablonMu ? 'Şablon' : 'Anket formu' }),
      el('strong', { metin: durum.form.baslik || 'Başlıksız anket' }),
      el('span', { sinif: 'ao-soru-sayisi', metin: SB.soruSayisi(durum.form) + ' soru' })
    ]));
    ustCubuk.appendChild(el('span', { sinif: 'ao-kayit-durumu ' + durumSinifi, 'data-test': 'kayit-durumu', metin: durumMetni }));
    if (!sablonMu) ustCubuk.appendChild(el('button', { sinif: 'btn btn-secondary', metin: 'Şablon olarak kaydet', onclick: () => sablonOlarakKaydet(null) }));
    ustCubuk.appendChild(el('button', {
      sinif: 'btn btn-primary', metin: durum.kaydediliyor ? 'Kaydediliyor…' : 'Kaydet', disabled: durum.kaydediliyor,
      title: 'Ctrl+S', 'data-test': 'kaydet', onclick: kaydet
    }));
  }

  // ----- Palet -----
  function paletCiz() {
    const palet = el('div', { sinif: 'ao-palet' }, [el('div', { sinif: 'ao-palet-baslik', metin: 'Soru ekle' })]);
    T.GRUP_SIRASI.forEach(grup => {
      palet.appendChild(el('div', { sinif: 'ao-palet-grup ao-g-' + T.GRUPLAR[grup].kod }, [el('i'), el('span', { metin: grup })]));
      Object.keys(T.TIPLER).filter(k => T.TIPLER[k].grup === grup).forEach(k => {
        const tip = T.TIPLER[k];
        palet.appendChild(el('button', {
          type: 'button', sinif: 'ao-palet-oge', title: tip.aciklama, 'data-tip': k,
          onclick: () => soruEkle(k)
        }, [tipKarosu(k), el('span', { sinif: 'ao-palet-ad', metin: tip.ad })]));
      });
    });
    return palet;
  }

  function soruEkle(tip) {
    const s = T.varsayilanSoru(tip);
    const sorular = durum.form.sorular;
    const i = durum.seciliId ? sorular.findIndex(x => x.id === durum.seciliId) : -1;
    sorular.splice(i === -1 ? sorular.length : i + 1, 0, s);
    durum.seciliId = s.id;
    durum.odak = '[data-soru-kart="' + s.id + '"] [data-alan="soru-baslik"]';
    degistir(true);
    const kart = soruListesiKutu && soruListesiKutu.querySelector('[data-soru-kart="' + s.id + '"]');
    if (kart && kart.scrollIntoView) kart.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // ----- Soru listesi -----
  let surukle = null;

  function soruListesiniYenile() {
    if (!soruListesiKutu) return;
    const kutu = soruListesiKutu;
    kutu.innerHTML = '';
    const sorular = durum.form.sorular;
    if (!sorular.length) {
      kutu.appendChild(el('div', { sinif: 'ao-kart ao-bos-soru' }, [
        el('div', { sinif: 'ao-bos-simge' }, [ik('layout-template')]),
        el('p', { metin: 'Bu ankette henüz soru yok. Soldan bir soru tipi seçerek başlayın.' })
      ]));
    }
    let no = 0;
    sorular.forEach((s, i) => {
      if (s.tip !== 'bolum') no++;
      kutu.appendChild(s.id === durum.seciliId ? soruDuzenleyici(s, i, no) : soruOzeti(s, i, no));
    });
    if (durum.odak) {
      const hedef = kutu.querySelector(durum.odak);
      if (hedef) { durum.odak = null; hedef.focus(); if (hedef.dataset.tumunuSec && hedef.select) hedef.select(); }
    }
  }

  function surukleOzellikleri(s, i) {
    // Kart yalnızca tutamaca basılıyken sürüklenebilir olur (metin kutularında seçim bozulmasın)
    return {
      onmousedown: e => {
        if (e.target.closest && e.target.closest('[data-surukle]')) e.currentTarget.setAttribute('draggable', 'true');
      },
      onmouseup: e => { e.currentTarget.removeAttribute('draggable'); },
      ondragstart: e => {
        if (!e.currentTarget.hasAttribute('draggable')) { e.preventDefault(); return; }
        surukle = i;
        e.dataTransfer.effectAllowed = 'move';
        try { e.dataTransfer.setData('text/plain', s.id); } catch (x) { /* yok say */ }
        e.currentTarget.classList.add('ao-suruklenen');
      },
      ondragend: e => { e.currentTarget.classList.remove('ao-suruklenen'); e.currentTarget.removeAttribute('draggable'); surukle = null; },
      ondragover: e => {
        if (surukle === null) return;
        e.preventDefault();
        const r = e.currentTarget.getBoundingClientRect();
        const ust = e.clientY < r.top + r.height / 2;
        e.currentTarget.classList.toggle('ao-birak-ust', ust);
        e.currentTarget.classList.toggle('ao-birak-alt', !ust);
      },
      ondragleave: e => { e.currentTarget.classList.remove('ao-birak-ust', 'ao-birak-alt'); },
      ondrop: e => {
        e.preventDefault();
        const ust = e.currentTarget.classList.contains('ao-birak-ust');
        e.currentTarget.classList.remove('ao-birak-ust', 'ao-birak-alt');
        if (surukle === null) return;
        let hedef = ust ? i : i + 1;
        const sorular = durum.form.sorular;
        const [tasinan] = sorular.splice(surukle, 1);
        if (surukle < hedef) hedef--;
        sorular.splice(hedef, 0, tasinan);
        surukle = null;
        degistir(true);
      }
    };
  }

  function soruOzeti(s, i, no) {
    const tip = T.TIPLER[s.tip] || { ad: s.tip, ikon: 'circle-help' };
    const kaynak = s.kosul && s.kosul.soruId && durum.form.sorular.find(x => x.id === s.kosul.soruId);
    const sorunlar = denetle(durum.form).filter(d => d.soruId === s.id);
    const kart = el('div', Object.assign({
      sinif: 'ao-kart ao-soru-ozet ao-g-' + T.grupKodu(s.tip) + (s.tip === 'bolum' ? ' ao-bolum-ozet' : '') + (sorunlar.length ? ' ao-sorunlu' : ''),
      'data-soru-kart': s.id, tabindex: '0',
      onclick: e => { if (e.target.closest('button')) return; soruSec(s.id); },
      onkeydown: e => { if (e.key === 'Enter' && e.target === e.currentTarget) soruSec(s.id); }
    }, surukleOzellikleri(s, i)), [
      el('span', { sinif: 'ao-tutamac', 'data-surukle': '1', title: 'Sürükleyerek taşıyın' }, [ik('grip-vertical')]),
      tipKarosu(s.tip),
      el('div', { sinif: 'ao-ozet-govde' }, [
        el('div', { sinif: 'ao-ozet-ust' }, [
          s.tip === 'bolum' ? null : el('span', { sinif: 'ao-no', metin: no + '.' }),
          el('span', { sinif: 'ao-ozet-baslik' + (s.baslik ? '' : ' ao-soluk'), metin: s.baslik || '(Soru metni yazılmadı)' })
        ]),
        el('div', { sinif: 'ao-rozetler' }, [
          el('span', { sinif: 'ao-rozet ao-rozet-tip', metin: tip.ad }),
          s.zorunlu ? el('span', { sinif: 'ao-rozet ao-rozet-zorunlu' }, [ik('asterisk'), el('span', { metin: 'Zorunlu' })]) : null,
          s.boyut && T.BOYUTLAR[s.boyut] ? el('span', { sinif: 'ao-rozet ao-rozet-boyut', title: 'Sonuç analizinde bu başlık altında toplanır' }, [ik('chart-column'), el('span', { metin: T.BOYUTLAR[s.boyut].ad })]) : null,
          kaynak ? el('span', { sinif: 'ao-rozet ao-rozet-kosul' }, [ik('git-branch'), el('span', { metin: '"' + kisalt(kaynak.baslik, 30) + '" = ' + kosulEtiketi(kaynak, s.kosul.deger) })]) : null,
          sorunlar.length ? el('span', { sinif: 'ao-rozet ao-rozet-sorun' }, [ik('triangle-alert'), el('span', { metin: sorunlar[0].mesaj })]) : null
        ])
      ]),
      el('div', { sinif: 'ao-ozet-eylem' }, [
        ikonDugme('arrow-up', 'Yukarı taşı', { disabled: i === 0, onclick: () => tasi(i, -1) }),
        ikonDugme('arrow-down', 'Aşağı taşı', { disabled: i === durum.form.sorular.length - 1, onclick: () => tasi(i, 1) })
      ])
    ]);
    return kart;
  }

  function kisalt(m, n) { m = String(m || ''); return m.length > n ? m.slice(0, n - 1) + '…' : m; }
  function kosulEtiketi(kaynak, deger) {
    const d = T.kosulDegerleri(kaynak).find(x => x.deger === deger);
    return d ? d.etiket : String(deger);
  }

  function soruSec(id) {
    durum.seciliId = id;
    durum.odak = '[data-soru-kart="' + id + '"] [data-alan="soru-baslik"]';
    soruListesiniYenile();
    onizlemeyiPlanla(0);
  }

  function tasi(i, yon) {
    const sorular = durum.form.sorular;
    const j = i + yon;
    if (j < 0 || j >= sorular.length) return;
    const t = sorular[i]; sorular[i] = sorular[j]; sorular[j] = t;
    degistir(true);
  }

  function soruSil(i) {
    const sorular = durum.form.sorular;
    const [silinen] = sorular.splice(i, 1);
    let bagliSayisi = 0;
    sorular.forEach(s => { if (s.kosul && s.kosul.soruId === silinen.id) { s.kosul = null; bagliSayisi++; } });
    durum.seciliId = sorular[i] ? sorular[i].id : (sorular[i - 1] ? sorular[i - 1].id : null);
    delete durum.onizlemeYanitlari[silinen.id];
    degistir(true);
    bildir('Soru silindi.' + (bagliSayisi ? ' Bu soruya bağlı ' + bagliSayisi + ' koşul kaldırıldı.' : ''), 'bilgi', {
      metin: 'Geri al', is: () => {
        sorular.splice(i, 0, silinen);
        durum.seciliId = silinen.id;
        degistir(true);
      }
    });
  }

  function soruCogalt(i) {
    const sorular = durum.form.sorular;
    const kopya = JSON.parse(JSON.stringify(sorular[i]));
    kopya.id = T.yeniId();
    sorular.splice(i + 1, 0, kopya);
    durum.seciliId = kopya.id;
    durum.odak = '[data-soru-kart="' + kopya.id + '"] [data-alan="soru-baslik"]';
    degistir(true);
  }

  // ----- Seçili sorunun düzenleyicisi -----
  function soruDuzenleyici(s, i, no) {
    const tip = T.TIPLER[s.tip];
    const bolumMu = s.tip === 'bolum';
    const kart = el('div', Object.assign({ sinif: 'ao-kart ao-soru-duzen ao-g-' + T.grupKodu(s.tip), 'data-soru-kart': s.id }, surukleOzellikleri(s, i)));

    // Başlık satırı: tutamaç + metin + tip seçici
    const tipSec = el('select', {
      sinif: 'ao-tip-sec', 'aria-label': 'Soru tipi', 'data-alan': 'soru-tip',
      onchange: e => {
        const yeni = T.tipDegistir(s, e.target.value);
        durum.form.sorular[i] = yeni;
        // tip değişince bu soruya bağlı koşullar geçersiz kalabilir
        durum.form.sorular.forEach(x => {
          if (x.kosul && x.kosul.soruId === s.id && !T.kosulDegerleri(yeni).some(d => d.deger === x.kosul.deger)) x.kosul = null;
        });
        delete durum.onizlemeYanitlari[s.id];
        degistir(true);
      }
    });
    T.GRUP_SIRASI.forEach(g => {
      const og = el('optgroup', { label: g });
      Object.keys(T.TIPLER).filter(k => T.TIPLER[k].grup === g).forEach(k => og.appendChild(el('option', { value: k, metin: T.TIPLER[k].ad })));
      tipSec.appendChild(og);
    });
    tipSec.value = s.tip;

    kart.appendChild(el('div', { sinif: 'ao-duzen-ust' }, [
      el('span', { sinif: 'ao-tutamac', 'data-surukle': '1', title: 'Sürükleyerek taşıyın' }, [ik('grip-vertical')]),
      tipKarosu(s.tip, true),
      bolumMu ? null : el('span', { sinif: 'ao-no', metin: no + '.' }),
      textareaOlustur({
        sinif: 'ao-soru-baslik-girdi', alan: 'soru-baslik', maxlength: '500', tekSatir: true,
        placeholder: bolumMu ? 'Bölüm başlığı' : 'Soru metni', deger: s.baslik || '',
        onDegisim: v => { s.baslik = v; degistir(false); }
      }),
      tipSec
    ]));

    kart.appendChild(el('input', {
      type: 'text', sinif: 'ao-soru-aciklama-girdi', 'data-alan': 'soru-aciklama', maxlength: '500',
      placeholder: bolumMu ? 'Bölüm açıklaması (isteğe bağlı)' : 'Açıklama / yardımcı not (isteğe bağlı)', value: s.aciklama || '',
      oninput: e => { s.aciklama = e.target.value; degistir(false); }
    }));

    const ozel = tipAyarlari(s);
    if (ozel) kart.appendChild(ozel);
    kart.appendChild(kosulDuzenleyici(s, i));
    if (!bolumMu) kart.appendChild(boyutSecici(s));

    // Alt çubuk
    kart.appendChild(el('div', { sinif: 'ao-duzen-alt' }, [
      el('span', { sinif: 'ao-ipucu', metin: tip ? tip.aciklama : '' }),
      el('div', { sinif: 'ao-duzen-alt-sag' }, [
        bolumMu ? null : el('label', { sinif: 'ao-anahtar' }, [
          el('input', { type: 'checkbox', checked: !!s.zorunlu, 'data-alan': 'zorunlu', onchange: e => { s.zorunlu = e.target.checked; degistir(false); } }),
          el('span', { sinif: 'ao-anahtar-iz' }), el('span', { metin: 'Zorunlu' })
        ]),
        el('span', { sinif: 'ao-ayrac' }),
        ikonDugme('arrow-up', 'Yukarı taşı', { disabled: i === 0, onclick: () => { durum.odak = null; tasi(i, -1); } }),
        ikonDugme('arrow-down', 'Aşağı taşı', { disabled: i === durum.form.sorular.length - 1, onclick: () => { durum.odak = null; tasi(i, 1); } }),
        ikonDugme('copy', 'Çoğalt', { 'data-test': 'cogalt', onclick: () => soruCogalt(i) }),
        ikonDugme('trash-2', 'Sil', { sinif: 'ao-ikon ao-tehlike', 'data-test': 'sil', onclick: () => soruSil(i) }),
        el('button', { type: 'button', sinif: 'btn btn-sm btn-secondary', metin: 'Tamam', onclick: () => { durum.seciliId = null; soruListesiniYenile(); onizlemeyiPlanla(0); } })
      ])
    ]));
    return kart;
  }

  /** Tipine göre ek ayar alanları */
  function tipAyarlari(s) {
    switch (s.tip) {
      case 'tekSecim':
      case 'cokluSecim':
      case 'acilirListe':
      case 'siralama': {
        const kutu = el('div', { sinif: 'ao-tip-ayar' });
        kutu.appendChild(listeDuzenleyici(s, 'secenekler', s.tip === 'siralama' ? 'Sıralanacak öğeler' : 'Seçenekler', 'Seçenek'));
        if (s.tip !== 'siralama') {
          const satir = el('div', { sinif: 'ao-satir' });
          satir.appendChild(el('label', { sinif: 'ao-kutucuk' }, [
            el('input', { type: 'checkbox', checked: !!s.digerSecenegi, onchange: e => { s.digerSecenegi = e.target.checked; degistir(true); } }),
            el('span', { metin: '"Diğer" seçeneği ekle (veli kendisi yazar)' })
          ]));
          if (s.tip === 'cokluSecim') {
            satir.appendChild(el('label', { sinif: 'ao-kucuk-alan' }, [
              el('span', { metin: 'En fazla seçim' }),
              el('input', {
                type: 'number', min: '0', max: '50', value: String(s.enFazlaSecim || 0), title: '0 = sınırsız',
                oninput: e => { s.enFazlaSecim = Math.max(0, parseInt(e.target.value, 10) || 0); degistir(false); }
              }),
              el('span', { sinif: 'ao-ipucu', metin: '(0 = sınırsız)' })
            ]));
          }
          kutu.appendChild(satir);
        }
        return kutu;
      }
      case 'matris': {
        const kutu = el('div', { sinif: 'ao-tip-ayar ao-iki-sutun' });
        kutu.appendChild(listeDuzenleyici(s, 'satirlar', 'Satırlar (değerlendirilecek konular)', 'Konu'));
        const sutun = listeDuzenleyici(s, 'sutunlar', 'Sütunlar (ölçek)', 'Seçenek');
        sutun.appendChild(el('div', { sinif: 'ao-hazir-olcekler' }, [
          el('span', { sinif: 'ao-ipucu', metin: 'Hazır ölçek:' }),
          el('button', { type: 'button', sinif: 'ao-bag', metin: 'Memnuniyet', onclick: () => { s.sutunlar = T.MEMNUNIYET_SUTUNLARI.slice(); degistir(true); } }),
          el('button', { type: 'button', sinif: 'ao-bag', metin: 'Katılım', onclick: () => { s.sutunlar = ['Kesinlikle katılmıyorum', 'Katılmıyorum', 'Kararsızım', 'Katılıyorum', 'Kesinlikle katılıyorum']; degistir(true); } }),
          el('button', { type: 'button', sinif: 'ao-bag', metin: 'Sıklık', onclick: () => { s.sutunlar = ['Hiçbir zaman', 'Nadiren', 'Bazen', 'Sık sık', 'Her zaman']; degistir(true); } }),
          el('button', { type: 'button', sinif: 'ao-bag', metin: 'Kötü–İyi', onclick: () => { s.sutunlar = ['Çok kötü', 'Kötü', 'Orta', 'İyi', 'Çok iyi']; degistir(true); } })
        ]));
        kutu.appendChild(sutun);
        return kutu;
      }
      case 'yildiz': {
        const sec = el('select', { onchange: e => { s.yildizSayisi = parseInt(e.target.value, 10); degistir(false); } });
        [3, 4, 5, 6, 7, 8, 9, 10].forEach(n => sec.appendChild(el('option', { value: String(n), metin: n + ' yıldız' })));
        sec.value = String(s.yildizSayisi || 5);
        return el('div', { sinif: 'ao-tip-ayar ao-satir' }, [el('label', { sinif: 'ao-kucuk-alan' }, [el('span', { metin: 'Yıldız sayısı' }), sec])]);
      }
      case 'olcek':
      case 'nps': {
        s.olcek = s.olcek || { min: 1, max: 10, solEtiket: '', sagEtiket: '' };
        const o = s.olcek;
        const kutu = el('div', { sinif: 'ao-tip-ayar' });
        if (s.tip === 'olcek') {
          const minSec = el('select', { onchange: e => { o.min = parseInt(e.target.value, 10); if (o.max <= o.min) o.max = o.min + 1; degistir(true); } });
          [0, 1].forEach(n => minSec.appendChild(el('option', { value: String(n), metin: String(n) })));
          minSec.value = String(o.min);
          const maxSec = el('select', { onchange: e => { o.max = parseInt(e.target.value, 10); degistir(false); } });
          for (let n = 2; n <= 10; n++) if (n > o.min) maxSec.appendChild(el('option', { value: String(n), metin: String(n) }));
          maxSec.value = String(o.max);
          kutu.appendChild(el('div', { sinif: 'ao-satir' }, [
            el('label', { sinif: 'ao-kucuk-alan' }, [el('span', { metin: 'En düşük' }), minSec]),
            el('label', { sinif: 'ao-kucuk-alan' }, [el('span', { metin: 'En yüksek' }), maxSec])
          ]));
        } else {
          kutu.appendChild(el('p', { sinif: 'ao-ipucu', metin: 'NPS her zaman 0–10 arasıdır. Sonuçlarda 9–10 "destekçi", 7–8 "pasif", 0–6 "eleştirmen" olarak hesaplanır.' }));
        }
        kutu.appendChild(el('div', { sinif: 'ao-satir' }, [
          el('label', { sinif: 'ao-kucuk-alan ao-genis' }, [el('span', { metin: 'Sol uç etiketi' }), el('input', { type: 'text', maxlength: '60', value: o.solEtiket || '', oninput: e => { o.solEtiket = e.target.value; degistir(false); } })]),
          el('label', { sinif: 'ao-kucuk-alan ao-genis' }, [el('span', { metin: 'Sağ uç etiketi' }), el('input', { type: 'text', maxlength: '60', value: o.sagEtiket || '', oninput: e => { o.sagEtiket = e.target.value; degistir(false); } })])
        ]));
        return kutu;
      }
      case 'ifade':
        return el('div', { sinif: 'ao-tip-ayar ao-ifade-onizleme' }, T.IFADELER.map(f => el('span', { sinif: 'ao-ifade-' + f.deger, title: f.etiket }, [ik(f.ikon)])));
    }
    return null;
  }

  /** Seçenek / satır / sütun listesi düzenleyicisi */
  function listeDuzenleyici(s, alan, baslik, varsayilanAd) {
    s[alan] = s[alan] || [];
    const liste = s[alan];
    const kutu = el('div', { sinif: 'ao-liste-duzen' }, [el('div', { sinif: 'ao-liste-baslik', metin: baslik })]);
    const tekrarlar = {};
    liste.forEach(m => { const k = String(m).trim().toLocaleLowerCase('tr'); if (k) tekrarlar[k] = (tekrarlar[k] || 0) + 1; });

    liste.forEach((deger, j) => {
      const tekrar = tekrarlar[String(deger).trim().toLocaleLowerCase('tr')] > 1;
      const girdi = el('input', {
        type: 'text', value: deger, maxlength: '200', 'data-liste': alan + '-' + j,
        sinif: tekrar ? 'ao-tekrar' : null, title: tekrar ? 'Bu seçenek birden fazla kez yazılmış' : null,
        placeholder: varsayilanAd + ' ' + (j + 1),
        oninput: e => {
          const eski = liste[j];
          liste[j] = e.target.value;
          if (s.ornekSecenekler) delete s.ornekSecenekler;
          kosullariYenidenAdlandir(s, eski, e.target.value);
          degistir(false);
        },
        onkeydown: e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            liste.splice(j + 1, 0, '');
            durum.odak = '[data-liste="' + alan + '-' + (j + 1) + '"]';
            degistir(true);
          } else if (e.key === 'Backspace' && e.target.value === '' && liste.length > 1) {
            e.preventDefault();
            liste.splice(j, 1);
            durum.odak = '[data-liste="' + alan + '-' + Math.max(0, j - 1) + '"]';
            degistir(true);
          }
        },
        onpaste: e => {
          // Birden çok satır yapıştırılırsa her satır ayrı seçenek olur
          const metin = (e.clipboardData || window.clipboardData).getData('text');
          const satirlar = metin.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
          if (satirlar.length > 1) {
            e.preventDefault();
            const bos = liste[j] === '';
            liste.splice(j, bos ? 1 : 0, ...(bos ? satirlar : []));
            if (!bos) liste.splice(j + 1, 0, ...satirlar);
            durum.odak = '[data-liste="' + alan + '-' + (j + satirlar.length - (bos ? 1 : 0)) + '"]';
            degistir(true);
            bildir(satirlar.length + ' satır ayrı ayrı eklendi.', 'bilgi');
          }
        }
      });
      kutu.appendChild(el('div', { sinif: 'ao-liste-satir' }, [
        el('span', { sinif: 'ao-liste-isaret' + (alan === 'secenekler' && s.tip === 'cokluSecim' ? ' ao-kare' : '') + (alan === 'secenekler' && (s.tip === 'tekSecim' || s.tip === 'acilirListe') ? ' ao-daire' : ''), metin: alan === 'secenekler' && s.tip === 'siralama' ? String(j + 1) : '' }),
        girdi,
        ikonDugme('arrow-up', 'Yukarı', { disabled: j === 0, onclick: () => { const t = liste[j]; liste[j] = liste[j - 1]; liste[j - 1] = t; degistir(true); } }),
        ikonDugme('x', 'Kaldır', { disabled: liste.length <= 1, onclick: () => { liste.splice(j, 1); degistir(true); } })
      ]));
    });
    kutu.appendChild(el('button', {
      type: 'button', sinif: 'ao-bag ao-ikonlu',
      onclick: () => { liste.push(''); durum.odak = '[data-liste="' + alan + '-' + (liste.length - 1) + '"]'; degistir(true); }
    }, [ik('plus'), el('span', { metin: varsayilanAd + ' ekle' })]));
    kutu.appendChild(el('div', { sinif: 'ao-ipucu', metin: 'İpucu: Enter yeni satır ekler; birden çok satırı yapıştırırsanız her biri ayrı eklenir.' }));
    return kutu;
  }

  /** Bir seçeneğin metni değişince ona bağlı koşulları da günceller */
  function kosullariYenidenAdlandir(kaynak, eski, yeni) {
    if (!T.TIPLER[kaynak.tip] || !T.TIPLER[kaynak.tip].kosulKaynagi) return;
    durum.form.sorular.forEach(x => {
      if (x.kosul && x.kosul.soruId === kaynak.id && x.kosul.deger === eski) x.kosul.deger = yeni;
    });
  }

  /** Sonuç analizinde sorunun toplanacağı başlık */
  function boyutSecici(s) {
    const sec = el('select', {
      'data-alan': 'boyut',
      onchange: e => { if (e.target.value) s.boyut = e.target.value; else delete s.boyut; degistir(false); }
    });
    sec.appendChild(el('option', { value: '', metin: '— Genel (başlık yok)' }));
    Object.keys(T.BOYUTLAR).forEach(k => sec.appendChild(el('option', { value: k, metin: T.BOYUTLAR[k].ad })));
    sec.value = s.boyut || '';
    return el('div', { sinif: 'ao-boyut' }, [
      el('span', { sinif: 'ao-ikonlu' }, [ik('chart-column'), el('span', { metin: 'Analiz başlığı' })]), sec,
      el('span', { sinif: 'ao-ipucu', metin: 'Sonuçlarda bu sorunun puanı seçilen başlık altında (sınıf bazında) toplanır.' })
    ]);
  }

  /** "Bu soruyu yalnızca şu durumda göster" */
  function kosulDuzenleyici(s, i) {
    const oncekiler = durum.form.sorular.slice(0, i).filter(x => T.TIPLER[x.tip] && T.TIPLER[x.tip].kosulKaynagi);
    const kutu = el('div', { sinif: 'ao-kosul' });
    const acik = !!(s.kosul && s.kosul.soruId);
    kutu.appendChild(el('label', { sinif: 'ao-kutucuk' }, [
      el('input', {
        type: 'checkbox', checked: acik, disabled: !oncekiler.length && !acik, 'data-alan': 'kosul-ac',
        onchange: e => {
          if (e.target.checked) {
            const k = oncekiler[oncekiler.length - 1];
            const d = T.kosulDegerleri(k)[0];
            s.kosul = { soruId: k.id, deger: d ? d.deger : '' };
          } else s.kosul = null;
          degistir(true);
        }
      }),
      el('span', { metin: 'Bu soruyu yalnızca belirli bir yanıtta göster' }),
      !oncekiler.length && !acik ? el('span', { sinif: 'ao-ipucu', metin: ' (önce üstte tek seçim, çoklu seçim, açılır liste veya evet/hayır sorusu olmalı)' }) : null
    ]));
    if (acik) {
      const kaynakSec = el('select', {
        'data-alan': 'kosul-kaynak',
        onchange: e => {
          const k = durum.form.sorular.find(x => x.id === e.target.value);
          const d = T.kosulDegerleri(k)[0];
          s.kosul = { soruId: k.id, deger: d ? d.deger : '' };
          degistir(true);
        }
      });
      let kaynakVar = false;
      oncekiler.forEach(x => {
        if (x.id === s.kosul.soruId) kaynakVar = true;
        kaynakSec.appendChild(el('option', { value: x.id, metin: kisalt(x.baslik || '(başlıksız soru)', 60) }));
      });
      if (!kaynakVar) kaynakSec.appendChild(el('option', { value: s.kosul.soruId, metin: 'Bağlı soru bulunamadı ya da aşağıda kaldı' }));
      kaynakSec.value = s.kosul.soruId;
      const kaynak = durum.form.sorular.find(x => x.id === s.kosul.soruId);
      const degerSec = el('select', { 'data-alan': 'kosul-deger', onchange: e => { s.kosul.deger = e.target.value; degistir(true); } });
      T.kosulDegerleri(kaynak).forEach(d => degerSec.appendChild(el('option', { value: d.deger, metin: d.etiket })));
      degerSec.value = s.kosul.deger;
      kutu.appendChild(el('div', { sinif: 'ao-kosul-satir' }, [
        el('span', { metin: 'Şu soru' }), kaynakSec,
        el('span', { metin: (kaynak && kaynak.tip === 'cokluSecim') ? 'içinde' : 'için' }), degerSec,
        el('span', { metin: (kaynak && kaynak.tip === 'cokluSecim') ? 'işaretlenirse göster' : 'seçilirse göster' })
      ]));
    }
    return kutu;
  }

  // ----- Otomatik yükseklikli metin alanı -----
  function textareaOlustur(o) {
    const t = el('textarea', {
      sinif: o.sinif, placeholder: o.placeholder, maxlength: o.maxlength, rows: '1', 'data-alan': o.alan || null
    });
    t.value = o.deger || '';
    function boyutla() { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }
    t.addEventListener('input', () => {
      if (o.tekSatir && /\n/.test(t.value)) t.value = t.value.replace(/\n+/g, ' ');
      boyutla();
      o.onDegisim(t.value);
    });
    if (o.tekSatir) t.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
    requestAnimationFrame(boyutla);
    return t;
  }

  // ============================================================
  // Sağ panel: önizleme ve ayarlar
  // ============================================================
  function onizlemeyiPlanla(gecikme) {
    if (durum.sagPanel !== 'onizleme') {
      // ayarlar panelindeki denetim listesini güncel tut
      clearTimeout(onizlemeZamanlayici);
      onizlemeZamanlayici = setTimeout(() => { if (durum.gorunum === 'duzenle' && durum.sagPanel === 'ayarlar') denetimListesiniGuncelle(); }, 200);
      return;
    }
    clearTimeout(onizlemeZamanlayici);
    onizlemeZamanlayici = setTimeout(onizlemeyiCiz, gecikme === undefined ? 180 : gecikme);
  }

  function gorunumSecici(sinif) {
    const a = durum.form.ayarlar = Object.assign({ anonim: true }, durum.form.ayarlar || {});
    const gecerli = a.gorunum === 'adim' ? 'adim' : 'tek-sayfa';
    const secenek = (deger, ikon, metin) => el('button', {
      type: 'button', sinif: gecerli === deger ? 'ao-aktif' : '', 'aria-pressed': String(gecerli === deger), 'data-gorunum': deger,
      onclick: () => {
        if (a.gorunum === deger || (deger === 'tek-sayfa' && a.gorunum !== 'adim')) return;
        a.gorunum = deger;
        durum.degisti = true; ustCubukGuncelle();
        if (durum.sagPanel === 'onizleme') onizlemeyiCiz(); else ayarlarCiz();
      }
    }, [ik(ikon), el('span', { metin: metin })]);
    return el('div', { sinif: 'ao-bolumlu ' + (sinif || ''), role: 'group', 'aria-label': 'Velinin göreceği görünüm' }, [
      secenek('adim', 'panel-top', 'Soru soru'), secenek('tek-sayfa', 'rows-3', 'Tek sayfa')
    ]);
  }

  function onizlemeyiCiz() {
    if (!onizlemeAlani || durum.gorunum !== 'duzenle' || durum.sagPanel !== 'onizleme') return;
    const eski = onizlemeAlani.querySelector('.ao-telefon-ekran');
    const eskiKaydirma = eski ? eski.scrollTop : 0;
    onizlemeAlani.innerHTML = '';
    const ekran = el('div', { sinif: 'ao-telefon-ekran' });
    onizlemeAlani.appendChild(el('div', { sinif: 'ao-onizleme-ust' }, [
      gorunumSecici(),
      el('button', { type: 'button', sinif: 'ao-bag ao-ikonlu', title: 'Önizlemedeki yanıtları temizle', onclick: () => { durum.onizlemeYanitlari = {}; onizlemeyiCiz(); } }, [ik('rotate-ccw'), el('span', { metin: 'Temizle' })])
    ]));
    onizlemeAlani.appendChild(el('div', { sinif: 'ao-telefon' }, [ekran]));
    const adimMi = durum.form.ayarlar && durum.form.ayarlar.gorunum === 'adim';
    T.formuCiz(ekran, durum.form, {
      onizleme: true,
      yanitlar: durum.onizlemeYanitlari,
      vurgula: durum.seciliId,
      girisEkrani: !durum.seciliId,
      onGonder: async () => {},
      gonderMetni: adimMi ? 'Gönder (deneme)' : 'Anketi gönder (deneme)',
      tesekkurNotu: 'Önizleme: hiçbir yanıt kaydedilmedi.',
      yenidenDoldur: true
    });
    if (!adimMi) {
      ekran.scrollTop = eskiKaydirma;
      if (durum.seciliId) {
        const hedef = ekran.querySelector('[data-soru="' + durum.seciliId + '"]');
        if (hedef) {
          const ust2 = hedef.offsetTop - 50;
          if (ust2 < ekran.scrollTop || ust2 > ekran.scrollTop + ekran.clientHeight - 80) ekran.scrollTop = Math.max(0, ust2);
        }
      }
    }
  }

  let denetimKutusu = null;
  function ayarlarCiz() {
    const a = durum.form.ayarlar = Object.assign({ anonim: true, tesekkurMesaji: '' }, durum.form.ayarlar || {});
    onizlemeAlani.innerHTML = '';
    const kutu = el('div', { sinif: 'ao-ayarlar' });
    kutu.appendChild(el('h3', { metin: 'Anket ayarları' }));
    kutu.appendChild(el('div', { sinif: 'ao-alan' }, [
      el('span', { metin: 'Velinin göreceği görünüm' }),
      gorunumSecici('ao-bolumlu-genis'),
      el('small', { sinif: 'ao-ipucu', metin: 'Soru soru: her ekranda bir soru, kısa anketler ve telefon için ideal. Tek sayfa: tüm sorular alt alta, uzun anketlerde daha hızlı.' })
    ]));
    kutu.appendChild(el('label', { sinif: 'ao-anahtar ao-blok' }, [
      el('input', { type: 'checkbox', checked: a.anonim !== false, onchange: e => { a.anonim = e.target.checked; degistir(false); } }),
      el('span', { sinif: 'ao-anahtar-iz' }),
      el('span', null, [el('strong', { metin: 'Anonim anket' }), el('br'),
        el('small', { metin: 'Yanıtlar veli kimliğiyle eşleştirilmez; veliye anketin başında bu bilgi gösterilir. Kişisel veri istemeyen sorular kullanın.' })])
    ]));
    kutu.appendChild(el('label', { sinif: 'ao-alan' }, [
      el('span', { metin: 'Teşekkür mesajı (anket gönderilince gösterilir)' }),
      textareaOlustur({ sinif: 'ao-girdi', maxlength: '500', deger: a.tesekkurMesaji || '', placeholder: 'Katkınız için teşekkür ederiz.', onDegisim: v => { a.tesekkurMesaji = v; degistir(false); } })
    ]));
    kutu.appendChild(el('h3', { metin: 'Denetim' }));
    denetimKutusu = el('div', { sinif: 'ao-denetim' });
    kutu.appendChild(denetimKutusu);
    denetimListesiniGuncelle();
    kutu.appendChild(el('h3', { metin: 'Özet' }));
    const sayim = {};
    durum.form.sorular.forEach(s => { sayim[s.tip] = (sayim[s.tip] || 0) + 1; });
    kutu.appendChild(el('ul', { sinif: 'ao-ozet-liste' }, Object.keys(sayim).map(k => el('li', null, [tipKarosu(k), el('span', { metin: (T.TIPLER[k] ? T.TIPLER[k].ad : k) + ': ' + sayim[k] })]))));
    kutu.appendChild(el('p', { sinif: 'ao-ipucu', metin: 'Tahmini doldurma süresi: ~' + tahminiSure(durum.form) + ' dk' }));
    onizlemeAlani.appendChild(kutu);
  }

  function denetimListesiniGuncelle() {
    if (!denetimKutusu) return;
    const liste = denetle(durum.form);
    denetimKutusu.innerHTML = '';
    if (!liste.length) {
      denetimKutusu.appendChild(el('div', { sinif: 'ao-denetim-tamam' }, [ik('circle-check-big'), el('span', { metin: 'Sorun bulunamadı.' })]));
      return;
    }
    liste.forEach(d => denetimKutusu.appendChild(el('button', {
      type: 'button', sinif: 'ao-denetim-oge ao-' + d.duzey,
      onclick: () => { if (d.soruId) { durum.sagPanel = 'ayarlar'; durum.seciliId = d.soruId; durum.odak = '[data-soru-kart="' + d.soruId + '"] [data-alan="soru-baslik"]'; soruListesiniYenile(); } }
    }, [ik(d.duzey === 'hata' ? 'circle-x' : 'triangle-alert'), el('span', { metin: (d.no ? d.no + '. soru: ' : '') + d.mesaj })])));
  }

  function tahminiSure(form) {
    let sn = 10;
    form.sorular.forEach(s => {
      if (s.tip === 'uzunMetin') sn += 40;
      else if (s.tip === 'kisaMetin') sn += 15;
      else if (s.tip === 'matris') sn += 6 * (s.satirlar || []).length;
      else if (s.tip === 'siralama') sn += 20;
      else if (s.tip !== 'bolum') sn += 8;
    });
    return Math.max(1, Math.round(sn / 60));
  }

  /** Form denetimi: [{soruId, no, mesaj, duzey: 'hata'|'uyari'}] */
  function denetle(form) {
    const sonuc = [];
    if (!form) return sonuc;
    if (!String(form.baslik || '').trim()) sonuc.push({ soruId: null, mesaj: 'Anketin başlığı yok.', duzey: 'hata' });
    if (!SB.soruSayisi(form)) sonuc.push({ soruId: null, mesaj: 'Ankette hiç soru yok.', duzey: 'uyari' });
    const konum = {};
    form.sorular.forEach((s, i) => { konum[s.id] = i; });
    let no = 0;
    form.sorular.forEach((s, i) => {
      if (s.tip === 'bolum') return;
      no++;
      const ekle = (mesaj, duzey) => sonuc.push({ soruId: s.id, no, mesaj, duzey: duzey || 'uyari' });
      if (!String(s.baslik || '').trim()) ekle('Soru metni yazılmamış.', 'hata');
      const tip = T.TIPLER[s.tip];
      if (tip && tip.secenekli) {
        const dolu = (s.secenekler || []).filter(x => String(x).trim());
        if (dolu.length < 2) ekle('En az iki seçenek olmalı.', 'hata');
        if ((s.secenekler || []).length !== dolu.length) ekle('Boş seçenek var (velilere gösterilmez).');
        if (s.ornekSecenekler) ekle('Seçenekler örnek olarak yazıldı; okulunuza göre düzenleyin (ör. gerçek sınıf adları).');
        const kume = {};
        dolu.forEach(x => { const k = x.trim().toLocaleLowerCase('tr'); if (kume[k]) ekle('"' + x + '" seçeneği birden fazla yazılmış.'); kume[k] = 1; });
      }
      if (s.tip === 'matris') {
        if (!(s.satirlar || []).filter(x => String(x).trim()).length) ekle('Tabloda en az bir satır olmalı.', 'hata');
        if ((s.sutunlar || []).filter(x => String(x).trim()).length < 2) ekle('Tabloda en az iki sütun olmalı.', 'hata');
      }
      if (s.tip === 'cokluSecim' && s.enFazlaSecim > 0 && s.enFazlaSecim >= (s.secenekler || []).filter(Boolean).length + (s.digerSecenegi ? 1 : 0)) {
        ekle('"En fazla seçim" sınırı seçenek sayısından az olmalı (yoksa sınır anlamsız).');
      }
      if (s.kosul && s.kosul.soruId) {
        const k = form.sorular.find(x => x.id === s.kosul.soruId);
        if (!k) ekle('Bağlı olduğu soru silinmiş; koşul çalışmaz.', 'hata');
        else if (konum[k.id] > i) ekle('Bağlı olduğu soru bu sorudan sonra geliyor; yukarı taşıyın.', 'hata');
        else if (!T.kosulDegerleri(k).some(d => d.deger === s.kosul.deger)) ekle('Koşuldaki seçenek artık yok.', 'hata');
      }
    });
    return sonuc;
  }

  // ============================================================
  // Pencere, onay ve bildirim yardımcıları
  // ============================================================
  function pencereAc(ekSinif) {
    const arka = el('div', { sinif: 'ao-pencere-arka' });
    const icerik = el('div', { sinif: 'ao-pencere ' + (ekSinif || ''), role: 'dialog', 'aria-modal': 'true' });
    arka.appendChild(icerik);
    function kapat() { arka.remove(); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') kapat(); }
    arka.addEventListener('mousedown', e => { if (e.target === arka) kapat(); });
    document.addEventListener('keydown', esc);
    document.body.appendChild(arka);
    return { icerik, kapat };
  }

  function onayIste(baslik, metin, onayMetni, tehlikeli) {
    return new Promise(coz => {
      const p = pencereAc('ao-kucuk-pencere');
      const bitir = v => { p.kapat(); coz(v); };
      p.icerik.appendChild(el('h2', { metin: baslik }));
      p.icerik.appendChild(el('p', { metin: metin }));
      const onay = el('button', { sinif: 'btn ' + (tehlikeli ? 'btn-danger' : 'btn-primary'), metin: onayMetni || 'Tamam', 'data-test': 'onay', onclick: () => bitir(true) });
      p.icerik.appendChild(el('div', { sinif: 'modal-actions' }, [
        el('button', { sinif: 'btn btn-secondary', metin: 'Vazgeç', onclick: () => bitir(false) }), onay
      ]));
      onay.focus();
    });
  }

  function metinIste(baslik, metin, varsayilan) {
    return new Promise(coz => {
      const p = pencereAc('ao-kucuk-pencere');
      const bitir = v => { p.kapat(); coz(v); };
      const girdi = el('input', { type: 'text', sinif: 'ao-girdi', value: varsayilan || '', maxlength: '200', 'data-test': 'metin-girdi',
        onkeydown: e => { if (e.key === 'Enter') bitir(girdi.value); } });
      p.icerik.appendChild(el('h2', { metin: baslik }));
      p.icerik.appendChild(el('p', { metin: metin }));
      p.icerik.appendChild(girdi);
      p.icerik.appendChild(el('div', { sinif: 'modal-actions' }, [
        el('button', { sinif: 'btn btn-secondary', metin: 'Vazgeç', onclick: () => bitir(null) }),
        el('button', { sinif: 'btn btn-primary', metin: 'Kaydet', 'data-test': 'onay', onclick: () => bitir(girdi.value) })
      ]));
      girdi.focus(); girdi.select();
    });
  }

  let bildirimKutusu = null;
  function bildir(metin, tur, eylem) {
    if (!bildirimKutusu || !document.body.contains(bildirimKutusu)) {
      bildirimKutusu = el('div', { sinif: 'ao-bildirimler', 'aria-live': 'polite' });
      document.body.appendChild(bildirimKutusu);
    }
    const b = el('div', { sinif: 'ao-bildirim ao-bildirim-' + (tur || 'bilgi') }, [el('span', { metin })]);
    if (eylem) b.appendChild(el('button', { type: 'button', metin: eylem.metin, onclick: () => { eylem.is(); b.remove(); } }));
    bildirimKutusu.appendChild(b);
    while (bildirimKutusu.children.length > 3) bildirimKutusu.firstChild.remove();
    setTimeout(() => b.remove(), tur === 'hata' ? 8000 : 5000);
  }

  /** Sekme yeniden açıldığında liste görünümündeyse kayıtları tazeler */
  function sekmeAcildi() {
    if (durum.depo && durum.gorunum === 'liste' && !durum.yukleniyor) listeyiYukle();
  }

  function kaydedilmemisVarMi() { return durum.gorunum === 'duzenle' && durum.degisti; }

  /** Oturum kapanınca açık formu ve listeyi bellekten temizler */
  function sifirla() {
    durum.gorunum = 'liste';
    durum.form = null; durum.aktifId = null; durum.seciliId = null;
    durum.degisti = false; durum.kayitlar = [];
    if (durum.kapsayici) durum.kapsayici.innerHTML = '';
  }

  kok.AnketOlusturucu = {
    baslat,
    sekmeAcildi,
    kaydedilmemisVarMi,
    sifirla,
    denetle,
    _durum: durum // test için
  };
})(typeof window !== 'undefined' ? window : globalThis);

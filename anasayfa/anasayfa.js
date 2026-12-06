/* ZEKY Anket — tanıtım sayfası etkileşimleri
   Gerçek anket motorunu (olusturucu/anket-soru-tipleri.js) ve şablonları kullanır.
   Hiçbir yanıt kaydedilmez; sonuç paneli örnek veriyle çalışır. */
{
  const T = window.AnketSoruTipleri;
  const SB = window.AnketSablonlari;
  const el = T.el;

  // ---------- Kahraman: canlı anket + canlı sonuç ----------
  // Örnek dağılım: 0..10 puan için yanıt sayıları (gerçek okul verisi değildir)
  const ORNEK_DAGILIM = [0, 0, 1, 0, 1, 2, 2, 4, 7, 12, 15];

  const kahramanFormu = SB.sablondanForm('nabiz');
  const npsSoru = kahramanFormu.sorular.find(s => s.tip === 'nps');
  npsSoru.baslik = 'Okulumuzu bir yakınınıza önerme olasılığınız nedir?'; // tanıtımda okul adı geçmesin
  const acikSorular = kahramanFormu.sorular.filter(s => s.tip === 'uzunMetin');
  const kahramanKutu = document.getElementById('kahramanForm');
  const kahramanYanitlari = {};

  function grupSinifi(puan) { return puan <= 6 ? 'n-elestiren' : puan <= 8 ? 'n-pasif' : 'n-destekci'; }

  function sonucuCiz() {
    const sizin = kahramanYanitlari[npsSoru.id];
    const dagilim = ORNEK_DAGILIM.slice();
    if (typeof sizin === 'number') dagilim[sizin]++;
    const toplam = dagilim.reduce((a, b) => a + b, 0);
    const destekci = dagilim[9] + dagilim[10];
    const elestiren = dagilim.slice(0, 7).reduce((a, b) => a + b, 0);
    const nps = Math.round(((destekci - elestiren) / toplam) * 100);
    document.getElementById('npsPuan').textContent = (nps > 0 ? '+' : '') + nps;
    document.getElementById('npsYanit').textContent = toplam + ' yanıt' + (typeof sizin === 'number' ? ', sizinki dahil' : '');

    const kutu = document.getElementById('npsDagilim');
    const enCok = Math.max(...dagilim);
    if (!kutu.children.length) {
      for (let i = 0; i <= 10; i++) {
        const c = el('div', { sinif: 'nps-cubuk' }, [el('i', { sinif: grupSinifi(i) }), el('b', { metin: String(i) })]);
        kutu.appendChild(c);
      }
    }
    [...kutu.children].forEach((c, i) => {
      c.querySelector('i').style.height = Math.max(2, (dagilim[i] / enCok) * 100) + '%';
      c.classList.toggle('siz', sizin === i);
      const eski = c.querySelector('em');
      if (eski) eski.remove();
      if (sizin === i) c.appendChild(el('em', { metin: 'Siz' }));
      c.title = i + ' puan: ' + dagilim[i] + ' yanıt';
    });

    const acik = document.getElementById('acikYanit');
    [...acik.querySelectorAll('.yanit-kart')].forEach(k => k.remove());
    const aciklama = acik.querySelector('.soluk');
    let varMi = false;
    acikSorular.forEach(s => {
      const metin = String(kahramanYanitlari[s.id] || '').trim();
      if (!metin) return;
      varMi = true;
      acik.appendChild(el('div', { sinif: 'yanit-kart' }, [el('small', { metin: s.baslik }), document.createTextNode(metin)]));
    });
    aciklama.style.display = varMi ? 'none' : '';
  }

  function kahramaniCiz() {
    T.formuCiz(kahramanKutu, kahramanFormu, {
      gorunum: 'adim',
      girisEkrani: false,
      yanitlar: kahramanYanitlari,
      onDegisim: sonucuCiz,
      onGonder: async () => {},
      tesekkurNotu: 'Bu bir örnek anketti; yanıtınız hiçbir yere kaydedilmedi. Sonucun nasıl göründüğüne yandan bakabilirsiniz.',
      yenidenDoldur: true
    });
  }

  kahramaniCiz();
  sonucuCiz();

  // ---------- Şablon listesi + önizleme ----------
  const sablonListe = document.getElementById('sablonListe');
  const sablonKutu = document.getElementById('sablonForm');
  const sira = ['donem-sonu', 'yil-sonu', 'uyum', 'orman-okulu', 'brans', 'beslenme', 'etkinlik', 'nabiz'];
  const sablonlar = sira.map(k => SB.liste.find(t => t.kod === k)).filter(Boolean)
    .concat(SB.liste.filter(t => sira.indexOf(t.kod) === -1));

  function sablonGoster(kod) {
    T.formuCiz(sablonKutu, SB.sablondanForm(kod), { yanitlar: {} });
    sablonKutu.scrollTop = 0;
    [...sablonListe.querySelectorAll('button')].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kod === kod)));
  }

  sablonlar.forEach(t => {
    const f = SB.sablondanForm(t.kod);
    sablonListe.appendChild(el('li', null, [el('button', {
      type: 'button', 'data-kod': t.kod, 'aria-pressed': 'false', onclick: () => sablonGoster(t.kod)
    }, [
      el('span', { sinif: 'sablon-simge', 'aria-hidden': 'true' }, [T.ikon(t.ikon || 'file-text')]),
      el('span', { sinif: 'sablon-ad', metin: t.ad }),
      el('span', { sinif: 'sablon-meta', metin: SB.soruSayisi(f) + ' soru, ' + t.sure.replace('~', 'yaklaşık ') }),
      el('span', { sinif: 'sablon-ozet', metin: t.ozet })
    ])]));
  });
  sablonGoster(sablonlar[0].kod);

  // ---------- Soru tipi gezgini: her tip velinin göreceği haliyle ----------
  const ORNEK_SORULAR = {
    kisaMetin:  { baslik: 'Çocuğunuz evde en çok hangi oyunu oynuyor?' },
    uzunMetin:  { baslik: 'Bu dönem sınıfta en çok neyi beğendiniz?' },
    tekSecim:   { baslik: 'Sınıftaki gelişmelerden ne sıklıkla haberdar oldunuz?', secenekler: ['Her gün', 'Haftada birkaç kez', 'Haftada bir', 'Daha seyrek'] },
    cokluSecim: { baslik: 'Çocuğunuzda en çok hangi alanlarda gelişim gördünüz?', secenekler: ['Öz bakım', 'Dil ve iletişim', 'Arkadaşlık', 'Motor beceriler', 'Özgüven'], enFazlaSecim: 3 },
    acilirListe:{ baslik: 'Çocuğunuzun yaşı', secenekler: ['2 yaş', '3 yaş', '4 yaş', '5 yaş'] },
    evetHayir:  { baslik: 'Orman okulu günleri için hazırlık bilgisi yeterli mi?' },
    siralama:   { baslik: 'Sizin için en önemli olanları sıralayın.', secenekler: ['Güvenlik', 'Öğretmen ilgisi', 'Beslenme', 'Açık hava zamanı'] },
    yildiz:     { baslik: 'Bu dönemi genel olarak nasıl değerlendirirsiniz?' },
    ifade:      { baslik: 'Çocuğunuz uyum haftalarını nasıl geçirdi?' },
    olcek:      { baslik: 'Çocuğunuzu sınıfına bırakırken içiniz ne kadar rahat?', olcek: { min: 1, max: 10, solEtiket: 'Hiç rahat değilim', sagEtiket: 'Tamamen rahatım' } },
    nps:        { baslik: 'Okulumuzu bir yakınınıza önerme olasılığınız nedir?' },
    matris:     { baslik: 'Aşağıdaki alanlardan memnuniyetiniz', satirlar: ['Yemekler', 'Temizlik', 'İletişim'] },
    tarih:      { baslik: 'Veli görüşmesi için uygun olduğunuz gün' }
  };
  const tipListe = document.getElementById('tipListe');
  const tipSahne = document.getElementById('tipSahne');
  const tipNot = document.getElementById('tipNot');
  const tipDugmeleri = {};
  function tipGoster(k, odak) {
    const soru = Object.assign(T.varsayilanSoru(k), ORNEK_SORULAR[k] || {}, { id: 'ornek_' + k });
    T.formuCiz(tipSahne, { baslik: '', sorular: [soru], ayarlar: { anonim: true } }, { gorunum: 'tek-sayfa', baslikGizle: true, yanitlar: {} });
    tipNot.textContent = T.TIPLER[k].ad + ': ' + T.TIPLER[k].aciklama + '.';
    Object.keys(tipDugmeleri).forEach(x => {
      tipDugmeleri[x].setAttribute('aria-selected', String(x === k));
      tipDugmeleri[x].tabIndex = x === k ? 0 : -1;
    });
    if (odak) tipDugmeleri[k].focus();
  }
  const tipSirasi = Object.keys(T.TIPLER).filter(k => !T.TIPLER[k].soruDegil);
  T.GRUP_SIRASI.forEach(g => {
    const kodlar = tipSirasi.filter(k => T.TIPLER[k].grup === g);
    if (!kodlar.length) return;
    tipListe.appendChild(el('div', { sinif: 'gezgin-grup g-' + T.GRUPLAR[g].kod, metin: g === 'Diğer' ? 'Tarih' : g === 'Metin' ? 'Yazılı yanıt' : g }));
    kodlar.forEach(k => {
      const d = el('button', {
        type: 'button', role: 'tab', sinif: 'gezgin-tip g-' + T.grupKodu(k), 'aria-selected': 'false', 'data-tip': k,
        onclick: () => tipGoster(k),
        onkeydown: e => {
          const i = tipSirasi.indexOf(k);
          if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); tipGoster(tipSirasi[(i + 1) % tipSirasi.length], true); }
          if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); tipGoster(tipSirasi[(i - 1 + tipSirasi.length) % tipSirasi.length], true); }
        }
      }, [el('span', { sinif: 'tip-karo' }, [T.ikon(T.TIPLER[k].ikon)]), el('span', { metin: T.TIPLER[k].ad })]);
      tipDugmeleri[k] = d;
      tipListe.appendChild(d);
    });
  });
  tipGoster('ifade');

  // Başlıklardaki ikon yerleri
  document.querySelectorAll('.ikon-yer[data-ikon]').forEach(y => y.appendChild(T.ikon(y.dataset.ikon)));

  // ---------- Sınıf bazında değerlendirme (örnek veri) ----------
  const ORNEK_SINIFLAR = [
    { ad: 'A sınıfı', yanit: 18, puan: { 'Dönem': 88, 'Sınıf süreçleri': 82, 'Sınıf ekibi': 91 } },
    { ad: 'B sınıfı', yanit: 15, puan: { 'Dönem': 84, 'Sınıf süreçleri': 71, 'Sınıf ekibi': 86 } },
    { ad: 'C sınıfı', yanit: 3, puan: null }
  ];
  const RENK = { 'Dönem': 'renk-donem', 'Sınıf süreçleri': 'renk-sinif', 'Sınıf ekibi': 'renk-ekip' };
  const bloklar = document.getElementById('sinifBloklar');
  ORNEK_SINIFLAR.forEach(s => {
    const blok = el('div', { sinif: 'sinif-blok' + (s.puan ? '' : ' gizli-sinif') }, [
      el('h4', null, [document.createTextNode(s.ad), el('span', { metin: s.yanit + ' yanıt' })])
    ]);
    Object.keys(RENK).forEach(b => {
      const deger = s.puan ? s.puan[b] : null;
      const iz = el('div', { sinif: 'olcum-iz' }, [el('i', { sinif: RENK[b], stil: 'width:' + (deger || 0) + '%' })]);
      blok.appendChild(el('div', { sinif: 'olcum' }, [el('span', { metin: b }), iz, el('b', { metin: deger === null ? '–' : String(deger) })]));
    });
    if (!s.puan) blok.appendChild(el('p', { sinif: 'gizli-not', metin: 'Yanıt sayısı az olduğu için bu sınıfın sonucu ayrıca gösterilmiyor; okul geneline katılıyor.' }));
    bloklar.appendChild(blok);
  });
}

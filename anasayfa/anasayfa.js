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
  let kahramanYanitlari = {};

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
    const denetci = T.formuCiz(kahramanKutu, kahramanFormu, {
      yanitlar: kahramanYanitlari,
      onDegisim: sonucuCiz
    });
    const gonder = el('button', {
      type: 'button', sinif: 'af-gonder', metin: 'Gönder',
      onclick: () => {
        if (denetci.dogrula().length) return;
        kahramanKutu.innerHTML = '';
        kahramanKutu.appendChild(el('div', { sinif: 'af-form' }, [el('div', { sinif: 'af-kart af-tesekkur' }, [
          el('div', { sinif: 'af-tesekkur-simge', metin: '🌼' }),
          el('h2', { metin: 'Teşekkürler!' }),
          el('p', { metin: 'Bu bir örnek anketti; yanıtınız hiçbir yere kaydedilmedi. Sonucun yanda nasıl göründüğüne bakabilirsiniz.' }),
          el('button', { type: 'button', sinif: 'af-gonder', metin: 'Yeniden doldur', onclick: () => { kahramanYanitlari = {}; kahramaniCiz(); sonucuCiz(); } })
        ])]));
      }
    });
    kahramanKutu.querySelector('.af-form').appendChild(el('div', { sinif: 'af-gonder-alani' }, [gonder]));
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
      el('span', { sinif: 'sablon-simge', 'aria-hidden': 'true', metin: t.simge }),
      el('span', { sinif: 'sablon-ad', metin: t.ad }),
      el('span', { sinif: 'sablon-meta', metin: SB.soruSayisi(f) + ' soru, ' + t.sure.replace('~', 'yaklaşık ') }),
      el('span', { sinif: 'sablon-ozet', metin: t.ozet })
    ])]));
  });
  sablonGoster(sablonlar[0].kod);

  // ---------- Soru tipleri ----------
  const tipListe = document.getElementById('tipListe');
  Object.keys(T.TIPLER).filter(k => !T.TIPLER[k].soruDegil).forEach(k => {
    const t = T.TIPLER[k];
    tipListe.appendChild(el('span', { sinif: 'tip' }, [el('strong', { metin: t.ad }), el('span', { metin: t.aciklama })]));
  });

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

/* ============================================================
   Bir Çiçek Koleji — Anket formu depolama katmanı
   ------------------------------------------------------------
   Formlar ve okulun kendi şablonları, mevcut Firestore kuralına
   uygun olarak `anket_kampanyalari` koleksiyonunda tutulur:
     tur: 'form'   → anket formu (taslak)
     tur: 'sablon' → okulun kaydettiği şablon
   Her ikisi de aktif: false olarak yazılır; böylece veli anket
   sayfası (aktif == true sorgusu) ve panodaki aktif kampanya sayısı
   bu kayıtlardan etkilenmez. Kural değişikliği gerektirmez:
   yazma = admin / yönetim / koordinatör, okuma = giriş yapmış kullanıcı.
   ============================================================ */
(function (kok) {
  'use strict';

  const KOLEKSIYON = 'anket_kampanyalari';
  const TURLER = ['form', 'sablon'];

  function zamanMs(v) {
    if (!v) return 0;
    if (typeof v.toMillis === 'function') return v.toMillis();
    if (v.seconds) return v.seconds * 1000;
    if (typeof v === 'number') return v;
    const t = Date.parse(v);
    return isNaN(t) ? 0 : t;
  }

  /** Firestore'a yazılmadan önce form verisini temizler (yalnızca bilinen alanlar) */
  function kayitVerisi(form) {
    const temiz = JSON.parse(JSON.stringify({
      tur: form.tur === 'sablon' ? 'sablon' : 'form',
      baslik: String(form.baslik || '').slice(0, 200),
      aciklama: String(form.aciklama || '').slice(0, 2000),
      sorular: form.sorular || [],
      ayarlar: form.ayarlar || {},
      kaynakSablon: form.kaynakSablon || null,
      surum: 1
    }));
    temiz.aktif = false;
    temiz.ad = temiz.baslik || 'Başlıksız anket'; // eski kampanya ekranlarında görünen ad alanı
    return temiz;
  }

  function hataMesaji(err) {
    const kod = err && (err.code || '');
    if (kod === 'permission-denied' || /permission/i.test(String(err && err.message))) {
      return 'Bu hesabın anket kaydetme yetkisi yok. Admin, müdür veya eğitim koordinatörü hesabıyla giriş yapın.';
    }
    if (kod === 'unavailable') return 'İnternet bağlantısı yok gibi görünüyor. Bağlantı gelince tekrar deneyin.';
    return 'Kaydedilemedi: ' + ((err && err.message) || err);
  }

  /** Canlı Firestore deposu (firebase compat SDK) */
  function firestoreDeposu(db, auth) {
    const fs = kok.firebase && kok.firebase.firestore;
    const sunucuZamani = () => fs.FieldValue.serverTimestamp();
    const kim = () => (auth && auth.currentUser && auth.currentUser.email) || null;
    return {
      ad: 'firestore',
      async listele() {
        const snap = await db.collection(KOLEKSIYON).where('tur', 'in', TURLER).get();
        const liste = [];
        snap.forEach(d => liste.push(Object.assign({ id: d.id }, d.data())));
        liste.sort((a, b) => zamanMs(b.guncelleme) - zamanMs(a.guncelleme));
        return liste;
      },
      async getir(id) {
        const d = await db.collection(KOLEKSIYON).doc(id).get();
        if (!d.exists) return null;
        const v = d.data();
        if (TURLER.indexOf(v.tur) === -1) return null;
        return Object.assign({ id: d.id }, v);
      },
      async kaydet(id, form) {
        const veri = kayitVerisi(form);
        veri.guncelleme = sunucuZamani();
        veri.guncelleyen = kim();
        if (id) {
          await db.collection(KOLEKSIYON).doc(id).update(veri);
          return id;
        }
        veri.olusturma = sunucuZamani();
        veri.olusturan = kim();
        const ref = await db.collection(KOLEKSIYON).add(veri);
        return ref.id;
      },
      async sil(id) {
        const mevcut = await this.getir(id);
        if (!mevcut) throw new Error('Yalnızca anket formları ve şablonlar silinebilir.');
        await db.collection(KOLEKSIYON).doc(id).delete();
      },
      hataMesaji
    };
  }

  /** Önizleme/demo deposu: tarayıcı belleğinde çalışır, Firestore'a dokunmaz */
  function yerelDepo() {
    const ANAHTAR = 'bcka_anket_demo_formlar';
    let bellek = {};
    try { bellek = JSON.parse(localStorage.getItem(ANAHTAR) || '{}') || {}; } catch (e) { bellek = {}; }
    function yaz() { try { localStorage.setItem(ANAHTAR, JSON.stringify(bellek)); } catch (e) { /* önizlemede depolama kapalı olabilir */ } }
    return {
      ad: 'yerel',
      async listele() {
        return Object.keys(bellek).map(id => Object.assign({ id }, bellek[id]))
          .sort((a, b) => zamanMs(b.guncelleme) - zamanMs(a.guncelleme));
      },
      async getir(id) { return bellek[id] ? Object.assign({ id }, JSON.parse(JSON.stringify(bellek[id]))) : null; },
      async kaydet(id, form) {
        const veri = kayitVerisi(form);
        const simdi = Date.now();
        veri.guncelleme = simdi;
        veri.guncelleyen = 'önizleme';
        if (!id) { id = 'demo_' + simdi.toString(36); veri.olusturma = simdi; veri.olusturan = 'önizleme'; }
        else { veri.olusturma = (bellek[id] && bellek[id].olusturma) || simdi; }
        bellek[id] = veri;
        yaz();
        return id;
      },
      async sil(id) { delete bellek[id]; yaz(); },
      hataMesaji
    };
  }

  kok.AnketDepo = { KOLEKSIYON, TURLER, firestoreDeposu, yerelDepo, zamanMs, kayitVerisi };
})(typeof window !== 'undefined' ? window : globalThis);

'use strict';
// Web sürümüne özel giriş ekranı ve uygulama kayıt işlemleri
window.girisEkrani = function () {
  document.body.classList.remove('misafir');
  kapatHepsi();
  $('#menu').innerHTML = ''; $('#filigran').style.backgroundImage = 'url("logo.png")';
  $('#ust').innerHTML = '<img src="logo.png" alt="Dernek logosu"><h1>Ilgaz Süleymanhacılar Köyü Yardımlaşma Dayanışma ve Kalkındırma Derneği</h1>';
  const g = DriveOturum.bagli();
  const yenileGerek = !g && DriveOturum.hatirlanan();
  $('#ana').innerHTML = g
    ? `<div class="kart giris"><h2>Giriş</h2><p class="soluk">Google hesabı: <b>${esc(g)}</b> bağlı</p><form>${formHtml([['ad', 'Kullanıcı adı'], ['sifre', 'Şifre', 'password']])}<button class="ana">Giriş yap</button></form><p><button class="kucuk" id="gdegis">Başka Google hesabıyla bağlan</button></p><p class="soluk">Yönetici hesabı veri işleyebilir; diğer kullanıcılar yalnızca görüntüler.</p></div>`
    : `<div class="kart giris"><h2>Dernek verilerine bağlan</h2><p>${yenileGerek ? 'Google bağlantısı yenilenmeli: ' + esc(DriveOturum.hatirlanan()) : 'Verilerin bulunduğu Google hesabıyla (veya verinin paylaşıldığı hesapla) bağlanın.'}</p><button class="ana" id="gbaglan">Google ile bağlan</button>${yenileGerek ? ' <button class="kucuk" id="gdegis2">Başka hesap</button>' : ''}<p class="soluk">Ardından dernek programındaki kullanıcı adı ve şifrenizle giriş yapacaksınız.</p></div>`;
  const f = $('#ana form');
  if (f) {
    f.onsubmit = async e => {
      e.preventDefault(); const b = f.querySelector('.ana'); b.disabled = true;
      try { const r = await api('giris', oku(f)); token = r.token; ben = r; await yukle(); sayfa = 'ozet'; ciz(); }
      catch {} finally { b.disabled = false; }
    };
    $('#gdegis').onclick = () => { DriveOturum.kopar(); girisEkrani(); };
  } else {
    const gd2 = $('#gdegis2'); if (gd2) gd2.onclick = () => { DriveOturum.kopar(); girisEkrani(); };
    $('#gbaglan').onclick = async e => {
      e.target.disabled = true;
      try { await DriveOturum.baglan(); girisEkrani(); } catch (x) { bildir(x.message); } finally { e.target.disabled = false; }
    };
  }
};
// Uygulama olarak yükleme (Android Chrome: gerçek yükleme düğmesi; iPhone: yönerge)
let yukleOlay = null;
const kurulu = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone;
function yukleKutusu() {
  const a = $('#ana .giris'); if (!a || kurulu() || $('#yukleKutu')) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const d = document.createElement('div'); d.id = 'yukleKutu'; d.className = 'soluk'; d.style.marginTop = '14px';
  d.innerHTML = yukleOlay ? '<button class="ana" id="yukle">📲 Uygulamayı yükle</button>'
    : ios ? 'iPhone: Safari\'de <b>Paylaş</b> simgesi → <b>Ana Ekrana Ekle</b>.'
    : 'Ana ekrana eklemek için Chrome menüsünde (⋮) <b>Uygulamayı yükle</b> seçeneğini kullanın.';
  a.appendChild(d);
  const b = $('#yukle'); if (b) b.onclick = async () => { yukleOlay.prompt(); await yukleOlay.userChoice.catch(() => {}); yukleOlay = null; d.remove(); };
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); yukleOlay = e; const k = $('#yukleKutu'); if (k) k.remove(); yukleKutusu(); });
const _ge = window.girisEkrani; window.girisEkrani = function () { _ge(); yukleKutusu(); };
girisEkrani();
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

// Dar ekranda geniş tablolar (kasa, toplantı vb.) alt satıra kayıp bozulmasın: sütunlar korunur, tablo ekrana sığacak kadar küçülür
(function () {
  let t = 0;
  function sigdir() {
    document.querySelectorAll('.kaydir').forEach(k => {
      const tb = k.querySelector('table'); if (!tb || k.closest('#liste')) return;
      tb.style.zoom = 1;
      if (innerWidth > 760) return;
      const g = tb.scrollWidth, c = k.clientWidth;
      if (g > c + 1) tb.style.zoom = Math.max(0.5, c / g).toFixed(3);
    });
  }
  const tetik = () => { clearTimeout(t); t = setTimeout(sigdir, 60); };
  new MutationObserver(tetik).observe(document.body, { childList: true, subtree: true });
  addEventListener('resize', tetik); addEventListener('orientationchange', tetik);
})();

// Toplantı, etkinlik, kasa vb. tablolarda satıra dokununca okunaklı ayrıntı ekranı
document.addEventListener('click', e => {
  const tr = e.target.closest('.kaydir tbody tr'); if (!tr || !WEB || e.target.closest('button,a,input,select')) return;
  if (tr.closest('#liste') || tr.closest('.perde') || tr.dataset.id) return;
  const tab = tr.closest('table'), th = [...tab.querySelectorAll('thead th')], td = [...tr.children];
  if (td.length < 2 || td.length !== th.length) return;
  const al = [];
  td.forEach((c, i) => {
    const b = th[i].textContent.trim(); if (!b || b === 'Sıra') return;
    const k = c.cloneNode(true); k.querySelectorAll('button:not([data-ek])').forEach(x => x.remove());
    if (!k.textContent.trim() && !k.querySelector('[data-ek]')) return;
    al.push([b, k]);
  });
  const al1 = x => (al.find(a => a[0] === x) || [0, { textContent: '' }])[1].textContent.trim();
  const baslik = [al1('Tarih'), al1('Konu') || al1('Etkinlik türü') || al1('Tür') || al1('Açıklama').slice(0, 40)].filter(Boolean).join(' — ') || 'Ayrıntı';
  const k = kutu(baslik, '<div class="ayr"></div>');
  const dl = k.querySelector('.ayr');
  al.forEach(([b, c]) => { const d = document.createElement('div'), h = document.createElement('b'), s = document.createElement('span'); h.textContent = b; s.append(...c.childNodes); d.append(h, s); dl.append(d); });
  dl.querySelectorAll('[data-ek]').forEach(b => b.onclick = () => api('ekAc', { dosya: b.dataset.ek }));
}, true);

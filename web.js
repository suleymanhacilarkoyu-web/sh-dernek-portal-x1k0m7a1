'use strict';
// Web sürümüne özel giriş ekranı ve uygulama kayıt işlemleri
window.girisEkrani = function () {
  document.body.classList.remove('misafir');
  kapatHepsi();
  $('#menu').innerHTML = ''; $('#filigran').style.backgroundImage = 'url("logo.png")';
  $('#ust').innerHTML = '<img src="logo.png" alt="Dernek logosu"><h1>Ilgaz Süleymanhacılar Köyü Yardımlaşma Dayanışma ve Kalkındırma Derneği</h1>';
  const g = DriveOturum.bagli();
  $('#ana').innerHTML = g
    ? `<div class="kart giris"><h2>Giriş</h2><p class="soluk">Google hesabı: <b>${esc(g)}</b> bağlı</p><form>${formHtml([['ad', 'Kullanıcı adı'], ['sifre', 'Şifre', 'password']])}<button class="ana">Giriş yap</button></form><p><button class="kucuk" id="gdegis">Başka Google hesabıyla bağlan</button></p><p class="soluk">Yönetici hesabı veri işleyebilir; diğer kullanıcılar yalnızca görüntüler.</p></div>`
    : `<div class="kart giris"><h2>Dernek verilerine bağlan</h2><p>Verilerin bulunduğu Google hesabıyla (veya verinin paylaşıldığı hesapla) bağlanın.</p><button class="ana" id="gbaglan">Google ile bağlan</button><p class="soluk">Ardından dernek programındaki kullanıcı adı ve şifrenizle giriş yapacaksınız.</p></div>`;
  const f = $('#ana form');
  if (f) {
    f.onsubmit = async e => {
      e.preventDefault(); const b = f.querySelector('.ana'); b.disabled = true;
      try { const r = await api('giris', oku(f)); token = r.token; ben = r; await yukle(); sayfa = 'ozet'; ciz(); }
      catch {} finally { b.disabled = false; }
    };
    $('#gdegis').onclick = () => { DriveOturum.kopar(); girisEkrani(); };
  } else {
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

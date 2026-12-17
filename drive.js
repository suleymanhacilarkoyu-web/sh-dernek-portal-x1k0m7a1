'use strict';
// Web sürümünün "sanal sunucusu": bilgisayardaki programın (exe) yaptığı işi
// Google Drive'daki veri.json üzerinde tarayıcıdan yapar. Arayüz kodu (app.js, moduller.js)
// exe ile aynıdır; fetch('/api/...') çağrıları burada karşılanır.
window.DERNEK_WEB = true;
(() => {
  const _fetch = window.fetch.bind(window);
  const C = Object.assign(
    { CLIENT_ID: '', KLASOR_ADI: 'DernekVerileri', KLASOR_ID: '', DRIVE_BASE: 'https://www.googleapis.com', TEST_TOKEN: '' },
    window.DERNEK_CONFIG || {}, window.DERNEK_TEST || {});
  const SCOPE = 'https://www.googleapis.com/auth/drive';
  const BAYAT = 120; // exe ile aynı: 120 sn işaret vermeyen oturum ölü sayılır
  const JSONH = { 'Content-Type': 'application/json' };
  const HAFIZA = 'dernekGoogleHesap';
  const hGet = () => { try { return localStorage.getItem(HAFIZA) || ''; } catch { return ''; } };
  const hSet = v => { try { v ? localStorage.setItem(HAFIZA, v) : localStorage.removeItem(HAFIZA); } catch {} };
  const S = { veriId: '', veriZ: 0, logK: '', glogSon: 0, acik: [], yenile: false, token: '', bitis: 0, email: hGet(), klasor: '', alt: {}, yedekGun: '', kilitId: '' };
  let O = null, kickMsg = '', kuyruk = Promise.resolve();

  const hata = (kod, mesaj) => Object.assign(new Error(mesaj), { kod });
  const iki = n => String(n).padStart(2, '0');
  const fmt = d => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())} ${iki(d.getHours())}:${iki(d.getMinutes())}:${iki(d.getSeconds())}`;
  const simdi = () => fmt(new Date());
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const yeniId = () => hex(crypto.getRandomValues(new Uint8Array(12)));
  const bekle = ms => new Promise(r => setTimeout(r, ms));
  const qk = s => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const cihaz = () => 'Web (' + (navigator.userAgentData?.platform || navigator.platform || 'tarayıcı') + ')';
  const sirala = f => { const p = kuyruk.then(f); kuyruk = p.catch(() => {}); return p; };

  // exe ile aynı parola özeti: PBKDF2-SHA256, 200000 tur, tuz = metnin baytları
  async function ozet(parola, tuz) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(parola), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(tuz || ''), iterations: 200000 }, k, 256));
  }

  // ---------- Google oturumu ----------
  async function gisHazir() {
    for (let i = 0; i < 60; i++) { if (window.google?.accounts?.oauth2) return; await bekle(100); }
    throw hata(503, 'Google bileşeni yüklenemedi. İnternet bağlantınızı kontrol edin.');
  }
  async function jeton(prompt) {
    if (C.TEST_TOKEN) { S.token = C.TEST_TOKEN; S.bitis = Date.now() + 3.5e6; return; }
    if (!C.CLIENT_ID || /^BURAYA/.test(C.CLIENT_ID)) throw hata(500, 'config.js içine Google Client ID yazılmamış (rehbere bakın).');
    await gisHazir();
    await new Promise((res, rej) => {
      const t = setTimeout(() => rej(hata(401, 'Google yanıt vermedi.')), prompt === '' ? 10000 : 180000);
      const tc = google.accounts.oauth2.initTokenClient({
        client_id: C.CLIENT_ID, scope: SCOPE, login_hint: S.email || undefined,
        callback: r => {
          clearTimeout(t);
          if (r.error) return rej(hata(401, 'Google bağlantısı reddedildi: ' + r.error));
          S.token = r.access_token; S.bitis = Date.now() + (r.expires_in - 120) * 1000; res();
        },
        error_callback: () => { clearTimeout(t); rej(hata(401, 'Google penceresi kapatıldı veya engellendi.')); }
      });
      tc.requestAccessToken({ prompt });
    });
  }

  async function drive(yol, o = {}) {
    if (!S.token || Date.now() > S.bitis) {
      try { await jeton(''); } catch { S.token = ''; throw hata(401, 'Google oturumunuzun süresi doldu. Çıkış yapıp yeniden bağlanın.'); }
    }
    const r = await _fetch(C.DRIVE_BASE + yol, { method: o.method || 'GET', body: o.body, headers: { Authorization: 'Bearer ' + S.token, ...(o.headers || {}) } });
    if (r.status === 401 && !o.yeniden) {
      S.token = '';
      return drive(yol, { ...o, yeniden: true });
    }
    if (!r.ok) {
      let m = '', rs = ''; try { const j = (await r.json()).error; m = j.message; rs = j.errors?.[0]?.reason || ''; } catch {}
      if (r.status === 403 && (rs === 'cannotDownloadFile' || /cannot be downloaded/i.test(m))) throw hata(403, 'Veri sahibi Drive paylaşımında indirmeyi kapatmış. Veri hesabında klasöre sağ tık → Paylaş → sağ üstteki dişli (ayarlar) → "Görüntüleyenler ve yorum yapanlar indirme, yazdırma ve kopyalama seçeneğini görebilir" kutusunu işaretleyin (veri.json için de aynısı).');
      if (r.status === 403) throw hata(403, 'Bu Google hesabının bu işlem için yetkisi yok (yazmak için klasörün "Düzenleyen" olarak paylaşılması gerekir). ' + m);
      if (r.status === 401) throw hata(401, 'Google oturumunuzun süresi doldu. Çıkış yapıp yeniden bağlanın.');
      throw hata(502, `Google Drive hatası (${r.status}) ${m}`);
    }
    if (o.ham) return r;
    return r.status === 204 ? null : r.json();
  }
  const metin = async yol => (await drive(yol, { ham: true })).text();
  const enc = encodeURIComponent;
  async function ara(q) {
    const r = await drive('/drive/v3/files?q=' + enc(q) + '&fields=' + enc('files(id,name,modifiedTime,parents)') + '&orderBy=' + enc('modifiedTime desc') + '&pageSize=100');
    return r.files || [];
  }
  function cokluParca(meta, icerik, mime) {
    const b = 'dernek' + yeniId();
    return {
      body: new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: ${mime}\r\n\r\n`, icerik, `\r\n--${b}--`]),
      headers: { 'Content-Type': 'multipart/related; boundary=' + b }
    };
  }
  async function olustur(ad, icerik, mime, ust) {
    const p = cokluParca({ name: ad, parents: [ust] }, icerik, mime);
    return drive('/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', ...p });
  }
  const guncelle = (id, govde) => drive('/upload/drive/v3/files/' + id + '?uploadType=media', { method: 'PATCH', body: govde, headers: JSONH });

  // ---------- klasör ve dosyalar ----------
  async function klasorBul() {
    S.klasor = '';
    if (C.KLASOR_ID && !/^[\w-]+$/.test(C.KLASOR_ID)) throw hata(500, 'config.js içindeki KLASOR_ID geçersiz.');
    const hk = (() => { try { return JSON.parse(localStorage.getItem('dernekKlasor') || '{}'); } catch { return {}; } })();
    if (!C.KLASOR_ID && hk.e === S.email && hk.a === C.KLASOR_ADI && /^[\w-]+$/.test(hk.id || '')) {
      const f = await ara(`name='veri.json' and trashed=false and '${hk.id}' in parents`);
      if (f.length) { S.klasor = hk.id; S.veriId = f[0].id; S.veriZ = Date.now(); return; }
    }
    if (C.KLASOR_ID) {
      const f = await ara(`name='veri.json' and trashed=false and '${C.KLASOR_ID}' in parents`);
      if (f.length) { S.klasor = C.KLASOR_ID; return; }
    }
    // 1) Adı KLASOR_ADI olan klasörler (kendi Drive'ı + kendisiyle paylaşılanlar)
    const ad = String(C.KLASOR_ADI).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const kl = await ara(`name='${ad}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
    for (const k of kl) {
      const f = await ara(`name='veri.json' and '${k.id}' in parents and trashed=false`);
      if (f.length) { S.klasor = k.id; return; }
    }
    // 2) Yedek yöntem: veri.json dosyasından klasörüne git
    const dos = await ara(`name='veri.json' and trashed=false`);
    for (const x of dos) {
      const p = x.parents?.[0]; if (!p) continue;
      try { const k = await drive('/drive/v3/files/' + p + '?fields=id,name'); if (k.name === C.KLASOR_ADI) { S.klasor = p; return; } } catch {}
    }
    throw hata(404, `Bu Google hesabında "${C.KLASOR_ADI}" klasörü içinde veri.json bulunamadı (bulunan klasör: ${kl.length}, veri.json: ${dos.length}). ` + (dos.length && !kl.length ? 'veri.json görünüyor ama klasörü görünmüyor: dosyayı değil KLASÖRÜ paylaşın.' : 'Klasörü bu hesapla paylaştığınızdan ve adının tam olarak aynı olduğundan emin olun.'));
  }
  async function baglan() {
    S.klasor = ''; S.alt = {};
    await jeton(S.email ? '' : 'select_account'); // hesap daha önce seçildiyse sormadan bağlan
    try { S.email = (await drive('/drive/v3/about?fields=user')).user?.emailAddress || S.email; } catch {}
    await klasorBul();
    hSet(S.email); S.yenile = false;
    try { localStorage.setItem('dernekKlasor', JSON.stringify({ e: S.email, a: C.KLASOR_ADI, id: S.klasor })); } catch {}
  }
  // Hatırlanan hesapla, giriş formunda "Giriş yap" tuşuna basılınca sessizce bağlan
  async function hazirla() {
    if (S.token && Date.now() <= S.bitis && S.klasor) return;
    try {
      if (!S.token || Date.now() > S.bitis) await jeton('');
      if (!S.klasor) { S.alt = {}; await klasorBul(); try { localStorage.setItem('dernekKlasor', JSON.stringify({ e: S.email, a: C.KLASOR_ADI, id: S.klasor })); } catch {} }
    } catch (e) {
      S.token = ''; S.klasor = ''; S.yenile = true;
      throw hata(401, e.kod === 404 ? e.message : 'Google bağlantısı yenilenmeli. Açılan ekranda "Google ile bağlan" düğmesine basın.');
    }
  }
  async function altKlasor(ad, olusturulsun) {
    if (S.alt[ad]) return S.alt[ad];
    const f = await ara(`name='${ad}' and mimeType='application/vnd.google-apps.folder' and '${S.klasor}' in parents and trashed=false`);
    if (f.length) return (S.alt[ad] = f[0].id);
    if (!olusturulsun) return '';
    const r = await drive('/drive/v3/files?fields=id', { method: 'POST', headers: JSONH, body: JSON.stringify({ name: ad, mimeType: 'application/vnd.google-apps.folder', parents: [S.klasor] }) });
    return (S.alt[ad] = r.id);
  }
  // ---------- giriş kayıt kutusu: misafirler (yalnızca görüntüleyen) veri dosyasına yazamaz; küçük kayıt dosyalarını bu klasöre bırakır ----------
  const LOGAD = 'GirisKayitlari', LOGESKI = 'DernekGirisKayitlari';
  // Yeni kutu veri klasörünün İÇİNDE (.exe de okuyabilsin); eski sürümde Drive köküne açılan kutu yedek olarak okunur
  async function logKlasor(olustur) {
    if (S.logK) return S.logK;
    const f = await ara(`name='${LOGAD}' and mimeType='application/vnd.google-apps.folder' and '${S.klasor}' in parents and trashed=false`);
    if (f.length) return (S.logK = f[0].id);
    if (!olustur) { // misafir: eski kutu varsa onu kullan
      const e = await ara(`name='${LOGESKI}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
      return e.length ? (S.logE = e[0].id) : '';
    }
    const r = await drive('/drive/v3/files?fields=id', { method: 'POST', headers: JSONH, body: JSON.stringify({ name: LOGAD, mimeType: 'application/vnd.google-apps.folder', parents: [S.klasor] }) });
    return (S.logK = r.id);
  }
  async function eskiKutu() {
    if (S.logE !== undefined && S.logE !== null && S.eskiBakildi) return S.logE;
    S.eskiBakildi = true;
    try { const e = await ara(`name='${LOGESKI}' and mimeType='application/vnd.google-apps.folder' and trashed=false`); S.logE = e.length ? e[0].id : ''; } catch { S.logE = ''; }
    return S.logE;
  }
  const zamanSn = z => (Date.now() - new Date(String(z).replace(' ', 'T')).getTime()) / 1000;
  async function girisBirlestir(d) {
    const k0 = await logKlasor(false), k1 = await eskiKutu(), kutular = [k0, k1].filter((x, i, a) => x && a.indexOf(x) === i); let degisti = false; const acik = [];
    const kl = await kilitBul(), canliId = kl && kl.l && canli(kl.l) ? kl.l.LogID : '';
    // kapatılmadan bırakılmış eski açık kayıtları kapat (canlı oturum hariç)
    for (const l of d.log) if (l.cikis === '' && l.id !== canliId && !(O && l.id === O.logId) && zamanSn(l.giris) > 150) { l.cikis = l.giris; l.not = 'Kapatılmadan çıkıldı'; degisti = true; }
    for (const k of kutular) {
      for (const f of await ara(`'${k}' in parents and trashed=false`)) {
        let e; try { e = JSON.parse(await metin('/drive/v3/files/' + f.id + '?alt=media')); } catch { continue; }
        if (f.name.startsWith('m-')) { if (e.logId) kapatLog(d, e.logId, e.not || 'Sayfa kapatıldı', e.zaman || simdi()); }
        else if (f.name.startsWith('g-') && e.id) {
          if (e.cikis === '' && zamanSn(e.giris) < 43200) { acik.push(e); continue; }
          if (e.cikis === '') { e.cikis = e.giris; e.not = 'Kapatılmadan çıkıldı'; }
          if (!d.log.some(x => x.id === e.id)) d.log.push(e);
        } else continue;
        degisti = true;
        try { await drive('/drive/v3/files/' + f.id, { method: 'DELETE' }); } catch {}
      }
    }
    return { degisti, acik };
  }
  async function veriBul() {
    if (S.veriId && Date.now() - S.veriZ < 60000) return { id: S.veriId };
    const f = await ara(`name='veri.json' and '${S.klasor}' in parents and trashed=false`);
    if (!f.length) throw hata(404, 'veri.json bulunamadı. Drive eşitlemesi sürüyor olabilir.');
    S.veriId = f[0].id; S.veriZ = Date.now();
    return f[0];
  }
  async function oku(tekrar) {
    const f = await veriBul();
    let d;
    try { d = JSON.parse(await metin('/drive/v3/files/' + f.id + '?alt=media')); } catch (e) { if (e.kod === 404 && !tekrar) { S.veriId = ''; return oku(true); } if (e.kod) throw e; throw hata(500, 'Veri dosyası okunamadı veya bozuk. Yedekten geri yükleyin.'); }
    if (!d || !Array.isArray(d.users) || !d.users.length) throw hata(500, 'Veri dosyası okunamadı veya bozuk. Yedekten geri yükleyin.');
    d.col = d.col || {}; d.ayar = d.ayar || {}; d.log = d.log || [];
    return d;
  }
  async function yaz(d, tekrar) { try { await guncelle((await veriBul()).id, JSON.stringify(d, null, 1)); } catch (e) { if (e.kod === 404 && !tekrar) { S.veriId = ''; return yaz(d, true); } throw e; } }

  async function gunlukYedek() {
    const g = simdi().slice(0, 10);
    if (S.yedekGun === g) return;
    const y = await altKlasor('yedek', true), ad = `veri-${g}.json`;
    if (!(await ara(`name='${ad}' and '${y}' in parents and trashed=false`)).length) await kopya(ad);
    S.yedekGun = g;
  }
  async function kopya(ad) {
    const y = await altKlasor('yedek', true), v = await veriBul();
    await drive(`/drive/v3/files/${v.id}/copy?fields=id`, { method: 'POST', headers: JSONH, body: JSON.stringify({ name: ad, parents: [y] }) });
  }

  // ---------- oturum kilidi (exe ile aynı dosya ve biçim) ----------
  const canli = l => !!l && Date.now() / 1000 - l.Beat < BAYAT;
  async function kilitBul() {
    if (S.kilitId && Date.now() - (S.kilitZ || 0) < 60000) {
      try { return { id: S.kilitId, l: JSON.parse(await metin('/drive/v3/files/' + S.kilitId + '?alt=media')) }; } catch (e) { S.kilitId = ''; }
    }
    const f = await ara(`name='oturum.lock' and '${S.klasor}' in parents and trashed=false`);
    S.kilitZ = Date.now();
    if (!f.length) return null;
    let l = null; try { l = JSON.parse(await metin('/drive/v3/files/' + f[0].id + '?alt=media')); } catch {}
    S.kilitId = f[0].id;
    return { id: f[0].id, l };
  }
  async function kilitYaz(k) {
    const govde = JSON.stringify({ Session: O.session, User: O.ad, Cihaz: cihaz(), LogID: O.logId, Beat: Math.floor(Date.now() / 1000) });
    k = k === undefined ? await kilitBul() : k;
    if (k) await guncelle(k.id, govde);
    else S.kilitId = (await olustur('oturum.lock', govde, 'application/json', S.klasor)).id;
  }
  async function kilitSil(oturum) {
    const k = await kilitBul();
    if (!k || !k.l || k.l.Session !== oturum) return;
    try { await drive('/drive/v3/files/' + k.id, { method: 'DELETE' }); }
    catch { await guncelle(k.id, JSON.stringify({ ...k.l, Beat: 0 })); }
  }
  async function kilitKontrol() {
    const k = await kilitBul();
    if (k && k.l && k.l.Session !== O.session && canli(k.l)) {
      kickMsg = `Oturumunuz kapatıldı: ${k.l.User} (${k.l.Cihaz}) sisteme girdi.`; O = null;
      throw hata(401, kickMsg);
    }
    await kilitYaz(k);
  }
  const kapatLog = (d, logId, nasil, zaman) => { for (const l of d.log) if (l.id === logId && l.cikis === '') { l.cikis = zaman; l.not = nasil; } };
  const gerek = yazma => {
    if (!O) throw hata(401, kickMsg || 'Oturum kapalı');
    if (yazma && !O.admin) throw hata(403, 'Misafir hesaplar yalnızca görüntüleyebilir');
  };
  const islem = fn => sirala(async () => { gerek(true); await kilitKontrol(); const d = await oku(); await fn(d); await gunlukYedek(); await yaz(d); return { tamam: true }; });

  async function cikisYap(nasil) {
    const o = O; O = null;
    if (o && !o.admin && o.glog) { try { o.glog.e.cikis = simdi(); o.glog.e.not = nasil; await guncelle(o.glog.dosya, JSON.stringify(o.glog.e)); } catch {} return; }
    if (!o || !o.admin) return;
    try {
      await sirala(async () => { const d = await oku(); kapatLog(d, o.logId, nasil, simdi()); await yaz(d); });
      await kilitSil(o.session);
    } catch {}
  }

  // ---------- Excel (xlsx) okuma / yazma, dış kütüphane olmadan ----------
  async function zipOku(buf) {
    const v = new DataView(buf); let e = buf.byteLength - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('zip değil');
    const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true); const out = {};
    for (let i = 0; i < n; i++) {
      if (v.getUint32(p, true) !== 0x02014b50) break;
      const yontem = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), us = v.getUint32(p + 24, true);
      const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lh = v.getUint32(p + 42, true);
      const ad = new TextDecoder().decode(new Uint8Array(buf, p + 46, nl)); p += 46 + nl + xl + cl;
      const bas = lh + 30 + v.getUint16(lh + 26, true) + v.getUint16(lh + 28, true);
      if (us > 60 << 20) continue;
      out[ad] = async () => {
        const ham = new Uint8Array(buf, bas, cs);
        if (yontem === 0) return ham;
        if (yontem !== 8) throw new Error('desteklenmeyen sıkıştırma');
        return new Uint8Array(await new Response(new Blob([ham]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      };
    }
    return out;
  }
  const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const birlestir = l => { const o = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of l) { o.set(x, p); p += x.length; } return o; };
  function zipYaz(dosyalar) {
    const te = new TextEncoder(), parca = [], merkez = []; let off = 0;
    for (const f of dosyalar) {
      const ad = te.encode(f.ad), c = crc32(f.veri), n = f.veri.length;
      const lh = new Uint8Array(30 + ad.length), v = new DataView(lh.buffer);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(12, 0x21, true);
      v.setUint32(14, c, true); v.setUint32(18, n, true); v.setUint32(22, n, true); v.setUint16(26, ad.length, true); lh.set(ad, 30);
      const ch = new Uint8Array(46 + ad.length), w = new DataView(ch.buffer);
      w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, 0x0800, true); w.setUint16(14, 0x21, true);
      w.setUint32(16, c, true); w.setUint32(20, n, true); w.setUint32(24, n, true); w.setUint16(28, ad.length, true); w.setUint32(42, off, true); ch.set(ad, 46);
      parca.push(lh, f.veri); merkez.push(ch); off += lh.length + n;
    }
    const mb = birlestir(merkez), son = new Uint8Array(22), s = new DataView(son.buffer);
    s.setUint32(0, 0x06054b50, true); s.setUint16(8, dosyalar.length, true); s.setUint16(10, dosyalar.length, true); s.setUint32(12, mb.length, true); s.setUint32(16, off, true);
    return birlestir([...parca, mb, son]);
  }
  async function xlsxOku(buf) {
    const z = await zipOku(buf), td = new TextDecoder();
    const xml = async ad => {
      if (!z[ad]) return null;
      const x = new DOMParser().parseFromString(td.decode(await z[ad]()), 'application/xml');
      if (x.getElementsByTagName('parsererror').length) throw new Error('bozuk xml');
      return x;
    };
    const ns = (e, ad) => [...e.getElementsByTagNameNS('*', ad)];
    const ss = await xml('xl/sharedStrings.xml');
    const sst = ss ? ns(ss, 'si').map(si => ns(si, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('')) : [];
    const sayfa = Object.keys(z).filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => parseInt(a.match(/\d+/g).pop()) - parseInt(b.match(/\d+/g).pop()))[0];
    if (!sayfa) throw new Error('sayfa yok');
    const sh = await xml(sayfa), satirlar = [];
    for (const row of ns(sh, 'row')) {
      const satir = [];
      for (const c of [...row.children].filter(x => x.localName === 'c')) {
        let col = 0; for (const ch of c.getAttribute('r') || '') { if (ch < 'A' || ch > 'Z') break; col = col * 26 + ch.charCodeAt(0) - 64; }
        if (!col) col = satir.length + 1;
        if (col > 200) continue;
        while (satir.length < col) satir.push('');
        const t = c.getAttribute('t'), vEl = ns(c, 'v')[0]; let v = vEl ? vEl.textContent : '';
        if (t === 's') v = sst[parseInt(v)] ?? '';
        else if (t === 'inlineStr') v = ns(c, 't').map(x => x.textContent).join('');
        else if (!t || t === 'n') { const f = Number(v); if (v !== '' && Number.isFinite(f)) v = f.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 15 }); }
        satir[col - 1] = v;
      }
      satirlar.push(satir);
    }
    return satirlar;
  }
  const kolonAdi = i => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
  const xmlKac = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function xlsxYaz(satirlar) {
    const te = new TextEncoder(), H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    let s = '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="30" width="20" style="2" customWidth="1"/></cols><sheetData>';
    satirlar.forEach((r, i) => {
      s += `<row r="${i + 1}">`;
      r.forEach((v, j) => {
        const ref = kolonAdi(j) + (i + 1);
        s += typeof v === 'number' && Number.isFinite(v) ? `<c r="${ref}"><v>${v}</v></c>` : `<c r="${ref}" s="${i === 0 ? 1 : 2}" t="inlineStr"><is><t xml:space="preserve">${xmlKac(v ?? '')}</t></is></c>`;
      });
      s += '</row>';
    });
    s += '</sheetData></worksheet>';
    const d = [
      ['[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
      ['_rels/.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Liste" sheetId="1" r:id="rId1"/></sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" applyFont="1"/><xf numFmtId="49" applyNumberFormat="1"/></cellXfs></styleSheet>'],
      ['xl/worksheets/sheet1.xml', s]
    ].map(([ad, x]) => ({ ad, veri: te.encode(H + x) }));
    return zipYaz(d);
  }

  // ---------- istekleri karşılayan uçlar ----------
  const json = (v, durum = 200) => new Response(JSON.stringify(v), { status: durum, headers: { 'Content-Type': 'application/json' } });
  const KOLON = ['uye', 'islem', 'kasa', 'toplanti', 'etkinlik'];
  const EKLER = '.pdf.doc.docx.xls.xlsx.jpg.jpeg.png.txt.';
  const U = {
    async durum() { return { kurulu: true, veriKlasoru: 'Google Drive › ' + C.KLASOR_ADI, drive: [], yerel: '' }; },
    async kurulum() { throw hata(400, 'Kurulum yalnızca bilgisayardaki programda yapılır.'); },
    async kapaniyor() { return {}; },
    async giris(g) {
      const { ad = '', sifre = '' } = g.json || {};
      await hazirla();
      const d0 = await oku();
      let u = null;
      for (const x of d0.users) if (String(x.ad).toLowerCase() === String(ad).toLowerCase() && x.hash === await ozet(sifre, x.salt)) { u = x; break; }
      if (!u) { await bekle(1000); throw hata(401, 'Kullanıcı adı veya şifre hatalı'); }
      await cikisYap('Yeni giriş'); kickMsg = '';
      if (!u.admin) {
        O = { ad: u.ad, admin: false, id: u.id };
        try { // giriş kaydı kutusu varsa ve yazılabiliyorsa kaydı bırak (yoksa sessizce atla)
          const k = await logKlasor(false);
          if (k) { const e = { id: yeniId(), kullanici: u.ad, giris: simdi(), cikis: '', ip: 'web', cihaz: cihaz(), not: '' }; O.glog = { e, dosya: (await olustur('g-' + e.id + '.json', JSON.stringify(e), 'application/json', k)).id }; }
        } catch {}
        return { token: yeniId(), ad: u.ad, admin: false, id: u.id };
      }
      return sirala(async () => {
        const d = d0, k = await kilitBul();
        if (k && k.l && k.l.Session) {
          const c = canli(k.l);
          if (c && !confirm(`${k.l.User} (${k.l.Cihaz}) şu anda sistemde. Onu sistemden çıkarıp girmek istiyor musunuz?`)) throw hata(409, 'Giriş iptal edildi.');
          kapatLog(d, k.l.LogID, c ? 'Yönetici tarafından atıldı' : 'Kapatılmadan çıkıldı', fmt(new Date(k.l.Beat * 1000)));
        }
        O = { ad: u.ad, admin: true, id: u.id, session: yeniId(), logId: yeniId() };
        d.log.push({ id: O.logId, kullanici: u.ad, giris: simdi(), cikis: '', ip: 'web', cihaz: cihaz(), not: '' });
        try { await Promise.all([yaz(d), kilitYaz(k)]); S.glogSon = Date.now(); } catch (e) { O = null; throw e; }
        setTimeout(() => sirala(gunlukYedek).catch(() => {}), 1500); // günlük yedek girişi bekletmesin
        logKlasor(true).catch(() => {});
        return { token: yeniId(), ad: u.ad, admin: true, id: u.id };
      });
    },
    async ping() {
      gerek(false);
      if (S.bitis - Date.now() < 300000) jeton('').catch(() => {});
      return { tamam: true };
    },
    async cikis() { await cikisYap('Normal çıkış'); return { tamam: true }; },
    async veri() {
      gerek(false);
      let d = await oku(); const yonetici = O.admin; let acik = [];
      if (yonetici) {
        if (Date.now() - S.glogSon > 15000) {
          S.glogSon = Date.now();
          try {
            S.acik = await sirala(async () => {
              gerek(true); const d2 = await oku(), r = await girisBirlestir(d2);
              if (r.degisti) { await kilitKontrol(); await yaz(d2); }
              return r.acik;
            });
          } catch (e) { if (e.kod === 401) throw e; }
          d = await oku();
        }
        acik = S.acik || [];
      }
      return { col: d.col, ayar: d.ayar, klasor: 'Google Drive › ' + C.KLASOR_ADI,
        users: yonetici ? d.users.map(({ id, ad, admin }) => ({ id, ad, admin })) : [], log: yonetici ? d.log.concat(acik) : [] };
    },
    async kaydet(g) {
      const { col, kayitlar = [] } = g.json || {};
      if (!KOLON.includes(col)) throw hata(400, 'Geçersiz kayıt türü');
      return islem(async d => {
        d.col[col] = d.col[col] || [];
        for (const m of kayitlar) {
          if (!m || typeof m !== 'object') continue;
          const i = d.col[col].findIndex(x => x.id === m.id);
          if (i >= 0) { const o = d.col[col][i]; m.olusturan = o.olusturan; m.olusturma = o.olusturma; m.duzenleyen = O.ad; m.duzenleme = simdi(); d.col[col][i] = m; }
          else { if (!m.id) m.id = yeniId(); m.olusturan = O.ad; m.olusturma = simdi(); d.col[col].push(m); }
        }
      });
    },
    async sil(g) {
      const { col, id } = g.json || {};
      return islem(async d => { d.col[col] = (d.col[col] || []).filter(x => x.id !== id); });
    },
    async ayar(g) { return islem(async d => { Object.assign(d.ayar, g.json || {}); }); },
    async kullanici(g) {
      const j = g.json || {}, ad = String(j.ad || '').trim(), pw = j.sifre || '', uid = j.id || '', yonetici = j.admin === true;
      return islem(async d => {
        let idx = -1;
        d.users.forEach((u, i) => { if (u.id === uid) idx = i; else if (String(u.ad).toLowerCase() === ad.toLowerCase()) throw hata(400, 'Bu kullanıcı adı zaten var'); });
        if (ad.length < 3 || (idx < 0 && pw.length < 6) || (pw && pw.length < 6)) throw hata(400, 'Kullanıcı adı en az 3, şifre en az 6 karakter olmalı');
        if (idx < 0) { d.users.push({ id: yeniId() }); idx = d.users.length - 1; }
        const u = d.users[idx];
        if (u.id === O.id && !yonetici) throw hata(400, 'Kendi yönetici yetkinizi kaldıramazsınız');
        u.ad = ad; u.admin = yonetici;
        if (pw) { u.salt = yeniId(); u.hash = await ozet(pw, u.salt); }
      });
    },
    async kullaniciSil(g) {
      const uid = (g.json || {}).id;
      return islem(async d => { if (uid === O.id) throw hata(400, 'Kendinizi silemezsiniz'); d.users = d.users.filter(u => u.id !== uid); });
    },
    async geriyukle(g) {
      gerek(true);
      let n; try { n = JSON.parse(await g.blob.text()); } catch {}
      if (!n || !Array.isArray(n.users) || !n.users.length || !n.col) throw hata(400, 'Bu dosya geçerli bir yedek değil');
      const o = O;
      await sirala(async () => {
        await kilitKontrol();
        const t = new Date(), z = `${t.getFullYear()}${iki(t.getMonth() + 1)}${iki(t.getDate())}-${iki(t.getHours())}${iki(t.getMinutes())}${iki(t.getSeconds())}`;
        await kopya(`geri-yukleme-oncesi-${z}.json`); await yaz(n);
      });
      O = null; await kilitSil(o.session).catch(() => {});
      return { tamam: true };
    },
    async yedek() {
      gerek(true);
      const f = await veriBul();
      return new Response(await metin('/drive/v3/files/' + f.id + '?alt=media'), { status: 200, headers: JSONH });
    },
    async tasi() { throw hata(400, 'Veri konumu web uygulamasında değiştirilemez; bilgisayardaki programdan yapılır.'); },
    async ek(g, qs) {
      gerek(true);
      const ad = String(qs.get('ad') || '').replace(/\\/g, '/').split('/').pop(), ext = (ad.match(/\.[^.]+$/) || [''])[0].toLowerCase();
      if (!ext || !EKLER.includes(ext + '.')) throw hata(400, 'Yalnızca PDF, Word, Excel, resim ve metin dosyaları eklenebilir');
      if (!g.blob || g.blob.size > 40 << 20) throw hata(400, 'Dosya çok büyük (en fazla 40 MB)');
      const dosya = yeniId().slice(0, 8) + '-' + ad;
      await olustur(dosya, g.blob, g.blob.type || 'application/octet-stream', await altKlasor('ekler', true));
      return { dosya };
    },
    async ekAc(g) {
      gerek(false);
      const k = await altKlasor('ekler', false), dosya = String((g.json || {}).dosya || '').split('/').pop();
      const f = k ? await ara(`name='${qk(dosya)}' and '${k}' in parents and trashed=false`) : [];
      if (!f.length) throw hata(404, 'Dosya bulunamadı (Drive eşitlemesi sürüyor olabilir)');
      window.open('https://drive.google.com/file/d/' + f[0].id + '/view', '_blank', 'noopener');
      return { tamam: true };
    },
    async ac(g) {
      const u = String((g.json || {}).url || '');
      if (!/^https?:\/\//.test(u)) throw hata(400, 'Geçersiz adres');
      window.open(u, '_blank', 'noopener');
      return { tamam: true };
    },
    async excelOku(g) {
      try { return { satirlar: await xlsxOku(await g.blob.arrayBuffer()) }; }
      catch (e) { throw hata(400, 'Excel dosyası okunamadı (.xlsx olmalı): ' + e.message); }
    },
    async excelYaz(g) {
      return new Response(new Blob([xlsxYaz((g.json || {}).satirlar || [])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), { status: 200 });
    }
  };

  window.fetch = async function (girdi, init) {
    const url = typeof girdi === 'string' ? girdi : girdi.url;
    if (!url.startsWith('/api/')) return _fetch(girdi, init);
    const [yol, qs] = url.slice(5).split('?');
    const uc = U[yol];
    if (!uc) return json({ hata: 'Bilinmeyen işlem' }, 404);
    const b = init && init.body, g = {};
    if (typeof b === 'string') { try { g.json = JSON.parse(b); } catch {} }
    else if (b instanceof Blob) g.blob = b;
    try {
      const r = await uc(g, new URLSearchParams(qs || ''));
      return r instanceof Response ? r : json(r);
    } catch (e) {
      return json({ hata: e.kod ? e.message : 'Beklenmeyen hata: ' + e.message }, e.kod || 500);
    }
  };

  // Yönetici oturumunun işaretini canlı tut; başka yerden giriş yapıldıysa fark et
  setInterval(() => { if (O && O.admin) sirala(async () => { if (O) await kilitKontrol(); }).catch(() => {}); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && O && O.admin) sirala(async () => { if (O) await kilitKontrol(); }).catch(() => {}); });
  addEventListener('pagehide', e => {
    if (e.persisted || !O || !S.token) return;
    if (!O.admin) {
      if (O.glog) try { O.glog.e.cikis = simdi(); O.glog.e.not = 'Sayfa kapatıldı'; _fetch(C.DRIVE_BASE + '/upload/drive/v3/files/' + O.glog.dosya + '?uploadType=media', { method: 'PATCH', keepalive: true, headers: { Authorization: 'Bearer ' + S.token, ...JSONH }, body: JSON.stringify(O.glog.e) }); } catch {}
      return;
    }
    if ((S.logK || S.logE) && O.logId) try { const p = cokluParca({ name: 'm-' + O.logId + '.json', parents: [S.logK || S.logE] }, JSON.stringify({ logId: O.logId, zaman: simdi(), not: 'Sayfa kapatıldı' }), 'application/json'); _fetch(C.DRIVE_BASE + '/upload/drive/v3/files?uploadType=multipart', { method: 'POST', keepalive: true, headers: { Authorization: 'Bearer ' + S.token, ...p.headers }, body: p.body }); } catch {}
    if (!S.kilitId) return;
    try { _fetch(C.DRIVE_BASE + '/drive/v3/files/' + S.kilitId, { method: 'DELETE', keepalive: true, headers: { Authorization: 'Bearer ' + S.token } }); } catch {}
  });

  window.DriveOturum = {
    bagli: () => (S.yenile ? '' : (S.token && S.klasor) ? (S.email || 'Google hesabı') : (S.email || '')),
    hatirlanan: () => S.email,
    baglan,
    kopar() { S.token = ''; S.klasor = ''; S.email = ''; S.alt = {}; S.yenile = false; hSet(''); },
    bildirim: () => kickMsg
  };
})();

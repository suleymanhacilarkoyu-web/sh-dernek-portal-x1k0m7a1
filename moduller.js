'use strict';
const derbisKayitli=v=>{const s=kucuk(v).trim();if(!s||/değil|yok|hayır|hayir|kayıtsız/.test(s))return false;return /kay|evet|var|tamam|^e$/.test(s)};
const yonGrup=u=>{const g=kucuk(u.yonetimGorevi);return g.includes('yedek')?'yedek':/yardımcı|yardimci/.test(g)?'yardimci':'asil'};
function yonetimHtml(yon,bk){
  const G=[['yardimci','Başkan Yardımcısı'],['asil','Yönetim Asıl Üye'],['yedek','Yönetim Yedek Üye']];
  const sayilar=[];let html='';
  for(const [k,ad] of G){
    const l=yon.filter(u=>yonGrup(u)===k).sort((a,b)=>a.ad.localeCompare(b.ad,'tr'));sayilar.push(l.length);
    html+=`<div style="margin-top:8px"><b>${ad} (${l.length})</b></div>`+(l.map(u=>`<div>${esc(u.ad)}${u.yonetimGorevi&&u.yonetimGorevi!==ad?' <span class="soluk">('+esc(u.yonetimGorevi)+')</span>':''} — ${esc(u.tel||'telefon yok')}</div>`).join('')||'<div class="soluk">Kayıt yok.</div>');
  }
  const top=sayilar.reduce((x,y)=>x+y,0)+(bk?1:0);
  return html+`<p style="margin-top:10px;padding-top:8px;border-top:1px solid var(--c)"><b>Yönetim toplam: ${top} kişi</b><br><span class="soluk">Başkan: ${bk?1:0} · Başkan Yardımcısı: ${sayilar[0]} · Asıl üye: ${sayilar[1]} · Yedek üye: ${sayilar[2]}</span></p>`;
}
// ================= ANA EKRAN =================
SAYFA.ozet=el=>{
  const a=aktifler(),b=bakiyeler(),borclu=a.filter(u=>b[u.id]>0),bk=baskan();
  const yon=a.filter(u=>u.gorev==='Yönetim'&&u!==bk);
  const bagis=toplam(gecerli(kasaHareketleri()).filter(x=>x.tur==='Bağış'),x=>x.giris);
  const ay=V.ayar,kol=k=>{const o=ay[k]||{};return `<div class="kart">${o.logo?`<img class="profil" src="${esc(o.logo)}" alt="">`:''}<h3>${k==='kadin'?'Kadın Kolları':'Gençlik Kolları'}</h3><div>Başkan: <b>${esc(o.baskan||'-')}</b></div><div>Telefon: ${esc(o.tel||'-')}</div><div>E-posta: ${esc(o.mail||'-')}</div><p><button class="kucuk" data-kol="${k}">Düzenle</button> <button class="kucuk" data-logo="${k}">Logo yükle</button></p></div>`};
  const kart=(h,s,alt,git)=>`<div class="kart tik" data-git="${git}"><div class="soluk">${h}</div><div class="sayi">${s}</div><div class="soluk">${alt}</div></div>`;
  const son=(col,baslik,git)=>{const l=gecerli(V.col[col]).slice().sort((x,y)=>y.tarih.localeCompare(x.tarih)).slice(0,5);return `<div class="kart tik" data-git="${git}"><h3>${baslik}</h3>${l.map(x=>`<div>${tarih(x.tarih)} — ${esc(x.konu||etkTur(x))}</div>`).join('')||'<span class="soluk">Henüz kayıt yok.</span>'}</div>`};
  el.innerHTML=`<div class="kartlar">${kart('Aktif üye sayısı',a.length,'Üye listesini aç','uyeler')}${kart('Borcu olan üye',borclu.length,'Borçlu üyeleri listele','borclu')}${kart('Bekleyen Aidat Bakiyesi',para(toplam(borclu,u=>b[u.id])),'Üyelerden tahsil edilmeyen toplam alacak','borclu')}${kart('Borcu olmayan üye',a.length-borclu.length,'','borcsuz')}${kart('Bağıştan gelen',para(bagis),'Tüm zamanlar','kasa')}${kart('Kasa toplam bakiye',para(kasaBakiye()),'Nakit: '+para(kasaBakiye('Nakit'))+' · Banka: '+para(kasaBakiye('Banka')),'kasa')}</div>
  <div class="iki"><div class="kart"><h3>Başkan</h3>${bk?`<div class="sayi">${esc(bk.ad)}</div><div>Karar tarihi: ${tarih(bk.kararTarihi)||'-'} · Karar no: ${esc(bk.kararNo||'-')}</div><div>Yönetimde geçen süre: <b>${sure(bk.kararTarihi)||'-'}</b></div><div>Telefon: ${esc(bk.tel||'-')}</div>`:'<span class="soluk">Bir üyenin görevini "Yönetim", yönetim görevini "Başkan" yapın.</span>'}
  <h3 style="margin-top:14px">Yönetim Kurulu</h3>${yonetimHtml(yon,bk)}</div>
  <div class="kart"><h3>Dernek Bilgileri</h3>${[['Adres','adres'],['Telefon','tel'],['E-posta','mail'],['Banka','banka'],['Şube','sube'],['Hesap adı','hesapAdi'],['IBAN','iban']].map(([e,k])=>`<div><b>${e}:</b> ${esc(ay[k]||'-')}</div>`).join('')}<p><button class="kucuk" data-git="ayarlar">Düzenle</button></p></div></div>
  <div class="iki">${son('toplanti','Toplantılar','toplanti')}${son('etkinlik','Etkinlikler','etkinlik')}</div>
  <div class="iki">${kol('kadin')}${kol('genclik')}</div>
  <div class="kart tik" data-git="sosyal"><h3>Sosyal Medya</h3>Instagram · Facebook · YouTube · Web sitesi · WhatsApp duyurusu</div>`;
  el.querySelectorAll('[data-git]').forEach(x=>x.onclick=()=>{let g=x.dataset.git;if(g==='borclu'||g==='borcsuz'){F={...F0,borc:g==='borclu'?'Borçlu':'Borcu yok'};g='uyeler'}else if(g==='uyeler')F={...F0};sayfa=g;ciz()});
  el.querySelectorAll('[data-kol]').forEach(x=>x.onclick=()=>{const k=x.dataset.kol,o=V.ayar[k]||{};formKutu('Kol bilgileri',[['baskan','Başkan adı soyadı'],['tel','Telefon'],['mail','E-posta']],o,v=>ayarKaydet({[k]:{...o,...v}}))});
  el.querySelectorAll('[data-logo]').forEach(x=>x.onclick=()=>{const k=x.dataset.logo;resimSec(r=>ayarKaydet({[k]:{...V.ayar[k],logo:r}}))});
};

// ================= ÜYELER =================
const UYE=[['no','Sıra No','number'],['tc','T.C. Kimlik No'],['ad','Adı Soyadı'],['baba','Baba Adı'],['tel','Telefon No','tel'],['dogum','Doğum Tarihi','date'],['adres','Adresi'],['borc','Toplam Borcu'],['gorev','Görevi','sec',['Üye','Yönetim']],['yonetimGorevi','Yönetim Görevi','sec',['','Başkan','Başkan Yardımcısı','Yönetim Asıl Üye','Yönetim Yedek Üye']],['derbis','DERBİS Durumu','sec',['','Kayıtlı','Kayıtlı değil']],['kayit','Kayıt Tarihi','date'],['kararTarihi','Yönetim Kurulu Karar Tarihi','date'],['kararNo','Karar No'],['meslek','Mesleği'],['ogrenim','Öğrenim Durumu'],['kan','Kan Grubu','sec',['','A Rh+','A Rh-','B Rh+','B Rh-','AB Rh+','AB Rh-','0 Rh+','0 Rh-']],['mail','E-posta'],['durum','Durumu','sec',['Aktif','Pasif']]];
const F0={ara:'',durum:'Aktif',derbis:'Tümü',borc:'Tümü',gorev:'Tümü',kan:'Tümü',ogrenim:'Tümü',meslek:'Tümü'};
let F={...F0},secili='';
const siraliUye=()=>V.col.uye.slice().sort((a,b)=>String(a.ad||'').localeCompare(String(b.ad||''),'tr')||(+a.no||0)-(+b.no||0));
const aramaMetni=u=>kucuk(UYE.map(a=>a[2]==='date'?tarih(u[a[0]]):u[a[0]]).join(' '));
const uyar=(u,q)=>kucuk(q).split(/\s+/).every(p=>aramaMetni(u).includes(p));
function suz(){const b=bakiyeler();return siraliUye().filter(u=>(F.durum==='Tümü'||(u.durum||'Aktif')===F.durum)&&(F.borc==='Tümü'||(b[u.id]>0)===(F.borc==='Borçlu'))&&(F.derbis==='Tümü'||derbisKayitli(u.derbis)===(F.derbis==='Kayıtlı'))&&['gorev','kan','ogrenim','meslek'].every(k=>F[k]==='Tümü'||u[k]===F[k])&&uyar(u,F.ara))}

SAYFA.uyeler=el=>{
  const dgr=k=>['Tümü',...new Set(V.col.uye.map(u=>u[k]).filter(Boolean))].sort((a,b)=>a==='Tümü'?-1:b==='Tümü'?1:a.localeCompare(b,'tr'));
  const dsay=V.col.uye.filter(u=>F.durum==='Tümü'||(u.durum||'Aktif')===F.durum),dk=dsay.filter(u=>derbisKayitli(u.derbis)).length;
  const sec=(k,e,l)=>`<label class="soluk">${e} <select data-f="${k}">${l.map(x=>`<option ${F[k]===x?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
  el.innerHTML=`<div class="arac"><button class="ana" id="yeni">+ Yeni üye</button><button id="toplu">Excel'den toplu ekle / güncelle</button><button id="borclandir">Borçlandırma</button><button id="tahsil">Tahsilat</button><span class="bos"></span>${['Aktif','Pasif','Tümü'].map(d=>`<button data-d="${d}" class="${F.durum===d?'sec':''}">${d}</button>`).join('')}</div>
  <div class="arac"><input id="ara" placeholder="Ad, baba adı, telefon, kan grubu... ara" size="40" value="${esc(F.ara)}">${sec('borc','Borç',['Tümü','Borçlu','Borcu yok'])}<label class="soluk">DERBİS <select data-f="derbis"><option value="Tümü" ${F.derbis==='Tümü'?'selected':''}>Tümü</option><option value="Kayıtlı" ${F.derbis==='Kayıtlı'?'selected':''}>Kayıtlı (${dk})</option><option value="Kayıtlı değil" ${F.derbis==='Kayıtlı değil'?'selected':''}>Kayıtlı değil (${dsay.length-dk})</option></select></label>${sec('gorev','Görev',['Tümü','Üye','Yönetim'])}${sec('kan','Kan',dgr('kan'))}${sec('ogrenim','Öğrenim',dgr('ogrenim'))}${sec('meslek','Meslek',dgr('meslek'))}<button id="sifirla">Filtreyi temizle</button><button id="xls">Excel'e aktar</button><button id="pdf">Yazdır / PDF</button></div><div id="liste"></div>`;
  const listele=()=>{
    const b=bakiyeler(),l=suz();l.sort((x,y)=>String(x.ad||'').localeCompare(String(y.ad||''),'tr')||(+x.no||0)-(+y.no||0));
    $('#liste').innerHTML=`<p class="soluk">${l.length} üye · toplam borç ${para(toplam(l,u=>Math.max(0,b[u.id]||0)))} · DERBİS'e kayıtlı: ${l.filter(u=>derbisKayitli(u.derbis)).length} · ${WEB?'Detay ve hesap hareketleri için üyeye dokunun':'Hesap hareketleri için üyeye çift tıklayın'}.</p>`+tablo(WEB?['Sıra','Adı Soyadı','Baba Adı','<div class="sag">Borç bakiyesi</div>']:['Sıra','Adı Soyadı','Baba Adı','Telefon','DERBİS','<div class="sag">Borç bakiyesi</div>',''],l.map(u=>`<tr class="tik ${b[u.id]>0?'borclu':''} ${secili===u.id?'secili':''}" data-id="${esc(u.id)}"><td>${esc(u.no)}</td><td>${esc(u.ad)}${u.durum==='Pasif'?' <small>(pasif)</small>':''}</td><td>${esc(u.baba)}</td>${WEB?'':`<td>${esc(u.tel)}</td><td>${u.derbis?(derbisKayitli(u.derbis)?'Kayıtlı':'Kayıtlı değil'):''}</td>`}<td class="sag">${para(b[u.id])}</td>${WEB?'':'<td><button class="kucuk">Detay</button></td>'}</tr>`));
    el.querySelectorAll('tr[data-id]').forEach(tr=>{
      tr.onclick=e=>{secili=tr.dataset.id;el.querySelectorAll('tr.secili').forEach(x=>x.classList.remove('secili'));tr.classList.add('secili');if(WEB||e.target.tagName==='BUTTON')uyeDetay(secili)};
      tr.ondblclick=()=>uyeDetay(tr.dataset.id);
    });
  };
  listele();
  $('#ara').oninput=e=>{F.ara=e.target.value;listele()};
  el.querySelectorAll('[data-f]').forEach(s=>s.onchange=()=>{F[s.dataset.f]=s.value;listele()});
  el.querySelectorAll('[data-d]').forEach(x=>x.onclick=()=>{F.durum=x.dataset.d;ciz()});
  $('#sifirla').onclick=()=>{F={...F0};ciz()};
  $('#yeni').onclick=()=>uyeForm();
  $('#toplu').onclick=topluEkle;
  $('#borclandir').onclick=borclandir;
  $('#tahsil').onclick=()=>tahsilat(secili);
  $('#pdf').onclick=yazdir;
  $('#xls').onclick=()=>{const b=bakiyeler();excelIndir('uye-listesi',[UYE.map(a=>a[1])].concat(suz().map(u=>UYE.map(([k,,t])=>k==='borc'?(b[u.id]||0):t==='date'?tarih(u[k]):String(u[k]??'')))))};
};

const siradakiNo=()=>V.col.uye.reduce((m,u)=>Math.max(m,+u.no||0),0)+1;
function uyeForm(u){
  const yeni=!u,alanlar=UYE.filter(a=>a[0]!=='borc').map(a=>a.slice());
  if(yeni)alanlar.push(['devir','Devreden borç (varsa)']);
  formKutu(yeni?'Yeni üye':'Üye düzenle',alanlar,u||{no:siradakiNo(),kayit:bugun(),durum:'Aktif',gorev:'Üye'},async v=>{
    const {devir,...bilgi}=v;
    if(!bilgi.ad){bildir('Adı soyadı boş olamaz');return false}
    if(bilgi.tc&&V.col.uye.some(x=>x.tc===bilgi.tc&&x.id!==u?.id)){bildir('Bu T.C. kimlik numarası başka üyede kayıtlı');return false}
    if(devir&&!(tutarOku(devir)>0)){bildir('Devreden borç geçerli bir tutar olmalı');return false}
    if(kucuk(bilgi.yonetimGorevi)==='başkan'&&bilgi.gorev==='Yönetim'&&baskan()&&baskan().id!==u?.id){bildir('Zaten bir başkan var: '+baskan().ad+'. Önce onun görevini değiştirin.');return false}
    const id=u?.id||yeniId();
    await kaydet('uye',{...u,...bilgi,id});
    if(devir)await kaydet('islem',{tip:'borc',uyeId:id,tarih:bugun(),yil:new Date().getFullYear(),tur:'Diğer',tutar:tutarOku(devir),aciklama:'Devreden borç'});
    const eski=$('#kutular').querySelector('[data-uye]');if(eski){eski.kapat();uyeDetay(id)}
  });
}
const yeniId=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');

function excelTarih(v){v=String(v||'').trim();if(!v)return'';let m;
  if(/^\d{5}(\.\d+)?$/.test(v))return new Date(Date.UTC(1899,11,30)+Math.floor(+v)*864e5).toISOString().slice(0,10);
  if(m=v.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/))return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
  return /^\d{4}-\d\d-\d\d$/.test(v)?v:''}
const baslikSade=s=>kucuk(s).replace(/[^a-zçğıöşü0-9]/g,'');
function excelAl(isle){dosyaSec('.xlsx',async f=>{const r=await api('excelOku',f,{ham:true});isle(r.satirlar.filter(s=>s.some(h=>String(h).trim())))})}
function topluEkle(){
  const k=kutu('Excel ile toplu üye ekleme / güncelleme',`<p>1) Şablonu indirin. 2) Excel'de her satıra bir üye yazın, başlıkları değiştirmeyin. 3) Dosyayı yükleyin.</p><p class="soluk">Tarihler GG.AA.YYYY. Görevi: Üye veya Yönetim. Durumu: Aktif veya Pasif. Yeni üyelerde "Toplam Borcu" devreden borç olarak kaydedilir.</p><p><b>Mükerrer kayıt olmaz:</b> satırdaki <b>T.C. Kimlik No</b> kayıtlı bir üyeyle aynıysa, T.C. yoksa <b>Adı Soyadı</b> (ve varsa Baba Adı) aynıysa o üye <b>güncellenir</b> (yalnızca dolu hücreler yazılır, boş hücreler mevcut bilgiyi silmez). Eşleşme yoksa yeni üye eklenir. Mevcut üyelerde "Toplam Borcu" sütunu dikkate alınmaz.</p><div class="arac"><button id="sablon">Excel şablonunu indir</button><button id="mevcut">Mevcut üyeleri Excel'e aktar</button><button class="ana" id="yukle">Doldurulmuş dosyayı yükle</button></div>`);
  k.querySelector('#sablon').onclick=()=>excelIndir('uye-kayit-sablonu',[UYE.map(a=>a[1])]);
  k.querySelector('#mevcut').onclick=()=>excelIndir('mevcut-uyeler',[UYE.map(a=>a[1])].concat(siraliUye().map(u=>UYE.map(([key,,tip])=>key==='borc'?'':tip==='date'?tarih(u[key]):(u[key]??'')))));
  k.querySelector('#yukle').onclick=()=>excelAl(async s=>{
    const bas=(s[0]||[]).map(baslikSade),yer=UYE.map(a=>bas.indexOf(baslikSade(a[1])));
    if(yer[2]<0){bildir('"Adı Soyadı" başlığı bulunamadı. Şablonu kullanın.');return}
    const uyeler=[],guncel=[],borclar=[],atlanan=[],gorulen=new Set(),sade=t=>kucuk(String(t||'').replace(/\s+/g,' ').trim()),tcMap=new Map(V.col.uye.filter(u=>u.tc).map(u=>[String(u.tc).trim(),u])),adMap=new Map();V.col.uye.forEach(u=>{const a=sade(u.ad);(adMap.get(a)||adMap.set(a,[]).get(a)).push(u)});let no=siradakiNo();
    s.slice(1).forEach((r,i)=>{
      const u={id:yeniId()};UYE.forEach(([key,,tip],j)=>{let v=String(r[yer[j]]??'').trim();if(tip==='date'){const t=excelTarih(v);if(v&&!t)atlanan.push(`Satır ${i+2}: tarih anlaşılamadı (${v}), boş bırakıldı`);v=t}u[key]=v});
      if(!u.ad){atlanan.push(`Satır ${i+2}: ad boş, atlandı`);return}
      if(/^5\d{9}$/.test(u.tel))u.tel='0'+u.tel;
      const anahtar=u.tc?'tc:'+u.tc:'ad:'+sade(u.ad)+'|'+sade(u.baba);
      if(gorulen.has(anahtar)){atlanan.push(`Satır ${i+2}: ${u.ad} - dosyada aynı kişi iki kez var, atlandı`);return}gorulen.add(anahtar);
      let var_=u.tc?tcMap.get(String(u.tc).trim()):null;
      if(!var_){const aday=(adMap.get(sade(u.ad))||[]).filter(x=>!u.baba||!x.baba||sade(x.baba)===sade(u.baba));if(aday.length===1)var_=aday[0];else if(aday.length>1){atlanan.push(`Satır ${i+2}: ${u.ad} - aynı adlı birden fazla üye var, T.C. no veya baba adı yazın, atlandı`);return}}
      if(var_){const yeni={};for(const[key,,tip]of UYE){if(key==='borc'||key==='no'||key==='id')continue;let v=u[key];if(v===''||v==null)continue;if(key==='gorev')v=kucuk(String(v)).startsWith('yön')?'Yönetim':'Üye';else if(key==='durum')v=kucuk(String(v))==='pasif'?'Pasif':'Aktif';else if(key==='derbis')v=derbisKayitli(v)?'Kayıtlı':'Kayıtlı değil';if(String(var_[key]??'')!==String(v))yeni[key]=v}
        if(Object.keys(yeni).length)guncel.push({...var_,...yeni});return}
      u.gorev=kucuk(u.gorev).startsWith('yön')?'Yönetim':'Üye';u.durum=kucuk(u.durum)==='pasif'?'Pasif':'Aktif';if(u.derbis)u.derbis=derbisKayitli(u.derbis)?'Kayıtlı':'Kayıtlı değil';u.no=+u.no||no;no=Math.max(no,u.no)+1;
      if(u.borc){const t=tutarOku(u.borc);if(t>0)borclar.push({tip:'borc',uyeId:u.id,tarih:bugun(),yil:new Date().getFullYear(),tur:'Diğer',tutar:t,aciklama:'Devreden borç'});else if(t!==0)atlanan.push(`Satır ${i+2}: borç tutarı anlaşılamadı (${u.borc})`)}
      delete u.borc;uyeler.push(u);
    });
    if(!confirm(`${uyeler.length} yeni üye eklenecek, ${guncel.length} mevcut üye güncellenecek, ${borclar.length} devreden borç kaydedilecek.\n${atlanan.slice(0,10).join('\n')}${atlanan.length>10?'\n... ve '+(atlanan.length-10)+' uyarı daha':''}\nDevam edilsin mi?`))return;
    if(uyeler.length)await kaydet('uye',uyeler);if(guncel.length)await kaydet('uye',guncel);if(borclar.length)await kaydet('islem',borclar);
    k.kapat();bildir(uyeler.length+' üye eklendi, '+guncel.length+' üye güncellendi');
  });
}

// arama + işaretleme listesi
function uyeSecici(kap,secilenler,satirEk){
  kap.innerHTML=`<div class="arac"><input class="sa" placeholder="Üye ara..." size="30"><button type="button" class="tum">Tümünü seç</button><button type="button" class="hic">Seçimi temizle</button><b class="say"></b></div><div class="kaydir" style="max-height:260px;margin-bottom:12px"><table><tbody></tbody></table></div>`;
  const gorunen=()=>siraliUye().filter(u=>u.durum!=='Pasif'&&uyar(u,kap.querySelector('.sa').value));
  const say=()=>kap.querySelector('.say').textContent=secilenler.size+' üye seçili';
  const ciz2=()=>{const b=bakiyeler();kap.querySelector('tbody').innerHTML=gorunen().map(u=>`<tr><td><label><input type="checkbox" value="${esc(u.id)}" ${secilenler.has(u.id)?'checked':''}> ${esc(u.ad)}</label></td><td>${esc(u.baba)}</td><td>${esc(satirEk?satirEk(u):para(b[u.id]))}</td></tr>`).join('');say()};
  kap.querySelector('.sa').oninput=ciz2;
  kap.querySelector('tbody').onchange=e=>{e.target.checked?secilenler.add(e.target.value):secilenler.delete(e.target.value);say()};
  kap.querySelector('.tum').onclick=()=>{gorunen().forEach(u=>secilenler.add(u.id));ciz2()};
  kap.querySelector('.hic').onclick=()=>{secilenler.clear();ciz2()};
  ciz2();
}
function islemKutu(baslik,alanlar,on,hazirla){
  const sec=new Set(on?[on]:[]);
  const k=formKutu(baslik,alanlar,{},async v=>{
    const t=tutarOku(v.tutar);
    if(!sec.size){bildir('En az bir üye seçin');return false}
    if(!(t>0)||!v.tarih){bildir('Tarih ve sıfırdan büyük tutar girin');return false}
    if(!(+v.yil>1950&&+v.yil<2200)){bildir('Dönem yılını girin');return false}
    if(!confirm(`${sec.size} üyeye, her biri ${para(t)} olmak üzere ${baslik.toLowerCase()} kaydedilsin mi?\nToplam: ${para(t*sec.size)}`))return false;
    await kaydet('islem',[...sec].map(uyeId=>({...hazirla(v),uyeId,tutar:t,yil:+v.yil,tarih:v.tarih,tur:v.tur,aciklama:v.aciklama})));
    bildir(sec.size+' kayıt eklendi');
  });
  const d=document.createElement('div');k.querySelector('form').prepend(d);uyeSecici(d,sec);
}
const ortak=()=>[['tarih','İşlem tarihi','date',null,bugun()],['yil','Dönem (yıl)','number',null,new Date().getFullYear()],['tur','Tür','sec',TURLER],['tutar','Tutar (kişi başı, ₺)'],['aciklama','Açıklama','uzun']];
function borclandir(){const a=ortak();a[2]=['tur','Borç nedeni','sec',TURLER.filter(t=>t!=='Bağış')];islemKutu('Borçlandırma',a,'',()=>({tip:'borc'}))}
function tahsilat(on){const a=ortak();a.splice(3,0,['kasa','Kasa','sec',KASALAR]);islemKutu('Tahsilat',a,on,v=>({tip:'tahsilat',kasa:v.kasa}))}
function islemDuzenle(col,x,sonra){
  const a=[['tarih','İşlem tarihi','date'],['tutar','Tutar (₺)'],['aciklama','Açıklama','uzun']];
  if(col==='islem'){a.splice(1,0,['yil','Dönem (yıl)','number'],['tur','Tür','sec',TURLER]);if(x.tip==='tahsilat')a.splice(3,0,['kasa','Kasa','sec',KASALAR])}
  else a.splice(1,0,['tur','Tür','sec',x.tip==='gider'?GIDER_TUR:GELIR_TUR],['kim',x.tip==='gider'?'Ödenen kişi / yer':'Bağışçı / kaynak'],['kasa','Kasa','sec',KASALAR]);
  formKutu('Kaydı düzelt',a,x,async v=>{const t=tutarOku(v.tutar);if(!(t>0)||!v.tarih){bildir('Tarih ve geçerli tutar girin');return false}const {col:_c,giris,cikis,...temiz}=x;if(col==='islem')delete temiz.kim;await kaydet(col,{...temiz,...v,tutar:t,...(v.yil?{yil:+v.yil}:{})});sonra&&sonra()});
}
const islemDugme=x=>`<button class="kucuk" data-duz="${esc(x.id)}">Düzelt</button>${ben.admin?` <button class="kucuk" data-iptal="${esc(x.id)}">${x.iptal?'Geri al':'İptal'}</button> <button class="kucuk tehlike" data-sil="${esc(x.id)}">Sil</button>`:''}`;
function islemBagla(kap,bul,sonra){
  kap.querySelectorAll('[data-duz]').forEach(b=>b.onclick=()=>{const [col,x]=bul(b.dataset.duz);islemDuzenle(col,x,sonra)});
  kap.querySelectorAll('[data-iptal]').forEach(b=>b.onclick=async()=>{const [col,x]=bul(b.dataset.iptal);const ham=V.col[col].find(y=>y.id===x.id);if(!confirm(ham.iptal?'İptal geri alınsın mı?':'Kayıt iptal edilsin mi?'))return;await kaydet(col,{...ham,iptal:!ham.iptal});sonra()});
  kap.querySelectorAll('[data-sil]').forEach(b=>b.onclick=async()=>{const [col,x]=bul(b.dataset.sil);if(await sil(col,x.id))sonra()});
}

function uyeDetay(id){
  const k=kutu('Üye kartı ve cari hesap ekstresi','');k.dataset.uye=id;
  const doldur=()=>{
    const u=V.col.uye.find(x=>x.id===id);if(!u){k.kapat();return}
    const isl=uyeIslem(id).sort((a,b)=>a.tarih.localeCompare(b.tarih)||String(a.olusturma).localeCompare(String(b.olusturma)));
    let bak=0;const yillar={};
    const satir=isl.map(i=>{const bagis=i.tip==='tahsilat'&&i.tur==='Bağış',borc=i.tip==='borc'?i.tutar:0,alacak=i.tip==='tahsilat'?i.tutar:0;
      if(!i.iptal&&!bagis){bak=Math.round((bak+borc-alacak)*100)/100;const y=yillar[i.yil]||(yillar[i.yil]={b:0,a:0});y.b+=borc;y.a+=alacak}
      return {i,borc,alacak,bak,islemAdi:i.tip==='borc'?'Borçlandırma':bagis?'Bağış (borçtan düşmez)':'Tahsilat ('+i.kasa+')'}});
    k.querySelector('.ic').innerHTML=`<div class="arac"><button id="dz">Bilgileri düzenle</button><button id="th" class="ana">Tahsilat gir</button><button id="dr">${u.durum==='Pasif'?'Aktife al':'Pasife çevir'}</button>${ben.admin?'<button id="us" class="tehlike">Üyeyi sil</button>':''}<span class="bos"></span><button id="ex">Excel</button><button id="pd">Yazdır / PDF</button></div>
    <h3>${esc(u.ad)} — güncel bakiye: ${para(bak)} ${bak>0?'(borçlu)':bak<0?'(alacaklı)':''}</h3>
    <div class="form">${UYE.filter(a=>a[0]!=='borc').map(([key,e,t])=>`<div><div class="soluk">${e}</div>${esc(t==='date'?tarih(u[key]):u[key])||'-'}</div>`).join('')}${u.gorev==='Yönetim'?`<div><div class="soluk">Yönetimde geçen süre</div>${sure(u.kararTarihi)||'-'}</div>`:''}${u.durum==='Pasif'?`<div><div class="soluk">Pasife alınma</div>${tarih(u.pasifTarihi)} ${esc(u.pasifNeden)}</div>`:''}</div>
    <h3>Dönem özeti</h3>${tablo(['Dönem','Borç','Ödenen','Kalan'],Object.keys(yillar).sort().map(y=>`<tr class="${yillar[y].b-yillar[y].a>0.004?'borclu':''}"><td>${esc(y)}</td><td>${para(yillar[y].b)}</td><td>${para(yillar[y].a)}</td><td>${para(yillar[y].b-yillar[y].a)}</td></tr>`))}
    <h3 style="margin-top:14px">Hesap hareketleri</h3>${tablo(['Tarih','Dönem','İşlem','Neden','Açıklama','Borç','Alacak','Bakiye','<span class="yazma">İşlemi yapan</span>',''],satir.map(s=>`<tr class="${s.i.iptal?'iptal':''}"><td>${tarih(s.i.tarih)}</td><td>${esc(s.i.yil)}</td><td>${esc(s.islemAdi)}</td><td>${esc(s.i.tur)}</td><td>${esc(s.i.aciklama)}</td><td class="sag">${s.borc?para(s.borc):''}</td><td class="sag">${s.alacak?para(s.alacak):''}</td><td class="sag">${para(s.bak)}</td><td class="yazma soluk">${esc(s.i.duzenleyen||s.i.olusturan)}</td><td class="yazma">${islemDugme(s.i)}</td></tr>`))}`;
    const q=s=>k.querySelector(s);
    q('#dz').onclick=()=>uyeForm(u);q('#th').onclick=()=>tahsilat(id);q('#pd').onclick=yazdir;
    q('#dr').onclick=()=>{if(u.durum==='Pasif'){if(confirm('Üye aktife alınsın mı?'))kaydet('uye',{...u,durum:'Aktif'}).then(doldur)}else formKutu('Pasife çevir',[['pasifTarihi','Tarih','date',null,bugun()],['pasifNeden','Neden','sec',['Yaş nedeniyle','Kendi isteğiyle','Vefat','Diğer']]],{},async v=>{await kaydet('uye',{...u,...v,durum:'Pasif'});doldur()})};
    if(ben.admin)q('#us').onclick=async()=>{if(isl.length){bildir('Hesap hareketi olan üye silinemez; pasife çevirin.');return}if(await sil('uye',id))k.kapat()};
    q('#ex').onclick=()=>excelIndir('ekstre-'+u.ad,[['Tarih','Dönem','İşlem','Neden','Açıklama','Borç','Alacak','Bakiye']].concat(satir.filter(s=>!s.i.iptal).map(s=>[tarih(s.i.tarih),String(s.i.yil),s.islemAdi,s.i.tur,s.i.aciklama||'',s.borc,s.alacak,s.bak])));
    islemBagla(k,x=>['islem',V.col.islem.find(i=>i.id===x)],doldur);
  };
  doldur();
  // tahsilat vb. pencereleri kapanınca ekstreyi tazele
  const izle=new MutationObserver(()=>{if(!k.isConnected)izle.disconnect();else if($('#kutular').lastElementChild===k)doldur()});
  izle.observe($('#kutular'),{childList:true});
}

// ================= KASA =================
const yilBasi=()=>new Date().getFullYear()+'-01-01',yilSonu=()=>new Date().getFullYear()+'-12-31';
const GELIR_TUR=['Aidat','Kaşe','Bağış','Cenaze','Açılış / Devir','Diğer'],GIDER_TUR=['Etkinlik','Burs','Cenaze','Yardım','Fatura / Kira','Diğer'];
let KF={kasa:'',yon:'',bas:yilBasi(),son:yilSonu(),tur:'Tümü'};
SAYFA.kasa=el=>{
  const hepsi=kasaHareketleri().filter(x=>!KF.kasa||x.kasa===KF.kasa);
  const aralik=hepsi.filter(x=>(!KF.bas||x.tarih>=KF.bas)&&(!KF.son||x.tarih<=KF.son));
  const yonOk=x=>!KF.yon||(KF.yon==='gelir')===(x.giris>0);
  const turler=['Tümü',...new Set((KF.yon==='gelir'?GELIR_TUR:KF.yon==='gider'?GIDER_TUR:GELIR_TUR.concat(GIDER_TUR)).concat(hepsi.filter(yonOk).map(x=>x.tur)).filter(Boolean))];
  if(!turler.includes(KF.tur))KF.tur='Tümü';
  let bak=toplam(gecerli(hepsi).filter(x=>KF.bas&&x.tarih<KF.bas),x=>x.giris-x.cikis);const devir=bak;
  const tumu=aralik.map(x=>{if(!x.iptal)bak=Math.round((bak+x.giris-x.cikis)*100)/100;return {x,bak}});
  const filtreli=KF.tur!=='Tümü'||!!KF.yon;
  const satir=tumu.filter(s=>yonOk(s.x)&&(KF.tur==='Tümü'||s.x.tur===KF.tur));
  const g=gecerli(aralik),gorunen=gecerli(satir.map(s=>s.x));
  const secili=g.filter(x=>KF.tur==='Tümü'||x.tur===KF.tur),sGelir=toplam(secili,x=>x.giris),sGider=toplam(secili,x=>x.cikis);
  const turOzet=[...new Set(g.map(x=>x.tur))].sort((a,b)=>a.localeCompare(b,'tr'));
  const bas=['Tarih','Kasa','Tür','Kişi / yer','Açıklama','Giriş (gelir)','Çıkış (gider)'];
  el.innerHTML=`<div class="kartlar">${[['Toplam bakiye',kasaBakiye()],['Nakit kasa',kasaBakiye('Nakit')],['Banka',kasaBakiye('Banka')]].map(([a,t])=>`<div class="kart"><div class="soluk">${a}</div><div class="sayi">${para(t)}</div></div>`).join('')}</div>
  <div class="arac">${[['','Tüm kasa'],['Banka','Banka'],['Nakit','Nakit kasa']].map(([v,a])=>`<button data-k="${v}" class="${KF.kasa===v?'sec':''}">${a}</button>`).join('')}<span class="bos"></span>${[['','Tüm hareketler'],['gelir','Gelirler (giriş)'],['gider','Giderler (çıkış)']].map(([v,a])=>`<button data-y="${v}" class="${KF.yon===v?'sec':''}">${a}</button>`).join('')}</div>
  <div class="arac"><button class="ana" id="gelir">+ Gelir (giriş) ekle</button><button id="gelirX">Gelirleri Excel ile al / ver</button><span class="bos"></span><button class="ana" id="gider">+ Gider (çıkış) ekle</button><button id="giderX">Giderleri Excel ile al / ver</button></div>
  <div class="arac">Tarih <input type="date" id="bas" value="${KF.bas}"> – <input type="date" id="son" value="${KF.son}"> Tür <select id="tur">${turler.map(t=>`<option ${t===KF.tur?'selected':''}>${esc(t)}</option>`).join('')}</select><button id="tumZaman">Tüm zamanlar</button><button data-hz="ay">Bu ay</button><button data-hz="gecenay">Geçen ay</button><button data-hz="30">Son 30 gün</button><button data-hz="yil">Bu yıl</button><span class="bos"></span><button id="ex">Listeyi Excel'e aktar</button><button id="pd">Ekstre PDF / Yazdır</button></div>
  <div class="iki"><div class="kart"><div class="soluk">Seçili tür: <b>${esc(KF.tur==='Tümü'?'Tüm türler':KF.tur)}</b> · ${KF.kasa||'tüm kasa'} · ${tarih(KF.bas)||'başlangıç'} – ${tarih(KF.son)||'bugün'}</div><div class="sayi" style="color:var(--y)">Gelir: ${para(sGelir)}</div><div class="sayi" style="color:var(--k)">Gider: ${para(sGider)}</div><div class="soluk">Fark: ${para(sGelir-sGider)}</div></div>
  <div class="kart"><h3>Türlere göre toplam (türe tıklayın)</h3>${tablo(['Tür','<div class="sag">Gelir</div>','<div class="sag">Gider</div>'],turOzet.map(t=>`<tr class="tik" data-tur="${esc(t)}"><td>${esc(t)}</td><td class="sag">${para(toplam(g.filter(x=>x.tur===t),x=>x.giris))}</td><td class="sag">${para(toplam(g.filter(x=>x.tur===t),x=>x.cikis))}</td></tr>`))}</div></div>
  <h3>${KF.yon==='gelir'?'Gelirler':KF.yon==='gider'?'Giderler':'Tüm hareketler'} — ${KF.kasa||'tüm kasa'}</h3>
  <p>${filtreli?'':`Devreden: <b>${para(devir)}</b> · `}Giren: <b>${para(toplam(gorunen,x=>x.giris))}</b> · Çıkan: <b>${para(toplam(gorunen,x=>x.cikis))}</b>${filtreli?'':` · Dönem sonu bakiye: <b>${para(bak)}</b>`}</p>
  ${tablo(bas.concat(filtreli?[]:['Bakiye'],''),satir.slice().reverse().map(({x,bak})=>`<tr class="${x.iptal?'iptal':''}"><td>${tarih(x.tarih)}</td><td>${esc(x.kasa)}</td><td>${esc(x.tur)}</td><td>${esc(x.kim)}</td><td>${esc(x.aciklama)}</td><td class="sag">${x.giris?para(x.giris):''}</td><td class="sag">${x.cikis?para(x.cikis):''}</td>${filtreli?'':`<td class="sag">${para(bak)}</td>`}<td class="yazma">${islemDugme(x)}</td></tr>`))}`;
  el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{KF.kasa=b.dataset.k;ciz()});
  el.querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>{KF.yon=b.dataset.y;KF.tur='Tümü';ciz()});
  el.querySelectorAll('[data-tur]').forEach(r=>r.onclick=()=>{KF.tur=r.dataset.tur;ciz()});
  for(const k of['bas','son','tur'])$('#'+k).onchange=e=>{KF[k]=e.target.value;ciz()};
  $('#tumZaman').onclick=()=>{KF.bas=KF.son='';ciz()};
  el.querySelectorAll('[data-hz]').forEach(b=>b.onclick=()=>{const t=new Date(),f=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10),y=t.getFullYear(),a=t.getMonth(),h=b.dataset.hz;
    if(h==='ay'){KF.bas=f(new Date(y,a,1));KF.son=f(new Date(y,a+1,0))}else if(h==='gecenay'){KF.bas=f(new Date(y,a-1,1));KF.son=f(new Date(y,a,0))}else if(h==='30'){KF.bas=f(new Date(t.getTime()-29*864e5));KF.son=f(t)}else{KF.bas=f(new Date(y,0,1));KF.son=f(new Date(y,11,31))}ciz()});
  const yeni=tip=>{const gelir=tip==='gelir';formKutu(gelir?'Yeni gelir (giriş) kaydı':'Yeni gider (çıkış) kaydı',[['tarih','Tarih','date',null,bugun()],['tur','Tür','sec',gelir?GELIR_TUR:GIDER_TUR],['kasa','Kasa','sec',KASALAR],['tutar','Tutar (₺)'],['kim',gelir?'Bağışçı / kaynak':'Ödenen kişi / yer'],['aciklama','Açıklama (etkinlik, burs vb.)','uzun']],{},async v=>{const t=tutarOku(v.tutar);if(!(t>0)||!v.tarih){bildir('Tarih ve geçerli tutar girin');return false}await kaydet('kasa',{...v,tip,tutar:t})},gelir?'<p class="soluk">Üyeye bağlı aidat için Üyeler > Tahsilat kullanın. Burada girilen gelir üyenin borcunu düşürmez.</p>':'')};
  $('#gelir').onclick=()=>yeni('gelir');$('#gider').onclick=()=>yeni('gider');
  $('#gelirX').onclick=()=>kasaAktar('gelir');$('#giderX').onclick=()=>kasaAktar('gider');$('#pd').onclick=yazdir;
  $('#ex').onclick=()=>excelIndir((KF.kasa||'tum-kasa')+'-'+(KF.yon||'hareketler'),[bas.concat(filtreli?[]:['Bakiye'])].concat(satir.filter(s=>!s.x.iptal).reverse().map(({x,bak})=>[tarih(x.tarih),x.kasa,x.tur,x.kim,x.aciklama||'',x.giris,x.cikis].concat(filtreli?[]:[bak]))));
  islemBagla(el,id=>{const x=kasaHareketleri().find(y=>y.id===id);return [x.col,x]},ciz);
};
function kasaAktar(tip){
  const gelir=tip==='gelir',ad=gelir?'Gelir':'Gider',turlar=gelir?GELIR_TUR:GIDER_TUR;
  const bas=['Tarih','Tür','Kasa','Tutar',gelir?'Bağışçı / Kaynak':'Ödenen Kişi / Yer','Açıklama'];
  const k=kutu(ad+' kayıtlarını Excel ile al / ver',`<p>Şablonu indirin, her satıra bir kayıt yazın ve yükleyin. Tarih GG.AA.YYYY; Kasa "Nakit" veya "Banka"; Tür: ${turlar.join(', ')} (başka tür de yazılabilir). Zaten kayıtlı aynı satırlar tekrar eklenmez.</p><div class="arac"><button id="s">Boş şablonu indir</button><button class="ana" id="y">Dolu dosyayı yükle</button><button id="d">Mevcut ${kucuk(ad)} kayıtlarını dışa aktar</button></div>`);
  k.querySelector('#s').onclick=()=>excelIndir(kucuk(ad)+'-sablonu',[bas]);
  k.querySelector('#d').onclick=()=>excelIndir(kucuk(ad)+'-kayitlari',[bas].concat(V.col.kasa.filter(x=>x.tip===tip&&!x.iptal).sort((a,b)=>a.tarih.localeCompare(b.tarih)).map(x=>[tarih(x.tarih),x.tur,x.kasa,x.tutar,x.kim||'',x.aciklama||''])));
  k.querySelector('#y').onclick=()=>excelAl(async s=>{
    const h=(s[0]||[]).map(baslikSade),yer=bas.map(b=>h.indexOf(baslikSade(b)));
    if([0,2,3].some(i=>yer[i]<0)){bildir('Tarih, Kasa ve Tutar başlıkları gerekli. Şablonu kullanın.');return}
    const anahtar=x=>[x.tarih,x.tur,x.kasa,x.tutar,x.kim||''].join('|'),var_=new Set(V.col.kasa.filter(x=>x.tip===tip&&!x.iptal).map(anahtar));
    const ok=[],hata=[];let tekrar=0;
    s.slice(1).forEach((r,i)=>{const v=j=>String(r[yer[j]]??'').trim(),t=excelTarih(v(0)),kasa=KASALAR.find(x=>kucuk(x)===kucuk(v(2))),tutar=tutarOku(v(3));
      if(!(t&&kasa&&tutar>0)){hata.push(i+2);return}
      const o={tip,tarih:t,tur:turlar.find(x=>kucuk(x)===kucuk(v(1)))||v(1)||'Diğer',kasa,tutar,kim:v(4),aciklama:v(5)};
      if(var_.has(anahtar(o))){tekrar++;return}ok.push(o)});
    if(!confirm(`${ok.length} ${kucuk(ad)} kaydı eklenecek (toplam ${para(toplam(ok,x=>x.tutar))}).${tekrar?'\nZaten kayıtlı olduğu için atlanan: '+tekrar:''}${hata.length?'\nHatalı olduğu için eklenmeyecek satırlar: '+hata.join(', '):''}`))return;
    if(ok.length)await kaydet('kasa',ok);k.kapat();
  });
}

// ================= TOPLANTI / ETKİNLİK =================
const KAYIT={
  toplanti:{ad:'Toplantı',alan:[['tarih','Tarih','date'],['no','Toplantı / karar no'],['konu','Konu'],['yer','Yer'],['aciklama','Alınan kararlar / notlar','uzun']],bas:['Sıra','Tarih','Karar no','Konu','Yer','Notlar']},
  etkinlik:{ad:'Etkinlik',alan:[['tarih','Tarih','date'],['tur','Etkinlik türü'],['saat','Saat','time'],['yer','Yer'],['baskan','Dönemin başkanı'],['katilim','Katılımcı sayısı','number'],['aciklama','Nasıl gerçekleştirildi','uzun']],bas:['Sıra','Tarih','Etkinlik türü','Saat','Yer','Başkan','Katılım','Açıklama']}
};
function kayitSayfasi(el,col){
  const T=KAYIT[col],l=V.col[col].slice().sort((a,b)=>a.tarih.localeCompare(b.tarih));
  const say={};if(col==='etkinlik')l.forEach(x=>say[x.tur]=(say[x.tur]||0)+1);
  el.innerHTML=`<div class="arac"><h2>${T.ad} kayıtları (${l.length})</h2><span class="bos"></span><button class="ana" id="yeni">+ Yeni ${kucuk(T.ad)}</button><button id="ex">Excel'e aktar</button><button id="pd">Yazdır / PDF</button></div>
  ${Object.keys(say).length?`<p>${Object.entries(say).map(([t,n])=>`${esc(t)}: <b>${n}</b>`).join(' · ')}</p>`:''}
  ${tablo(T.bas.concat('Belgeler',''),l.map((x,i)=>`<tr><td>${i+1}</td>${T.alan.map(([k,,t])=>`<td>${esc(t==='date'?tarih(x[k]):x[k])}</td>`).join('')}<td>${(x.ekler||[]).map(e=>`<button class="kucuk" data-ek="${esc(e)}">${esc(e.slice(9))}</button>`).join(' ')}</td><td class="yazma"><button class="kucuk" data-d="${esc(x.id)}">Düzelt</button> <button class="kucuk" data-y="${esc(x.id)}">Belge ekle</button>${ben.admin?` <button class="kucuk tehlike" data-s="${esc(x.id)}">Sil</button>`:''}</td></tr>`))}`;
  const bul=id=>V.col[col].find(x=>x.id===id);
  const form=x=>formKutu(x?T.ad+' düzelt':'Yeni '+kucuk(T.ad),T.alan,x||{tarih:bugun(),baskan:baskan()?.ad||''},async v=>{if(!v.tarih||!(v.konu||v.tur)){bildir('Tarih ve '+(col==='toplanti'?'konu':'tür')+' girin');return false}await kaydet(col,{...x,...v})});
  $('#yeni').onclick=()=>form();$('#pd').onclick=yazdir;
  $('#ex').onclick=()=>excelIndir(col+'-listesi',[T.bas].concat(l.map((x,i)=>[i+1,...T.alan.map(([k,,t])=>t==='date'?tarih(x[k]):String(x[k]??''))])));
  el.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>form(bul(b.dataset.d)));
  el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>sil(col,b.dataset.s));
  el.querySelectorAll('[data-ek]').forEach(b=>b.onclick=()=>api('ekAc',{dosya:b.dataset.ek}));
  el.querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>dosyaSec('.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.txt',async f=>{const r=await api('ek?ad='+encodeURIComponent(f.name),f,{ham:true});const x=bul(b.dataset.y);await kaydet(col,{...x,ekler:[...(x.ekler||[]),r.dosya]});bildir('Belge eklendi')}));
}
SAYFA.toplanti=el=>kayitSayfasi(el,'toplanti');
const ETK_TUR=['Nişan','Kına','Düğün','Nikah','Sünnet','Diğer'];
const etkTur=x=>x.tur==='Diğer'&&x.turAcik?x.turAcik:(x.tur||'');
let EF={ara:'',tur:'Tümü',sira:'yakin'};
SAYFA.etkinlik=el=>{
  const hepsi=V.col.etkinlik,bg=bugun();
  const turler=['Tümü',...new Set(ETK_TUR.slice(0,5).concat(hepsi.map(etkTur).filter(Boolean)))];
  if(!turler.includes(EF.tur))EF.tur='Tümü';
  const sirala={yakin:(a,b)=>{const ga=a.tarih>=bg,gb=b.tarih>=bg;return ga!==gb?(ga?-1:1):ga?a.tarih.localeCompare(b.tarih):b.tarih.localeCompare(a.tarih)},eski:(a,b)=>a.tarih.localeCompare(b.tarih),yeni:(a,b)=>b.tarih.localeCompare(a.tarih)}[EF.sira];
  const l=hepsi.filter(x=>(EF.tur==='Tümü'||etkTur(x)===EF.tur)&&kucuk([etkTur(x),x.yer,x.baskan,x.aciklama,tarih(x.tarih)].join(' ')).includes(kucuk(EF.ara))).sort(sirala);
  const planli=l.filter(x=>!x.tamam),biten=l.filter(x=>x.tamam),say={};
  hepsi.forEach(x=>{const t=etkTur(x);say[t]=(say[t]||0)+1});
  const T=['Sıra','Tarih','Etkinlik türü','Saat','Yer','Dönemin başkanı','Katılım','Açıklama','Belgeler',''];
  const satirlar=liste=>liste.map((x,i)=>`<tr><td>${i+1}</td><td>${tarih(x.tarih)}${!x.tamam&&x.tarih<bg?' <small class="soluk">(tarihi geçti)</small>':''}</td><td>${esc(etkTur(x))}</td><td>${esc(x.saat)}</td><td>${esc(x.yer)}</td><td>${esc(x.baskan)}</td><td>${esc(x.katilim)}</td><td>${esc(x.aciklama)}</td><td>${(x.ekler||[]).map(e=>`<button class="kucuk" data-ek="${esc(e)}">${esc(e.slice(9))}</button>`).join(' ')}</td><td class="yazma"><button class="kucuk" data-t="${esc(x.id)}">${x.tamam?'Geri al':'Tamamlandı'}</button> <button class="kucuk" data-d="${esc(x.id)}">Düzelt</button> <button class="kucuk" data-b="${esc(x.id)}">Belge ekle</button>${ben.admin?` <button class="kucuk tehlike" data-s="${esc(x.id)}">Sil</button>`:''}</td></tr>`);
  el.innerHTML=`<div class="arac"><h2>Etkinlikler (${hepsi.length})</h2><span class="bos"></span><button class="ana" id="yeni">+ Yeni etkinlik</button><button id="ex">Excel'e aktar</button><button id="pd">Yazdır / PDF</button></div>
  <div class="arac"><input id="ara" placeholder="Etkinlik ara (tür, yer, başkan...)" size="32" value="${esc(EF.ara)}"><label class="soluk">Tür <select id="ftur">${turler.map(t=>`<option ${t===EF.tur?'selected':''}>${esc(t)}</option>`).join('')}</select></label><label class="soluk">Sıralama <select id="fsira">${[['yakin','En yakın tarih üstte'],['eski','Eskiden yeniye'],['yeni','Yeniden eskiye']].map(([v,a])=>`<option value="${v}" ${EF.sira===v?'selected':''}>${a}</option>`).join('')}</select></label></div>
  <p>${Object.entries(say).map(([t,n])=>`${esc(t)}: <b>${n}</b>`).join(' · ')||'Henüz etkinlik yok.'}</p>
  <h3>Planlanan / devam eden etkinlikler (${planli.length})</h3>${tablo(T,satirlar(planli))}
  <h3 style="margin-top:18px">Tamamlanan etkinlikler — Tamamlandı (${biten.length})</h3>${tablo(T,satirlar(biten))}`;
  const bul=id=>hepsi.find(x=>x.id===id);
  const form=x=>formKutu(x?'Etkinlik düzelt':'Yeni etkinlik',[['tarih','Tarih','date'],['tur','Etkinlik türü','sec',ETK_TUR],['turAcik','Tür "Diğer" ise yazın'],['saat','Saat','time'],['yer','Yer'],['baskan','Dönemin başkanı'],['katilim','Katılımcı sayısı','number'],['durum','Durumu','sec',['Planlandı','Tamamlandı']],['aciklama','Nasıl gerçekleştirildi','uzun']],{baskan:baskan()?.ad||'',tur:ETK_TUR[0],...x,durum:x?.tamam?'Tamamlandı':'Planlandı',...(x?{}:{tarih:bugun()})},async v=>{
    if(!v.tarih||!v.tur){bildir('Tarih ve tür girin');return false}if(v.tur==='Diğer'&&!v.turAcik){bildir('Diğer için türü yazın');return false}
    const {durum,...r}=v;await kaydet('etkinlik',{...x,...r,tamam:durum==='Tamamlandı',tamamTarih:durum==='Tamamlandı'?(x?.tamamTarih||bugun()):''})});
  $('#yeni').onclick=()=>form();$('#pd').onclick=yazdir;
  $('#ara').oninput=e=>{EF.ara=e.target.value;ciz();const i=$('#ara');i.focus();i.setSelectionRange(EF.ara.length,EF.ara.length)};
  $('#ftur').onchange=e=>{EF.tur=e.target.value;ciz()};$('#fsira').onchange=e=>{EF.sira=e.target.value;ciz()};
  $('#ex').onclick=()=>{const s=planli.concat(biten);excelIndir('etkinlik-listesi',[['Sıra','Tarih','Etkinlik türü','Saat','Yer','Dönemin başkanı','Katılım','Açıklama','Durum']].concat(s.map((x,i)=>[i+1,tarih(x.tarih),etkTur(x),x.saat||'',x.yer||'',x.baskan||'',String(x.katilim??''),x.aciklama||'',x.tamam?'Tamamlandı':'Planlandı'])))};
  el.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const x=bul(b.dataset.t);kaydet('etkinlik',{...x,tamam:!x.tamam,tamamTarih:x.tamam?'':bugun()})});
  el.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>form(bul(b.dataset.d)));
  el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>sil('etkinlik',b.dataset.s));
  el.querySelectorAll('[data-ek]').forEach(b=>b.onclick=()=>api('ekAc',{dosya:b.dataset.ek}));
  el.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>dosyaSec('.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.txt',async f=>{const r=await api('ek?ad='+encodeURIComponent(f.name),f,{ham:true});const x=bul(b.dataset.b);await kaydet('etkinlik',{...x,ekler:[...(x.ekler||[]),r.dosya]});bildir('Belge eklendi')}));
};

// ================= SOSYAL MEDYA =================
const SOSYAL=[['instagram','Instagram'],['facebook','Facebook'],['youtube','YouTube'],['web','Web sitesi'],['wagrup','WhatsApp grubu / kanalı']];
const waNo=t=>{let n=String(t||'').replace(/\D/g,'').replace(/^00/,'');if(n.length===11&&n[0]==='0')n='9'+n;else if(n.length===10&&n[0]==='5')n='90'+n;return n.length>=11?n:''};
const tamAdres=a=>/^https?:\/\//i.test(a)?a:'https://'+a;
SAYFA.sosyal=el=>{
  const s=V.ayar.sosyal||{};
  el.innerHTML=`<h2>Sosyal Medya</h2><div class="kartlar">${SOSYAL.map(([k,a])=>`<div class="kart"><h3>${a}</h3><div class="soluk">${esc(s[k]||'Hesap tanımlanmadı')}</div><p>${s[k]?`<button class="ana kucuk" data-ac="${k}">Aç</button> `:''}<button class="kucuk" data-tan="${k}">Hesap tanımla</button></p></div>`).join('')}<div class="kart"><h3>WhatsApp duyurusu</h3><div class="soluk">Davet, cenaze, bilgilendirme</div><p><button class="ana kucuk" id="wa">Mesaj yaz</button></p></div></div>`;
  el.querySelectorAll('[data-ac]').forEach(b=>b.onclick=()=>ac(tamAdres(s[b.dataset.ac])));
  el.querySelectorAll('[data-tan]').forEach(b=>b.onclick=()=>{const k=b.dataset.tan;formKutu('Hesap adresi',[['adres','Sayfa bağlantısı (https://...)']],{adres:s[k]},v=>ayarKaydet({sosyal:{...s,[k]:v.adres}}))});
  $('#wa').onclick=duyuru;
};
function duyuru(){
  const sec=new Set();
  const k=kutu('WhatsApp duyurusu',`<div class="form"><label class="genis">Mesaj<textarea id="msj" rows="5" placeholder="Duyuru metni..."></textarea></label></div><div id="alici"></div>
  <p class="soluk">WhatsApp, kişisel hesaptan tek tuşla toplu gönderime izin vermez. Program her üyenin sohbetini mesaj hazır şekilde sırayla açar, siz WhatsApp'ta Gönder'e basarsınız. Tek seferde göndermek için numaraları kopyalayıp telefonda "toplu mesaj listesi" oluşturabilirsiniz.</p>
  <div class="arac"><button class="ana" id="basla">Sıradaki üyeye gönder</button><button id="mk">Mesajı kopyala</button><button id="nk">Seçili numaraları kopyala</button><b id="ilerleme"></b></div><div id="sira" class="soluk" style="margin-top:10px;line-height:1.9"></div>`);
  uyeSecici(k.querySelector('#alici'),sec,u=>waNo(u.tel)?u.tel:'telefon yok / hatalı');
  const gonderilen=new Set(),q=s=>k.querySelector(s);
  const metin=()=>q('#msj').value.trim()+'\n\nSüleymanhacılar Köyü Dernek Yönetimi';
  const liste=()=>siraliUye().filter(u=>sec.has(u.id)&&waNo(u.tel));
  const guncelle=()=>{const l=liste(),u=l.find(x=>!gonderilen.has(x.id)),n=l.filter(x=>gonderilen.has(x.id)).length;
    q('#basla').textContent=!l.length?'Sıradaki üyeye gönder':u?`Sıradaki: ${u.ad} (${n+1}/${l.length})`:`Tümü açıldı (${l.length}/${l.length})`;
    q('#sira').innerHTML=l.length?l.map(x=>`${gonderilen.has(x.id)?'✅':'⬜'} ${esc(x.ad)}`).join('<br>'):'';};
  q('#alici').addEventListener('click',()=>setTimeout(guncelle,0));q('#alici').addEventListener('change',guncelle);
  const don=()=>{if(!document.hidden&&document.body.contains(k))guncelle()};document.addEventListener('visibilitychange',don);
  q('#msj').oninput=()=>{gonderilen.clear();guncelle()};
  q('#basla').onclick=async()=>{if(!q('#msj').value.trim()){bildir('Mesaj yazın');return}const l=liste(),u=l.find(x=>!gonderilen.has(x.id));if(!u){bildir(l.length?'Seçili üyelerin tümü açıldı':'Telefonu olan üye seçin');return}await ac('https://wa.me/'+waNo(u.tel)+'?text='+encodeURIComponent(metin()));gonderilen.add(u.id);q('#ilerleme').textContent=`${l.filter(x=>gonderilen.has(x.id)).length} / ${l.length} açıldı (son: ${u.ad})`;guncelle()};
  const kopya=(t,m)=>navigator.clipboard.writeText(t).then(()=>bildir(m));
  q('#mk').onclick=()=>kopya(metin(),'Mesaj kopyalandı');
  q('#nk').onclick=()=>kopya(liste().map(u=>'+'+waNo(u.tel)).join('\n'),'Numaralar kopyalandı');
}

// ================= AYARLAR =================
SAYFA.ayarlar=el=>{
  const a=[['adres','Adres','uzun'],['tel','Telefon'],['mail','E-posta'],['banka','Banka'],['sube','Şube'],['hesapAdi','Hesap adı'],['iban','IBAN']];
  el.innerHTML=`<h2>Dernek Bilgileri</h2><div class="kart"><form>${formHtml(a,V.ayar)}<button class="ana">Kaydet</button></form></div><div class="kart" style="margin-top:12px"><h3>Dernek logosu</h3><img src="${esc(V.ayar.logo||'logo.png')}" style="max-height:140px" alt="Logo"><p><button id="lg">Logo seç</button></p></div>`;
  el.querySelector('form').onsubmit=async e=>{e.preventDefault();await ayarKaydet(oku(e.target));bildir('Kaydedildi')};
  $('#lg').onclick=()=>resimSec(r=>ayarKaydet({logo:r}));
};

// ================= YÖNETİCİ =================
SAYFA.yonetim=el=>{
  el.innerHTML=`<div class="iki"><div class="kart"><h3>Kullanıcılar</h3>${tablo(['Kullanıcı','Yetki',''],V.users.map(u=>`<tr><td>${esc(u.ad)}</td><td>${u.admin?'Yönetici':'Kullanıcı'}</td><td><button class="kucuk" data-d="${u.id}">Düzenle / şifre</button> <button class="kucuk tehlike" data-s="${u.id}">Sil</button></td></tr>`))}<p><button class="ana" id="ku">+ Kullanıcı ekle</button></p></div>
  <div class="kart"><h3>Yedekleme</h3><p><button class="ana" id="yd">Yedek al</button> <button id="gy">Yedekten geri yükle</button></p><p class="soluk">Ek belgeler (toplantı/etkinlik dosyaları) yedek dosyasına girmez; veri klasöründeki "ekler" klasörünü de kopyalayın. Günlük otomatik yedekler "yedek" klasöründedir.</p><h3>Veri konumu</h3><p>${esc(V.klasor)}</p><p><button id="ts">Veri konumunu değiştir</button></p></div></div>
  <h3>Giriş / çıkış kayıtları</h3>${tablo(['Kullanıcı','Giriş','Çıkış','IP (yerel ağ)','Cihaz','Not'],V.log.slice().reverse().slice(0,500).map(l=>`<tr><td>${esc(l.kullanici)}</td><td>${tarih(l.giris)}</td><td>${tarih(l.cikis)||'açık'}</td><td>${esc(l.ip)}</td><td>${esc(l.cihaz)}</td><td>${esc(l.not)}</td></tr>`))}`;
  const kf=u=>formKutu(u?'Kullanıcı düzenle':'Yeni kullanıcı',[['ad','Kullanıcı adı'],['sifre',u?'Yeni şifre (boşsa değişmez)':'Şifre','password'],['yetki','Yetki','sec',['Kullanıcı','Yönetici']]],{ad:u?.ad,yetki:u?.admin?'Yönetici':'Kullanıcı'},async v=>{await api('kullanici',{id:u?.id||'',ad:v.ad,sifre:v.sifre,admin:v.yetki==='Yönetici'});await yukle();ciz()});
  $('#ku').onclick=()=>kf();
  el.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>kf(V.users.find(u=>u.id===b.dataset.d)));
  el.querySelectorAll('[data-s]').forEach(b=>b.onclick=async()=>{if(!confirm('Kullanıcı silinsin mi?'))return;await api('kullaniciSil',{id:b.dataset.s});await yukle();ciz()});
  $('#yd').onclick=async()=>{indir(await api('yedek',{},{blob:true}),'dernek-yedek-'+bugun()+'.json');bildir('Yedek İndirilenler klasörüne kaydedildi')};
  $('#gy').onclick=()=>dosyaSec('.json',async f=>{if(!confirm('Tüm veriler bu yedekteki haline dönecek. Devam edilsin mi?'))return;await api('geriyukle',f,{ham:true});ben=null;token='';girisEkrani();bildir('Yedek yüklendi, yeniden giriş yapın')});
  $('#ts').onclick=()=>formKutu('Veri konumunu değiştir',[['klasor','Yeni veri klasörü (tam yol)']],{},async v=>{if(!confirm('Hedefte veri yoksa mevcut veriler kopyalanır; veri varsa ona bağlanılır. Devam?'))return false;await api('tasi',{klasor:v.klasor});ben=null;token='';kapatHepsi();girisEkrani()});
};

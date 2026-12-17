'use strict';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const para=n=>(n||0).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' ₺';
const bugun=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const tarih=s=>s&&/^\d{4}-\d\d-\d\d/.test(s)?s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4)+s.slice(10):(s||'');
const kucuk=s=>String(s??'').toLocaleLowerCase('tr-TR');
const tutarOku=v=>{let s=String(v??'').replace(/[₺\s]|TL/gi,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');const n=Number(s);return Number.isFinite(n)?Math.round(n*100)/100:NaN};
const TURLER=['Aidat','Kaşe','Cenaze','Bağış','Diğer'],KASALAR=['Nakit','Banka'];
let ben=null,token='',V=null,sayfa='ozet';
const WEB=!!window.DERNEK_WEB; // web (telefon/tablet) sürümü: yalnızca yönetici veri işleyebilir

function bildir(m){const b=$('#bildirim');b.textContent=m;b.style.display='block';clearTimeout(bildir.t);bildir.t=setTimeout(()=>b.style.display='none',5000)}
async function api(yol,govde,secenek={}){
  let r;
  try{r=await fetch('/api/'+yol,{method:'POST',headers:{'X-App':'dernek','X-Token':token},body:secenek.ham?govde:JSON.stringify(govde||{})})}
  catch(e){bildir('Programa ulaşılamıyor. Pencereyi kapatıp programı yeniden açın.');throw e}
  if(!r.ok){const h=await r.json().catch(()=>({hata:'Hata'}));if(r.status===401&&ben){ben=null;token='';kapatHepsi();girisEkrani()}bildir(h.hata);throw new Error(h.hata)}
  return secenek.blob?r.blob():r.json();
}
const ac=url=>api('ac',{url});
$('#tescil').onclick=e=>{e.preventDefault();const u='https://wa.me/905353879132';token?ac(u):window.open(u,'_blank','noopener')};
addEventListener('pagehide',()=>navigator.sendBeacon('/api/kapaniyor'));
setInterval(()=>{if(ben)api('ping').catch(()=>{});else api('durum').catch(()=>{})},10000);

async function yukle(){V=await api('veri');for(const k of['uye','islem','kasa','toplanti','etkinlik'])V.col[k]=V.col[k]||[]}
async function kaydet(col,kayitlar){await api('kaydet',{col,kayitlar:[].concat(kayitlar)});await yukle();ciz()}
async function ayarKaydet(o){await api('ayar',o);await yukle();ciz()}
async function sil(col,id){if(!confirm('Kayıt kalıcı olarak silinsin mi?'))return false;await api('sil',{col,id});await yukle();ciz();return true}

// ---- hesaplar
const gecerli=a=>a.filter(x=>!x.iptal);
const uyeIslem=id=>V.col.islem.filter(i=>i.uyeId===id);
function bakiyeler(){const b={};for(const i of gecerli(V.col.islem)){if(i.tip==='tahsilat'&&i.tur==='Bağış')continue;b[i.uyeId]=Math.round(((b[i.uyeId]||0)+(i.tip==='borc'?i.tutar:-i.tutar))*100)/100}return b}
function kasaHareketleri(){
  const uye=Object.fromEntries(V.col.uye.map(u=>[u.id,u]));
  const t=V.col.islem.filter(i=>i.tip==='tahsilat').map(i=>({...i,col:'islem',giris:i.tutar,cikis:0,kim:uye[i.uyeId]?.ad||'(silinmiş üye)'}));
  const k=V.col.kasa.map(i=>({...i,col:'kasa',giris:i.tip==='gelir'?i.tutar:0,cikis:i.tip==='gider'?i.tutar:0,kim:i.kim||''}));
  return t.concat(k).sort((a,b)=>a.tarih.localeCompare(b.tarih)||String(a.olusturma).localeCompare(String(b.olusturma)));
}
const toplam=(a,f)=>Math.round(a.reduce((s,x)=>s+f(x),0)*100)/100;
const kasaBakiye=k=>toplam(gecerli(kasaHareketleri()).filter(x=>!k||x.kasa===k),x=>x.giris-x.cikis);
const aktifler=()=>V.col.uye.filter(u=>u.durum!=='Pasif');
const baskan=()=>aktifler().find(u=>u.gorev==='Yönetim'&&kucuk(u.yonetimGorevi).trim()==='başkan');
function sure(t){if(!t)return'';const a=new Date(t),b=new Date();let ay=(b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth();if(b.getDate()<a.getDate())ay--;if(ay<0)return'';return ay<1?'1 aydan az':[Math.floor(ay/12)&&Math.floor(ay/12)+' yıl',ay%12&&(ay%12)+' ay'].filter(Boolean).join(' ')}

// ---- ortak arayüz
function kutu(baslik,html,hazir){
  const d=document.createElement('div');d.className='perde';
  d.innerHTML=`<div class="kutu"><div class="arac"><h2>${esc(baslik)}</h2><span class="bos"></span><button data-kapat>Kapat ✕</button></div><div class="ic">${html}</div></div>`;
  $('#kutular').append(d);document.body.classList.add('kutuAcik');
  d.kapat=()=>{d.remove();if(!$('.perde'))document.body.classList.remove('kutuAcik')};
  d.querySelector('[data-kapat]').onclick=d.kapat;hazir&&hazir(d);return d;
}
function kapatHepsi(){$('#kutular').innerHTML='';document.body.classList.remove('kutuAcik')}
function alan([ad,etiket,tip,secenek],v){
  v=v??'';let g;if(tip==='sec'&&v&&!secenek.includes(v))secenek=[...secenek,v];
  if(tip==='sec')g=`<select name="${ad}">${secenek.map(s=>`<option ${s===v?'selected':''}>${esc(s)}</option>`).join('')}</select>`;
  else if(tip==='uzun')g=`<textarea name="${ad}" rows="3">${esc(v)}</textarea>`;
  else g=`<input name="${ad}" type="${tip||'text'}" value="${esc(v)}">`;
  return `<label class="${tip==='uzun'?'genis':''}">${esc(etiket)}${g}</label>`;
}
const formHtml=(alanlar,v={})=>`<div class="form">${alanlar.map(a=>alan(a,v[a[0]]??a[4])).join('')}</div>`;
const oku=el=>Object.fromEntries([...el.querySelectorAll('[name]')].map(i=>[i.name,i.value.trim()]));
// basit form penceresi
function formKutu(baslik,alanlar,v,tamam,ek=''){
  const k=kutu(baslik,`<form>${formHtml(alanlar,v)}${ek}<button class="ana">Kaydet</button></form>`);
  const f=k.querySelector('form');
  f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('.ana');b.disabled=true;try{if(await tamam(oku(f),f)!==false)k.kapat()}finally{b.disabled=false}};
  return k;
}
const tablo=(basliklar,satirlar)=>`<div class="kaydir"><table><thead><tr>${basliklar.map(b=>`<th>${b}</th>`).join('')}</tr></thead><tbody>${satirlar.join('')||`<tr><td colspan="${basliklar.length}" class="soluk">Kayıt yok.</td></tr>`}</tbody></table></div>`;
function indir(blob,ad){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=ad;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
async function excelIndir(ad,satirlar){indir(await api('excelYaz',{satirlar},{blob:true}),ad+'.xlsx');bildir(ad+'.xlsx İndirilenler klasörüne kaydedildi')}
function dosyaSec(uzanti,isle){const i=document.createElement('input');i.type='file';i.accept=uzanti;i.onchange=()=>i.files[0]&&isle(i.files[0]);i.click()}
function resimSec(isle){dosyaSec('image/*',f=>{const im=new Image();im.onload=()=>{const o=Math.min(1,500/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*o;c.height=im.height*o;c.getContext('2d').drawImage(im,0,0,c.width,c.height);isle(c.toDataURL('image/png'))};im.onerror=()=>bildir('Resim okunamadı');im.src=URL.createObjectURL(f)})}
function yazdir(){window.print()}

// ---- kurulum ve giriş
async function girisEkrani(){
  $('#menu').innerHTML='';$('#filigran').style.backgroundImage='url("logo.png")';
  $('#ust').innerHTML='<img src="logo.png" alt="Dernek logosu"><h1>Ilgaz Süleymanhacılar Köyü Yardımlaşma Dayanışma ve Kalkındırma Derneği</h1>';
  const d=await api('durum');
  if(d.kurulu){
    $('#ana').innerHTML=`<div class="kart giris"><h2>Giriş</h2><form>${formHtml([['ad','Kullanıcı adı'],['sifre','Şifre','password']])}<button class="ana">Giriş yap</button></form><p class="soluk">Veri klasörü: ${esc(d.veriKlasoru)}</p></div>`;
    $('#ana form').onsubmit=async e=>{e.preventDefault();const r=await api('giris',oku(e.target));token=r.token;ben=r;await yukle();sayfa='ozet';ciz()};
    return;
  }
  const drive=d.drive[0]||'';
  $('#ana').innerHTML=`<div class="kart giris"><h2>İlk kurulum</h2><form>
  <p><label><input type="radio" name="yer" value="yerel" checked> Veriler bu bilgisayarda dursun</label><br><label><input type="radio" name="yer" value="drive"> Veriler Google Drive klasöründe dursun</label></p>
  <p class="soluk" id="dn"></p>
  <div class="form">${alan(['klasor','Veri klasörü'],d.yerel)}${alan(['mod','Kurulum türü','sec',['Yeni dernek kaydı','Var olan veriye bağlan (ikinci cihaz)']])}${alan(['ad','Yönetici kullanıcı adı'],'')}${alan(['sifre','Yönetici şifresi (en az 6 karakter)','password'],'')}</div><button class="ana">Kurulumu tamamla</button></form></div>`;
  const f=$('#ana form');
  f.querySelectorAll('[name=yer]').forEach(r=>r.onchange=()=>{const g=r.value==='drive';f.klasor.value=g?drive:d.yerel;$('#dn').textContent=g?('Bilgisayarda "Drive for desktop" kurulu ve dernek Google hesabıyla açık olmalı.'+(drive?'':' Drive klasörü bulunamadı; yolunu elle yazın (örnek: G:\\Drive\'ım\\DernekVerileri).')):''});
  f.onsubmit=async e=>{e.preventDefault();const o=oku(f);o.mod=f.mod.selectedIndex?'bagla':'yeni';await api('kurulum',o);bildir('Kurulum tamamlandı, giriş yapabilirsiniz');girisEkrani()};
}

const MENU=[['ozet','Ana Ekran'],['uyeler','Üyeler'],['kasa','Kasa'],['toplanti','Toplantılar'],['etkinlik','Etkinlikler'],['sosyal','Sosyal Medya'],['ayarlar','Dernek Bilgileri'],['yonetim','Yönetici Paneli']];
const SAYFA={};
function ciz(){
  if(ciz.son!==sayfa){ciz.son=sayfa;window.scrollTo(0,0)}
  document.body.classList.toggle('misafir',WEB&&!ben.admin);
  const logo=V.ayar.logo||'logo.png';
  $('#filigran').style.backgroundImage=`url("${logo}")`;
  {let b=$('#baski');if(!b){b=document.createElement('div');b.id='baski';document.body.prepend(b)}b.innerHTML=`<img src="${esc(logo)}" alt=""><h1>ILGAZ SÜLEYMANHACILAR KÖYÜ YARDIMLAŞMA DAYANIŞMA VE KALKINDIRMA DERNEĞİ</h1>`}
  $('#ust').innerHTML=`<img src="${esc(logo)}" alt="Dernek logosu"><h1>Ilgaz Süleymanhacılar Köyü Yardımlaşma Dayanışma ve Kalkındırma Derneği</h1>${WEB?'<span class="hsag">':''}<small>${esc(ben.ad)}${ben.admin?' (yönetici)':WEB?' (misafir)':''}</small><button id="yenile">Yenile</button><button id="cik">Çıkış</button>${WEB?'</span>':''}`;
  $('#cik').onclick=async()=>{await api('cikis');ben=null;token='';kapatHepsi();girisEkrani()};
  $('#yenile').onclick=async()=>{await yukle();ciz();bildir('Veriler yenilendi')};
  {const im=$('#ust img');if(im){im.style.cursor='pointer';im.title='Ana ekran';im.onclick=()=>{kapatHepsi();sayfa='ozet';ciz()}}}
  $('#menu').innerHTML=MENU.filter(m=>ben.admin||(m[0]!=='yonetim'&&!(WEB&&m[0]==='ayarlar'))).map(([k,a])=>`<button data-s="${k}" class="${k===sayfa?'sec':''}">${a}</button>`).join('');
  $('#menu').onclick=e=>{const s=e.target.dataset.s;if(s){sayfa=s;ciz()}};
  SAYFA[sayfa]($('#ana'));
}
if(!WEB)girisEkrani();
addEventListener('unhandledrejection',e=>e.preventDefault());

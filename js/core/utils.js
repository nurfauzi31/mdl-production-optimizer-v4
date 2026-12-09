/* Utilitas dasar: selector, format angka, palet warna, KPI plant, tooltip */
/* Rucika ML Production Optimizer v2.1 - app.js  (util, tooltip, chart, widget, kalkulasi, halaman) */
window.onerror=m=>document.body.insertAdjacentHTML("afterbegin",`<div style="background:#E5484D;color:#fff;padding:8px 16px">Terjadi kesalahan tampilan: ${m}</div>`);
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const f=(v,d=1)=>v==null||isNaN(v)?"-":(+v).toLocaleString("id-ID",{minimumFractionDigits:d,maximumFractionDigits:d});
const MON=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"],FULL=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const C={b:"#20407E",y:"#FFC000",r:"#E5484D",g:"#12A150",c:"#00B3E6",p:"#8A5CF6"},uq=a=>[...new Set(a)],avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,med=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[Math.floor(s.length/2)]:null},short=p=>p.replace("PIPA RUCIKA ",""),mean=(a,i)=>avg(a.map(r=>r[i]).filter(v=>v!=null));
const P=DATA.plant,TE=DATA.target_e,TR=DATA.cfg.reject_target,TOEE=DATA.cfg.oee_target||85,ST={w:[.2,.2,.2,.2,.2],m:P.length-1,ev:"std"},PRODS=uq(DATA.ov.map(o=>o.product)).sort(),LINES=uq(DATA.combos.map(c=>c.line)).sort((a,b)=>a-b);let CLICK=null;
/* ---------- tooltip interaktif (hover / sentuh) + klik grafik ---------- */
const TIP=document.body.appendChild(Object.assign(document.createElement("div"),{id:"tip"}));
function tipMove(e){const t=e.target.closest&&e.target.closest("[data-tip]");if(!t){TIP.style.display="none";return}TIP.innerHTML=t.dataset.tip;TIP.style.display="block";TIP.style.left=Math.max(6,Math.min(e.pageX+14,document.documentElement.scrollWidth-TIP.offsetWidth-8))+"px";TIP.style.top=(e.pageY+16)+"px"}
document.addEventListener("mousemove",tipMove);document.addEventListener("click",e=>{tipMove(e);const c=e.target.closest&&e.target.closest("[data-i]");if(c&&CLICK)CLICK(+c.dataset.i)});
/* ---------- chart SVG ---------- */

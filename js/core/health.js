/* ============================================================
   Kondisi mesin, bukti pemakaian, peringkat line, dan paket dies
   - Kondisi mesin dipisah per komponen: screw, barrel, gear box, press box
   - Bukti pemakaian: recipe/line yang baru sebentar dipakai tidak boleh menang hanya karena angkanya tinggi
   ============================================================ */
const COMP=[["screw","Screw"],["barrel","Barrel"],["gearbox","Gear box"],["pressbox","Press box"]],CKEYS=COMP.map(c=>c[0]);
const compPct=(l,p)=>{const x=EXT.parts[l]&&EXT.parts[l][p];return x&&x.std?x.act/x.std*100:null},compLeft=(l,p)=>{const x=EXT.parts[l]&&EXT.parts[l][p];return x?x.std-x.act:null},
 compCls=v=>v==null?"n":v<=80?"g":v<=100?"b":"r",compCol=v=>v==null?"#9AA8C7":v<=80?C.g:v<=100?STAT_BLUE:C.r,compTxt=v=>v==null?"Tidak ada data":v<=80?"Sehat":v<=100?"Mendekati batas":"Lewat lifetime";
/* skor kesehatan komponen: 100 sampai 80% lifetime, turun ke 60 di 100%, lalu ke 0 di 150% */
const compHealth=p=>p==null?null:p<=80?100:p<=100?100-(p-80)*2:Math.max(0,60-(p-100)*1.2);
/* skor mesin per line = 50% komponen terburuk + 50% rata-rata komponen (agar satu komponen kritis tidak tertutup yang lain) */
function health(l,keys){const h=(keys||CKEYS).map(k=>compHealth(compPct(l,k))).filter(v=>v!=null);return h.length?.5*Math.min(...h)+.5*avg(h):null}
const hCls=h=>h==null?"n":h>=85?"g":h>=60?"b":"r",hTxt=h=>h==null?"Tidak ada data":h>=85?"Layak":h>=60?"Perlu perhatian":"Kritis",hBadge=h=>`<span class="bd ${hCls(h)}">${hTxt(h)}${h==null?"":" · "+f(h,0)}</span>`;
/* ---- bukti pemakaian ---- */
const EVG={loose:{n:15,span:14,t:"Longgar"},std:{n:30,span:21,t:"Standar"},strict:{n:60,span:42,t:"Ketat"}},evg=()=>EVG[ST.ev||"std"],
 dd=d=>d==null?"-":new Date(DAY0+d*864e5).toLocaleDateString("id-ID",{day:"numeric",month:"short"});
function evOf(days,ref){const g=evg(),n=days.length;if(!n)return{n:0,d:0,span:0,first:null,last:null,gap:null,ok:false,lv:"kurang",stale:false};let a=1e9,b=-1e9;const st=new Set();days.forEach(d=>{if(d<a)a=d;if(d>b)b=d;st.add(d)});
 const span=b-a+1,ok=n>=g.n&&span>=g.span,gap=ref==null?null:Math.max(0,ref-b);return{n,d:st.size,span,first:a,last:b,gap,ok,lv:n>=2*g.n&&span>=2*g.span?"kuat":ok?"cukup":"kurang",stale:gap!=null&&gap>90}}
const evBadge=e=>`<span class="bd ${e.lv=="kuat"?"g":e.lv=="cukup"?"b":"r"}">${e.lv=="kuat"?"Bukti kuat":e.lv=="cukup"?"Bukti cukup":"Bukti kurang"}</span>`,
 evLine=e=>e.n?`${e.n} shift · ${e.d} hari produksi · ${dd(e.first)} s/d ${dd(e.last)}`:"belum pernah dipakai",
 evRule=()=>{const g=evg();return `minimal ${g.n} shift dan dipakai dalam rentang minimal ${g.span} hari`},
 evSelect=()=>`<div><label>Syarat bukti pemakaian</label><select id="evg">${Object.entries(EVG).map(([k,g])=>`<option value="${k}" ${ST.ev==k?"selected":""}>${g.t}: min. ${g.n} shift dan ${g.span} hari</option>`).join("")}</select></div>`;
/* statistik pemakaian line + produk dari data shift (SH) */
const LPD=(()=>{const m={};SH.forEach(r=>{const k=r[0]+"|"+r[2];(m[k]=m[k]||[]).push(r[1])});return m})(),lpDays=(l,pn)=>LPD[l+"|"+PL.indexOf(pn)]||[];
const DIESI=l=>{const r=TOOL.summary.find(x=>x[0]==l);return r?{bd:r[1],avg:r[2],std:r[3],pct:r[2]!=null&&r[3]?r[2]/r[3]*100:null,dies:r[4]}:{bd:0,avg:null,std:null,pct:null,dies:"-"}};
/* statistik tiap recipe pada kombinasi line + produk + dies (hanya shift sebelum tanggal s0) */
function recipeStats(c,s0){const H=c.hist.filter(r=>r[0]<s0),hs=H.length?H:c.hist,ref=Math.min(s0,273);return c.rs.map((nm,q)=>{const a=hs.filter(r=>r[5]==q);return{q,nm,ev:evOf(a.map(r=>r[0]),ref),oee:a.length?avg(a.map(r=>r[6])):null,out:a.length?avg(a.map(r=>r[7])):null,rej:a.length?avg(a.map(r=>r[8])):null,kwh:a.length?avg(a.map(r=>r[9]).filter(v=>v!=null)):null}})}
/* peringkat line (dan dies) untuk satu produk: KPI dikoreksi jumlah data + kondisi mesin */
function rankLines(pn,w,ref=273){const R=DATA.ov.filter(o=>o.product==pn).map(o=>({...o}));if(!R.length)return[];const K=30,w5=w.length<5?[...w,0]:w;
 R.forEach(o=>{o.ev=evOf(lpDays(o.line,pn),ref);o.h=health(o.line);o.di=DIESI(o.line)});
 const mu=k=>{const a=R.filter(o=>o[k]!=null);return a.reduce((s,o)=>s+o[k]*o.n,0)/a.reduce((s,o)=>s+o.n,0)},M={oee:mu("oee"),out:mu("out"),rej:mu("rej"),kwh:mu("kwh")};
 R.forEach(o=>{const t=o.n/(o.n+K);["oee","out","rej","kwh"].forEach(k=>o["a_"+k]=o[k]==null?M[k]:M[k]+(o[k]-M[k])*t)});
 const col=k=>R.map(o=>o["a_"+k]),hm=avg(R.map(o=>o.h).filter(v=>v!=null))??70;
 R.forEach(o=>o.s=100*(w5[0]*nF(o.a_oee,col("oee"),"oee")+w5[1]*nF(o.a_out,col("out"),"out")+w5[2]*(1-nF(o.a_rej,col("rej"),"rej"))+w5[3]*(1-nF(o.a_kwh,col("kwh"),"kwh"))+w5[4]*((o.h??hm)/100)));
 return R.sort((a,b)=>(b.ev.ok-a.ev.ok)||b.s-a.s)}

/* normalisasi 0-1 antar kandidat dengan batas minimal selisih: selisih kecil (mis. 0,004 kWh/kg) tidak dibesar-besarkan jadi beda penuh */
const NFLOOR={oee:5,out:null,rej:1,kwh:.02},nF=(v,a,k)=>{const lo=Math.min(...a),hi=Math.max(...a),fl=k=="out"?Math.max(1,avg(a)*.1):NFLOOR[k];return(v-lo)/Math.max(hi-lo,fl)};

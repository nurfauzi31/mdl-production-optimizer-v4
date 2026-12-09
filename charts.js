/* ============================================================
   Mesin grafik SVG v4 (bar, line, pareto)
   - Sumbu Y memakai angka bulat (nice ticks)
   - Label target / garis acuan diletakkan di margin kanan, tidak menimpa batang atau angka
   - Angka nilai selalu tampil (otomatis mendatar, atau diputar bila batang sempit)
   - Label sumbu X otomatis dibungkus 2 baris, diputar, atau dijarangkan
   - Grafik padat memakai tabel angka lengkap (o.table) sebagai pelengkap
   Aturan warna: hijau = capai target, biru = dalam 5% dari target, merah = belum capai
   ============================================================ */
const STAT_BLUE="#2F7DE1",stat=(v,t,b,tol=.05)=>{if(v==null||t==null)return C.b;if(b=="lo"?v<=t:v>=t)return C.g;return Math.abs(v-t)/Math.abs(t||1)<=tol?STAT_BLUE:C.r};
const tw=(s,px=13)=>String(s).replace(/<[^>]*>/g,"").length*px*.58,eqt=s=>String(s).replace(/"/g,"&quot;");
function nice(lo,hi,n=4,fixLo=false){if(!(hi>lo))hi=lo+1;const raw=(hi-lo)/n,mag=Math.pow(10,Math.floor(Math.log10(raw))),r=raw/mag,step=(r<=1?1:r<=2?2:r<=2.5?2.5:r<=5?5:10)*mag,a=fixLo?lo:Math.floor(lo/step+1e-9)*step,b=Math.ceil(hi/step-1e-9)*step,t=[];for(let v=fixLo?Math.ceil(lo/step-1e-9)*step:a;v<=b+step/2;v+=step)t.push(+v.toFixed(10));return{min:a,max:b,ticks:t,step}}
const axfmt=step=>{let d=0;while(d<4&&Math.abs(step*10**d-Math.round(step*10**d))>1e-6)d++;return v=>f(v,d)};
function pack(its,lo,hi){const s=[...its].sort((a,b)=>a.y-b.y);s.forEach((it,i)=>{const p=s[i-1];it.py=Math.max(it.y,p?p.py+(p.h+it.h)/2:lo+it.h/2)});for(let i=s.length-1;i>=0;i--){const it=s[i],n=s[i+1];it.py=Math.min(it.py,n?n.py-(n.h+it.h)/2:hi-it.h/2)}return its}
const wrap2=s=>{const w=s.split(" ");if(w.length<2)return[s];let best=null;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(" "),b=w.slice(i).join(" "),m=Math.max(a.length,b.length);if(!best||m<best.m)best={m,l:[a,b]}}return best.l};
const lum=h=>{h=String(h).replace("#","");if(h.length!=6)return 0;const[r,g,b]=[0,2,4].map(i=>parseInt(h.substr(i,2),16));return(.299*r+.587*g+.114*b)/255};
/* ---- skeleton: ukuran, sumbu, legenda, sumbu X ---- */
function skel(labels,series,o,kind){
 const fm=o.fmt||(v=>f(v,1)),W=o.w||560,H=o.h||270,refs=[...(o.refs||[]),...(o.target!=null?[{v:o.target,label:o.tl||"Target"}]:[])],
 all=series.flatMap(s=>s.vals).filter(v=>v!=null),rv=refs.map(r=>r.v),n=labels.length;let lo,hi;
 if(kind=="col"){lo=o.min??0;hi=Math.max(...all,...rv,lo+1e-9)*1.04}else{lo=Math.min(...all,...rv);hi=Math.max(...all,...rv);const pad=(hi-lo)*.14||1;lo-=pad;hi+=pad}
 const sc=nice(lo,hi,4,kind=="col"&&o.min!=null),mn=sc.min,mx=sc.max,af=o.afmt||axfmt(sc.step),L=Math.max(40,16+Math.max(...sc.ticks.map(t=>tw(af(t),13)))),
 un=(o.unit||"").trim().length<=2?(o.unit||"").trim():"",
 rl=r=>({a:r.label||"Target",b:r.txt??((o.tfmt||fm)(r.v)+un)}),rtx=refs.map(r=>{const t=rl(r);return(t.a.length+t.b.length>13)?{...t,two:1}:{one:t.a+" "+t.b}}),
 ends=kind=="line"&&o.ends!==false&&(o.ends===true||series.filter(s=>!s.dash&&s.name).length>1)?series.filter(s=>!s.dash&&s.name).map(s=>{const i=[...s.vals.keys()].reverse().find(k=>s.vals[k]!=null);return i==null?null:{s,i,v:s.vals[i],txt:s.name+" "+fm(s.vals[i])+un}}).filter(Boolean):[],
 mw=Math.max(0,...rtx.map(t=>t.two?Math.max(tw(t.a,13),tw(t.b,13)):tw(t.one,13)),...ends.map(e=>tw(e.txt,13)+14)),R=Math.min(W*.34,mw?mw+16:12),
 leg=series.filter(s=>s.name&&!s.dash).length>1,T0=leg?38:18,gw0=(W-L-R)/Math.max(n,1),
 lw=Math.max(0,...series.flatMap(s=>s.vals.filter(v=>v!=null).map(v=>tw(fm(v),12.5)))),
 bw0=kind=="col"?Math.min(o.maxbw||46,gw0*.8/series.length):0,
 sp=series.length>1?bw0:gw0,vm=kind=="col"?(o.vals===false?"none":(bw0-2>=lw+3?"h":sp>=12.5?"v":"none")):"x",T=vm=="v"?Math.max(T0,lw+14):T0;
 let xs=labels.map(l=>String(l)),xl=xs.map(l=>[l]),rot=false,step=1;const mxl=Math.max(...xs.map(l=>l.length));
 if(mxl*6.2+4>gw0){const wr=xs.map(wrap2),mw2=Math.max(...wr.flat().map(s=>s.length));if(mw2*6.2+4<=gw0)xl=wr;else if(n<=16||gw0>=22)rot=true;else step=Math.ceil((mxl*6.2+8)/gw0)}
 const B=rot?Math.min(96,18+mxl*4.4):xl.some(l=>l.length>1)?50:32,y=v=>H-B-(v-mn)/(mx-mn)*(H-B-T),W2=W-R;
 let s=`<svg viewBox="0 0 ${W} ${H}" class="ch" role="img" style="--mw:${Math.round(W*.9)}px">`;
 sc.ticks.forEach(t=>{const yy=y(t);s+=`<line x1="${L}" x2="${W2}" y1="${yy}" y2="${yy}" class="gl"/><text x="${L-8}" y="${yy+4.5}" text-anchor="end" class="ax">${af(t)}</text>`});
 s+=`<line x1="${L}" x2="${W2}" y1="${H-B}" y2="${H-B}" class="gx"/>`;
 return{s,fm,W,H,L,R,T,B,y,W2,mn,mx,refs,rtx,ends,leg,n,vm,lw,xl,rot,step,xs,un,gw:(W-L-R)/Math.max(n,1),bw0}}
function xaxis(k,pos,o){let s="";const{xl,rot,step,H,B}=k;xl.forEach((ln,i)=>{if(i%step)return;const x=pos(i),hl=o.hl==i;if(rot)s+=`<text transform="rotate(-38 ${x} ${H-B+14})" x="${x}" y="${H-B+14}" text-anchor="end" class="xl${hl?" hl":""}">${ln[0]}</text>`;else ln.forEach((t,j)=>s+=`<text x="${x}" y="${H-B+18+j*15}" text-anchor="middle" class="xl${hl?" hl":""}">${t}</text>`)});return s}
function margin(k){let s="",ln="";const{rtx,refs,ends,y,W2,T,H,B}=k,it=[];refs.forEach((r,i)=>{const t=rtx[i];it.push({y:y(r.v),h:t.two?32:17,k:"r",r,t})});ends.forEach(e=>it.push({y:y(e.v),h:17,k:"e",e}));if(!it.length)return["",""];
 pack(it,T-6,H-B+6);refs.forEach(r=>{ln+=`<line x1="${k.L}" x2="${W2}" y1="${y(r.v)}" y2="${y(r.v)}" class="rf" ${r.color?`style="stroke:${r.color}"`:""}/>`});
 it.forEach(m=>{const x=W2+8;if(m.k=="r"){const lc=m.r.color||"var(--ink)";if(Math.abs(m.py-m.y)>1)s+=`<line x1="${W2}" x2="${x-1}" y1="${m.y}" y2="${m.py}" class="ld"/>`;s+=m.t.two?`<text x="${x}" y="${m.py-3}" class="rt" style="fill:${lc}">${m.t.a}</text><text x="${x}" y="${m.py+13}" class="rt" style="fill:${lc}">${m.t.b}</text>`:`<text x="${x}" y="${m.py+4.5}" class="rt" style="fill:${lc}">${m.t.one}</text>`}else{if(Math.abs(m.py-m.y)>1)s+=`<line x1="${W2}" x2="${x+3}" y1="${m.y}" y2="${m.py}" class="ld"/>`;s+=`<circle cx="${x+3}" cy="${m.py}" r="4.5" fill="${m.e.s.color}"/><text x="${x+13}" y="${m.py+4.5}" class="et">${m.e.txt}</text>`}});return[ln,s]}
function legend(series,L,k){const n=series.filter(s=>s.name&&!s.dash);if(n.length<2)return"";let x=L,s="";n.forEach(se=>{s+=`<rect x="${x}" y="6" width="13" height="13" rx="3" fill="${se.color}"/><text x="${x+19}" y="17" class="lgt">${se.name}</text>`;x+=19+tw(se.name,13.5)+22});return s}
function band(i,x,w,H,B,T,labels,series,fm,o){const tip=`<b>${(o.full||labels)[i]}</b>`+series.map(se=>se.vals[i]==null||se.dash?"":`<br><span style="color:${se.color=="#20407E"?"#7FA6F5":se.color}">●</span> ${se.name?se.name+": ":""}<b>${fm(se.vals[i])}</b>${o.unit||""}`).join("")+(o.extra?`<br>${o.extra[i]}`:"");return `<rect class="hit" x="${x}" y="${T}" width="${w}" height="${H-B-T}" data-tip="${eqt(tip)}" ${o.click?`data-i="${i}"`:""}/>`}
function dtab(labels,series,o){const fm=o.fmt||(v=>f(v,1)),ss=series.filter(s=>!s.dash&&s.name),lb=o.full||labels,u=o.unit||"";if(!ss.length)return"";const T=labels.length>8,h=T?["",...ss.map(s=>s.name)]:["",...labels],rows=T?labels.map((l,i)=>[(lb[i]+"").replace(/<[^>]*>/g,""),...ss.map(s=>s.vals[i]==null?"-":fm(s.vals[i])+u)]):ss.map(s=>[s.name,...s.vals.map(v=>v==null?"-":fm(v)+u)]);return `<details class="dt"><summary>Lihat semua angka (tabel)</summary><div class="dtw">${tbl(h,rows)}</div></details>`}
/* ---------- grafik batang ---------- */
function colChart(labels,series,o={}){if(!o.cf&&o.better&&o.target!=null)o={...o,cf:v=>stat(v,o.target,o.better)};const k=skel(labels,series,o,"col"),{fm,L,y,H,B,T,gw,bw0,vm,W2}=k;let s=k.s;
 const ry=k.refs.map(r=>y(r.v)),ns=series.length;let tx="";
 labels.forEach((lb,i)=>{series.forEach((se,j)=>{const v=se.vals[i];if(v==null)return;const x=L+gw*i+(gw-bw0*ns)/2+bw0*j,hl=o.hl==i,fill=o.cf?o.cf(v,i,j):se.color,top=y(v),bh=Math.max(H-B-top,0),cx=x+bw0/2-1;
  s+=`<rect x="${x}" y="${top}" width="${bw0-2}" height="${bh}" rx="4" fill="${fill}" ${hl?'stroke="#FFC000" stroke-width="3.5"':""} opacity="${o.hl==null||hl?1:.5}"/>`;
  if(vm=="h"){let ly=top-7,ins=false;if(ry.some(r=>r>ly-13&&r<ly+5)){if(bh>=30){ly=top+19;ins=true}else ly=Math.min(...ry.filter(r=>r>ly-13&&r<ly+5))-8}
   tx+=`<text class="v ${ins?"in":"halo"}" x="${cx}" y="${ly}" text-anchor="middle" ${ins?`style="fill:${lum(fill)>.6?"#0A1F4F":"#fff"}"`:""}>${fm(v)}</text>`}
  else if(vm=="v"){const ins=bh>k.lw+14;tx+=`<text class="v ${ins?"in":"halo"}" transform="rotate(-90 ${cx+4} ${ins?top+8:top-6})" x="${cx+4}" y="${ins?top+8:top-6}" text-anchor="${ins?"end":"start"}" style="font-size:12px;${ins?`fill:${lum(fill)>.6?"#0A1F4F":"#fff"}`:""}">${fm(v)}</text>`}});
  s+=band(i,L+gw*i,gw,H,B,T,labels,series,fm,o)});
 const m=margin(k);s+=m[0]+tx+xaxis(k,i=>L+gw*i+gw/2,o)+m[1]+legend(series,L,k)+"</svg>";return s+(o.table?dtab(labels,series,o):"")}
/* ---------- grafik garis ---------- */
function lineChart(labels,series,o={}){const k=skel(labels,series,o,"line"),{fm,L,y,H,B,T,W2}=k,n=labels.length,pad=18,gw=(W2-L-pad*2)/Math.max(n-1,1),x=i=>n==1?(L+W2)/2:L+pad+i*gw;let s=k.s;
 const dense=n>20,lab=o.labels===false?"none":o.labels||"auto";
 s+=xaxis(k,x,o);
 series.forEach((se,si)=>{const pts=se.vals.map((v,i)=>v==null?null:[x(i),y(v),i,v]).filter(Boolean);s+=`<polyline fill="none" stroke="${se.color}" stroke-width="${se.dash?2:3}" stroke-linejoin="round" stroke-linecap="round" ${se.dash?'stroke-dasharray="5 4"':""} points="${pts.map(p=>p[0]+","+p[1]).join(" ")}"/>`;
  if(se.dash)return;const prim=series.filter(z=>!z.dash)[0]===se||se.primary,show=lab=="all"||lab=="auto"&&(prim||series.filter(z=>!z.dash).length==1)||lab=="primary"&&prim,lw2=Math.max(0,...pts.map(p=>tw(fm(p[3]),13)))+8,st=Math.max(1,Math.ceil(lw2/gw)),last=pts.length-1,vs=pts.map(p=>p[3]),mn2=Math.min(...vs),mx2=Math.max(...vs),ry=k.refs.map(r=>y(r.v)),hit=yy=>ry.some(r=>Math.abs(yy-4-r)<10);
  pts.forEach((p,pi)=>{const hl=o.hl==p[2];s+=`<circle cx="${p[0]}" cy="${p[1]}" r="${hl?7:dense?3:4.5}" fill="${se.color}" ${hl?'stroke="#FFC000" stroke-width="3"':'stroke="var(--card)" stroke-width="1.5"'}/>`;
   const ok=dense&&lab=="auto"&&series.filter(z=>!z.dash).length>1?((pi==last&&!k.ends.length)||p[3]==mn2||p[3]==mx2):(pi%st==0&&(last-pi>=st||pi==last));
   if(show&&(hl||ok)){const pv=pts[pi-1],nx=pts[pi+1],dn=pv&&nx&&p[1]>pv[1]&&p[1]>nx[1];let ly=dn?p[1]+21:p[1]-11;if(hit(ly))ly=ly<p[1]?p[1]+21:p[1]-11;s+=`<text class="v halo" x="${p[0]}" y="${ly}" text-anchor="middle" ${hl?'style="font-size:15px"':""}>${fm(p[3])}</text>`}})});
 labels.forEach((lb,i)=>s+=band(i,x(i)-gw/2,Math.max(gw,6),H,B,T,labels,series,fm,o));
 const m=margin(k);return s+m[0]+m[1]+legend(series,L,k)+"</svg>"+(o.table?dtab(labels,series,o):"")}
/* ---------- Pareto (batang + garis kumulatif) ---------- */
function paretoSVG(it){const W=560,H=310,L=44,R=52,B=64,T=34,s0=[...it].sort((a,b)=>b.v-a.v),tot=s0.reduce((a,x)=>a+x.v,0),sc=nice(0,Math.max(...s0.map(x=>x.v))*1.12,4),mx=sc.max,gw=(W-L-R)/s0.length,bw=Math.min(78,gw*.6),y=v=>H-B-v/mx*(H-B-T),y2=v=>H-B-v*(H-B-T),af=axfmt(sc.step);let c=0,o=`<svg viewBox="0 0 ${W} ${H}" class="ch" role="img" style="--mw:${Math.round(W*.9)}px"><text x="${L}" y="16" class="lgt">Batang = poin OEE yang hilang | Garis = kumulatif %</text>`;
 sc.ticks.forEach(t=>o+=`<line x1="${L}" x2="${W-R}" y1="${y(t)}" y2="${y(t)}" class="gl"/><text x="${L-8}" y="${y(t)+4.5}" text-anchor="end" class="ax">${af(t)}</text>`);[0,.5,1].forEach(v=>o+=`<text x="${W-R+8}" y="${y2(v)+4.5}" class="ax">${v*100}%</text>`);o+=`<line x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}" class="gx"/>`;
 const pts=[];s0.forEach((x,i)=>{c+=x.v;const cx=L+gw*i+gw/2;pts.push([cx,y2(c/tot),c/tot]);o+=`<rect x="${cx-bw/2}" y="${y(x.v)}" width="${bw}" height="${H-B-y(x.v)}" rx="4" fill="${x.c}" data-tip="<b>${x.n}</b><br>Loss <b>${f(x.v,2)}</b> poin OEE (${f(x.v/tot*100,0)}% dari total loss)"/><text class="v halo" x="${cx}" y="${y(x.v)-8}" text-anchor="middle">${f(x.v,1)}</text><text x="${cx}" y="${H-B+20}" text-anchor="middle" class="xl" style="font-weight:800">${x.k}</text><text x="${cx}" y="${H-B+37}" text-anchor="middle" class="xl">${x.n}</text>`});
 return o+`<polyline fill="none" stroke="var(--ink)" stroke-width="2.5" points="${pts.map(p=>p[0]+","+p[1]).join(" ")}"/>${pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="var(--ink)"/><text class="v halo" x="${p[0]+bw/2+4}" y="${p[1]-8}" text-anchor="start" style="font-size:12.5px">${f(p[2]*100,0)}%</text>`).join("")}</svg>`}

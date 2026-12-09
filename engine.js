/* Mesin rekomendasi set card: snapshot model bulanan, skor kandidat, rentang periode */
function snapOf(c,s0){const M=s0>272?10:new Date(DAY0+s0*864e5).getUTCMonth()+1,ks=Object.keys(c.snaps).map(Number).sort((a,b)=>a-b);let k=ks.filter(x=>x<=M).pop();return k==null?ks[0]:k}
function calc(c,w,s0){const H=c.hist,sk=snapOf(c,s0),K=c.snaps[sk],w4=(()=>{const a=w.slice(0,4),t=a.reduce((x,y)=>x+y,0)||1;return a.map(x=>x/t)})(),hv=H.filter(r=>r[0]<s0),pv=hv.slice(-10),prev=pv.length?pv:H.slice(0,10),RS=recipeStats(c,s0),KS=40;
 /* Koreksi bukti pemakaian: prediksi recipe yang jarang dipakai ditarik ke rata-rata produk ini, supaya angka tinggi dari data sedikit tidak menang */
 const km=q=>{const a=K.filter(r=>r[3]==q);return a.length?[4,5,6,7].map(i=>avg(a.map(r=>r[i]))):null};let bw=0;const bs=[0,0,0,0];RS.forEach(x=>{const m=km(x.q);if(m&&x.ev.n){bw+=x.ev.n;m.forEach((v,i)=>bs[i]+=v*x.ev.n)}});
 const base=bw?bs.map(v=>v/bw):[4,5,6,7].map(i=>avg(K.map(r=>r[i]))),adj=r=>{const n=RS[r[3]].ev.n,t=n/(n+KS);return[4,5,6,7].map((i,j)=>base[j]+(r[i]-base[j])*t)},
 A=K.map(r=>({r,a:adj(r),ev:RS[r[3]].ev})),col=i=>A.map(x=>x.a[i]);A.forEach(x=>x.s=w4[0]*nF(x.a[0],col(0),"oee")+w4[1]*nF(x.a[1],col(1),"out")+w4[2]*(1-nF(x.a[2],col(2),"rej"))+w4[3]*(1-nF(x.a[3],col(3),"kwh")));
 const sorted=[...A].sort((a,b)=>b.s-a.s);let pool=sorted.filter(x=>x.ev.ok),fallback=false;if(!pool.length){fallback=true;const mx=Math.max(...RS.map(x=>x.ev.n));pool=sorted.filter(x=>x.ev.n==mx)}
 const pick=(arr,m)=>{const o=[];for(const x of arr){if(o.every(t=>t.r[3]!=x.r[3]||Math.abs(t.r[0]-x.r[0])>=3||Math.abs(t.r[1]-x.r[1])>=5||Math.abs(t.r[2]-x.r[2])>.06*x.r[2]))o.push(x);if(o.length==m)break}return o},
 top=pick(pool,4),held=sorted.filter(x=>!x.ev.ok&&x.s>top[0].s&&!top.some(t=>t.r[3]==x.r[3])).filter((x,i,a)=>a.findIndex(y=>y.r[3]==x.r[3])==i).slice(0,2),t=top[0].r,ta=top[0].a,pk=[10,11,12,13].map(i=>mean(prev,i)),
 S=v=>w4[0]*nF(v[0],[...col(0),pk[0]],"oee")+w4[1]*nF(v[1],[...col(1),pk[1]],"out")+w4[2]*(1-nF(v[2],[...col(2),pk[2]],"rej"))+w4[3]*(1-nF(v[3],[...col(3),pk[3]],"kwh")),m={};
 prev.forEach(r=>m[r[5]]=(m[r[5]]||0)+1);const pr=c.rs[+Object.keys(m).sort((a,b)=>m[b]-m[a])[0]].split("|");
 return{top,held,t,ta,sk,RS,fallback,ev:top[0].ev,pw:[Math.min(...prev.map(r=>r[0])),Math.max(...prev.map(r=>r[0]))],rc:c.rs[t[3]].split("|"),pr,pm:[med(prev.map(r=>r[2])),med(prev.map(r=>r[3])),med(prev.map(r=>r[4]))],prev,pk,act:[6,7,8,9].map(i=>mean(prev,i)),keep:S(pk)>=S(ta)}}
const WN={Availability:["Sering berhenti","kurangi downtime dan waktu changeover"],Performance:["Kecepatan produksi rendah","cek speed dosing/screw dan setting proses"],Quality:["Banyak produk reject","cek melt temp, material, dan setting kualitas"]};
const mat=s=>/scrap|recycle/i.test(s)?"Scrap/Recycle":"Dryblend",DAY0=Date.UTC(2026,0,1),dstr=d=>new Date(DAY0+d*864e5).toLocaleDateString("id-ID",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
function periodRange(m,v){let a,b;if(m=="month"){const[y,mo]=v.split("-").map(Number);a=Date.UTC(y,mo-1,1);b=Date.UTC(y,mo,0)}else if(m=="week"){const[y,wk]=v.split("-W").map(Number),j=new Date(Date.UTC(y,0,4));a=j.getTime()-((j.getUTCDay()+6)%7)*864e5+(wk-1)*7*864e5;b=a+6*864e5}else{a=b=new Date(v+"T00:00:00Z").getTime()}return[Math.round((a-DAY0)/864e5),Math.round((b-DAY0)/864e5)]}
/* ---------- halaman ---------- */
/* ---------- MDL v2: helper baru ---------- */

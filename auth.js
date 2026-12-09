/* ============================================================
   Auth: akun pengguna, peran, hak akses per menu, audit log.
   Penyimpanan di localStorage browser (tanpa server).
   CATATAN: cocok untuk intranet/demo. Untuk produksi, pindahkan
   verifikasi password dan hak akses ke backend (lihat README).
   ============================================================ */
const MENU_IDS=[["ringkasan","Ringkasan"],["overview","Overview Line & Produk"],["tooling","Tooling Dies"],["riwayat-dies","Riwayat Dies"],["kondisi-mesin","Kondisi Mesin"],["pilih-line","Pilih Line"],["set-card","Set Card Rekomendasi"],["insight","Insight Parameter"],["ml-lab","ML Lab"],["trial","Trial & Feedback"],["master","Master Data"],["admin","Pengguna & Akses"]];
const ROLE_DEF={
 admin:{label:"Administrator",desc:"Akses penuh, kelola pengguna",perm:Object.fromEntries(MENU_IDS.map(m=>[m[0],2]))},
 planner:{label:"Production Planner",desc:"Memakai rekomendasi, mengisi trial",perm:{ringkasan:2,overview:2,tooling:2,"riwayat-dies":2,"kondisi-mesin":2,"pilih-line":2,"set-card":2,insight:2,"ml-lab":1,trial:2,master:1,admin:0}},
 operator:{label:"Operator / Leader",desc:"Melihat set card, mengisi trial",perm:{ringkasan:1,overview:1,tooling:1,"riwayat-dies":1,"kondisi-mesin":1,"pilih-line":1,"set-card":1,insight:1,"ml-lab":0,trial:2,master:1,admin:0}},
 viewer:{label:"Viewer (lihat saja)",desc:"Hanya melihat ringkasan",perm:{ringkasan:1,overview:1,tooling:1,"riwayat-dies":1,"kondisi-mesin":1,"pilih-line":1,"set-card":0,insight:0,"ml-lab":0,trial:0,master:0,admin:0}}};
const Auth=(()=>{
 const K={u:"mdl.users.v2",s:"mdl.session.v2",l:"mdl.audit.v2"},TTL=8*3600e3,rd=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
 const cy=(s,seed)=>{let a=0xdeadbeef^seed,b=0x41c6ce57^seed;for(let i=0,c;i<s.length;i++){c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(16)};
 const hash=(pw,salt)=>{let h=pw+"|"+salt;for(let i=0;i<1200;i++)h=cy(h,i)+cy(salt,i+7);return h};
 const rnd=()=>Math.random().toString(36).slice(2,10),uid=()=>"u"+Date.now().toString(36)+rnd().slice(0,3);
 const mk=(o)=>{const salt=rnd();return{id:uid(),status:"active",role:"viewer",dept:"",phone:"",landing:"ringkasan",theme:"auto",created:Date.now(),last:null,mustChange:false,perm:null,...o,salt,pw:hash(o.pw,salt)}};
 let users=rd(K.u,null);
 if(!users||!users.length){users=[mk({name:"Administrator",email:"admin@rucika.co.id",role:"admin",dept:"Digital Manufacturing",pw:"Admin#2026",mustChange:true})];wr(K.u,users)}
 const save=()=>wr(K.u,users),norm=e=>(e||"").trim().toLowerCase();
 const log=(who,act)=>{const l=rd(K.l,[]);l.unshift({t:Date.now(),who,act});wr(K.l,l.slice(0,200))};
 const sess=()=>{const s=rd(K.s,null);return s&&Date.now()-s.t<TTL?s:null};
 const me=()=>{const s=sess();return s?users.find(u=>u.id==s.id&&u.status=="active")||null:null};
 return{
  me,users:()=>users,logs:()=>rd(K.l,[]),log,
  login(email,pw){const u=users.find(x=>norm(x.email)==norm(email));if(!u||u.pw!==hash(pw,u.salt)){log(email||"-","Gagal login");return{ok:false,err:"Email atau password salah."}}
   if(u.status=="pending")return{ok:false,err:"Akun menunggu persetujuan admin."};if(u.status=="disabled")return{ok:false,err:"Akun dinonaktifkan. Hubungi admin."};
   u.last=Date.now();save();wr(K.s,{id:u.id,t:Date.now()});log(u.email,"Login");return{ok:true,user:u}},
  logout(){const u=me();if(u)log(u.email,"Logout");localStorage.removeItem(K.s)},
  signup({name,email,dept,pw}){email=norm(email);if(!name||!email||pw.length<8)return{ok:false,err:"Lengkapi data; password minimal 8 karakter."};
   if(!/^\S+@\S+\.\S+$/.test(email))return{ok:false,err:"Format email tidak valid."};if(users.some(u=>norm(u.email)==email))return{ok:false,err:"Email sudah terdaftar."};
   users.push(mk({name,email,dept,pw,status:"pending",role:"viewer"}));save();log(email,"Pengajuan akses baru");return{ok:true}},
  can(id,min=1){const u=me();if(!u)return false;const p=(u.perm&&u.perm[id]!=null)?u.perm[id]:(ROLE_DEF[u.role].perm[id]||0);return p>=min},
  level(id){const u=me();if(!u)return 0;return(u.perm&&u.perm[id]!=null)?u.perm[id]:(ROLE_DEF[u.role].perm[id]||0)},
  update(id,patch,by){const u=users.find(x=>x.id==id);if(!u)return{ok:false,err:"Pengguna tidak ditemukan."};
   const adm=users.filter(x=>x.role=="admin"&&x.status=="active");if(u.role=="admin"&&adm.length==1&&((patch.role&&patch.role!="admin")||(patch.status&&patch.status!="active")))return{ok:false,err:"Minimal harus ada satu admin aktif."};
   if(patch.email&&users.some(x=>x.id!=id&&norm(x.email)==norm(patch.email)))return{ok:false,err:"Email sudah dipakai pengguna lain."};
   Object.assign(u,patch);save();log(by||u.email,"Ubah akun "+u.email+": "+Object.keys(patch).join(", "));return{ok:true}},
  setPassword(id,pw,by,must){if(pw.length<8)return{ok:false,err:"Password minimal 8 karakter."};const u=users.find(x=>x.id==id);u.salt=rnd();u.pw=hash(pw,u.salt);u.mustChange=!!must;save();log(by||u.email,"Ganti password "+u.email);return{ok:true}},
  verify(id,pw){const u=users.find(x=>x.id==id);return u&&u.pw===hash(pw,u.salt)},
  add(o,by){if(users.some(u=>norm(u.email)==norm(o.email)))return{ok:false,err:"Email sudah terdaftar."};if((o.pw||"").length<8)return{ok:false,err:"Password minimal 8 karakter."};users.push(mk({...o,mustChange:true}));save();log(by,"Tambah pengguna "+o.email);return{ok:true}},
  remove(id,by){const u=users.find(x=>x.id==id);if(!u)return{ok:false};if(u.role=="admin"&&users.filter(x=>x.role=="admin").length==1)return{ok:false,err:"Admin terakhir tidak dapat dihapus."};users=users.filter(x=>x.id!=id);save();log(by,"Hapus pengguna "+u.email);return{ok:true}}
 }})();

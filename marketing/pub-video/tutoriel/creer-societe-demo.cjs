// Crée la console et la société fictive « akwaba » sur le serveur PHP local (voir capturer.sh).
const fs=require('fs');const R=process.env.KGP_URL||'http://127.0.0.1:18080';const DATA=process.env.KGP_DATA_DIR;
(async()=>{
 const code=/^\s{4}([A-F0-9]{10})$/m.exec(fs.readFileSync(DATA+'/CODE-CONSOLE.txt','utf8'))[1];
 const s=await fetch(R+'/console/api/setup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,password:'Console-Demo-2026'})});
 const ck=s.headers.get('set-cookie').split(';')[0];
 const c=await fetch(R+'/console/api/societes',{method:'POST',headers:{'Content-Type':'application/json',Cookie:ck},body:JSON.stringify({slug:'akwaba',nom:'Akwaba Services SARL'})});
 const j=await c.json(); console.log(c.status, JSON.stringify(j));
 fs.writeFileSync(__dirname+'/acces.json',JSON.stringify(j));
})();

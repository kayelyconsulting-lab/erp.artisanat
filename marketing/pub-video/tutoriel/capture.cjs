// Capture les écrans ordinateur (d..) et mobile (m..) et la position des éléments.
const {chromium,devices}=require('playwright');const R=process.env.KGP_URL||'http://127.0.0.1:18080';
require('fs').mkdirSync(__dirname+'/captures',{recursive:true});const PASS='Akwaba-2026!';
const which=process.argv[2]||'all';
async function resetAdmin(){
  const s=await fetch(R+'/console/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:'Console-Demo-2026'})});
  const ck=(s.headers.get('set-cookie')||'').split(';')[0];
  const r=await fetch(R+'/console/api/societes/akwaba/reinitialiser',{method:'POST',headers:{'Content-Type':'application/json',Cookie:ck},body:'{}'});
  const j=await r.json(); if(!j.codeProvisoire) throw new Error('reset '+JSON.stringify(j)); return j.codeProvisoire;
}
const BOX={};
const Q={
 '01':{code:'input',btn:'button'},'02':{code:'input',btn:'button'},
 '03':{user:'#loginUser',pass:'#loginPass',btn:'#loginCard button'},'04':{user:'#loginUser',pass:'#loginPass',btn:'#loginCard button'},
 '05':{p1:'#setupPass',p2:'#setupPass2',btn:'#setupCard button'},
 '06':{banner:'#trialBanner button',burger:'#burger',nav:'#nav',kpi:{t:"CHIFFRE D'AFFAIRES NET",w:0.5},chart:{t:'CA net facturé vs Encaissé',w:0.3}},
 '07':{actBtn:'#activationScreen button',actCard:'#activationScreen .act-card',inputs:'#activationScreen input'},
 '08':{chart:{t:'CA net facturé vs Encaissé',w:0.3}},
 '09':{navFact:{t:'Factures de vente',inNav:1},nouveau:{t:'+ Nouveau'},table:'table'},
 '10':{client:'#f_client',lignes:'#lignesEditor',ht:'#f_montantHT',save:'#overlay .modal-actions .btn.gold',regle:'#f_montantRegle'},
 '11':{lignes:'#lignesEditor',save:'#overlay .modal-actions .btn.gold'},
 '12':{toast:{t:'écritures comptables'}},
 '16':{btn2fa:{t:'Activer la double authentification'}},
 '17':{logout:'.sf-logout'},
};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function session(ctxOpts,prefix,mobile){
  const b=await chromium.launch({args:['--lang=fr-FR']}); const ctx=await b.newContext(ctxOpts); const p=await ctx.newPage();
  p.on('dialog',d=>d.accept()); p.on('pageerror',e=>console.log('ERR',e.message));
  const shot=async n=>{await sleep(450); await p.screenshot({path:`captures/${prefix}${n}.png`});
    BOX[prefix+n]=await p.evaluate(q=>{const W=innerWidth,H=innerHeight,o={};
      const R=e=>{const r=e.getBoundingClientRect();return [r.x/W,r.y/H,r.width/W,r.height/H].map(v=>+v.toFixed(4))};
      for(const [k,v] of Object.entries(q||{})){
        if(typeof v==='string'){const els=[...document.querySelectorAll(v)].filter(e=>e.getBoundingClientRect().width>0); if(!els.length) continue; o[k]=k==='inputs'?els.map(R):R(els[0]); continue;}
        let els=[...document.querySelectorAll(v.inNav?'#nav *':'body *')].filter(e=>e.getBoundingClientRect().width>0&&e.textContent.includes(v.t));
        els.sort((a,b)=>a.textContent.length-b.textContent.length); let e=els[0]; if(!e) continue;
        if(v.w) while(e.parentElement&&e.getBoundingClientRect().width<v.w*W) e=e.parentElement;
        o[k]=R(e);}
      return o;},Q[n]); console.log('shot',prefix+n,JSON.stringify(BOX[prefix+n]));};
  // 1. Accueil
  await p.goto(R+'/'); await shot('01'); await p.click('input'); await p.type('input','akwaba',{delay:30}); await shot('02');
  await p.keyboard.press('Enter'); await p.waitForURL('**/akwaba/'); await p.waitForSelector('#loginUser'); await sleep(600);
  // 2. Connexion avec code provisoire
  const tmp=await resetAdmin();
  if(mobile) await p.evaluate(()=>document.getElementById('loginCard').scrollIntoView({block:'center'}));
  await shot('03'); await p.fill('#loginUser','admin'); await p.fill('#loginPass',tmp); await shot('04');
  await p.click('#loginCard button'); await p.waitForSelector('#setupCard',{state:'visible'}); await sleep(500);
  await p.fill('#setupPass',PASS); await p.fill('#setupPass2',PASS); if(mobile) await p.evaluate(()=>document.getElementById('setupCard').scrollIntoView({block:'center'})); await shot('05');
  await p.click('#setupCard button'); await p.waitForFunction(()=>document.getElementById('app').classList.contains('show'),null,{timeout:60000});
  await sleep(1500); await shot('06');
  if(mobile){
    await p.evaluate(()=>toggleSidebar()); await shot('07');
    await p.evaluate(()=>toggleSidebar());
    await p.evaluate(()=>window.scrollTo(0,520)); await shot('08'); await p.evaluate(()=>window.scrollTo(0,0));
  } else {
    await p.evaluate(()=>{const b=document.querySelector('#trialBanner button, #trialBanner a'); if(b) b.click();}); await sleep(800); await shot('07');
    await p.evaluate(()=>{const s=document.getElementById('activationScreen'); s.style.display='none';});
    await p.reload(); await p.waitForFunction(()=>document.getElementById('app').classList.contains('show')); await sleep(1000);
  }
  const secId=await p.evaluate(()=>SECTIONS.find(s=>s.modules.some(m=>m.key==='factures')).id);
  await p.evaluate(async id=>{ if(!document.getElementById('navsec-'+id).classList.contains('open')) toggleSection(id); await renderRoute('factures'); if(window.innerWidth<=860) document.getElementById('sidebar').classList.remove('open'); },secId);
  await sleep(800); await shot('09');
  await p.evaluate(()=>{window.__t=[];const o=window.toast;window.toast=m=>{window.__t.push(m);o(m)}});
  await p.evaluate(()=>openForm('factures')); await p.waitForSelector('#overlay.show');
  await p.fill('#f_date','2026-12-02'); await p.selectOption('#f_client','École Les Lauriers');
  await p.selectOption('#lignesEditor tbody tr:nth-child(1) select','Ordinateur portable HP');
  const q=p.locator('#lignesEditor tbody tr:nth-child(1) td:nth-child(2) input'); await q.fill(''); await q.type('2');
  await p.click('#lignesEditor button.btn'); await p.selectOption('#lignesEditor tbody tr:nth-child(2) select','Onduleur 1500VA');
  const q2=p.locator('#lignesEditor tbody tr:nth-child(2) td:nth-child(2) input'); await q2.fill(''); await q2.type('2');
  await p.fill('#f_montantRegle','500000'); await p.selectOption('#f_modeReglement','Banque');
  await p.evaluate(()=>{const o=document.querySelector('#overlay .modal'); if(o) o.scrollTop=0;}); await shot('10');
  await p.evaluate(()=>{const o=document.querySelector('#overlay .modal'); if(o) o.scrollTop=o.scrollHeight;}); await shot('11');
  await p.click('#overlay .modal-actions .btn.gold'); await p.waitForFunction(()=>window.__t.length>0); await sleep(300); await shot('12');
  await p.evaluate(async()=>{ await renderRoute('articles'); }); await sleep(800); await shot('13');
  await p.evaluate(async()=>{ await renderRoute('soldesTresorerie'); }); await sleep(800); await shot('14');
  await p.evaluate(async()=>{ await renderRoute('etatsFinanciers'); }); await sleep(1200); await shot('15');
  await p.evaluate(async()=>{ await renderRoute('deuxFacteurs'); }); await sleep(800); await shot('16');
  await p.evaluate(async()=>{ await renderRoute('accueil'); }); await sleep(1200);
  if(mobile){ await p.evaluate(()=>toggleSidebar()); await sleep(400); await p.evaluate(()=>{const s=document.getElementById('sidebar'); s.scrollTop=s.scrollHeight}); await shot('17'); }
  else { await shot('17'); }
  await b.close();
}
(async()=>{
  if(which==='all'||which==='d') await session({viewport:{width:1440,height:900},deviceScaleFactor:2,locale:'fr-FR'},'d',false);
  if(which==='all'||which==='m') await session({...devices['iPhone 13'],locale:'fr-FR'},'m',true);
  require('fs').writeFileSync(__dirname+'/captures/positions.json',JSON.stringify(BOX,null,1));
})();

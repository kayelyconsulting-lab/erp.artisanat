// Remplit la société « akwaba » avec des données fictives (clients, articles, factures).
const {chromium}=require('playwright');const R=process.env.KGP_URL||'http://127.0.0.1:18080';
const acc=JSON.parse(require('fs').readFileSync(__dirname+'/acces.json'));
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
 p.on('dialog',d=>d.accept()); p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto(R+'/akwaba/'); await p.waitForTimeout(800);
 await p.fill('#loginUser','admin'); await p.fill('#loginPass',acc.codeProvisoire); await p.click('#loginCard button');
 await p.waitForSelector('#setupCard',{state:'visible'}); await p.fill('#setupPass','Akwaba-2026!'); await p.fill('#setupPass2','Akwaba-2026!'); await p.click('#setupCard button');
 await p.waitForFunction(()=>document.getElementById('app').classList.contains('show'),null,{timeout:60000});
 await p.evaluate(()=>{window.__t=[];const o=window.toast;window.toast=m=>{window.__t.push(m);o(m)}});
 async function save(store,vals,lignes){
   await p.evaluate(s=>openForm(s),store); await p.waitForSelector('#overlay.show');
   for(const [k,v] of Object.entries(vals)){const el=await p.$('#f_'+k); if(!el){console.log('no field',store,k);continue}
     const tag=await el.evaluate(e=>e.tagName); if(tag==='SELECT') await p.selectOption('#f_'+k,String(v)); else await p.fill('#f_'+k,String(v));}
   if(lignes){ for(let i=0;i<lignes.length;i++){ if(i>0) await p.click('#lignesEditor button.btn');
       const row=`#lignesEditor tbody tr:nth-child(${i+1})`;
       await p.selectOption(row+' select',lignes[i][0]); const q=p.locator(row+' td:nth-child(2) input'); await q.fill(''); await q.type(String(lignes[i][1])); } }
   const n=await p.evaluate(()=>window.__t.length); await p.click('#overlay .modal-actions .btn.gold');
   await p.waitForFunction(n=>window.__t.length>n,n,{timeout:30000}); const t=await p.evaluate(()=>window.__t.at(-1)); if(!/enregistr|cré|ajout|modifi/i.test(t)) console.log(store,'→',t);
 }
 await save('banques',{nom:'SGBCI',numCompte:'CI008 01234 5678',soldeInit:3500000});
 await save('caisses',{nom:'Caisse principale',responsable:'Aya K.',soldeInit:450000});
 for(const c of [['Hôtel Ivoire Résidence','07 11 22 33 44'],['Boutique Bon Prix','05 44 55 66 77'],['Cabinet Médical Espoir','01 23 45 67 89'],['École Les Lauriers','07 98 76 54 32']]) await save('clients',{nom:c[0],tel:c[1]});
 await save('fournisseurs',{nom:'Ivoire Distribution',tel:'27 20 30 40 50'});
 const arts=[['Ordinateur portable HP','Informatique',280000,365000,3],['Imprimante Canon','Informatique',95000,135000,2],['Ramette papier A4','Fournitures',2500,3800,20],['Onduleur 1500VA','Électricité',60000,89000,2]];
 for(const a of arts) await save('articles',{designation:a[0],famille:a[1],unite:'u',prixAchat:a[2],prixVente:a[3],stockMini:a[4]});
 await save('facturesAchat',{date:'2026-07-03',fournisseur:'Ivoire Distribution',montantRegle:0,modeReglement:'Banque'},[['Ordinateur portable HP',14],['Imprimante Canon',8],['Ramette papier A4',150],['Onduleur 1500VA',10]]);
 const V=[['2026-07-15','Hôtel Ivoire Résidence',[['Ordinateur portable HP',2],['Ramette papier A4',10]],'Banque',1],
  ['2026-08-09','Boutique Bon Prix',[['Imprimante Canon',2]],'Caisse',1],
  ['2026-09-12','Cabinet Médical Espoir',[['Ordinateur portable HP',3],['Onduleur 1500VA',2]],'Banque',0.5],
  ['2026-10-06','École Les Lauriers',[['Ramette papier A4',60],['Imprimante Canon',1]],'Banque',1],
  ['2026-11-04','Hôtel Ivoire Résidence',[['Ordinateur portable HP',3],['Onduleur 1500VA',3]],'Banque',0.6],
  ['2026-11-20','Boutique Bon Prix',[['Ramette papier A4',40]],'Caisse',1],
  ['2026-12-01','Cabinet Médical Espoir',[['Imprimante Canon',2],['Ramette papier A4',15]],'Caisse',0]];
 const pv=Object.fromEntries(arts.map(a=>[a[0],a[3]]));
 for(const v of V){const ht=v[2].reduce((s,l)=>s+pv[l[0]]*l[1],0); await save('factures',{date:v[0],client:v[1],montantRegle:Math.round(ht*1.18*v[4]),modeReglement:v[3]},v[2]);}
 console.log('seed ok'); await b.close();})();

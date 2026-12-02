const assert=require('node:assert/strict');const fs=require('fs');const {reconcileOtherOrders}=require('../.test-build/other-orders');const {reconcilePericia}=require('../.test-build/pericia');const {renderReport}=require('../.test-build/report');const {computeAnalysis}=require('../.test-build/calendar');
const raw=fs.readFileSync('tests/josefa-source.txt','utf8');
const text=raw.replace(/Documento assinado eletronicamente por[^\n]*?\s+-\s+[a-f0-9]{7,}\s*(?:\f\s*)?Fls\.:\s*\d+/gi,' ').replace(/\s+/g,' ').replace(/\s*\/\s*(?=\d{4}\b)/g,'/');
const q=re=>{const m=text.match(re);assert.ok(m,String(re));return m[0]};
const doc=q(/Concede-se às partes o prazo, comum e preclusivo[^]*?art\. 370 do CPC\)\./i),reg=q(/Se a parte ré ainda não trouxe[^]*?II, do CPC\./i),follow=q(/Findo o prazo para produção de prova documental[^]*?351 do CPC\./i);
const mk=(category,title,quote,rule='business_after_hearing',days=5)=>({category,title,quotes:[quote],applies_to_client:true,rule,days,start_date:null,fixed_date:null,after_index:null,optional:false,event_description:null});
const base={processo:'0001277-38.2026.5.06.0005',reclamante:'JOSEFA',cliente:'SODEXO DO BRASIL COMERCIAL S.A.',posicao:'Reclamada',outras_partes:'',orgao:'Central de Audiências Iniciais do Recife – TRT da 6ª Região',audiencia:'2026-11-27',resultado:'Sem conciliação',observations:[]};
for(const source of [raw,raw.replaceAll('04/12/2026','09/12/2026').replace(/14\/12\s*\/2026/g,'17/12/2026')]){
 const variant=source!==raw;
 const adapt=v=>variant?v.replaceAll('04/12/2026','09/12/2026').replaceAll('14/12/2026','17/12/2026'):v;
 const prior=[mk('1','Regularização',reg),mk('OUTROS','Complementação da prova documental',adapt(doc)),{...mk('OUTROS','Manifestação sobre os documentos da parte contrária',adapt(follow),'after_previous'),after_index:1}];
 for(const initial of [[],prior,[{...prior[0],quotes:[adapt(doc),reg]},prior[2]]]){
  const a={...structuredClone(base),atos:structuredClone(initial)};
  for(let i=0;i<2;i++){
   reconcilePericia(a,source);reconcileOtherOrders(a,source);const r=renderReport(a);
   assert.equal(r.acts.length,2,JSON.stringify(r.acts.map(x=>[x.category,x.title,x.quotes])));
   assert.deepEqual(r.acts.map(x=>[x.category,x.datePrazo,x.dateFatal]),[['1','2026-11-30',variant?'2026-12-09':'2026-12-04'],['OUTROS',variant?'2026-12-10':'2026-12-07',variant?'2026-12-17':'2026-12-14']]);
   assert.equal(r.acts[0].quotes.length,2);assert.match(r.resultado,/art\. 370 do CPC\)\./);assert.match(r.resultado,/regularização de sua capacidade processual/);assert.doesNotMatch(r.resultado,/Documento assinado eletronicamente|Fls\.:/);assert.match(a.resultado,/pendente de apreciação pelo Juízo de origem/);
  }
 }
}
// Regra transversal: marcadores inequívocos preservam data final, inclusive
// datas em linhas distintas e atos sucessivos. Não confundir com data de audiência.
for(const category of ['1','4','6','7','8','9','OUTROS','ACORDO']){
 const a={...structuredClone(base),atos:[mk(category,'Providência','Prazo de 5 dias – PRAZO FINAL: 14/12\n/2026.')]};
 assert.equal(computeAnalysis(a).computed[0].dateFatal,'2026-12-14',category);
}
const sequential={...structuredClone(base),atos:[mk('OUTROS','Primeira ordem','Prazo de 5 dias – PRAZO FINAL: 04/12/2026.'),{...mk('OUTROS','Segunda ordem','Prazo de 5 dias – DATA LIMITE: 14.12.2026.','after_previous'),after_index:0}]};
assert.deepEqual(computeAnalysis(sequential).computed.map(x=>[x.datePrazo,x.dateFatal]),[['2026-11-30','2026-12-04'],['2026-12-07','2026-12-14']]);
const ambiguous={...structuredClone(base),atos:[mk('OUTROS','Ordens distintas','Prazo final: 04/12/2026. Prazo final: 14/12/2026.')]};assert.match(computeAnalysis(ambiguous).alerts.join(' '),/múltiplas datas/);
console.log('Josefa: 2 controles, datas expressas, sucessão, PDF multipágina, variantes, idempotência e prioridade transversal OK');

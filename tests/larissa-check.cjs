const assert=require('node:assert/strict');
const fs=require('node:fs');
const {reconcilePericia}=require('../.test-build/pericia.js');
const {reconcileOtherOrders}=require('../.test-build/other-orders.js');
const {renderReport}=require('../.test-build/report.js');
const raw=fs.readFileSync(__dirname+'/larissa-source.txt','utf8');
const mk=(category,title,quote,rule='none',days=null)=>({category,title,quotes:[quote],applies_to_client:true,rule,days,start_date:null,fixed_date:null,after_index:null,optional:false,event_description:null});
const reg=raw.match(/Eventual irregularidade de representação[\s\S]*?art\. 76 do CPC\./i)[0].replace(/\s+/g,' ');
const base={processo:'1002130-62.2026.5.02.0386',reclamante:'LARISSA',cliente:'SODEXO',posicao:'Reclamada',outras_partes:'',orgao:'TRT da 2ª Região',audiencia:'2026-11-30',resultado:'Inconciliados.',observations:[]};
for(const initial of [[],[mk('4','Razões finais','Com os esclarecimentos, dê-se ciência às partes, ficando encerrada a instrução processual e deferido prazo de 24 horas para apresentação de razões finais.','future_notice'),mk('7','Juntada de documentos para a perícia','O reclamado deverá juntar aos autos, no mesmo prazo, e sob as penas do art. 400 do CPC, os seguintes documentos:','business_after_hearing',5),mk('9','Manifestação sobre o laudo','Após a juntada do laudo pericial, intimem-se as partes para que se manifestem no prazo comum de 05 dias.','future_notice')]]){
 const a={...base,observations:[],atos:[mk('1','Regularização processual',reg,'business_after_hearing',5),...initial]};
 for(let i=0;i<2;i++){
  reconcilePericia(a,raw);reconcileOtherOrders(a,raw);const r=renderReport(a);
  assert.equal(r.acts.length,10,JSON.stringify(r.acts.map(x=>[x.category,x.title,x.datePrazo,x.dateFatal])));
  assert.equal(r.acts.filter(x=>x.category!=='JULGAMENTO').length,9);
  const items=c=>r.acts.filter(x=>x.category===c);
  assert.equal(items('4')[0].datePrazo,'2026-12-21');assert.equal(items('4')[0].dateFatal,null);
  assert.equal(items('6')[0].datePrazo,'2026-12-01');assert.equal(items('7').length,2);assert(items('7').every(x=>x.dateFatal==='2026-12-07'));
  assert.equal(items('8')[0].datePrazo,'2026-12-16');assert.equal(items('8')[0].dateFatal,null);assert.equal(items('9').length,2);assert(items('9').every(x=>x.datePrazo==='2026-12-21'&&!x.dateFatal));
  assert.equal(items('AUDIENCIA')[0].fixed_date,'2026-12-18');assert.equal(items('JULGAMENTO')[0].datePrazo,null);assert.equal(items('JULGAMENTO')[0].dateFatal,null);
  assert.match(r.resultado,/\| Sentença \| Sem prazo \| Sem prazo \|/);assert.match(r.resultado,/\*\*DOCUMENTOS OBRIGATÓRIOS\*\*/);assert.match(r.resultado,/dispensado o comparecimento das partes e seus patronos/);assert.match(r.resultado,/Conciliação infrutífera\. Encerrada a produção de prova oral\. Deferida perícia técnica/);
  assert.match(r.resultado,/rodrigues-ag@hotmail\.com/);assert.match(r.resultado,/pericias\.sodexo@lbca\.com\.br/);assert.match(r.resultado,/PPRA[\s\S]*PCMSO[\s\S]*FISPQ/);assert.match(r.resultado,/Após, voltem os autos conclusos para designação de julgamento\./);
  assert.match(r.resultado,/\/\/ Data prazo: 21\/12\/2026 \(acompanhar\) – Data fatal: a apurar após ciência dos esclarecimentos periciais\./);
 }
}
console.log('Larissa: 9 controles operacionais + sentença informativa sem prazo; recuperação, datas, dispensa, resultado e idempotência OK');

const assert=require('node:assert/strict'),fs=require('fs');const {reconcilePericia}=require('../.test-build/pericia'),{reconcileOtherOrders}=require('../.test-build/other-orders'),{renderReport}=require('../.test-build/report');
const src=fs.readFileSync('tests/ilnara-source.txt','utf8');const q='À Secretaria do CEJUSC para que devolvam os autos à Vara de origem para prosseguimento do feito com designação de audiência de instrução, assim como, realização de perícia técnica.';
const mk=(category,quotes=[q],days=null)=>({category,title:'Providência',quotes,applies_to_client:true,rule:days?'business_after_hearing':'none',days,start_date:null,fixed_date:null,after_index:null,optional:false,event_description:null});
const base={processo:'0001674-10.2026.5.20.0005',reclamante:'ILNARA',cliente:'SODEXO',posicao:'Reclamada',orgao:'CEJUSC TRT 20',audiencia:'2026-11-26',resultado:'Retorno à origem',observations:[]};
for(const atos of [[],['6','7','8','9','AUDIENCIA','OUTROS'].map(c=>mk(c))]){const a={...base,atos,observations:[]};const audit=reconcilePericia(a,src);reconcileOtherOrders(a,src);assert.equal(audit.detected,false);const r=renderReport(a);assert.equal(r.acts.length,0);assert.match(r.resultado,/Não há prazos ou providências para agendamento/);}
const reg='Fica deferido prazo de 05 dias úteis para ambas partes juntarem eventual procuração.';const a={...base,atos:[mk('6'),mk('1',[reg],5)],observations:[]};reconcilePericia(a,src+' '+reg);reconcileOtherOrders(a,src+' '+reg);assert.equal(renderReport(a).acts.length,1);assert.equal(renderReport(a).acts[0].category,'1');
console.log('Ilnara: zero agendamentos; obrigação expressa preservada.');

const genericCounsel='As partes concordam que as comunicações judiciais, inclusive aquela prevista no art. 880 da CLT, sejam realizadas por meio de intimação eletrônica na pessoa do seu advogado e se comprometem a informar eventuais substituições dos procuradores, sob pena de validar-se as intimações encaminhadas aos antigos patronos.';
for(const category of ['OUTROS','1'])for(const rule of ['none','future_notice']){
 const act={...mk(category,[genericCounsel]),rule,title:'Informar eventuais substituições dos procuradores'};
 const b={...base,atos:[act],observations:[]};reconcilePericia(b,src);reconcileOtherOrders(b,src);assert.equal(renderReport(b).acts.length,0);assert.match(renderReport(b).resultado,/Não há prazos ou providências para agendamento/);
}
const concrete='As partes deverão comunicar eventuais substituições dos procuradores no prazo de 05 dias.';
const c={...base,atos:[mk('OUTROS',[concrete],5)],observations:[]};reconcileOtherOrders(c,concrete);assert.equal(renderReport(c).acts.length,1);
const d={...base,atos:[mk('OUTROS',[genericCounsel]),mk('1',[reg],5)],observations:[]};reconcileOtherOrders(d,src+' '+reg);assert.equal(renderReport(d).acts.length,1);assert.equal(renderReport(d).acts[0].category,'1');
console.log('Ilnara V6.7: compromisso genérico excluído; ordem concreta preservada.');

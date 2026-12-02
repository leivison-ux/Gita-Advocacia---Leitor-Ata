const assert=require('node:assert/strict');
const {reconcileOtherOrders}=require('../.test-build/other-orders');
const {renderReport}=require('../.test-build/report');
const full='Em caso de necessidade, fica desde logo deferido o prazo de 5 (cinco) dias para as partes regularizarem sua representação processual, com a juntada de carta de preposição, procuração, contrato social e substabelecimento.';
const fragment=full.slice(full.indexOf('deferido'));
const reasons='Razões finais facultativas, no prazo comum de cinco dias.';
const judgment='Fica designado julgamento para dia 18/12/2026 às 20h20, de cujo resultado as partes serão intimadas via DJEN.';
const other='A reclamada deverá juntar documento complementar de representação no prazo de cinco dias.';
const mk=(category,title,q,rule='business_after_hearing',days=5)=>({category,title,quotes:[q],applies_to_client:true,rule,days,start_date:null,fixed_date:null,after_index:null,optional:false,event_description:null});
const base=(atos)=>({processo:'1000324-35.2026.5.02.0501',reclamante:'RODOLFO DA SILVA MEDEIROS JUNIOR',cliente:'SODEXO',posicao:'Reclamada',outras_partes:'SHERWIN-WILLIAMS',orgao:'TRT da 2ª Região',audiencia:'2026-11-26',resultado:'Inconciliados',observations:[],atos});
for(const qs of [[full,fragment],[fragment,full],[fragment],[full,full],[]]){
 const a=base([...qs.map((q,i)=>mk('1','Regularização '+i,q)),mk('4','Razões finais',reasons),mk('JULGAMENTO','Sentença',judgment,'future_notice',null)]);
 const src=[full,reasons,judgment].join('\n');
 reconcileOtherOrders(a,src);reconcileOtherOrders(a,src);
 const r=renderReport(a);assert.equal(r.acts.length,3);assert.equal(r.acts.filter(x=>x.category==='1').length,1);assert.deepEqual(r.acts.find(x=>x.category==='1').quotes,[full]);assert.equal(r.acts.find(x=>x.category==='1').dateFatal,'2026-12-03');assert.match(r.resultado,/Em caso de necessidade/);assert.equal(r.acts.find(x=>x.category==='4').dateFatal,'2026-12-03');
}
const a=base([mk('1','Regularização',full),mk('1','Complemento de representação',other)]);reconcileOtherOrders(a,full+'\n'+other);assert.equal(renderReport(a).acts.length,2);
console.log('Rodolfo: fragmentos e cópias suprimidos; citação integral preservada; ordens distintas com mesmo prazo mantidas.');

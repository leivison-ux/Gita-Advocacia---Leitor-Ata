const assert=require('node:assert/strict');
const fs=require('node:fs');
const {reconcilePericia}=require('../.test-build/pericia.js');
const {reconcileOtherOrders}=require('../.test-build/other-orders.js');
const {renderReport}=require('../.test-build/report.js');
const raw=fs.readFileSync(__dirname+'/daniel-source.txt','utf8');
const norm=x=>x.replace(/\s+/g,' ').trim();
const act=(category,title,q,rule='none',days=null)=>({category,title,quotes:[q],applies_to_client:true,rule,days,start_date:null,fixed_date:null,after_index:null,optional:false,event_description:null});
const reg=norm(raw.match(/Concede-se às partes o prazo de 5 dias[\s\S]*?contrato social\)\./)[0]);
const hearing={...act('AUDIENCIA','Redesignação da audiência de instrução','PROSSEGUIMENTO: adio a audiência de INSTRUÇÃO PRESENCIAL para o dia 21/06/2027, às 14:45, quando as partes deverão comparecer, na forma da lei, para prestar depoimento pessoal, sob pena de confissão ficta, sendo desde logo informado que as testemunhas comparecerão independentemente de intimação, sob pena de preclusão.','fixed'),fixed_date:'2027-06-21',hearing_type:'instrução',modality:'presencial',hearing_time:'14:45',redesignated:true};
const full=norm(raw.match(/Determino a realização de perícia[\s\S]*?na presente designação\./)[0]).replace('oneambiental. com.br','oneambiental.com.br');
for(const source of [raw,raw.replaceAll('EDUARDO ALVADJIAN','JOSE DA SILVA').replace('prazo improrrogável de 60 dias','prazo de 45 dias').replace('prazo comum de 05 dias','prazo comum de 06 dias')]){
 const changed=source!==raw;
 for(const initial of [[],[act('6','Realização da perícia',changed?full.replaceAll('EDUARDO ALVADJIAN','JOSE DA SILVA').replace('prazo improrrogável de 60 dias','prazo de 45 dias').replace('prazo comum de 05 dias','prazo comum de 06 dias'):full)],[{...act('7','Quesitos facultativos','Faculta-se a apresentação de quesitos.','business_after_hearing',5),optional:true}]]){
  const a={processo:'1001620-62.2026.5.02.0026',reclamante:'DANIEL',cliente:'SODEXO DO BRASIL COMERCIAL S.A.',posicao:'RECLAMADA',outras_partes:'REAL E BENEMERITA ASSOCIACAO PORTUGUESA DE BENEFICENCIA',orgao:'TRT da 2ª Região',audiencia:'2026-11-30',resultado:'',observations:[],atos:[act('1','Regularização processual',reg,'business_after_hearing',5),structuredClone(hearing),...structuredClone(initial)]};
  for(let i=0;i<2;i++){reconcilePericia(a,source);reconcileOtherOrders(a,source);const r=renderReport(a);const item=c=>r.acts.find(x=>x.category===c);
  assert.equal(r.acts.length,5,JSON.stringify(r.acts.map(x=>x.category)));assert.equal(item('7').datePrazo,'2026-12-02');assert.equal(item('7').dateFatal,changed?'2026-12-08':'2026-12-07');assert.equal(item('8').datePrazo,'2026-12-16');assert.equal(item('8').dateFatal,null);assert(!item('9'));assert.match(r.resultado,/Não consta prazo para manifestação ou impugnação do laudo pericial/);assert.match(r.resultado,/comercial@oneambiental\.com\.br/);assert.match(r.resultado,/clflavio\.adv@aasp\.org\.br/);assert.match(r.resultado,/pericia\.sodexo@lbca\.com\.br/);assert.match(r.resultado,/pericias\.trab@egsadvogados\.com\.br/);assert.match(r.resultado,/VIADUTO JOÃO JULIÃO/);assert.match(r.resultado,/RUA MAESTRO CARDIM/);assert.match(r.resultado,/REDESIGNAÇÃO DA AUDIÊNCIA DE INSTRUÇÃO – PRESENCIAL/);assert.match(a.resultado,/Conciliação infrutífera\. Recebida a defesa com documentos/);assert(!item('6').quotes.some(q=>q.includes('Faculta-se a apresentação')));}
 }
}
console.log('Daniel: itens 6/7/8 independentes, contatos, ausência de item 9, variantes de nome e prazo, idempotência OK');

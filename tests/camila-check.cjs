const assert=require('node:assert/strict');
const fs=require('node:fs');
const {reconcileOtherOrders}=require('../.test-build/other-orders.js');
const {renderReport}=require('../.test-build/report.js');
const raw=fs.readFileSync(__dirname+'/camila-source.txt','utf8');
const reg='As partes deverão verificar se todos os documentos de representação processual estão nos autos (procuração, substabelecimento, contrato social e carta de preposição) e, constatada a ausência, deverão juntá-los no prazo de 5 dias, para a devida regularização.';
const rf='Razões Finais facultativas no prazo de 2 dias, vedada a juntada de documentos, visto já estar encerrada a instrução processual.';
const notice='As partes serão intimadas da decisão por DEJT.';
const designation='Determina-se JULGAMENTO para o dia 29/01/2027 às 18h00.';
const act=(category,title,q,rule,days=null)=>({category,title,quotes:[q],applies_to_client:true,rule,days,start_date:null,fixed_date:null,after_index:null,optional:false,event_description:null});
const make=(cliente='SODEXO DO BRASIL COMERCIAL S.A.')=>({processo:'1000593-82.2026.5.02.0466',reclamante:'CAMILA CAMPANINI DA COSTA',cliente,posicao:'RECLAMADA',outras_partes:'COLGATE-PALMOLIVE COMERCIAL LTDA.',orgao:'TRT da 2ª Região',audiencia:'2026-11-30',resultado:'',observations:[],atos:[act('1','Regularização processual',reg,'business_after_hearing',5),act('4','Razões finais',rf,'business_after_hearing',2),act('JULGAMENTO','Sentença',notice,'future_notice')]});
const a=make();for(let i=0;i<2;i++){reconcileOtherOrders(a,raw);const r=renderReport(a);assert.equal(a.posicao,'1ª Reclamada');assert.equal(r.acts.length,3);assert(r.resultado.includes('“'+designation+' '+notice+'”'));assert(r.resultado.includes('| Sentença | Sem prazo | Sem prazo |'));assert(!r.resultado.includes('### DATA AUDIÊNCIA'));assert(r.resultado.includes('01/12/2026 – Data fatal: 02/12/2026.'));}
const b=make('COLGATE-PALMOLIVE COMERCIAL LTDA.');reconcileOtherOrders(b,raw);assert.equal(b.posicao,'2ª Reclamada');
const c=make('EMPRESA NÃO IDENTIFICADA');reconcileOtherOrders(c,raw);assert.equal(c.posicao,'RECLAMADA');
const d=make();reconcileOtherOrders(d,'Presente a parte reclamada SODEXO. '+designation+' '+notice);assert.equal(d.posicao,'RECLAMADA');
const e=make();reconcileOtherOrders(e,raw.replace(/RECLAMADO: COLGATE-PALMOLIVE COMERCIAL LTDA\.\s*ADVOGADO: GUSTAVO GRANADEIRO GUIMARAES/,''));assert.equal(e.posicao,'RECLAMADA');
console.log('Camila: ordinal confirmado na capa, julgamento integral, sem prazo, idempotência e não inferência OK');

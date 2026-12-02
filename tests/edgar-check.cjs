const assert=require('node:assert/strict');
const {reconcileOtherOrders}=require('../.test-build/other-orders.js');
const {renderReport}=require('../.test-build/report.js');
const judgment='Designa-se para JULGAMENTO a data de 15/12/2026.';
const notice='As partes serão intimadas da sentença via DEJT.';
const reg='Deferida a juntada de documentos para regularização processual (carta de preposição, procuração e substabelecimento) em 05 dias.';
const act=(category,title,q,rule='none',days=null)=>({category,title,quotes:[q],applies_to_client:true,rule,days,start_date:null,fixed_date:null,after_index:null,optional:false,event_description:null});
for(const atos of [[act('1','Regularização processual',reg,'business_after_hearing',5),act('JULGAMENTO','Sentença',notice,'future_notice')],[act('1','Regularização processual',reg,'business_after_hearing',5),{...act('AUDIENCIA','Julgamento',judgment,'fixed'),fixed_date:'2026-12-15',hearing_type:'JULGAMENTO'}]]){
const a={processo:'1001637-04.2026.5.02.0025',reclamante:'EDGAR',cliente:'SODEXO',posicao:'Reclamada',outras_partes:'',orgao:'TRT da 2ª Região',audiencia:'2026-11-27',resultado:'',observations:[],atos};
const raw=reg+'\n'+judgment+' '+notice;
for(let i=0;i<2;i++){reconcileOtherOrders(a,raw);const r=renderReport(a);assert.equal(r.acts.length,2);assert(r.resultado.includes('“'+judgment+' '+notice+'”'));assert(!r.resultado.includes('### DATA AUDIÊNCIA'));assert.equal(r.acts.filter(x=>x.category==='JULGAMENTO').length,1);}}
console.log('Edgar: transcrição integral, recuperação, sem duplicidade e idempotência OK');

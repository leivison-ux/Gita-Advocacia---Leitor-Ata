import {Analysis,Act,adjustBusiness} from './calendar';
const norm=(s:string)=>s.replace(/\s+/g,' ').trim();
const key=(s:string)=>norm(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function reconcileAgreements(a:Analysis,raw:string){
 const src=norm(raw);
 if(!/\b(?:HOMOLOGO|homologad[oa]|homologa-se)\b/i.test(src)||! /\b(?:acordo|conciliação)\b/i.test(src))return;
 const penalty=src.match(/Ajustam,? na hip[oó]tese de inadimplemento,? cl[aá]usula penal[^.]+\./gi)||[];
 const isPayment=(q:string)=>/\b(?:pagara|pagarao)\b/.test(key(q))&&/\b(?:reclamante|autor|advogado|procurador)\b/.test(key(q))&&!/^(?:em caso|no silencio|o reclamante tera|ajustam|custas|homologo)/.test(key(q));
 const isCosts=(q:string)=>/custas pela parte|custas processuais|recolher custas|custas (?:a cargo|devidas|atribu[ií]das)/.test(key(q));
 const excludedCosts=(q:string)=>isCosts(q)&&(/dispensad[oa]s?|isent[oa]s?|gratuidade|nao havera recolhimento/.test(key(q))||(/reclamad[ao]|reu|requerid[ao]/.test(key(a.posicao))&&/custas (?:pela parte |a cargo d[oa] |atribu[ií]das a[oa] )?(?:parte )?(?:reclamante|autor[ao]?)/.test(key(q))));
 // Recover payment from its own quotation even when the model mislabeled it as costs.
 for(const x of a.atos.filter(x=>x.applies_to_client&&['ACORDO','OUTROS'].includes(x.category))){
   x.quotes=x.quotes.flatMap(q=>isPayment(q)?q.split(/(?<=\.)\s+(?=(?:HOMOLOGO\.\s*)?Custas\b)/i):[q]);
   const payments=x.quotes.filter(isPayment), costQuotes=x.quotes.filter(isCosts);
   if(payments.length&&costQuotes.length){
     const validCosts=costQuotes.filter(q=>!excludedCosts(q));
     if(validCosts.length){const m=validCosts.join(' ').match(/(?:at[eé]|dia)\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})/i); if(m)a.atos.push({...x,category:'OUTROS',title:'Custas processuais',quotes:validCosts,rule:'fixed',fixed_date:`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`});else a.observations.push('Custas do cliente misturadas ao pagamento: conferir prazo no original.');}
     x.quotes=payments; x.category='ACORDO'; x.title='Acordo – Pagamento à reclamante';
     const dates=payments.join(' ').match(/(?:dia|at[eé])\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})/i);if(dates){x.rule='fixed';x.fixed_date=`${dates[3]}-${dates[2].padStart(2,'0')}-${dates[1].padStart(2,'0')}`;}
   }else if(payments.length){x.category='ACORDO';x.title='Acordo – Pagamento à reclamante';}
   else if(costQuotes.length&&costQuotes.every(excludedCosts))x.applies_to_client=false;
 }


 const classified:{x:Act,kind:string}[]=a.atos.filter(x=>x.applies_to_client&&['ACORDO','OUTROS'].includes(x.category)).map(x=>{const q=key(x.quotes.join(' ')),t=key(x.title);let kind='';
 if(x.category==='ACORDO'&&x.quotes.some(isPayment))kind='payment';
 else if(/clausula penal|presumir-se-a cumprido|inconsistencia nos dados bancarios|em caso de alegado descumprimento|cumprido, arquivem-se/.test(q)||/clausula penal|comprovar adimplemento|inconsistencia bancaria|arquivamento/.test(t))kind='conditional';
 else if(/custas pela parte|custas processuais|recolher custas/.test(q+' '+t))kind='costs';
 else if(/contribuicao previdenciaria|recolhimentos deverao ser efetuados|recolhimentos previdenciarios|recolhimento previdenciario/.test(q+' '+t))kind='social';
 else if(x.category==='ACORDO'&&/pagara|pagamento|pagar|parcela/.test(q+' '+t))kind='payment';
 return {x,kind};});
 for(const {x,kind} of classified)if(kind==='conditional')x.applies_to_client=false;
 const group=(kind:string)=>classified.filter(v=>v.kind===kind).map(v=>v.x);
 const quotes=(xs:Act[])=>[...new Map(xs.flatMap(x=>x.quotes).map(q=>[key(q),q])).values()];
 const pay=group('payment');if(pay.length){const first=pay.find(x=>x.rule==='fixed'&&x.fixed_date===pay.map(y=>y.fixed_date).filter(Boolean).sort()[0])||pay[0];const qs=[...new Map([...quotes(pay),...penalty].map(q=>[key(q),q])).values()];Object.assign(first,{category:'ACORDO',title:'Acordo – Pagamento à reclamante',quotes:qs,optional:false});for(const x of pay)if(x!==first)x.applies_to_client=false;}
 const costs=group('costs');for(const x of costs){x.category='OUTROS';x.title='Custas processuais';x.optional=false;if(x.rule==='fixed'&&x.fixed_date)x.fixed_date=adjustBusiness(x.fixed_date);}
 const social=group('social');if(social.length){const first=social.find(x=>!/comprovar/i.test(x.title))||social[0];Object.assign(first,{category:'OUTROS',title:'Recolhimento previdenciário',quotes:quotes(social),optional:false});for(const x of social)if(x!==first)x.applies_to_client=false;}
}

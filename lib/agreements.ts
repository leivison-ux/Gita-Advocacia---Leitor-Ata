import {Analysis,Act,adjustBusiness} from './calendar';
const norm=(s:string)=>s.replace(/\s+/g,' ').trim();
const key=(s:string)=>norm(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function reconcileAgreements(a:Analysis,raw:string){
 const src=norm(raw);
 if(!/\b(?:HOMOLOGO|homologad[oa]|homologa-se)\b/i.test(src)||! /\b(?:acordo|conciliação)\b/i.test(src))return;
 const classified:{x:Act,kind:string}[]=a.atos.filter(x=>x.applies_to_client&&['ACORDO','OUTROS'].includes(x.category)).map(x=>{const q=key(x.quotes.join(' ')),t=key(x.title);let kind='';
 if(/clausula penal|presumir-se-a cumprido|inconsistencia nos dados bancarios|em caso de alegado descumprimento|cumprido, arquivem-se/.test(q)||/clausula penal|comprovar adimplemento|inconsistencia bancaria|arquivamento/.test(t))kind='conditional';
 else if(/custas pela parte|custas processuais|recolher custas/.test(q+' '+t))kind='costs';
 else if(/contribuicao previdenciaria|recolhimentos deverao ser efetuados|recolhimentos previdenciarios|recolhimento previdenciario/.test(q+' '+t))kind='social';
 else if(x.category==='ACORDO'&&/pagara|pagamento|pagar|parcela/.test(q+' '+t))kind='payment';
 return {x,kind};});
 for(const {x,kind} of classified)if(kind==='conditional')x.applies_to_client=false;
 const group=(kind:string)=>classified.filter(v=>v.kind===kind).map(v=>v.x);
 const quotes=(xs:Act[])=>[...new Map(xs.flatMap(x=>x.quotes).map(q=>[key(q),q])).values()];
 const pay=group('payment');if(pay.length){const first=pay.find(x=>x.rule==='fixed'&&x.fixed_date===pay.map(y=>y.fixed_date).filter(Boolean).sort()[0])||pay[0];const qs=quotes(pay);Object.assign(first,{category:'ACORDO',title:'Acordo – Pagamento à reclamante',quotes:qs,optional:false});for(const x of pay)if(x!==first)x.applies_to_client=false;}
 const costs=group('costs');for(const x of costs){x.category='OUTROS';x.title='Custas processuais';x.optional=false;if(x.rule==='fixed'&&x.fixed_date)x.fixed_date=adjustBusiness(x.fixed_date);}
 const social=group('social');if(social.length){const first=social.find(x=>!/comprovar/i.test(x.title))||social[0];Object.assign(first,{category:'OUTROS',title:'Recolhimento previdenciário',quotes:quotes(social),optional:false});for(const x of social)if(x!==first)x.applies_to_client=false;}
}

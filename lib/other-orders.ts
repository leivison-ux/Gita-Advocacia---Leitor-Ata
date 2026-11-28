import {Analysis, Act} from './calendar';
const norm=(s:string)=>s.replace(/\s+/g,' ').trim();
const generic=(s:string)=>/vedação de gravação|proibid[ao] a (?:gravação|utilização)|vedação de utilização|restrição à juntada|juntada de documentos a partir deste momento processual/i.test(s);
const mk=(category:Act['category'],title:string,quote:string,rule:Act['rule'],days:number|null,event_description:string|null=null):Act=>({category,title,quotes:[quote],applies_to_client:true,rule,days,start_date:null,fixed_date:null,after_index:null,optional:false,event_description});
export function reconcileOtherOrders(a:Analysis,raw:string){
 const src=norm(raw);
 // Only complete, source-supported commands; never infer occurrence of a future event.
 const rules:[RegExp,Act['category'],string,Act['rule'],string|null][]=[
 [/Neste ato, será elaborado pelo magistrado breve resumo[^]*?não havendo repetição do ato judicial\./i,'OUTROS','Impugnação ao resumo dos depoimentos','future_notice','a apurar após juntada do resumo dos depoimentos'],
 [/Fica a reclamada intimada a juntar documento de identificação com foto de sua testemunha, no prazo de \d+ dias\./i,'OUTROS','Juntada de documento da testemunha','business_after_hearing',null],
 [/Razões finais poderão ser ofertadas no prazo de \d+ dias, querendo\./i,'4','Razões finais','business_after_hearing',null]
 ];
 for(const act of a.atos){if(act.category==='OUTROS'&&act.rule==='none'&&generic(act.title+' '+act.quotes.join(' ')))act.applies_to_client=false;}
 for(const [pattern,category,title,rule,event] of rules){const q=src.match(pattern)?.[0];if(!q)continue;const n=Number(q.match(/prazo de\s+(\d+)\s+dias/i)?.[1]);if(!n)continue;
 const existing=a.atos.find(x=>x.category===category&&(category==='4'||(title.startsWith('Impugnação')?/impugna|resumo dos depoimentos/i.test(x.title+' '+x.quotes.join(' ')):/documento de identificação|documento da testemunha/i.test(x.title+' '+x.quotes.join(' ')))));
 const item=mk(category,title,q,rule,n,event);if(existing)Object.assign(existing,item);else a.atos.push(item);
 }
 const judgment=src.match(/Para JULGAMENTO designa-se a data de \d{2}\/\d{2}\/\d{4}, com ciência via DJEN\./i)?.[0];
 if(judgment){const x=a.atos.find(x=>x.category==='JULGAMENTO');const item=mk('JULGAMENTO','Sentença',judgment,'future_notice',null);if(x)Object.assign(x,item);else a.atos.push(item);}
 const region=src.match(/Tribunal Regional do Trabalho da\s+(\d+)[ªa]\s+Região/i)?.[1];if(region&&!/TRT|Tribunal Regional/i.test(a.orgao))a.orgao+=` – TRT da ${region}ª Região`;
}

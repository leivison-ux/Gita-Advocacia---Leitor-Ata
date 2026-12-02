import {Analysis,ComputedAct,explicitFinalDates} from './calendar';
import {renderReport} from './report';
import {normalizeExpertSource} from './pericia-validator';
const normal=(s:string)=>normalizeExpertSource(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9@]+/g,' ').trim();
const subtype=(a:ComputedAct)=>{const t=normal(a.title+' '+(a.event_description||''));if(a.category==='9')return /ciencia.*esclarec/.test(t)?'ciencia':a.clarification||/^esclarec/.test(t)||/perit[oa].*para esclarec/.test(t)?'esclarecimentos':'manifestacao';if(a.category==='7')return /document|epi|ppra/.test(t)?'documentos':'quesitos';return ''};
const overlap=(a:ComputedAct,b:ComputedAct)=>a.quotes.some(q=>b.quotes.some(r=>{const x=normal(q),y=normal(r);return ((x===y&&x.length>0)||(x.length>=25&&y.length>=25&&(x.includes(y)||y.includes(x))));}));
const expertType=(a:ComputedAct)=>{const t=normal(a.title+' '+(a.event_description||''));return /medic/.test(t)?'medica':/tecnic|insalubr|engenharia|ergonom/.test(t)?'tecnica':''};
function match(a:ComputedAct,b:ComputedAct){return (!expertType(a)||!expertType(b)||expertType(a)===expertType(b))&& a.category===b.category&&subtype(a)===subtype(b)&&a.datePrazo===b.datePrazo&&a.dateFatal===b.dateFatal&&normal(a.event_description||'')===normal(b.event_description||'')&&(a.category!=='AUDIENCIA'||(a.hearing_time||'')===(b.hearing_time||''))&&overlap(a,b);}
export function auditReports(primary:Analysis,independent:Analysis,source:string){
 const p=renderReport(primary),q=renderReport(independent);const warnings:string[]=[];const used=new Set<number>();
 for(const x of p.acts){const j=q.acts.findIndex((y,i)=>!used.has(i)&&match(x,y));if(j<0)warnings.push(`Primeira análise: controle sem correspondência integral na segunda (${x.category} – ${x.title}).`);else used.add(j);}
 for(const [i,y] of q.acts.entries())if(!used.has(i))warnings.push(`Segunda análise: controle sem correspondência integral na primeira (${y.category} – ${y.title}).`);
 for(const k of ['processo','reclamante','cliente','posicao','orgao','audiencia'] as const)if(normal(primary[k])!==normal(independent[k]))warnings.push(`Divergência de identificação: ${k}.`);
 const src=normal(source);
 for(const x of p.acts){for(const citation of x.quotes){const s=normal(citation);if(s.length>=25&&!src.includes(s)){warnings.push(`Conferir fidelidade da transcrição do item ${x.category} – ${x.title}.`);break;}}
 const dates=explicitFinalDates(x.quotes);if(dates.length>1)warnings.push(`Conferir múltiplas datas expressas no item ${x.category} – ${x.title}.`);if(dates.length===1&&x.dateFatal&&x.dateFatal!==dates[0]&&!['8','9','AUDIENCIA','JULGAMENTO'].includes(x.category))warnings.push(`Conferir data expressa no item ${x.category} – ${x.title}.`);}
 return {warnings:[...new Set(warnings)],primaryCount:p.acts.length,independentCount:q.acts.length,matched:used.size};
}

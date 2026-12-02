import {Analysis,Act,ComputedAct,explicitFinalDates} from './calendar';
import {renderReport} from './report';
import {auditReports} from './dual-audit';
import {normalizeExpertSource,auditExpertCoverage} from './pericia-validator';
const norm=(s:string)=>normalizeExpertSource(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9@]+/g,' ').trim();
const clone=<T>(x:T):T=>JSON.parse(JSON.stringify(x));
const sub=(a:Act)=>{const t=norm(a.title+' '+(a.event_description||''));return a.category==='9'?(/ciencia.*esclarec/.test(t)?'ciencia':a.clarification||/^esclarec/.test(t)?'esclarecimentos':'manifestacao'):a.category==='7'?(/document|ppra|epi/.test(t)?'documentos':'quesitos'):''};
const type=(a:Act)=>{const t=norm(a.title+' '+(a.event_description||''));return /medic/.test(t)?'medica':/tecnic|insalubr|engenharia|ergonom/.test(t)?'tecnica':''};
const evidence=(a:Act,s:string)=>a.quotes.length>0&&a.quotes.every(q=>norm(q).length>=12&&s.includes(norm(q)));
const overlap=(a:Act,b:Act)=>a.quotes.some(q=>b.quotes.some(r=>{const x=norm(q),y=norm(r);return x.length>=20&&y.length>=20&&(x.includes(y)||y.includes(x));}));
const sameKind=(a:Act,b:Act)=>a.category===b.category&&sub(a)===sub(b)&&(!type(a)||!type(b)||type(a)===type(b));
const sameScope=(a:Act,b:Act)=>sameKind(a,b)&&overlap(a,b);
const sameDates=(a:ComputedAct,b:ComputedAct)=>a.datePrazo===b.datePrazo&&a.dateFatal===b.dateFatal&&norm(a.event_description||'')===norm(b.event_description||'')&&a.hearing_time===b.hearing_time;
// Recuperação conservadora: exige trecho literal e um comando compatível com a categoria.
// Não incorpora automaticamente obrigações de parte adversa ou prazos ambíguos.
function eligible(a:Act,src:string){
 if(!a.applies_to_client||!evidence(a,src)||a.after_index!==null||a.rule==='after_previous')return false;
 const t=norm(a.quotes.join(' '));
 if(/(?:exclusiv[oa]mente|apenas|somente) (?:a |ao |o )?reclamante|prazo (?:ao|para o|para a) reclamante/.test(t)&&!/(?:partes|reclamad[oa])/.test(t))return false;
 if(!['6','7','8','9'].includes(a.category))return false;
 if(a.category==='6')return ['none','future_notice'].includes(a.rule)&&/perici/.test(t)&&/nome|design|agendar|determin/.test(t)&&/perit|diligencia/.test(t)&&/comunic|intim|cient|agend/.test(norm(a.event_description||'')+' '+t);
 if(a.category==='7')return /quesitos|assistentes tecnicos|documentos|ppra|epi/.test(t)&&/partes|reclamad[oa]/.test(t)&&/prazo|\d+ dias/.test(t)&&a.rule==='business_after_hearing'&&!!a.days&&new RegExp('\\b'+a.days+'\\s*(?:\\([^)]*\\)\\s*)?dias?\\b').test(a.quotes.join(' ').replace(/\b0+(?=\d)/g,''));
 if(a.category==='8')return /laudo/.test(t)&&/apresent|entreg|junt/.test(t)&&/perit/.test(t)&&(/realizacao.*(?:exame|pericia)/.test(t)?/realizacao/.test(norm(a.event_description||'')):true)&&['none','future_notice'].includes(a.rule);
 if(a.category==='9'){
  const trigger=norm(a.event_description||'');if(!['none','future_notice'].includes(a.rule)||!trigger)return false;
  if(sub(a)==='ciencia')return /esclarec/.test(t)&&/ciencia/.test(t)&&/ciencia.*esclarec/.test(trigger);
  if(sub(a)==='esclarecimentos')return /esclarec/.test(t)&&/perit/.test(t)&&/esclarec/.test(trigger)&&!/manifestacao sobre o laudo/.test(trigger);
  return /laudo|prova tecnica/.test(t)&&/manifest|impugn/.test(t)&&/partes/.test(t)&&/manifest|impugn/.test(trigger);
 }return false;
}
export function consolidateReports(primary:Analysis,review:Analysis,source:string){
 const final=clone(primary),src=norm(source),corrections:string[]=[],warnings:string[]=[];
 const before=auditReports(primary,review,source);const p=renderReport(primary).acts,q=renderReport(review).acts;const used=new Set<number>();
 for(const x of p){
  const candidates=q.map((y,i)=>({y,i})).filter(({y,i})=>!used.has(i)&&sameScope(x,y));
  const exact=candidates.filter(({y})=>sameDates(x,y)&&evidence(x,src)&&evidence(y,src));
  if(exact.length===1){used.add(exact[0].i);continue;}
  if(candidates.length!==1){warnings.push(`Conferir controle da primeira análise: ${x.category} – ${x.title}.`);continue;}
  const {y,i}=candidates[0];used.add(i);
  // Corrige gatilho de ciência claramente incompatível com a ordem literal de ciência.
  // Não troca regras de contagem, identidade, datas fixas ou dependências incertas.
  if(x.category==='9'&&sub(x)==='ciencia'&&sub(y)==='ciencia'&&x.datePrazo===y.datePrazo&&x.dateFatal===y.dateFatal&&evidence(x,src)&&eligible(y,src)&&!/ciencia.*esclarec/.test(norm(x.event_description||''))&&/ciencia.*esclarec/.test(norm(y.event_description||''))&&x.after_index===null&&y.after_index===null&&['none','future_notice'].includes(x.rule)){
   const idx=final.atos.findIndex(a=>a.applies_to_client&&a.category===x.category&&a.title===x.title&&a.expert_id===x.expert_id&&JSON.stringify(a.quotes)===JSON.stringify(x.quotes));
   if(idx>=0){final.atos[idx].event_description=y.event_description;corrections.push(`Corrigido gatilho do item 9 – ${x.title}, conforme determinação literal de ciência dos esclarecimentos.`);continue;}
  }
  // Datas expressas inequívocas são resolvidas pelo calendário, não por preferência pela IA.
  const dates=explicitFinalDates([...x.quotes,...y.quotes]);
  if(dates.length===1&&x.dateFatal===dates[0]&&y.dateFatal===dates[0]&&x.datePrazo===y.datePrazo&&evidence(x,src)&&evidence(y,src)&&!['8','9'].includes(x.category)){continue;}
  warnings.push(`Divergência de prazo, gatilho ou transcrição: ${x.category} – ${x.title}.`);
 }
 for(const [i,y] of q.entries())if(!used.has(i)){
  // Não assumir que títulos/IDs diferentes significam peritos distintos. Sem escopo claro, conferir.
  const possible=p.filter(x=>sameKind(x,y));
  const distinct=possible.length===0; // sameKind includes unknown type; do not infer distinct same-type peritos
  // IDs gerados independentemente podem colidir: só incorporar se a distinção for comprovada pelo tipo.
  const sameCategory=p.filter(x=>x.category===y.category&&sub(x)===sub(y));
  const unambiguous=distinct&&sameCategory.every(x=>type(x)&&type(y)&&type(x)!==type(y));
  if(unambiguous&&eligible(y,src)){
   const {datePrazo,dateFatal,note,...act}=y;void datePrazo;void dateFatal;void note;
   // Mantém identidade dos peritos da análise principal quando há um controle compatível de outro item.
   const peers=final.atos.filter(x=>x.applies_to_client&&type(x)===type(act)&&x.expert_id);
   const ids=[...new Set(peers.map(x=>x.expert_id!))];
   if(ids.length>1){warnings.push(`Identidade pericial ambígua: ${y.title}.`);continue;}
   if(ids.length===1)act.expert_id=ids[0];else if(type(act))act.expert_id='audit-'+type(act);
   final.atos.push(clone(act));corrections.push(`Recuperado item ${y.category} – ${y.title}, com transcrição localizada na ata.`);
  }else warnings.push(`Conferir controle adicional da auditoria: ${y.category} – ${y.title}.`);
 }
 for(const k of ['processo','reclamante','cliente','posicao','outras_partes','orgao','audiencia'] as const)if(norm(primary[k])!==norm(review[k]))warnings.push(`Divergência de identificação: ${k}.`);
 const report=renderReport(final);
 for(const x of report.acts)if(!evidence(x,src))warnings.push(`Conferir fidelidade da transcrição: ${x.category} – ${x.title}.`);
 warnings.push(...auditExpertCoverage(final,source).warnings);
 return {...before,warnings:[...new Set(warnings)],corrections,analysis:final,consolidatedCount:report.acts.length};
}

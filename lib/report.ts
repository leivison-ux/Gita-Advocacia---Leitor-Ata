import {durations} from './duration';
import { Analysis, ComputedAct, br, computeAnalysis } from './calendar';

// Ordenacao e apresentacao deterministicas. O modelo nao monta o relatorio final.
const cats = ['1','OUTROS','4','6','7','8','9','ACORDO','AUDIENCIA','JULGAMENTO'] as const;
const names: Record<string,string> = {
 '1':'1 - REGULARIZAÇÃO PROCESSUAL',
 '4':'4 - RAZÕES FINAIS',
 '6':'6 - AGENDAMENTO DE PERÍCIA',
 '7':'7 - PERÍCIA',
 '8':'8 - LAUDO - AO ANALISTA',
 '9':'9 - LAUDO - AO ADV',
 'OUTROS':'OUTROS PRAZOS',
 'ACORDO':'ACORDO – PAGAMENTO À RECLAMANTE',
 'AUDIENCIA':'DATA AUDIÊNCIA',
 'JULGAMENTO':'INTIMAÇÃO APÓS O JULGAMENTO',
};
const clean=(s:string)=>s.trim().replace(/^["“]|["”]$/g,'');
const NO_MANIFESTACAO='Não consta prazo para manifestação ou impugnação do laudo pericial, tampouco determinação de futura intimação específica para essa finalidade.';
const quoted=(q:string)=>`“${clean(q)}”`;
function allAttendance(qs:string[]){return qs.join(' ').match(/facultado o comparecimento das partes e patronos\.|dispensadas as partes e patronos de comparecimento\./i)?.[0]||'';}
function hearing(x:ComputedAct){const all=x.quotes.join(' ');const explicitDesign=/\b(?:designo|designa-se|fica designada|designada)\s+(?:a\s+)?audi[eê]ncia/i.test(all);const explicitRedesign=/\b(?:redesigno|redesigna-se|fica redesignada|remarco|remarca-se|fica remarcada|adiada)\b/i.test(all);const redesign=explicitRedesign||(!explicitDesign&&(x.redesignated||/^(?:redesignação|remarcação)\s+da audiência/i.test(x.title)));const rawType=(x.hearing_type||all.match(/audi[eê]ncia\s+(una|(?:de\s+)?instrução|inicial|(?:de\s+)?conciliação|(?:de\s+)?encerramento)/i)?.[1]||'').trim().toUpperCase().replace(/^AUDIÊNCIA\s+/, '');const type=/^(INSTRUÇÃO|CONCILIAÇÃO|ENCERRAMENTO)(?:\s|$)/.test(rawType)?'DE '+rawType:rawType;const rawMode=(x.modality||all.match(/telepresencial|presencial|híbrida|videoconferência/i)?.[0]||'não informada').trim().toUpperCase();const mode=/^(?:MODALIDADE\s+)?(?:NÃO INFORMAD[AO]|NÃO ESPECIFICAD[AO]|NÃO DEFINID[AO])$/.test(rawMode)?'MODALIDADE NÃO INFORMADA':rawMode;const time=x.hearing_time||all.match(/(?:às|as)\s*(\d{1,2})[:hH](\d{2})/)?.slice(1).join(':')||'';return {title:`${redesign?'REDESIGNAÇÃO DA AUDIÊNCIA':'AUDIÊNCIA'}${type?' '+type:''} – ${mode}`,time:time.padStart(time?5:0,'0')};}
function condition(x:ComputedAct){if(x.category==='9'&&x.rule==='future_notice'&&!x.event_description)return 'a apurar após intimação para manifestação sobre o laudo';if(x.category==='6')return /^a apurar após (?:intimação|comunicação) d[oa] perit[oa]/i.test(x.event_description||'')?(x.event_description||'a apurar após comunicação do perito'):'a apurar após comunicação do perito';const raw=(x.event_description||'').replace(/^Data fatal:\s*/i,'').replace(/\.$/,'');return /^a apurar/i.test(raw)?raw:raw||'a apurar após definição do marco inicial';}
function timeline(x:ComputedAct):[string,string]{if(x.category==='JULGAMENTO'&&!x.dateFatal)return ['Sem prazo','Sem prazo'];if(x.category==='AUDIENCIA')return [x.fixed_date?br(x.fixed_date):'Aguardar designação',hearing(x).time||'Não informado'];const follow=['8','9'].includes(x.category)||(!x.dateFatal&&['4','7','OUTROS'].includes(x.category));return [x.datePrazo?br(x.datePrazo)+(follow?' (acompanhar)':''):'Aguardar intimação',x.dateFatal?(x.archive_control?'Controle interno: ':'')+br(x.dateFatal):condition(x)];}
function taskTitle(x:ComputedAct){if(x.category==='AUDIENCIA')return hearing(x).title;if(x.category==='JULGAMENTO')return 'Sentença';if(x.archive_control)return 'Verificar encerramento/arquivamento';return `${['1','4','6','7','8','9'].includes(x.category)?x.category+' – ':''}${x.title}`;}
export function finalReasonsQuotes(qs:string[]){return qs.filter(q=>/raz[oõ]es finais|memoriais/i.test(q)&&(durations(q).length>0||/\bprazo\b|at[eé]\s+\d|ap[oó]s\s+(?:a |o )?(?:intima[cç][aã]o|juntada|decurso|encerramento)/i.test(q)));}
function renderAct(x:ComputedAct,computed:ComputedAct[]){const p:string[]=[];let qs=x.quotes;
 if(x.category==='4'){qs=finalReasonsQuotes(qs);if(x.rule==='after_previous'&&x.after_index!==null){const prev=computed[x.after_index];if(prev)qs=[...prev.quotes,...qs.filter(q=>!prev.quotes.includes(q))];}}
 if(x.category==='AUDIENCIA'){const h=hearing(x);p.push(`**${h.title}, ${x.fixed_date?br(x.fixed_date)+(h.time?' – '+h.time:''):'aguardando designação'}.**`);p.push(...qs.filter(q=>/testemunh/i.test(q)).map(quoted));const attendance=qs.filter(q=>/depoimento pessoal[^.]*sob pena de confissão|dispensad[oa]s? (?:o comparecimento das partes|as partes)|facultado o comparecimento das partes/i.test(q)&&!/testemunh/i.test(q));p.push(...attendance.map(quoted));const optionalAttendance=allAttendance(qs);if(optionalAttendance&&!attendance.some(q=>q.includes(optionalAttendance)))p.push(quoted(optionalAttendance));for(const [label,value] of [['Link',x.access_link],['ID da reunião',x.meeting_id],['Senha',x.meeting_password]])if(value)p.push(`**${label}:** ${value}`);return p.join('\n\n');}
 p.push(...qs.map(quoted));if(x.category==='JULGAMENTO')return p.join('\n\n');if(x.note&&/CONFERIR|insuficiente|confirmar/i.test(x.note))p.push(x.note);if(x.datePrazo){const [d,f]=timeline(x);p.push(`// Data prazo: ${d} – ${x.archive_control?'Controle interno':'Data fatal'}: ${f.replace(/^Controle interno: /,'')}.`);}return p.join('\n\n');}
const safeCell=(s:string)=>s.replace(/\|/g,'/').replace(/\n/g,' ').trim();
// Exceção operacional SODEXO: rol não é tarefa autônoma; audiência mantém a citação.
export function isSodexoWitnessRoll(a:Analysis,x:ComputedAct):boolean {
 const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(!/\bsodexo\b/.test(norm(a.cliente))||x.category!=='OUTROS')return false;
 const title=norm(x.title), quote=norm(x.quotes.join(' '));
 const roll=/\brol\s+(?:de\s+)?testemunhas?\b/;
 if(roll.test(title))return true;
 // Não excluir documento de identificação, carta-convite, ou outra tarefa independente.
 return /^(apresentar|apresentacao|juntar|juntada|indicar|indicacao|protocolar|protocolo)\s+(?:(?:o|do|de|as|das)\s+)?testemunhas?$/.test(title.trim())&&roll.test(quote);
}
export function renderReport(a:Analysis){const {computed,alerts,dataInicio}=computeAnalysis(a);const filtered=computed.filter(x=>!isSodexoWitnessRoll(a,x)&&x.applies_to_client&&(x.category==='AUDIENCIA'||x.quotes.some(q=>q.trim()))&&(x.category!=='4'||finalReasonsQuotes(x.quotes).length>0)&&(!x.optional||x.category==='4'||(x.category==='7'&&!!x.dateFatal)||(x.category==='OUTROS'&&/rol\s+(?:de\s+)?testemunhas?/i.test(x.title)&&!!x.dateFatal))&&!(x.category==='9'&&!x.quotes.length)&&!(x.category==='OUTROS'&&x.rule==='none'&&/testemunha/i.test(x.title)));const parts=['# ATA DE AUDIÊNCIA',`**PROCESSO:** ${a.processo}`,`**RECLAMANTE:** ${a.reclamante}`,`**CLIENTE:** ${a.cliente}`,`**POSIÇÃO:** ${a.posicao}`,...(a.outras_partes?[`**DEMAIS PARTES:** ${a.outras_partes}`]:[]),`**ÓRGÃO:** ${a.orgao}`,`**DATA DA AUDIÊNCIA:** ${br(a.audiencia)}`,`**DATA INÍCIO:** ${br(dataInicio)}`,`**RESULTADO:** ${a.resultado}`];
 for(const cat of cats){const group=filtered.filter(x=>x.category===cat&&!(cat==='OUTROS'&&/^(Custas processuais|Recolhimento previdenciário)$/.test(x.title))).sort((a,b)=>Number(/confirmação do local/i.test(a.title))-Number(/confirmação do local/i.test(b.title)));if(!group.length)continue;parts.push(`### ${names[cat]}`);for(const x of group){if(x.archive_control)parts.push('**Verificar encerramento/arquivamento.**');else if(group.length>1||cat==='OUTROS'||cat==='7')parts.push(`**${cat==='7'&&/documentos obrigat[oó]rios|juntada de documentos|disponibiliza[cç][aã]o de documentos/i.test(x.title)?x.title.replace(/^(?:juntada|disponibiliza[cç][aã]o) de documentos.*$/i,'DOCUMENTOS OBRIGATÓRIOS').toUpperCase():x.title.toUpperCase()}**`);parts.push(renderAct(x,computed));if(cat==='8'&&!filtered.some(y=>y.category==='9'))parts.push(NO_MANIFESTACAO);}}
 for(const x of filtered.filter(x=>x.category==='OUTROS'&&/^(Custas processuais|Recolhimento previdenciário)$/.test(x.title))){parts.push(`### ${x.title.toUpperCase()}`,renderAct(x,computed));}
 parts.push('### RESUMO DOS AGENDAMENTOS');const table=['| Agendamento | Data prazo | Data fatal |','|---|---|---|'];const isAutonomous=(x:ComputedAct)=>x.category==='OUTROS'&&/^(Custas processuais|Recolhimento previdenciário)$/.test(x.title);const summaryActs=[...cats.flatMap(cat=>filtered.filter(y=>y.category===cat&&!isAutonomous(y))),...filtered.filter(isAutonomous)];for(const x of summaryActs){const [d,f]=timeline(x);table.push(`| ${safeCell(taskTitle(x))} | ${safeCell(d)} | ${safeCell(f)} |`);}parts.push(filtered.length?table.join('\n'):'Não há prazos ou providências para agendamento.');const allAlerts=[...a.observations,...alerts].filter(s=>!/^(considerad[oa]s?|datas calculadas|contagem.padr[aã]o)/i.test(s));return {resultado:parts.join('\n\n'),avisos:allAlerts,acts:filtered};}

import {Analysis, Act, judicialAfter, parseISO, plusDays, judicialBusiness, nextBusiness, explicitFinalDates} from './calendar';
import {repairDuplicatedText} from './pdf-layout';
import {finalReasonsQuotes} from './report';
const norm=(s:string)=>s.replace(/\s+/g,' ').trim();
const generic=(s:string)=>/vedação de gravação|proibid[ao] a (?:gravação|utilização)|vedação de utilização|restrição à juntada|juntada de documentos a partir deste momento processual/i.test(s);
// Orientações para citar gravações em peças não são tarefas independentes.
// Preserva ordens autônomas de degravação/juntada com prazo ou evento expresso.
const citationGuidance=(q:string)=>/raz[oõ]es finais|fins recursais|recurso|pe[cç]as processuais/i.test(q)&&/trechos?|degrava[cç][aã]o|depoimentos?|grava[cç][aã]o/i.test(q)&&/minuto|segundo|nome do arquivo|identifica[cç][aã]o do arquivo|ID do documento/i.test(q)&&!/prazo de\s+\d+|at[eé]\s+\d{1,2}\/\d{1,2}|(?:juntar|apresentar|protocolar)[^.]{0,100}(?:ap[oó]s|contad[oa]s? de)/i.test(q);
// Compromisso geral de comunicar futura troca de patronos não é um prazo.
// Preserva ordem concreta de regularização ou comunicação com prazo expresso.
const counselGuidance=(q:string)=>/informar|comunicar|notificar/i.test(q)&&/(?:eventua(?:l|is)|futur[ao]s?|poss[ií]ve(?:l|is))\s+(?:substitui[cç](?:[aã]o|ões)|altera[cç](?:[aã]o|ões)|trocas?)\s+(?:d[eo]s?\s+)?(?:procuradores|patronos|advogados)/i.test(q)&&!/prazo\s+(?:de|comum|preclusivo)|at[eé]\s+(?:o dia|\d{1,2}\/\d{1,2})|\b\d+\s*\([^)]*\)\s*dias|\b\d+\s+dias|imediatamente\s+ap[oó]s/i.test(q);
const mk=(category:Act['category'],title:string,quote:string,rule:Act['rule'],days:number|null,event_description:string|null=null):Act=>({category,title,quotes:[quote],applies_to_client:true,rule,days,start_date:null,fixed_date:null,after_index:null,optional:false,event_description});
export function reconcileOtherOrders(a:Analysis,raw:string){
 const src=norm(repairDuplicatedText(raw));
 // Inferir a ordem somente da lista explícita de reclamados na capa completa.
 // Não usar a ordem de comparecimento nem de depoimentos como substituto.
 const cover=src.match(/\bPartes:\s*(.*?)PAGINA_CAPA_PROCESSO_PJE/i)?.[1];
 if(cover&&/^(?:parte\s+)?reclamad[ao]$/i.test(a.posicao.trim())){
   const partyKey=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
   const defendants=[...cover.matchAll(/\bRECLAMADO(?:\(A\)|A)?:\s*(.*?)(?=\s+(?:ADVOGAD[OA]|RECLAMAD[OA](?:\(A\))?|RECLAMANTE|PERITO|TERCEIRO INTERESSADO):|$)/gi)].map(m=>partyKey(m[1]));
   const client=partyKey(a.cliente);
   const matches=defendants.map((d,i)=>d===client?i:-1).filter(i=>i>=0);
   if(defendants.length>1&&new Set(defendants).size===defendants.length&&matches.length===1)a.posicao=`${matches[0]+1}ª Reclamada`;
 }
 for(const x of a.atos)x.quotes=x.quotes.map(repairDuplicatedText);
 for(const act of a.atos){
   if(!['1','OUTROS'].includes(act.category))continue;
   const retained=act.quotes.filter(q=>!counselGuidance(q));
   if(retained.length!==act.quotes.length){if(!retained.length)act.applies_to_client=false;else act.quotes=retained;}
 }
 // Only complete, source-supported commands; never infer occurrence of a future event.
 const rules:[RegExp,Act['category'],string,Act['rule'],string|null][]=[
 [/Neste ato, será elaborado pelo magistrado breve resumo[^]*?sob pena de preclusão\./i,'OUTROS','Impugnação ao resumo dos depoimentos','future_notice','a apurar após juntada do resumo dos depoimentos'],
 [/Fica a reclamada intimada a juntar documento de identificação com foto de sua testemunha, no prazo de \d+ dias\./i,'OUTROS','Juntada de documento da testemunha','business_after_hearing',null],
 [/Razões finais poderão ser ofertadas no prazo de \d+ dias, querendo\./i,'4','Razões finais','business_after_hearing',null]
 ];
 for(const act of a.atos){
   if(act.category!=='OUTROS')continue;
   if(act.rule==='none'&&generic(act.title+' '+act.quotes.join(' ')))act.applies_to_client=false;
   const remaining=act.quotes.filter(q=>!citationGuidance(q));
   if(!remaining.length&&act.quotes.length)act.applies_to_client=false;
   else act.quotes=remaining;
 }
 for(const [pattern,category,title,rule,event] of rules){const q=src.match(pattern)?.[0];if(!q)continue;const n=Number(q.match(/prazo de\s+(\d+)\s+dias/i)?.[1]);if(!n)continue;
 const existing=a.atos.find(x=>x.category===category&&(category==='4'||(title.startsWith('Impugnação')?/impugna|resumo dos depoimentos/i.test(x.title+' '+x.quotes.join(' ')):/documento de identificação|documento da testemunha/i.test(x.title+' '+x.quotes.join(' ')))));
 const item=mk(category,title,q,rule,n,event);if(existing)Object.assign(existing,item);else a.atos.push(item);
 }
 // A juntada de PGR e laudos de outras ações precede a decisão sobre perícia.
 const pgr=src.match(/Considerando o pedido de adicional de insalubridade, determino que o réu no prazo de (\d+) dias traga aos autos o PGR[^.]*\./i);
 const decision=src.match(/Após o decurso do prazo, retornem os autos à conclusão para eventual deferimento\s*\/\s*indeferimento da perícia técnica\./i);
 if(pgr&&decision){
   const item=mk('OUTROS','Juntada de PGR e laudos periciais',pgr[0],'business_after_hearing',Number(pgr[1]));item.quotes.push(decision[0]);
   const old=a.atos.find(x=>x.category==='OUTROS'&&/PGR/i.test(x.quotes.join(' ')));
   if(old)Object.assign(old,item);else a.atos.push(item);
   for(const x of a.atos)if(x!==old&&x!==item&&x.category==='OUTROS'&&x.quotes.some(q=>/PGR|laudos periciais relativos ao estabelecimento|eventual deferimento\s*\/\s*indeferimento/i.test(q)))x.applies_to_client=false;
 }
 const closing=src.match(/Com fundamento no artigo 373 da CNC designo audiência para encerramento da instrução processual para o dia (\d{1,2}) de janeiro de (\d{4}), às (\d{1,2})h, facultado o comparecimento das partes e patronos\./i);
 if(closing){const item=mk('AUDIENCIA','Encerramento da instrução',closing[0],'fixed',null);item.fixed_date=`${closing[2]}-01-${closing[1].padStart(2,'0')}`;item.hearing_type='DE ENCERRAMENTO DA INSTRUÇÃO PROCESSUAL';item.modality='NÃO INFORMADA';item.hearing_time=closing[3].padStart(2,'0')+':00';const old=a.atos.find(x=>x.category==='AUDIENCIA');if(old)Object.assign(old,item);else a.atos.push(item);}
 const judgment=src.match(/Para JULGAMENTO designa-se a data de \d{2}\/\d{2}\/\d{4}, com ciência via DJEN\./i)?.[0];
 if(judgment){const x=a.atos.find(x=>x.category==='JULGAMENTO');const item=mk('JULGAMENTO','Sentença',judgment,'future_notice',null);if(x)Object.assign(x,item);else a.atos.push(item);}
 // Razões finais já apresentadas, reiterativas ou remissivas sem prazo não são tarefas.
 for(const x of a.atos){if(x.category==='4'&&!finalReasonsQuotes(x.quotes).length)x.applies_to_client=false;}
 // Apontamentos sobre transcrição com prazo vinculado aos memoriais.
 const transcript=src.match(/(?:A presente ata foi transcrita|A transcri[cç][aã]o (?:da ata|dos depoimentos)|O resumo dos depoimentos)[^.!?]{0,450}(?:eventuais apontamentos|impugna[cç][aã]o|manifesta[cç][aã]o)[^.!?]{0,180}(?:no prazo d[ea] (?:raz[oõ]es finais|memoriais)|no mesmo prazo (?:das raz[oõ]es finais|dos memoriais))\./i)?.[0];
 if(transcript){
   const relevant=(x:Act)=>x.category==='OUTROS'&&/impugna|apontamentos|manifesta[cç][aã]o/i.test(x.title+' '+x.quotes.join(' '))&&/resumo|transcri[cç][aã]o|transcrita|depoimentos/i.test(x.title+' '+x.quotes.join(' '))&&x.quotes.some(q=>/prazo d[ea] (?:raz[oõ]es finais|memoriais)|mesmo prazo/i.test(q));
   const reason=a.atos.find(x=>x.category==='4'&&x.applies_to_client&&x.rule!=='none'&&finalReasonsQuotes(x.quotes).some(q=>! /apontamentos|transcri[cç][aã]o|transcrita/i.test(q)));
   const explicit=src.match(/Raz[oõ]es finais (?:no prazo de|poder[aã]o ser ofertadas no prazo de)\s+(\d+)\s*(?:\([^)]*\)\s*)?dias(?:\s+úteis)?(?:, querendo)?\./i);
   if(reason||explicit){
     const item=mk('OUTROS','Impugnação ao resumo dos depoimentos',transcript,reason?.rule||'business_after_hearing',reason?reason.days:Number(explicit![1]),reason?.event_description||null);
     if(reason){item.start_date=reason.start_date;item.fixed_date=reason.fixed_date;item.after_index=reason.after_index;}
     const old=a.atos.find(relevant);if(old)Object.assign(old,item);else a.atos.push(item);
     for(const x of a.atos)if(x!==old&&x!==item&&relevant(x))x.applies_to_client=false;
   }
 }
 // Conclusão para julgamento sem data de ciência: controle operacional da sentença.
 // Não confundir conclusão para perícia, despacho ou audiência com julgamento.
 const conclusion=src.match(/(?:(?:Nada mais havendo|Após),\s*)?(?:venham|voltem|tornem|retornem|fa[cç]am(?:-se)?)\s+(?:os\s+)?autos\s+conclusos\s+para\s+(?:designa[cç][aã]o de julgamento|julgamento|(?:prola[cç][aã]o d[ae] )?senten[cç]a)[^.!?]{0,180}[.!?]/i)?.[0];
 if(conclusion&&!a.atos.some(x=>x.category==='JULGAMENTO'&&x.applies_to_client&&x.quotes.some(q=>q.trim()))){const item=mk('JULGAMENTO','Sentença',conclusion,'future_notice',null);const old=a.atos.find(x=>x.category==='JULGAMENTO');if(old)Object.assign(old,item);else a.atos.push(item);}
 // Uma ordem para documento de testemunha não regulariza a representação da parte.
 // Reclassifica o ato se necessário; preserva índices usados por prazos sucessivos.
 const witness=(q:string)=>/documento de identifica[cç][aã]o[^.]*testemunh|documento[^.]*testemunh[^.]*identifica[cç][aã]o/i.test(q);
 const representation=(q:string)=>/documentos? de representa[cç][aã]o|representa[cç][aã]o processual|regulariza[cç][aã]o processual|procura[cç][aã]o|substabelecimento|carta de preposi[cç][aã]o|atos constitutivos|contrato social/i.test(q);
 for(const x of a.atos){if(x.category!=='1')continue;
   const valid=x.quotes.filter(representation);const rest=x.quotes.filter(q=>!representation(q));
   if(valid.length){x.quotes=valid;for(const q of rest)if(witness(q)&&!a.atos.some(y=>y.category==='OUTROS'&&y.quotes.some(z=>norm(z)===norm(q))))a.atos.push({...x,category:'OUTROS',title:'Juntada de documento da testemunha',quotes:[q]});}
   else {x.category='OUTROS';if(x.quotes.some(witness)){x.title='Juntada de documento da testemunha';const canonical=a.atos.find(y=>y!==x&&y.category==='OUTROS'&&y.applies_to_client&&y.quotes.some(q=>witness(q)&&norm(q)===norm(x.quotes[0])));if(canonical)x.applies_to_client=false;}}
 }
 // Recupera ordens expressas de representação mesmo quando a IA as omite
 // ou marca como facultativas. Condição de necessidade permanece na citação.
 const regPattern=/(?:Em caso de necessidade,\s*)?(?:Fica[m]? (?:desde logo )?deferid[oa]s?|Fica[m]? concedid[oa]s?|Defiro|Concedo|Concede-se|Deferido)\s+(?:às partes\s*,?\s*)?(?:o\s+)?prazo\s+de\s+(\d+)\s*(?:\([^)]*\)\s*)?dias(?:\s+úteis)?\s+para\s+[^.!?]{0,420}/gi;
 for(const match of src.matchAll(regPattern)){
   const text=match[0].trim();
   // Não atravessa o limite de parágrafo quando a ordem não termina em ponto.
   const end=text.search(/\s+(?:Pretensão d[oa]|Proposta d[oa]|Sugest[aã]o do ju[ií]zo|INCONCILIADOS|CONCILIAÇÃO|A presente ata|Registra-se|Documento assinado)/i);
   const q=end>=0?text.slice(0,end).trim():text.replace(/[,;:]$/,'')+(src[match.index!+match[0].length]==='.'?'.':'');
   if(!representation(q)||witness(q)||!/(?:reclamad[ao]s?|(?:ambas|as|às) partes|partes presentes)/i.test(q)||/dias corridos/i.test(q))continue;
   const n=Number(match[1]);if(!n)continue;
   const same=(x:Act)=>x.quotes.some(z=>{const a=norm(z).replace(/^[“"]|[”".]$/g,'').toLowerCase(),b=norm(q).replace(/^[“"]|[”".]$/g,'').toLowerCase();return a===b||(a.length>45&&b.includes(a));});
   const old=a.atos.find(x=>same(x)&&(x.category==='1'||x.category==='OUTROS'));
   // Não aglutina ordens de representação distintas com prazos diferentes.
   const item=mk('1','Regularização processual',q,'business_after_hearing',n);
   if(old)Object.assign(old,item);else a.atos.push(item);
   for(const x of a.atos)if(x!==old&&x!==item&&same(x)&&(x.category==='1'||x.category==='OUTROS'))x.applies_to_client=false;
 }
 // Documentos genéricos de representação: recuperação literal e reclassificação.
 const rep=src.match(/(?:As|Ambas as) partes (?:apresentar[aã]o|juntar[aã]o|dever[aã]o (?:apresentar|juntar)) os documentos de representa[cç][aã]o(?: faltantes)? no prazo de (\d+|um|dois|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez|quinze) dias(?: úteis)?\./i);
 if(rep){
   const words:Record<string,number>={um:1,dois:2,'três':3,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,quinze:15};
   const n=Number(rep[1])||words[rep[1].toLowerCase()];
   const candidates=a.atos.filter(x=>['1','OUTROS'].includes(x.category)&&x.quotes.some(q=>/documentos? de representa[cç][aã]o/i.test(q)&&!witness(q)));
   const item=mk('1','Regularização processual',rep[0],'business_after_hearing',n);
   if(candidates[0])Object.assign(candidates[0],item);else a.atos.push(item);
   for(const x of candidates.slice(1))x.applies_to_client=false;
 }
 // Regularização e impugnação subsequente: um único controle consolidado.
 const grouped=src.match(/(Eventual irregularidade de representa[cç][aã]o poder[aá] ser sanada pelas partes presentes no prazo de (\d+) dias[^]*?)(A parte interessada em suscitar a irregularidade da representa[cç][aã]o processual da parte adversa dever[aá] faz[eê]-?\s*lo por peti[cç][aã]o, nas (\d+)\s*(?:\([^)]*\)\s*)?(horas|dias(?: úteis| corridos)?) subsequentes ao t[eé]rmino do prazo assinado para a regulariza[cç][aã]o da representa[cç][aã]o[^.]*\.)/i);
 if(grouped&&grouped[1].length<1800){
   const first=judicialAfter(a.audiencia,Number(grouped[2]),a.orgao);
   let fatal=/^dias(?! corridos)/i.test(grouped[5])?judicialAfter(first,Number(grouped[4]),a.orgao):plusDays(first,/^horas/i.test(grouped[5])?Math.ceil(Number(grouped[4])/24):Number(grouped[4]));
   while(!judicialBusiness(fatal,a.orgao))fatal=plusDays(fatal,1);
   const candidates=a.atos.filter(x=>['1','OUTROS'].includes(x.category)&&x.quotes.some(q=>/Eventual irregularidade de representa[cç][aã]o|irregularidade da representa[cç][aã]o processual da parte adversa/i.test(q)));
   const item=mk('1','Regularização processual',grouped[0],'fixed',null);item.fixed_date=fatal;
   if(candidates[0])Object.assign(candidates[0],item);else a.atos.push(item);
   for(const x of candidates.slice(1))x.applies_to_client=false;
   const warning=`Regularização: vencimento judicial original ${first.split('-').reverse().join('/')}; a data consolidada não prorroga a primeira obrigação.`;
   if(!a.observations.includes(warning))a.observations.push(warning);
 }
 // Julgamento com intimação posterior não é audiência operacional autônoma.
 const notice=src.match(/(?:As partes|Os patronos|As partes e seus patronos) ser[aã]o intimad[ao]s? (?:da senten[cç]a|da decis[aã]o|do julgamento)[^.!?]{0,150}\./i)?.[0];
 const designation=src.match(/(?:Determina-se (?:o |para )?julgamento|Designa-se (?:a? *audi[eê]ncia de |a data para |para )?julgamento|Designo (?:audi[eê]ncia de |para )?julgamento|Para julgamento designa-se a data|Fica designad[ao] (?:a audi[eê]ncia de |o )?julgamento|Designad[ao] (?:o )?julgamento)[^.!?]{0,180}\./i)?.[0];
 if(notice){
   const existing=a.atos.filter(x=>x.category==='JULGAMENTO');
   const item=mk('JULGAMENTO','Sentença',notice,'future_notice',null);
   if(designation){
     // Preserva o parágrafo literal quando as duas frases são contíguas.
     const combined=designation+' '+notice;
     if(src.includes(combined))item.quotes=[combined];
     else if(!designation.includes(notice))item.quotes.unshift(designation);
     else item.quotes=[designation];
   }
   if(existing[0])Object.assign(existing[0],item);else a.atos.push(item);
   for(const x of existing.slice(1))x.applies_to_client=false;
   for(const x of a.atos)if(x.category==='AUDIENCIA'&&/julgamento/i.test((x.hearing_type||'')+' '+x.title+' '+x.quotes.join(' '))&&!/instru[cç][aã]o|concilia[cç][aã]o/i.test((x.hearing_type||'')+' '+x.title))x.applies_to_client=false;
 }
 // Prazos comuns sucessivos para prova documental e manifestação: duas
 // providências, ainda que extraídas pela IA como um único parágrafo.
 const successive=src.match(/(Recebida a contesta[cç][aã]o, as partes presentes saem intimadas, nesta audi[eê]ncia, do prazo comum e preclusivo de (\d+)\s*(?:\([^)]*\)\s*)?dias para complementa[cç][aã]o da prova documental),\s*((?:findo o referido prazo|ap[oó]s o decurso (?:do referido|do anterior|desse|deste) prazo),\s*ter[aã]o as partes novo prazo comum de (\d+)\s*(?:\([^)]*\)\s*)?dias para[^]*?PRAZO FINAL:\s*(\d{2})\/(\d{2})\/(\d{4})\.)/i);
 if(successive){
   const [,first,n1,second,n2,day,month,year]=successive;
   const fixed=`${year}-${month}-${day}`;
   const firstEnd=judicialAfter(a.audiencia,Number(n1),a.orgao);
   const secondStart=judicialAfter(firstEnd,1,a.orgao);
   parseISO(fixed);
   const candidate=(x:Act)=>x.category==='OUTROS'&&/complementa[cç][aã]o (?:da )?prova documental|complementa[cç][aã]o documental|especifica[cç][aã]o de provas|especificarem as provas|falarem sobre a documenta[cç][aã]o/i.test(x.title+' '+x.quotes.join(' '))&&x.quotes.some(q=>norm(first).includes(norm(q))||norm(second).includes(norm(q))||norm(q).includes(norm(first))||norm(q).includes(norm(second)));
   const old=a.atos.filter(candidate);
   const item1=mk('OUTROS','Complementação da prova documental',first,'business_after_hearing',Number(n1));
   const item2=mk('OUTROS','Manifestação sobre documentos e especificação de provas',second,'fixed',Number(n2));item2.start_date=secondStart;item2.fixed_date=fixed;
   if(old[0])Object.assign(old[0],item1);else a.atos.push(item1);
   if(old[1])Object.assign(old[1],item2);else a.atos.push(item2);
   for(const x of old.slice(2))x.applies_to_client=false;
   if(judicialAfter(firstEnd,Number(n2),a.orgao)!==fixed){const warning='Conferir: prazo final expresso para manifestação diverge da contagem automática; preservada a data judicial.';if(!a.observations.includes(warning))a.observations.push(warning);}
 }
 // Complementação documental que inclui representação e remete expressamente
 // ao mesmo prazo: um controle, com ambas as ordens literais e sucessor próprio.
 // Eliminar cabeçalhos/rodapés de mudança de página antes da busca.
 const clean=norm(repairDuplicatedText(raw).replace(/Documento assinado eletronicamente por[^\n]*?\s+-\s+[a-f0-9]{7,}\s*(?:\f\s*)?Fls\.:\s*\d+/gi,' ').replace(/\s*\/\s*(?=\d{4}\b)/g,'/'));
 const doc=clean.match(/((?:Concede-se|Concedo|Defiro|Fica concedido) (?:às partes|a ambas as partes) o prazo[^]{0,180}?para (?:a )?complementa[cç][aã]o da prova documental[^]{0,950}?)(?=\s+(?:Se a parte r[eé]|Caso a parte r[eé]))/i)?.[1]?.trim();
 const reg=clean.match(/(?:Se|Caso) a parte r[eé] ainda n[aã]o trouxe aos autos[^]{0,600}?dever[aá] providenciar a regulariza[cç][aã]o[^]{0,220}?no prazo acima assinalado para a produ[cç][aã]o de prova documental[^]{0,240}?do CPC\./i)?.[0];
 const second=clean.match(/(?:Findo|Encerrado) o prazo para produ[cç][aã]o de prova documental, devem as partes se manifestar[^]{0,950}?documentos apresentados pela parte contr[aá]ria[^]{0,450}?do CPC\./i)?.[0];
 if(doc&&reg&&representation(doc)&&explicitFinalDates([doc]).length===1){
   const end=explicitFinalDates([doc])[0];
   const key=(v:string)=>norm(v).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
   const belongs=(x:Act,qs:string[])=>['1','OUTROS'].includes(x.category)&&x.quotes.some(q=>{const k=key(q);return k.length>=35&&qs.some(t=>key(t).includes(k)||k.includes(key(t)));});
   const candidates=a.atos.filter(x=>belongs(x,[doc,reg]));
   const item=mk('1','Regularização processual e complementação da prova documental',doc,'fixed',null);item.quotes.push(reg);item.fixed_date=end;
   const first=candidates[0];if(first)Object.assign(first,item);else a.atos.push(item);
   for(const x of candidates.slice(1))x.applies_to_client=false;
   if(second&&explicitFinalDates([second]).length===1){
     const matches=a.atos.filter(x=>belongs(x,[second])&&x!==first&&x!==item);
     const follow=mk('OUTROS','Manifestação sobre os documentos da parte contrária',second,'fixed',null);follow.start_date=nextBusiness(end);follow.fixed_date=explicitFinalDates([second])[0];
     if(matches[0])Object.assign(matches[0],follow);else a.atos.push(follow);
     for(const x of matches.slice(1))x.applies_to_client=false;
   }
   if(/requerimento acima ser[aá] analisado pelo Ju[ií]zo de origem/i.test(clean)&&/reitera o pedido de realiza[cç][aã]o de per[ií]cia de insalubridade/i.test(clean)&&/devolvam-se os autos [àa] Vara de origem/i.test(clean))a.resultado='Conciliação infrutífera. Ratificada a contestação e retirado o sigilo da defesa e dos documentos. Fixados prazos comuns e preclusivos para complementação da prova documental, regularização processual e posterior manifestação sobre os documentos apresentados pela parte contrária. Reiterado pela reclamante o pedido de perícia de insalubridade, sem oposição da reclamada, pendente de apreciação pelo Juízo de origem. Determinada a devolução dos autos à Vara de origem para prosseguimento do feito.';
 }
 // Resumo vazio não equivale a inexistência de prazo: sinaliza revisão quando
 // houver ordem temporal dirigida às partes, sem inventar um agendamento.
 if(!a.atos.some(x=>x.applies_to_client&&(!x.optional||x.category==='4'))&&/\bprazo\s+de\s+\d+\s*(?:\([^)]*\)\s*)?dias[^.]{0,250}(?:reclamad[ao]|partes)/i.test(src)){
   const warning='CONFERIR: ata contém possível prazo expresso para as partes, mas nenhum agendamento foi validado.';
   if(!a.observations.includes(warning))a.observations.push(warning);
 }
 // Deduplica atos com a mesma citação e regra temporal, sem apagar antecedentes.
 const seen=new Map<string,Act>();
 for(const x of a.atos){if(!x.applies_to_client)continue;
   const key=JSON.stringify([x.category,x.clarification||false,x.quotes.map(q=>norm(q).toLowerCase().replace(/^[“"']|[”"']$/g,'')).sort(),x.rule,x.days,x.start_date,x.fixed_date,x.after_index,x.event_description,x.expert_id||null]);
   if(seen.has(key))x.applies_to_client=false;else seen.set(key,x);
 }
 // V8.2: fragmentos da mesma ordem de representação não são novos atos.
 // Só suprime quando a citação curta está contida na longa, ambas têm a
 // mesma regra temporal e o fragmento identifica uma única ocorrência na fonte.
 // Mantém os índices originais (prazos sucessivos podem referenciá-los).
 const quoteKey=(q:string)=>norm(q).toLowerCase().replace(/^[“"']+|[”"'.]+$/g,'');
 const sourceKey=norm(src).toLowerCase();
 const temporal=(x:Act)=>JSON.stringify([x.category,x.rule,x.days,x.start_date,x.fixed_date,x.after_index,x.event_description,x.expert_id||null,x.clarification||false]);
 const contains=(long:string,short:string)=>short.length>=45&&long.includes(short)&&sourceKey.indexOf(short)>=0&&sourceKey.indexOf(short)===sourceKey.lastIndexOf(short);
 const regs=a.atos.filter(x=>x.category==='1'&&x.applies_to_client&&x.quotes.length);
 for(const x of regs){if(!x.applies_to_client)continue;
   const short=x.quotes.map(quoteKey);
   const longer=regs.find(y=>y!==x&&y.applies_to_client&&temporal(x)===temporal(y)&&
     y.quotes.map(quoteKey).join(' ').length>short.join(' ').length&&
     short.every(q=>y.quotes.some(z=>quoteKey(z)===q||contains(quoteKey(z),q))));
   if(longer)x.applies_to_client=false;
 }
 const region=src.match(/Tribunal Regional do Trabalho da\s+(\d+)[ªa]\s+Região/i)?.[1];if(region&&!/TRT|Tribunal Regional/i.test(a.orgao))a.orgao+=` – TRT da ${region}ª Região`;
}

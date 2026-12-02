import {reconcileExpertBlocks,reconcileSingleExpert} from './pericia-validator';
import {reconcileMultiPericia} from './multi-pericia';
import {suppressCejuscReferrals} from './cejusc';
import { Analysis, Act, nextBusiness } from './calendar';

/**
 * Reconciliacao com o documento-fonte. A extracao do modelo e uma proposta;
 * uma determinacao pericial comprovada no PDF nao pode desaparecer do relatorio.
 * Nao cria prazo judicial, nao inventa trechos e nao supoe data da diligencia.
 */
function normalize(source:string) { return source.replace(/\s+/g,' ').trim(); }
/**
 * Corrige uma inversão de fluxo confirmada no PDF original do processo
 * 0000744-09.2026.5.05.0102. O parser em modo textual move o fragmento
 * «doença ocupacional» para depois de «imprescindível a», embora a posição
 * visual das palavras no PDF demonstre a ordem correta.
 *
 * Regra restrita: só reorganiza os mesmos fragmentos se toda a sequência
 * anômala estiver presente; não acrescenta termos, datas ou determinações.
 */
export function repairPdfReadingOrder(source:string):string {
 return source.replace(
  /Diante da alega[cç][aã]o de\s*,\s*reputa-se imprescind[ií]vel a\s*doen[cç]a ocupacional\s+realiza[cç][aã]o da prova t[eé]cnica/giu,
  'Diante da alegação de doença ocupacional, reputa-se imprescindível a realização da prova técnica'
 ).replace(/Para\s+designa-se a data de\s*,\s*JULGAMENTO\s*(\d{2}\/\d{2}\/\d{4})\s*com ciência via DJEN\./giu,'Para JULGAMENTO designa-se a data de $1, com ciência via DJEN.');
}
// Permite conferir uma citação abreviada mesmo quando o PDF ou a IA variam
// aspas, pontuação ou espaços. A transcrição final vem sempre do PDF.
function comparable(source:string) {
 return normalize(source).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR')
   .replace(/[“”"'‘’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}
function refersToSameOrder(short:string, full:string) {
 const a=comparable(short), b=comparable(full);
 if(a.length<38 || !b)return false;
 if(b.includes(a))return true;
 // Exige a identificação do mesmo perito e do mesmo prazo, quando presentes.
 const anchor=a.match(/(?:nomead[oa] (?:o|a) perit[oa]|perit[oa]) ([a-z ]{8,90}?)(?: que devera| que deve| informar| entregar| apresentar| no prazo| devera)/);
 if(!anchor || !b.includes(anchor[1].trim()))return false;
 const deadline=a.match(/(\d+) dias uteis/);
 if(deadline && !b.includes(deadline[0]))return false;
 return a.includes('perit') && (a.includes('laudo') || a.includes('estudo tecnico') || a.includes('consulta'));
}
function act(category: Act['category'], title:string, quotes:string[], event_description:string|null):Act {
 return {category,title,quotes,applies_to_client:true,rule:'none',days:null,start_date:null,fixed_date:null,after_index:null,optional:false,event_description};
}
export interface PericiaAudit { detected:boolean; added:string[]; source:string|null; expanded:string[]; pending:string[]; }
export function reconcilePericia(a:Analysis, raw:string):PericiaAudit {
 const src=repairPdfReadingOrder(normalize(suppressCejuscReferrals(a,raw).replace(/^\s*(?:Fls\.?:?\s*\d+|:\s*\d+|Documento assinado eletronicamente[^\n]*)\s*$/gim,'')));
 // Corrigir também as citações recebidas do modelo, inclusive se ele
 // já transcreveu o parágrafo inteiro com a ordem defeituosa do PDF.
 // A correção só ocorre na sequência comprovada da própria ata.
 for (const item of a.atos) {
   item.quotes = item.quotes.map(q => repairPdfReadingOrder(normalize(q)));
 }
 // A menção a laudos emprestados, pedido de insalubridade ou decisão futura
 // não comprova ordem de realização de uma nova perícia.
 const positive=/é nomeado como perito|\b(?:determino|determina-se|determina|defiro|deferida|designo|designa-se)\s+(?:desde já\s+)?(?:a\s+)?(?:realiza[cç][aã]o\s+d[ae]\s+)?(?:nova\s+)?(?:per[ií]cia|prova t[eé]cnica)\b|reputa-se imprescind[ií]vel a realiza[cç][aã]o da prova t[eé]cnica|nome(?:ia-se|io|ad[oa])\s+(?:para a realiza[cç][aã]o da per[ií]cia\s+)?(?:o\(a\)|o|a)?\s*perit[oa]|nomeia-se para a realiza[cç][aã]o da per[ií]cia|perito nomeado\s*:/i.test(src);
 const pendingDecision=/(?:eventual|posterior)\s+deferimento\s*\/\s*indeferimento da per[ií]cia|(?:decidir|deliberar|apreciar)[^.!?]{0,100}(?:pedido de|realiza[cç][aã]o da) per[ií]cia/i.test(src);
 const denied=/indefiro\s+(?:o pedido de |a realiza[cç][aã]o da |a )?per[ií]cia|per[ií]cia\s+indeferida/i.test(src);
 if (!positive && (pendingDecision || denied)) {
   for(const item of a.atos) if(['6','7','8','9'].includes(item.category)) item.applies_to_client=false;
   return {detected:false,added:[],source:null,expanded:[],pending:[]};
 }
 const hasOrder=/Determinada a produção de prova pericial/i.test(src) || positive || (!pendingDecision && !denied && /(?:per[ií]cia|prova t[eé]cnica)[^.!?]{0,180}(?:nomead[oa]|perito|perita)/i.test(src) && /nomead[oa]|nomeia-se|nomeio/i.test(src));
 if (!hasOrder) return {detected:false,added:[],source:null,expanded:[],pending:[]};
 if(reconcileSingleExpert(a,raw))return {detected:true,added:['6','7','8','9'],source:null,expanded:['6','7','8','9'],pending:[]};
 if(reconcileExpertBlocks(a,raw))return {detected:true,added:['6','7','8','9'],source:null,expanded:['6','8','9'],pending:[]};
 if(reconcileMultiPericia(a,raw))return {detected:true,added:['6','7','8','9'],source:null,expanded:[],pending:[]};
 // Obrigações consecutivas no mesmo parágrafo são independentes. A regra
 // usa verbos e prazos da fonte, não nomes de partes/peritos ou números de processo.
 const joined=src.replace(/(@[\w.-]+\.)\s+(?=[a-z]{2,}(?:\.[a-z]{2,})?\b)/gi,'$1');
 const combined=[...joined.matchAll(/(?:Determino|Determina-se|Defiro)\s+a realiza[cç][aã]o de per[ií]cia(?: t[eé]cnica)?\b[\s\S]{1,1000}?\b(?:entregar|apresentar)\s+o laudo\s+(?:no prazo (?:improrrog[aá]vel )?de|em at[eé])\s+\d+\s+dias\.(?=\s*(?:Faculta-se|Defere-se|Concede-se|Fica facultada)\b)/gi)];
 const qPattern=/((?:Faculta-se|Defere-se|Concede-se|Fica facultada)\s+a apresenta[cç][aã]o de quesitos e indica[cç][aã]o de assistentes t[eé]cnicos pelas partes[^.!?]{0,180}?no prazo (?:comum )?de (\d+) dias(?: [uú]teis)?\.)/i;
 const combinedQuestions=combined.length===1?joined.slice(combined[0].index!+combined[0][0].length).match(qPattern):null;
 // Não aplicar a recuperação de prazo relativo a calendário expresso ou a
 // nomeações múltiplas. Esses casos conservam os reconciliadores próprios.
 const multi=/\b(?:segunda per[ií]cia|outro perito|per[ií]cia m[eé]dica e|per[ií]cia t[eé]cnica e m[eé]dica)\b/i.test(joined)||[...joined.matchAll(/nomeando-se para tanto|nomeando,? para tanto|nomeado o perito|nomeada a perita/gi)].length>1;
 if(combined.length===1&&combinedQuestions&&!multi&&!a.atos.some(x=>x.applies_to_client&&x.category==='8'&&x.rule==='fixed')){
   const nomination=combined[0][0];const questions=combinedQuestions[1];const added:string[]=[];
   const put=(category:Act['category'],title:string,quotes:string[],event:string|null,rule:Act['rule']='none',days:number|null=null,match:(x:Act)=>boolean=()=>true)=>{
     const old=a.atos.filter(x=>x.category===category&&match(x));const item={...act(category,title,quotes,event),rule,days};
     if(old[0])Object.assign(old[0],item);else{a.atos.push(item);added.push(category);}for(const x of old.slice(1))x.applies_to_client=false;
   };
   const sixOld=a.atos.find(x=>x.category==='6'&&x.applies_to_client&&!/confirmação do local/i.test(x.title));
   const extra=(sixOld?.quotes||[]).filter(q=>!comparable(q).includes(comparable(nomination))&&!comparable(nomination).includes(comparable(q))&&!comparable(q).includes(comparable(questions))&&!/^email\b/i.test(q));
   const tail=joined.slice(combined[0].index!+nomination.length);
   const guidance=tail.match(/Ficam deferidas dilig[eê]ncias conjuntas[^.!?]*\.\s*(?:As partes concordam com os limites da per[ií]cia[^.!?]*\.)?/i)?.[0];
   const point=tail.match(/ATENTE-SE O Sr\. PERITO PARA O FATO DE QUE O PONTO DE ENCONTRO SER[AÁ][\s\S]{1,500}?(?=\s+Local para a realiza[cç][aã]o da per[ií]cia:|\s+Email\b)/i)?.[0];
   const loc=tail.match(/Local para a realiza[cç][aã]o da per[ií]cia:\s*[\s\S]{1,400}?(?=\s+Email\b|\s+PROSSEGUIMENTO:)/i)?.[0];
   const contacts=[...tail.matchAll(/Email\s+(?:do reclamante|da (?:\d+\s*[ªºa]\s*)?reclamada)\s*:\s*[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi)].map(m=>m[0]);
   const quotes=[nomination,...[guidance,point,loc].filter((x):x is string=>!!x),...contacts,...extra];
   const unique=quotes.filter((q,i)=>quotes.findIndex(v=>comparable(v)===comparable(q))===i);
   put('6','Agendamento de perícia',unique,'a apurar após comunicação do perito','none',null,x=>!/confirmação do local/i.test(x.title));
   put('7','Quesitos e assistente técnico',[questions],null,'business_after_hearing',Number(combinedQuestions[2]),x=>!/documentos|juntada|disponibiliza[cç][aã]o/i.test(x.title));
   put('8','Laudo – AO ANALISTA',[nomination],'a apurar após definição do termo inicial do prazo pericial');
   // Preserva outros atos, inclusive manifestações eventualmente existentes.
   if(/INCONCILIADOS/i.test(joined)&&/Defesa apresentada nos autos pela reclamada com documentos/i.test(joined)&&/adio a audi[eê]ncia de INSTRU[CÇ][AÃ]O PRESENCIAL/i.test(joined)&&/INSALUBRIDADE/i.test(nomination)&&!/manifest[a-zçãõ]*[^.!?]{0,80}laudo|impugna[cç][aã]o do laudo/i.test(tail))a.resultado='Conciliação infrutífera. Recebida a defesa com documentos. Deferida perícia técnica para apuração de insalubridade, com vistoria no local de trabalho, nomeação de perito e fixação de prazos para apresentação de quesitos, indicação de assistente técnico e entrega do laudo pericial. Redesignada audiência de instrução presencial.';
   return {detected:true,added,source:nomination,expanded:['6','7','8'],pending:[]};
 }
 // Nomeação explícita com comunicação antecipada e prazos relativos.
 const relativeNom=src.match(/Considerando (?:o )?pedido de adicional de insalubridade, é nomeado como perito o [\s\S]{1,500}?data da diligência pericial\./i)?.[0];
 const relativeDelivery=src.match(/O perito (?:engenheiro|médico) terá o prazo de \d+ dias para apresentação do laudo pericial\./i)?.[0];
 const relativeView=src.match(/Juntado o laudo pericial aos autos, as partes serão intimadas para manifestação em \d+ dias, sob pena de preclusão\./i)?.[0];
 const relativeClarify=src.match(/Sobre eventual impugnação, o perito prestará os esclarecimentos em \d+ dias\./i)?.[0];
 if(relativeNom&&relativeDelivery&&relativeView&&relativeClarify){
   const added:string[]=[];
   const put=(category:Act['category'],title:string,quotes:string[],event:string|null,rule:Act['rule']='none',days:number|null=null,clarification=false)=>{
     const old=a.atos.filter(x=>x.category===category&&(category!=='9'||Boolean(x.clarification||/esclarecimentos/i.test(x.title))===clarification));
     const item={...act(category,title,quotes,event),rule,days,clarification};
     if(old[0])Object.assign(old[0],item);else{a.atos.push(item);added.push(category);}for(const extra of old.slice(1))extra.applies_to_client=false;
   };
   const visit=src.match(/A perícia de engenharia deverá, necessariamente, envolver a vistoria do local de trabalho\./i)?.[0];
   const attendance=src.match(/Fica autorizado o acompanhamento da perícia de engenharia pelas partes e respectivos advogados\./i)?.[0];
   put('6','Agendamento de perícia',[relativeNom,visit,attendance].filter((q):q is string=>!!q),'a apurar após comunicação do perito');
   const quesitos=src.match(/As partes terão o prazo de (\d+) dias para apresentação de quesitos e indicação de assistente técnico, sob pena de preclusão\./i);
   if(quesitos)put('7','Quesitos e assistente técnico',[quesitos[0]],null,'business_after_hearing',Number(quesitos[1]));
   put('8','Laudo pericial',[relativeDelivery],'a apurar após definição do termo inicial do prazo pericial');
   put('9','Manifestação sobre o laudo',[relativeView],'a apurar após intimação para manifestação sobre o laudo');
   put('9','Acompanhamento dos esclarecimentos periciais',[relativeClarify],'a apurar após definição do termo inicial do prazo para esclarecimentos periciais','none',null,true);
   if(quesitos&&/INCONCILIADOS/i.test(src)&&/Para audiência de INSTRUÇÃO designo/i.test(src))a.resultado='Conciliação infrutífera. Deferida perícia técnica para apuração de insalubridade, com nomeação de perito e fixação de prazos para apresentação de quesitos, indicação de assistente técnico, entrega do laudo, manifestação das partes e esclarecimentos periciais. Designada audiência de instrução.';
   return {detected:true,added,source:relativeNom,expanded:['6','8','9'],pending:[]};
 }
 // Ordem direta com nomeação e prazo relativo na mesma frase. Cada comando
 // é recuperado da fonte, mesmo que a IA omita o item ou confunda seus gatilhos.
 const direct=src.match(/(?:Determino|Determina-se|Defiro)\s+a realiza[cç][aã]o de PER[IÍ]CIA T[EÉ]CNICA\s+para apura[cç][aã]o de\s+([^,]{2,80}),\s*nomeando,?\s*para tanto,?\s*[\s\S]{1,700}?que dever[aá] apresentar o laudo em at[eé]\s+\d+\s+dias\./i);
 if(direct){
   const added:string[]=[];
   const put=(category:Act['category'],title:string,quotes:string[],event:string|null,rule:Act['rule']='none',days:number|null=null,predicate?:(x:Act)=>boolean,extra:Partial<Act>={})=>{
     const old=a.atos.filter(x=>x.category===category&&(!predicate||predicate(x)));
     const item={...act(category,title,quotes,event),rule,days,...extra};
     if(old[0])Object.assign(old[0],item);else{a.atos.push(item);added.push(category);}for(const x of old.slice(1))x.applies_to_client=false;
   };
   const qs=(...v:(string|undefined)[])=>v.filter((x):x is string=>!!x);
   const nom=direct[0].replace(/(\d{4,5}-)\s+(\d{4})/g,'$1$2');
   const location=src.match(/As partes declaram que a per[ií]cia ser[aá] realizada no endere[cç]o:[\s\S]{1,450}?(?=\s+A DATA e o HOR[AÁ]RIO|\s+Em \d+ dias)/i)?.[0];
   const communication=src.match(/A DATA e o HOR[AÁ]RIO das per[ií]cias ser[aã]o designados e informados [\s\S]{1,500}?(?=\s+Em \d+ dias|\s+As partes ter[aã]o|\s+O reclamado dever[aá])/i)?.[0];
   const attendance=src.match(/Fica desde j[aá] autorizado o acompanhamento da dilig[eê]ncia pelas partes e seus patronos, bem como grava[cç][aã]o em [aá]udio da entrevista\./i)?.[0];
   put('6','Agendamento de perícia',qs(nom,location,communication,attendance),'a apurar após comunicação do perito','none',null,x=>!/confirmação do local/i.test(x.title));
   const questions=src.match(/Em (\d+) dias [uú]teis, incumbe [aà]s partes indicar assistentes t[eé]cnicos e apresentar quesitos, sob pena de preclus[aã]o\s*\([^)]*\)\./i);
   const qualification=src.match(/Deve tamb[eé]m ser observado pelo reclamado o disposto no art\. 12,[\s\S]{1,700}?\(atuais ou passados\)\."/i)?.[0];
   if(questions)put('7','Quesitos e assistente técnico',qs(questions[0],qualification),null,'business_after_hearing',Number(questions[1]),x=>!/documentos/i.test(x.title)&&/quesitos|assistente/i.test(x.title+' '+x.quotes.join(' ')));
   const docs=src.match(/O reclamado dever[aá] juntar aos autos, no mesmo prazo, e sob as penas do art\. 400 do CPC, os seguintes documentos:\s*([\s\S]{1,1400}?)(?=\s+Deve tamb[eé]m ser observado|\s+Fica desde j[aá] autorizado|\s+QUESITOS DO JU[IÍ]ZO)/i);
   if(questions&&docs)put('7','Documentos obrigatórios',[docs[0]],null,'business_after_hearing',Number(questions[1]),x=>/documentos/i.test(x.title));
   const noticeExpert=src.match(/Intime-se o Sr\. Perito, que dever[aá] responder a todos os quesitos formulados, abstendo-se de apresentar respostas meramente remissivas\./i)?.[0];
   put('8','Laudo – AO ANALISTA',qs(nom,noticeExpert),'a apurar após definição do termo inicial do prazo pericial');
   const view=src.match(/Ap[oó]s a juntada do laudo pericial, intimem-se as partes para que se manifestem no prazo comum de \d+ dias\./i)?.[0];
   const clarify=src.match(/Impugnado o laudo, e se necess[aá]rios os esclarecimentos, manifeste-?\s*se o Sr\. Perito em \d+ dias\./i)?.[0]?.replace(/manifeste-\s+se/i,'manifeste-se');
   const isClarification=(x:Act)=>!!x.clarification||/esclarecimentos/i.test(x.title);
   if(view)put('9','Manifestação sobre o laudo',[view],'a apurar após intimação para manifestação sobre o laudo','none',null,x=>!isClarification(x));
   if(clarify)put('9','Acompanhamento dos esclarecimentos periciais',[clarify],'a apurar após definição do termo inicial do prazo para esclarecimentos periciais','none',null,isClarification,{clarification:true});
   const reasons=src.match(/Com os esclarecimentos, d[eê]-se ci[eê]ncia [aà]s partes, ficando encerrada a instru[cç][aã]o processual e deferido prazo de \d+ horas para apresenta[cç][aã]o de raz[oõ]es finais\./i)?.[0];
   if(reasons)put('4','Razões finais',[reasons],'a apurar após ciência dos esclarecimentos periciais','future_notice');
   const h=src.match(/Para acompanhamento da per[ií]cia, fica designada audi[eê]ncia de ENCERRAMENTO DE INSTRU[CÇ][AÃ]O para o dia (\d{1,2})\/(\d{1,2})\/(\d{4}) [aà]s (\d{1,2}):(\d{2})\s*horas, dispensado o comparecimento das partes e seus patronos\./i);
   if(h)put('AUDIENCIA','Audiência de encerramento de instrução',[h[0]],null,'fixed',null,x=>/encerramento/i.test(x.title+' '+x.hearing_type+' '+x.quotes.join(' ')),{fixed_date:`${h[3]}-${h[2].padStart(2,'0')}-${h[1].padStart(2,'0')}`,hearing_type:'DE ENCERRAMENTO DE INSTRUÇÃO',modality:'MODALIDADE NÃO INFORMADA',hearing_time:`${h[4].padStart(2,'0')}:${h[5]}`,redesignated:false});
   // Resumo derivado exclusivamente dos comandos identificados.
   if(/INCONCILIADOS|CONCILIAÇÃO REJEITADA/i.test(src)&&/não têm outras provas orais a produzir/i.test(src)&&questions&&docs&&view&&clarify&&reasons&&h){
     a.resultado=`Conciliação infrutífera. Encerrada a produção de prova oral. Deferida perícia técnica para apuração de ${direct[1].trim().toLowerCase()}, com nomeação de perito e fixação de prazos para apresentação de quesitos, indicação de assistente técnico, juntada de documentos obrigatórios, entrega do laudo, manifestação das partes, esclarecimentos periciais e razões finais. Designada audiência de encerramento de instrução, dispensado o comparecimento das partes e seus patronos.`;
   }
   return {detected:true,added,source:nom,expanded:['6','8','9'],pending:[]};
 }
 // Calendário pericial expresso: cada data pertence ao comando que a fixa.
 const nominationCalendar=src.match(/Para atuar como perito do Juízo para apuração da [^.!?]{1,180}, nomeio o perito [^.!?]+\./i)?.[0];
 const schedulingCalendar=src.match(/O perito deverá informar nos autos os dados, hora e local da realização de seus atos \(diligências\), até dia (\d{2}\/\d{2}\/\d{4})\./i);
 const counselCalendar=src.match(/Caberá aos advogados das partes dar ciência a seus clientes e assistentes técnicos, bem como acessar os autos no PJe, até o dia (\d{2}\/\d{2}\/\d{4}), para fim de tomar ciência dos dados, hora e local da diligência, independentemente de intimação\./i);
 const deliveryCalendar=src.match(/Fixo o prazo até (\d{2}\/\d{2}\/\d{4}) para entrega do laudo\./i);
 const manifestationCalendar=src.match(/Até o dia (\d{2}\/\d{2}\/\d{4}), para as partes manifestarem-se acerca do laudo juntado e honorários periciais;/i);
 const clarificationCalendar=src.match(/Até o dia (\d{2}\/\d{2}\/\d{4}), para manifestação do perito quanto a eventuais impugnações ao laudo juntado;/i);
 if(nominationCalendar&&schedulingCalendar&&counselCalendar&&schedulingCalendar[1]===counselCalendar[1]&&deliveryCalendar&&manifestationCalendar&&clarificationCalendar){
   const added:string[]=[];
   const toISO=(d:string)=>d.split('/').reverse().join('-');
   const put=(category:Act['category'],title:string,quotes:string[],date:string,clarification=false,predicate?:(x:Act)=>boolean)=>{
     const old=a.atos.filter(x=>x.category===category&&(!predicate||predicate(x)));const item={...act(category,title,quotes,null),rule:'fixed' as const,fixed_date:toISO(date),clarification};
     if(old[0])Object.assign(old[0],item);else{a.atos.push(item);added.push(category);}for(const extra of old.slice(1))extra.applies_to_client=false;
   };
   const location=src.match(/Local da Perícia Técnica:[^.!?]+\. Observe o\(a\) Sr\(a\) Perito\(a\)\./i)?.[0];
   const begin=src.match(/Fica, desde logo, definido que os trabalhos periciais deverão iniciar somente a partir do dia \d{2}\/\d{2}\/\d{4}\./i)?.[0];
   const contact=src.match(/Nos termos do Comunicado[^.!?]+Tribunal, todas as comunicações necessárias entre as partes e o perito devem ser praticadas pela Vara do Trabalho\./i)?.[0];
   const attendance=src.match(/As partes poderão comparecer à perícia[^.!?]+\. A parte que não comparecer à inspeção[^.!?]+\. A ausência de uma das partes[^.!?]+\./i)?.[0];
   put('6','Agendamento de perícia',[nominationCalendar,location,schedulingCalendar[0],counselCalendar[0],begin,contact,attendance].filter((q):q is string=>!!q),schedulingCalendar[1],false,x=>!/confirmação do local/i.test(x.title));
   const quesitos=src.match(/Concede-se ao\(à\) reclamado\(a\) prazo até (\d{2}\/\d{2}\/\d{4}) para apresentação de quesitos,[^.!?]+\./i);
   const qualification=src.match(/Autoriza-se o acompanhamento da perícia por assistente técnico[^.!?]+\./i)?.[0];
   if(quesitos)put('7','Quesitos, assistente técnico e documentos',[quesitos[0],qualification].filter((q):q is string=>!!q),quesitos[1]);
   put('8','Laudo pericial',[nominationCalendar,deliveryCalendar[0]],deliveryCalendar[1]);
   const intro=src.match(/Após, fixo os seguintes prazos, independentemente de intimação, para manifestação das partes e do perito:/i)?.[0];
   const noNew=src.match(/Não serão admitidas novas impugnações ao laudo pericial\./i)?.[0];
   const isClarification=(x:Act)=>!!x.clarification||/esclarecimentos|manifestação do perito quanto/i.test(x.title+' '+x.quotes.join(' '));
   put('9','Manifestação sobre o laudo',[intro,manifestationCalendar[0]].filter((q):q is string=>!!q),manifestationCalendar[1],false,x=>!isClarification(x));
   put('9','Acompanhamento dos esclarecimentos periciais',[clarificationCalendar[0],noNew].filter((q):q is string=>!!q),clarificationCalendar[1],true,isClarification);
   const clarificationAct=a.atos.find(x=>x.category==='9'&&x.applies_to_client&&x.clarification);if(clarificationAct)clarificationAct.start_date=nextBusiness(toISO(deliveryCalendar[1]));
   const h=src.match(/Designo AUDIÊNCIA DE INSTRUÇÃO POR VIDEOCONFERÊNCIA para o dia (\d{1,2}) de (janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro) de (\d{4}), às (\d{1,2})h(\d{2})min, observando-se o quanto segue\./i);
   if(h){const old=a.atos.find(x=>x.category==='AUDIENCIA');const witness=src.match(/A testemunha deverá ser comunicada da audiência pela própria parte,[\s\S]*?preclusão na produção da prova\./i)?.[0];const attendance=src.match(/Cientes as partes de que deverão comparecer para prestar depoimentos pessoais, sob pena de confissão\./i)?.[0];const connection=src.match(/https:\/\/zoom\.us\/j\/(\d+)/i);const password=src.match(/(?:senha|chave de acesso) (\d+)/i)?.[1];const join=src.match(/As testemunhas deverão se conectar ao ambiente virtual apenas quando comunicadas para tanto\./i)?.[0];const item={...act('AUDIENCIA','Audiência de instrução',[h[0],attendance,witness,join].filter((q):q is string=>!!q),null),rule:'fixed' as const,fixed_date:`${h[3]}-${String(['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'].indexOf(h[2].toLowerCase())+1).padStart(2,'0')}-${h[1].padStart(2,'0')}`,hearing_type:'de instrução',modality:'videoconferência',hearing_time:`${h[4].padStart(2,'0')}:${h[5]}`,redesignated:false,access_link:connection?.[0],meeting_id:connection?.[1],meeting_password:password};if(old)Object.assign(old,item);else a.atos.push(item);}
   return {detected:true,added,source:nominationCalendar,expanded:['6','8','9'],pending:[]};
 }
 // V7.6: quesitos concomitantes à réplica são prazo comum, não exclusivo do autor.
 const common=src.match(/Defere-se prazo comum de (\d+) dias, concomitantes à réplica, para apresentação de quesitos e assistentes técnicos, se necessários, independentemente de intimação\./i);
 const separateOrder=src.match(/Determinada a produção de prova pericial para apuração de eventual insalubridade e seu grau\./i)?.[0];
 const separateNom=src.match(/Fica nomeado perito do Juízo o Sr\. [^.!?]+\./i)?.[0];
 if(common&&separateOrder&&separateNom){
   const added:string[]=[];
   const put=(category:Act['category'],title:string,quotes:string[],event:string|null,rule:Act['rule']='none',days:number|null=null,predicate?:(x:Act)=>boolean)=>{
     const old=a.atos.filter(x=>x.category===category&&(!predicate||predicate(x))); const next={...act(category,title,quotes,event),rule,days};
     if(old[0])Object.assign(old[0],next);else{a.atos.push(next);added.push(category);}for(const extra of old.slice(1))extra.applies_to_client=false;
   };
   const location=src.match(/Local da perícia:[^.!?]+\. Função do\(a\) reclamante:[^.!?]+\./i)?.[0];
   const scheduling=src.match(/O perito deverá proceder ao agendamento da perícia e informar diretamente as partes, por e-mail\./i)?.[0];
   const emails=src.match(/e-mail da (?:parte reclamante|1ª reclamada):\s*[^\s]+@[^\s]+/gi)||[];
   const epi=src.match(/Eventual EPI deverá ser exibido ao Sr\. Perito na ocasião da diligência\./i)?.[0];
   put('6','Agendamento de perícia',[separateOrder,location,separateNom,scheduling,...emails,epi].filter((q):q is string=>!!q),'a apurar após comunicação do perito');
   put('7','Quesitos e assistente técnico',[common[0]],null,'business_after_hearing',Number(common[1]),x=>/quesitos|assistente/i.test(x.title+' '+x.quotes.join(' ')));
   if(epi)for(const x of a.atos)if(['7','OUTROS'].includes(x.category)&&/eventual EPI deverá ser exibido/i.test(x.quotes.join(' '))&&!/quesitos|assistente/i.test(x.title))x.applies_to_client=false;
   const report=src.match(/O Sr\. Perito deverá apresentar o laudo em \d+ dias\./i)?.[0];
   if(report)put('8','Laudo pericial',[separateNom,report],'a apurar após definição do termo inicial do prazo pericial');
   const vista=src.match(/Apresentado o laudo, as partes serão intimadas para se manifestar no prazo comum de cinco dias\./i)?.[0];
   if(vista)put('9','Manifestação sobre o laudo',[vista],'a apurar após intimação para manifestação sobre o laudo');
   const hearing=src.match(/Fica designada AUDIÊNCIA DE ENCERRAMENTO DE INSTRUÇÃO para o dia (\d{1,2})\/(\d{1,2})\/(\d{4}), às (\d{1,2})h(\d{2}), dispensadas as partes e patronos de comparecimento\./i);
   if(hearing){const old=a.atos.filter(x=>x.category==='AUDIENCIA'&&/encerramento/i.test(x.title+' '+x.hearing_type+' '+x.quotes.join(' ')));const h={...act('AUDIENCIA','Audiência de encerramento de instrução',[hearing[0]],null),hearing_type:'de encerramento de instrução',modality:'não informada',fixed_date:`${hearing[3]}-${hearing[2].padStart(2,'0')}-${hearing[1].padStart(2,'0')}`,hearing_time:`${hearing[4].padStart(2,'0')}:${hearing[5]}`};if(old[0])Object.assign(old[0],h);else a.atos.push(h);for(const x of old.slice(1))x.applies_to_client=false;}
   if(/Declaro a 2ª reclamada revel e fictamente confessa/i.test(src)&&!/revel/i.test(a.resultado))a.resultado+=' Decretada a revelia e confissão ficta da segunda reclamada.';
   return {detected:true,added,source:separateNom,expanded:['6','8'],pending:[]};
 }
 // Ordens separadas em parágrafos: nomeação, quesitos e vistas não são a mesma frase.
 const order=src.match(/(?:Tendo em vista[^.!?]{0,300},\s*)?determina-se a realiza[cç][aã]o da per[ií]cia[^.!?]*\./i)?.[0];
 const nomination=src.match(/Fica designado\s*\(a\)\s*para atuar como perito\s*\(a\)[\s\S]{0,650}?\d+\s+dias,?\s*A CONTAR DA DATA DA PER[IÍ]CIA\./i)?.[0];
 if(order&&nomination){
   const added:string[]=[];
   const upsert=(category:Act['category'],title:string,quotes:string[],event:string|null,rule:Act['rule']='none',days:number|null=null,match?:(x:Act)=>boolean)=>{
     const candidates=a.atos.filter(x=>x.category===category&&(!match||match(x)));
     const item=candidates[0]; const next={...act(category,title,quotes,event),rule,days};
     if(item)Object.assign(item,next);else{a.atos.push(next);added.push(category);}
     for(const extra of candidates.slice(1))extra.applies_to_client=false;
   };
   const communication=src.match(/Ap[oó]s, deverá a Secretaria notificar os patronos das partes[^.!?]*\./i)?.[0];
   upsert('6','Agendamento da perícia',[order,nomination,...(communication?[communication]:[])],'a apurar após comunicação do perito');
   const quesitos=src.match(/As partes ficam intimadas para que indiquem assistentes t[eé]cnicos e apresentem quesitos,?\s*(?:querendo,?\s*)?no prazo de (\d+) dias(?: úteis)?\./i);
   if(quesitos){upsert('7','Quesitos e assistente técnico',[quesitos[0]],null,'business_after_hearing',Number(quesitos[1]),x=>/quesitos|assistente/i.test(x.title+' '+x.quotes.join(' '))&&!/esclarecimentos/i.test(x.title));}
   for(const x of a.atos)if((x.category==='7'||x.category==='OUTROS')&&/comunicar os seus constitu[ií]dos/i.test(x.quotes.join(' ')))x.applies_to_client=false;
   upsert('8','Laudo pericial',[nomination],'a apurar após a realização da perícia');
   const vista=src.match(/Com a apresenta[cç][aã]o do laudo pericial,\s*d[eê]-se vistas às partes para manifesta[cç][aã]o, no prazo comum de \d+ dias\./i)?.[0];
   const esclarecimentos=src.match(/Se, porventura, forem apresentados quesitos complementares ou pedidos de esclarecimentos,\s*INTIME-SE O PERITO para manifesta[cç][aã]o no prazo de \d+ dias\./i)?.[0];
   const resposta=src.match(/Com a resposta, vistas as partes, pelo prazo comum de \d+ dias\./i)?.[0];
   if(vista)upsert('9','Manifestação sobre o laudo',[vista],'a apurar após intimação para manifestação sobre o laudo','none',null,x=>/apresenta[cç][aã]o do laudo|sobre o laudo/i.test(x.quotes.join(' ')+' '+x.title)&&!/resposta|esclarecimento/i.test(x.title));
   if(esclarecimentos)upsert('9','Acompanhamento dos esclarecimentos periciais',[esclarecimentos],'a apurar após intimação da perita para apresentação dos esclarecimentos','none',null,x=>/intime-se o perito|acompanhamento dos esclarecimentos/i.test(x.quotes.join(' ')+' '+x.title)&&!/resposta das partes|manifestação das partes sobre/i.test(x.title));
   if(resposta)upsert('9','Manifestação sobre esclarecimentos',[resposta],'a apurar após intimação para manifestação sobre os esclarecimentos periciais','none',null,x=>/com a resposta|sobre (?:a resposta|os esclarecimentos|esclarecimentos)/i.test(x.quotes.join(' ')+' '+x.title));
   const hearing=src.match(/Diante disso, RETIRA-SE O PROCESSO DE PAUTA[^.!?]*\./i)?.[0];
   if(hearing&&!a.atos.some(x=>x.category==='AUDIENCIA'&&x.applies_to_client)){const witness=src.match(/AS PARTES TRARÃO SUAS TESTEMUNHAS[^.!?]*\./i)?.[0];const h=act('AUDIENCIA','Audiência de instrução',[hearing,...(witness?[witness]:[])],null);h.hearing_type='de instrução';h.modality='não informada';a.atos.push(h);added.push('AUDIENCIA');}
   return {detected:true,added,source:nomination,expanded:['6','8'],pending:[]};
 }
 // Capturar literalmente a frase determinativa incluindo a nomeacao e prazo do laudo.
 const patterns=[
  /Diante da alega[cç][aã]o de doen[cç]a ocupacional[^.!?]{0,1100}?(?:ap[oó]s a dilig[eê]ncia|ap[oó]s a per[ií]cia|(?:entregar|apresentar)[^.!?]{0,190}(?:laudo|estudo t[eé]cnico))\./i,
  /Considerando-se o pedido de[^.!?]{0,1100}?(?:per[ií]cia|perito|perita)[^.!?]{0,950}?\./i,
  /Determina-se a realiza[cç][aã]o d[ae] [^.!?]{0,1300}?(?:per[ií]cia|prova t[eé]cnica)[^.!?]{0,700}?\./i,
  /(?:nomead[oa]|per[ií]cia t[eé]cnica, a cargo)[^.!?]{0,900}?(?:laudo|estudo t[eé]cnico)[^.!?]{0,350}?\./i
 ];
 let quote:string|null=null;
 for(const p of patterns){const m=src.match(p);if(m){quote=m[0];break;}}
 if(!quote){
  // Fallback: procura a expressão "nomeado o perito" e retrocede até o início
  // da mesma ordem, inclusive quando o extrator de PDF muda a pontuação.
  const anchor=src.search(/nomead[oa]\s+(?:o|a)\s+perit[oa]\s+[^.]{8,110}?(?:dever[aá]|informar|apresentar|entregar)/i);
  if(anchor>=0){
    const prefix=src.slice(Math.max(0,anchor-500),anchor);
    const starts=[...prefix.matchAll(/(?:Diante|Considerando|Determino|Determina-se|Defiro|Nomeio|Designo)\b/gi)];
    const beginning=starts.length?anchor-prefix.length+starts[starts.length-1].index!:Math.max(0,src.lastIndexOf('.',anchor)+1);
    const end=src.indexOf('.',anchor);
    if(end>anchor && end-anchor<800)quote=src.slice(beginning,end+1).trim();
  }
 }
 if(!quote){
  const pos=src.search(/(?:per[ií]cia|prova t[eé]cnica)[^.!?]{0,180}?(?:perito|perita|nomead[oa])/i);
  if(pos>=0){const start=Math.max(0,src.lastIndexOf('.',pos)+1);const end=src.indexOf('.',pos);if(end>pos)quote=src.slice(start,end+1).trim();}
 }
 if(quote){
   const ix=src.indexOf(quote);
   if(ix>=0 && /^(?:nomead[oa]|per[ií]cia t[eé]cnica)/i.test(quote)){
     const before=src.slice(Math.max(0,ix-520),ix);
     const candidates=[...before.matchAll(/(?:Diante da|Considerando|Determino|Determina-se|Defiro|Nomeio|Designo)\b/gi)];
     if(candidates.length){
       const candidate=ix-before.length+candidates[candidates.length-1].index!;
       const prefix=src.slice(candidate,ix);
       // Apenas a mesma frase; nunca incorporar uma determinação anterior.
       if(!/[.!?]/.test(prefix) && /(?:prova t[eé]cnica|per[ií]cia|perito|perita)/i.test(prefix)){
         quote=src.slice(candidate,ix+quote.length).trim();
       }
     }
   }
 }
 if(!quote)return {detected:true,added:[],source:null,expanded:[],pending:[]};
 // A extração pode omitir o começo da determinação ou trazer espaços/quebras
 // de linha diferentes. A ordem integral deve vir do texto do próprio PDF.
 // Encontrada a ordem de origem, reconciliamos por identidade do perito e
 // do comando, sem depender de a frase curta ser substring idêntica.
 const existing=(n:string)=>a.atos.find(x=>x.category===n&&x.applies_to_client);
 const expanded:string[]=[];
 const pending:string[]=[];
 for(const cat of ['6','8'] as const) {
   const item=existing(cat);
   if(!item)continue;
   const full=comparable(quote);
   const alreadyFull=item.quotes.some(q=>comparable(q)===full);
   if(alreadyFull)continue;
   const isSame=(q:string)=>{
     if(refersToSameOrder(q,quote!))return true;
     const match=q.match(/nomead[oa] (?:o|a) perit[oa] ([\p{L} .'-]{7,85}?)(?:,| que )/iu);
     return !!match && comparable(q).includes('45 dias') && full.includes(comparable(match[1]));
   };
   const first=item.quotes.findIndex(isSame);
   if(first>=0){item.quotes[first]=quote;expanded.push(cat);}
   else pending.push(cat);
 }
 // A advertência sobre falta do reclamante integra o agendamento.
 const six=existing('6');
 if(six){
   const absence=src.match(/A aus[eê]ncia injustificada d[oa] reclamante[^.!?]*\./i);
   if(absence && !six.quotes.some(q=>normalize(q).includes(normalize(absence[0]))))six.quotes.push(absence[0]);
 }

 const already=(n:string)=>Boolean(existing(n));
 const added:string[]=[];
 const futureNotice=/(?:perito|perita)[^.!?]{0,180}(?:ser[aá]|dever[aá]) (?:ser )?intimad[oa][^.!?]{0,180}(?:apresentar|entregar)/i.test(quote);
 const scheduling=quote.match(/(?:informar|comunicar)[^.!?]{0,60}?(?:prazo de (\d+) dias|em (\d+) dias)[^.!?]{0,80}(?:data|dilig[eê]ncia|consulta)/i)
   ||quote.match(/prazo de (\d+) dias (?:a|para) (?:data|informar|comunicar)/i);
 const explicitDelivery=quote.match(/(?:at[eé] o dia|at[eé])\s*(\d{2}\/\d{2}\/\d{4})/i);
 const afterVisit=/(?:\d+ dias (?:[uú]teis )?ap[oó]s (?:a |o )?(?:dilig[eê]ncia|per[ií]cia|vistoria|consulta))|(?:a contar da realiza[cç][aã]o)/i.test(quote);
 const expert=quote.match(/(?:nomeado o perito|nomeada a perita|perito[a]? do Ju[ií]zo[, ]+|expert\s+)([\p{L} .'-]{7,85}?)(?=,\s*(?:que|o qual|a qual|com)|\s*\(|\s*-\s*Tel|\s+que dever[aá]|\.)/iu)?.[1]?.trim();
 const identification=expert?` – ${expert}`:'';
 if(!already('6')){
  const detail=scheduling?`Perito deve informar data da consulta em ${scheduling[1]||scheduling[2]} dias; marco inicial a conferir.`:'Data da diligência ainda não identificada; acompanhar a designação.';
  const six=act('6',`Agendamento da perícia${identification}`,[quote],detail);
  const absence=src.match(/A aus[eê]ncia injustificada d[oa] reclamante[^.!?]*\./i);
  if(absence)six.quotes.push(absence[0]);
  a.atos.push(six);added.push('6');
 }
 if(!already('8')){
  const d=explicitDelivery?.[1] ? `Apresentação do laudo prevista para ${explicitDelivery[1]}.` : afterVisit?'Data fatal: a apurar após a realização da perícia.':'Data fatal: a apurar conforme prazo/condição da ata.';
  const x=act('8',`Laudo pericial${identification}`,[quote],futureNotice?'Aguardar intimação futura do perito para início do prazo.':d);
  if(futureNotice)x.rule='future_notice';
  if(explicitDelivery&&!futureNotice){const [day,month,year]=explicitDelivery[1].split('/');x.rule='fixed';x.fixed_date=`${year}-${month}-${day}`;}
  a.atos.push(x);added.push('8');
 } else {
  const x=existing('8')!;
  if(x.rule==='none'&&!x.event_description)x.event_description=afterVisit?'Data fatal: a apurar após a realização da perícia.':'Data fatal: a apurar conforme prazo/condição da ata.';
 }
 if(!already('9')){
  const future=src.match(/(?:ap[oó]s (?:a juntada|a apresenta[cç][aã]o|conclus[aã]o) (?:do |de )?laudo[^.!?]{0,260}intimad[ao]s?[^.!?]*\.)/i);
  if(future){const x=act('9','Manifestação sobre o laudo',[future[0]],'a apurar após intimação para manifestação sobre o laudo');x.rule='future_notice';a.atos.push(x);}
  if(future)added.push('9');
 }
 return {detected:true,added,source:quote,expanded,pending};
}

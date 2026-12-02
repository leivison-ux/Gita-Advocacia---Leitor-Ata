import {Analysis,Act} from './calendar';
// Auditoria de ordens em blocos por nomeação. Nunca usa nomes de casos como chaves.
export function normalizeExpertSource(raw:string){return raw.replace(/^\s*(?:Fls\.:?\s*\d+|Documento assinado eletronicamente[^\n]*)\s*$/gim,'').replace(/e-\s+mail/gi,'e-mail').replace(/(@[\w.-]+\.)\s+(?=(?:com|br|net|org|edu|gov)\b)/g,'$1').replace(/(\d{4}-)\s+(?=\d{4}\b)/g,'$1').replace(/\s+/g,' ').trim();}
export function reconcileExpertBlocks(a:Analysis,raw:string):boolean {
 const s=normalizeExpertSource(raw);
 const starts=[...s.matchAll(/(?:Determina-se|Determino|Defiro)\s+a realiza[cç][aã]o de per[ií]cia\b[^,.;]{0,180},\s*nomeando-se para (?:o encargo|tanto)\s+o\(a\) perito\(a\)\s+/gi)];
 if(starts.length<2)return false;
 const experts=starts.map((m,i)=>{const block=s.slice(m.index!,starts[i+1]?.index??s.length).split(/Fica designada audi[eê]ncia|Designo audi[eê]ncia/i)[0];const label=/per[ií]cia m[eé]dica/i.test(m[0])?'médica':/insalubridade/i.test(m[0])?'técnica':'de '+(m[0].match(/per[ií]cia\s+([^,]+)/i)?.[1]||'objeto não identificado');const name=block.slice(m[0].length).match(/^([^,;]+?)(?=,|;|\s+e-mail:)/)?.[1]?.trim();return {block,label,name,id:`expert-${i+1}`};});
 const pick=(b:string,r:RegExp)=>b.match(r)?.[0]||'';
 const items:Act[]=[];const add=(category:Act['category'],title:string,quotes:string[],event_description:string|null,expert_id:string,days:number|null=null,clarification=false)=>items.push({category,title,quotes:quotes.filter(Boolean),event_description,expert_id,days,clarification,rule:days?'business_after_hearing':'none',applies_to_client:true,optional:false,start_date:null,fixed_date:null,after_index:null});
 const qs:{quote:string;days:number;id:string;label:string}[]=[];
 for(const e of experts){const b=e.block;if(/(?:reclamad[oa]|partes)\s+dever(?:á|ão)\s+(?:juntar|apresentar|entregar|exibir)|documentos obrigat[oó]rios|confirma[cç][aã]o do local/i.test(b))return false;const q=b.match(/Quesitos e assistentes t[eé]cnicos no prazo comum de (\d+) dias[^.]*\./i);const schedule=pick(b,/(?:A Sra\.|O Sr\.) Perit[oa] dever[aá] agendar[^.]+\./i);const delivery=pick(b,/(?:A Sra\.|O Sr\.) Perit[oa] deve apresentar o laudo[^.]+\./i);const manifest=pick(b,/1\s*-\s*Intimem-se as partes[^]*?respondendo aos quesitos de maneira espec[ií]fica\./i);const clarify=pick(manifest,/bem como intime-se[^]*$/i);const science=pick(b,/2\s*-\s*Em seguida aos esclarecimentos[^.]+\./i);const nomination=pick(b,/^(?:Determina-se|Determino|Defiro)[^]*?(?=\s+Intime-se o\(a\) Sr\(a\)\. Perito\(a\)\.)/i);
 if(!e.name||!q||!schedule||!delivery||!manifest||!clarify||!science||!nomination||!/a contar da realiza[cç][aã]o do exame pericial/i.test(delivery))return false;
 const contacts=[...b.matchAll(/(?:Reclamante|\dª Reclamada):\s*[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi)].map(m=>m[0]);
 const fem=/A Sra\./i.test(schedule);const person=fem?'da perita':'do perito';
 add('6',`Agendamento de perícia ${e.label}`,[nomination,'Intime-se o(a) Sr(a). Perito(a).',pick(b,/Fica autorizado o acompanhamento das partes e advogados\./i),pick(b,/O Sr\. perito deverá contatar diretamente[^]*?para informar data e horário da perícia\./i),pick(b,/O e-mail enviado pelo Sr\. Perito[^]*?artigo 274 do CPC\./i),pick(b,/Local da perícia indicado[^]*?(?=e-mail das partes para contato)/i).trim(),...contacts,schedule],`a apurar após intimação ${person}`,e.id);
 qs.push({quote:q[0],days:Number(q[1]),id:e.id,label:e.label});
 add('8',`Laudo ${e.label==='médica'?'médico':'técnico'} – ${e.name}`,[delivery],`a apurar após realização da perícia ${e.label}`,e.id);
 add('9',`Manifestação sobre o laudo ${e.label==='médica'?'médico':'técnico'}`,[manifest,pick(b,/Destaca-se que não serão permitidos quesitos suplementares[^]*?\(art\. 469 do CPC\)\./i),pick(b,/Eventuais quesitos de esclarecimentos[^]*?arts\. 80 e 81 do CPC\./i)],`a apurar após intimação para manifestação sobre o laudo ${e.label==='médica'?'médico':'técnico'}`,e.id);
 add('9',`Esclarecimentos periciais – perícia ${e.label}`,[clarify],`a apurar após intimação ${person} para esclarecimentos`,e.id,null,true);
 add('9',`Ciência dos esclarecimentos – perícia ${e.label}`,[science],`a apurar após intimação para ciência dos esclarecimentos ${e.label==='médica'?'médicos':'técnicos'}`,e.id);
 }
 // Só compartilha quesitos quando tanto a ordem literal quanto o prazo são iguais.
 const groups=new Map<string,typeof qs>();for(const q of qs){const key=JSON.stringify([q.quote,q.days]);groups.set(key,[...(groups.get(key)||[]),q]);}
 for(const group of groups.values())add('7',`Quesitos e assistentes técnicos – perícias ${group.map(q=>q.label).join(' e ')}`,[group[0].quote],null,group.map(q=>q.id).join('+'),group[0].days);
 // Reconstrução atômica: nenhuma substituição se algum bloco não puder ser confirmado.
 for(const x of a.atos)if(['6','7','8','9'].includes(x.category))x.applies_to_client=false;
 a.atos.push(...items);
 const confession=pick(s,/As partes deverão comparecer para depoimento pessoal, sob pena de confissão\./i);
 for(const x of a.atos)if(x.category==='AUDIENCIA'&&x.applies_to_client&&confession&&!x.quotes.some(q=>q.includes(confession)))x.quotes.push(confession);
 if(experts.length===2&&experts.some(e=>e.label==='médica')&&experts.some(e=>e.label==='técnica')&&/INCONCILIADOS/i.test(s))a.resultado='Conciliação infrutífera. Deferidas perícias técnica para apuração de insalubridade e médica, com nomeação de dois peritos e fixação de prazos para agendamento das diligências, apresentação de quesitos, indicação de assistentes técnicos, entrega dos laudos, manifestação das partes, esclarecimentos periciais e posterior ciência das partes.'+(/Fica designada audiência PRESENCIAL de INSTRUÇÃO/i.test(s)?' Designada audiência de instrução presencial.':'');
 return true;
}
// Ordem médica com nomeação e prazo de laudo na mesma frase, seguida de
// manifestação, esclarecimentos condicionais e ciência. Só reconstrói se
// todos os comandos forem comprovados; não substitui calendários ou outras perícias.
export function singleExpertOrders(raw:string){
 const s=normalizeExpertSource(raw); const pick=(r:RegExp)=>s.match(r)?.[0]||'';
 const order=pick(/(?:Tendo em vista[^.]{0,250},\s*)?(?:determina-se|determino|defiro) a realização da perícia médica\./i);
 const noms=[...s.matchAll(/Fica nomead[oa] (?:o Sr\. Perito|a Sra\. Perita),\s*([^,.;]+),\s*devendo apresentar seu laudo dentro de (\d+) dias\.\s*Intime-se o\(a\) Sr\(a\)\. Perito\(a\)\./gi)];
 if(!order||noms.length!==1||[...s.matchAll(/(?:determina-se|determino|defiro)\s+a realização d[ae] perícia\b/gi)].length!==1)return null;
 const nomination=noms[0][0];
 const q=s.match(/Quesitos e assistentes técnicos pelas partes no prazo de (\d+)\s*(?:\([^)]*\)\s*)?dias\./i);
 const contact=pick(/As partes apresentam e-mail para que o sr\. perito informe a data da diligência, e telefone para eventual contato\./i);
 const contacts=[...s.matchAll(/(?:reclamante|reclamada):\s*[\w.+-]+@[\w.-]+\.[a-z]{2,}(?:\s*\/\s*tel\.\s*[\d -]+\d)?/gi)].map(m=>m[0]);
 const attendance=pick(/Fica autorizado o acompanhamento da diligência[^]*?diretamente com o Sr\. Perito\./i);
 const communication=pick(/As partes serão intimadas diretamente pelo sr\. perito da data da perícia\. O sr\. perito deverá informar também a data da diligência no sistema PJe por petição\./i);
 const manifest=pick(/Apresentado o laudo, as partes serão intimadas[^.]*?manifestação no prazo comum de \d+\s*(?:\([^)]*\)\s*)?dias\./i);
 const clarify=pick(/Havendo impugnação técnica de quaisquer das partes, remetam-se os autos ao Perito, para prestar esclarecimentos, no prazo de \d+\s*(?:\([^)]*\)\s*)?dias\./i);
 const science=pick(/Dos esclarecimentos periciais, dê-se ciência às partes\./i);
 if(!q||!contact||contacts.length<2||!communication||!manifest||!clarify||!science)return null;
 return {order,nomination,q:q[0],days:Number(q[1]),contact,contacts,attendance,communication,manifest,clarify,science};
}
export function reconcileSingleExpert(a:Analysis,raw:string):boolean{
 const b=singleExpertOrders(raw);if(!b)return false;
 const active=a.atos.filter(x=>x.applies_to_client&&['6','7','8','9'].includes(x.category));
 // Protege obrigações autônomas e datas expressas que não pertencem ao padrão.
 if(active.some(x=>x.rule==='fixed'||x.after_index!==null||/documentos obrigat[oó]rios|confirmação do local|juntada de documentos/i.test(x.title)))return false;
 const put=(category:Act['category'],title:string,quotes:string[],event_description:string|null,days:number|null=null,clarification=false)=>a.atos.push({category,title,quotes:quotes.filter(Boolean),event_description,expert_id:'single-expert',days,clarification,rule:days?'business_after_hearing':'none',applies_to_client:true,optional:false,start_date:null,fixed_date:null,after_index:null});
 for(const x of active)x.applies_to_client=false;
 put('6','Agendamento de perícia médica',[b.order,b.nomination,b.contact,...b.contacts,b.attendance,b.communication],'a apurar após comunicação da perita');
 put('7','Quesitos e assistentes técnicos',[b.q],null,b.days);
 put('8','Laudo médico – AO ANALISTA',[b.nomination],'a apurar após definição do termo inicial do prazo pericial');
 put('9','Manifestação sobre o laudo médico',[b.manifest],'a apurar após intimação para manifestação sobre o laudo');
 put('9','Esclarecimentos periciais',[b.clarify],'a apurar após intimação da perita para esclarecimentos',null,true);
 put('9','Ciência dos esclarecimentos periciais',[b.science],'a apurar após intimação para ciência dos esclarecimentos periciais');
 // Remove apenas a inferência indevida sobre o termo inicial; preserva outros atos.
 a.resultado=a.resultado.replace(/(laudo em \d+ dias) mediante intimação/gi,'$1').replace(/(laudo (?:em|dentro de) \d+ dias) (?:a contar|contados) da intimação/gi,'$1');
 return true;
}
// Diagnóstico não destrutivo para redações que não se encaixem na reconstrução.
export function auditExpertCoverage(a:Analysis,raw:string){const s=normalizeExpertSource(raw);const nominations=[...s.matchAll(/(?:determina-se|determino|defiro)\s+a realiza[cç][aã]o de per[ií]cia\b[^,.;]{0,180},\s*nomeando-se/gi)].length;const active=a.atos.filter(x=>x.applies_to_client);const counts=Object.fromEntries(['6','7','8','9'].map(c=>[c,active.filter(x=>x.category===c).length]));const warnings:string[]=[];if(nominations>1){for(const c of ['6','8'])if(counts[c]<nominations)warnings.push(`CONFERIR: ${nominations} nomeações periciais detectadas; item ${c} contém apenas ${counts[c]} controles.`);const clarification=[...s.matchAll(/prazo subsequente de \d+ dias apresente eventuais esclarecimentos/gi)].length;const science=[...s.matchAll(/Em seguida aos esclarecimentos, intimem-se as partes/gi)].length;const actualClar=active.filter(x=>x.category==='9'&&x.clarification).length;const actualScience=active.filter(x=>x.category==='9'&&/ciência dos esclarecimentos/i.test(x.title)).length;if(actualClar<clarification||actualScience<science)warnings.push('CONFERIR: controles de esclarecimentos ou ciência posteriores possivelmente incompletos.');}const single=singleExpertOrders(raw);if(single){const has=(cat:string,quote:string)=>active.some(x=>x.category===cat&&x.quotes.some(q=>normalizeExpertSource(q).includes(quote)));for(const [cat,quote] of [['6',single.communication],['7',single.q],['8',single.nomination],['9',single.manifest],['9',single.clarify],['9',single.science]])if(!has(cat,quote))warnings.push(`CONFERIR: determinação expressa não coberta no item ${cat}: ${quote}`);if(!active.some(x=>x.category==='9'&&x.clarification&&x.quotes.some(q=>q.includes(single.clarify))))warnings.push('CONFERIR: esclarecimentos condicionais sem controle próprio.');}
 // Verifica também ordens condicionais independentemente da forma de nomeação.
 const conditional=[...s.matchAll(/Havendo impugnação[^.]{0,350}?(?:prestar|apresentar) esclarecimentos[^.]{0,140}?\d+\s*(?:\([^)]*\)\s*)?dias\./gi)];for(const m of conditional)if(!active.some(x=>x.category==='9'&&x.clarification&&x.quotes.some(q=>normalizeExpertSource(q).includes(m[0]))))warnings.push('CONFERIR: ordem expressa de esclarecimentos condicionais não coberta por controle próprio.');return {nominations,counts,warnings};}

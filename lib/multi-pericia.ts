import {Analysis,Act} from './calendar';
// Reconcilia calendários coletivos expressos com nomeações individualizadas.
// Só atua quando o conjunto de comandos está comprovado no documento.
export function reconcileMultiPericia(a:Analysis,raw:string):boolean {
 const s=raw.replace(/^\s*(?:Fls\.:?\s*\d+|:\s*\d+|Documento assinado eletronicamente[^\n]*)\s*$/gim,'').replace(/\s+/g,' ').trim();
 const date='(\\d{1,2}/\\d{1,2}/\\d{4})';
 const delivery=s.match(new RegExp('Peritos\\s*[-–]\\s*entrega do laudo:\\s*até '+date,'i'));
 const response=s.match(new RegExp('Partes\\s*[-–]\\s*impugnação e quesitos suplementares:\\s*até '+date,'i'));
 const clarification=s.match(new RegExp('Peritos\\s*[-–]\\s*apresentação de esclarecimentos:\\s*até '+date,'i'));
 const scheduling=s.match(/AGENDAMENTO DA PERÍCIA\s*[-–]\s*Em até \d+ dias da sua intimação,[\s\S]*?Toda comunicação se deverá dar nos autos, por peticionamento\./i)?.[0];
 const nominations=s.match(/DESIGNAÇÃO DE PERÍCIA\s+([\s\S]+?)(?=AGENDAMENTO DA PERÍCIA)/i)?.[1];
 if(!delivery||!response||!clarification||!scheduling||!nominations)return false;
 const medical=nominations.match(/(MÉDICA\s*[-–]\s*[^]*?)(Nomeado o perito\s+[^]*?)(?=ENGENHARIA)/i);
 const engineering=nominations.match(/(ENGENHARIA[^]*?)(Nomeado o perito\s+[^]*?)(?=Local da perícia|$)/i);
 if(!medical||!engineering||[...nominations.matchAll(/Nomeado o perito/gi)].length!==2)return false;
 const loc=nominations.match(/Local da perícia de engenharia:[^]*$/i)?.[0].trim();
 const experts=[{label:'médica',nom:medical[2].trim(),objects:medical[1].trim(),location:''},{label:'de engenharia',nom:engineering[2].trim(),objects:engineering[1].trim(),location:loc||''}];
 const iso=(x:string)=>{const [d,m,y]=x.split('/');return `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`;};
 const items:Act[]=[];
 const add=(category:Act['category'],title:string,quotes:string[],rule:Act['rule']='none',fixed_date:string|null=null,days:number|null=null,event_description:string|null=null,clarification=false,expert_id?:string)=>items.push({category,title,quotes:quotes.filter(Boolean),rule,fixed_date,days,event_description,clarification,expert_id,start_date:null,after_index:null,optional:false,applies_to_client:true});
 const conditional=[s.match(/CANCELAMENTO DA PERÍCIA\s*[-–][^]*?(?=CTPS e CNIS)/i)?.[0].trim(),s.match(/ACORDO E INCIDÊNCIA DE HONORÁRIOS\s*[-–][^]*?(?=PRAZOS PROCESSUAIS E AUDIÊNCIA)/i)?.[0].trim()].filter((x):x is string=>!!x);
 const genericDelivery=s.match(/PRAZO PARA APRESENTAÇÃO DO LAUDO\s*[-–][^]*?(?=INDICAÇÕES PARA O PERITO)/i)?.[0].trim();
 const noFurther=s.match(/ESCLARECIMENTOS DO PERITO\s*[-–][^]*?(?=APRESENTAÇÃO DE DOCUMENTOS)/i)?.[0].trim();
 const q=s.match(/QUESITOS DAS PARTES\s*[-–][^]*?no prazo de (\d+) dias\./i);
 const assistant=s.match(/ASSISTENTES TÉCNICOS\s*[-–]\s*Deferido prazo de (\d+) dias[^]*?(?=OBSTRUÇÃO DAS PERÍCIAS)/i);
 const medDocs=s.match(/APRESENTAÇÃO DE DOCUMENTOS\s*[-–]\s*PER[IÍ]CIA MÉDICA\s*[-–][^]*?(?=APRESENTAÇÃO DE DOCUMENTOS)/i)?.[0].trim();
 const engDocs=s.match(/APRESENTAÇÃO DE DOCUMENTOS\s*[-–]\s*PER[IÍ]CIA DE ENGENHARIA\s*[-–][^]*?(?=ACOMPANHAMENTO DAS PARTES)/i)?.[0].trim();
 if(!q||!assistant||!medDocs||!engDocs)return false;
 for(const e of experts){const name=e.nom.replace(/^Nomeado o perito\s+/i,'').replace(/\s*-\s*CRM[^]*$/i,'').replace(/\.$/,'');add('6',`Perícia ${e.label} – ${name}`,[e.objects,e.nom,e.location,scheduling,...conditional],'none',null,null,`a apurar após intimação do perito ${e.label==='médica'?'médico':'de engenharia'}`);}
 if(q[1]===assistant[1])add('7','Quesitos e assistentes técnicos',[q[0],assistant[0].trim()],'business_after_hearing',null,Number(q[1]));else{add('7','Quesitos complementares',[q[0]],'business_after_hearing',null,Number(q[1]));add('7','Assistentes técnicos',[assistant[0].trim()],'business_after_hearing',null,Number(assistant[1]));}
 add('7','Documentos obrigatórios – perícia médica',[medDocs],'none',null,null,'a apurar após agendamento da perícia médica');
 const days=engDocs.match(/em até (\d+) dias antes da data da perícia/i)?.[1];
 add('7','Documentos obrigatórios – perícia de engenharia',[engDocs],'none',null,null,`a apurar após agendamento da perícia de engenharia${days?', observada a antecedência de '+days+' dias':''}`);
 for(const e of experts)add('8',`Laudo – perícia ${e.label}`,[e.nom,genericDelivery||'',delivery[0]],'fixed',iso(delivery[1]),null,null,false,e.nom);
 for(const e of experts){add('9',`Impugnação – perícia ${e.label}`,[response[0],noFurther||''],'fixed',iso(response[1]),null,null,false,e.nom);add('9',`Esclarecimentos – perícia ${e.label}`,[clarification[0]],'fixed',iso(clarification[1]),null,null,true,e.nom);}
 // Mantém índices das ordens não periciais; substitui apenas atos abrangidos pelo calendário.
 for(const x of a.atos)if(['6','7','8','9'].includes(x.category)||(x.category==='OUTROS'&&/cancelamento da perícia|impossibilidade de comparecimento|eventual composição|eventual acordo antes das perícias|honorários prévios/i.test(x.title+' '+x.quotes.join(' '))))x.applies_to_client=false;
 a.atos.push(...items);
 const warnings=[genericDelivery?'Conferir coexistência do prazo de entrega contado da nomeação e do calendário expresso; o controle interno usa a data expressa sem prorrogar obrigação judicial.':'',noFurther?'Conferir a previsão de não intimação para novos esclarecimentos e o calendário expresso de esclarecimentos.':''];
 for(const w of warnings)if(w&&!a.observations.includes(w))a.observations.push(w);
 return true;
}

/** Pure UTC calendar; never uses server timezone for judicial dates. */
export type DateRule = 'fixed'|'business_after_hearing'|'business_from_date'|'calendar_after_hearing'|'calendar_from_date'|'hours_after_hearing'|'after_previous'|'future_notice'|'none';
export type Category = '1'|'4'|'6'|'7'|'8'|'9'|'OUTROS'|'ACORDO'|'AUDIENCIA'|'JULGAMENTO';
export interface Act {
 category:Category; title:string; quotes:string[]; applies_to_client:boolean;
 rule:DateRule; days:number|null; start_date:string|null; fixed_date:string|null;
 after_index:number|null; optional:boolean; event_description:string|null; hearing_type?:string; modality?:string; hearing_time?:string; redesignated?:boolean; access_link?:string; meeting_id?:string; meeting_password?:string; clarification?:boolean; expert_id?:string; archive_control?:boolean;
}
export interface Analysis {processo:string; reclamante:string; cliente:string; posicao:string; outras_partes:string; orgao:string; audiencia:string; resultado:string; atos:Act[]; observations:string[]}
const isoRE=/^\d{4}-\d{2}-\d{2}$/;
export function parseISO(s:string):Date { if(!isoRE.test(s))throw Error(`Data inválida: ${s}`);const d=new Date(`${s}T12:00:00.000Z`);if(Number.isNaN(d.getTime())||d.toISOString().slice(0,10)!==s) throw Error(`Data impossível: ${s}`);return d; }
export const iso=(d:Date)=>d.toISOString().slice(0,10);
export const br=(s:string)=>{const [y,m,d]=s.split('-');return `${d}/${m}/${y}`};
export function plusDays(s:string,n:number){const d=parseISO(s);d.setUTCDate(d.getUTCDate()+n);return iso(d)}
function easter(year:number){const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k+7)%7,m=Math.floor((a+11*h+22*l)/451),month=Math.floor((h+l-7*m+114)/31),day=(h+l-7*m+114)%31+1;return iso(new Date(Date.UTC(year,month-1,day,12)));}
export function isHoliday(s:string){const [,m,d]=s.split('-');const md=`${m}-${d}`;const fixed=new Set(['01-01','04-21','05-01','09-07','10-12','11-02','11-15','11-20','12-25']);if(fixed.has(md))return true;return s===plusDays(easter(Number(s.slice(0,4))),-2);}
export function isBusinessDay(s:string){const w=parseISO(s).getUTCDay();return w!==0&&w!==6&&!isHoliday(s)}
export function nextBusiness(s:string){let x=plusDays(s,1);while(!isBusinessDay(x))x=plusDays(x,1);return x}
export function adjustBusiness(s:string){let x=s;while(!isBusinessDay(x))x=plusDays(x,1);return x}
export function advanceBusinessAfter(s:string,days:number){if(!Number.isInteger(days)||days<1||days>1500)throw Error('Quantidade inválida de dias úteis');let x=s;for(let i=0;i<days;i++)x=nextBusiness(x);return x}
export function advanceBusinessInclusive(s:string,days:number){if(!Number.isInteger(days)||days<1||days>1500)throw Error('Quantidade inválida de dias úteis');return advanceBusinessAfter(plusDays(adjustBusiness(s),-1),days)}
// Calendário judicial separado do calendário operacional. Datas expressas permanecem intactas.
export function isSuspended(s:string, _orgao:string){const md=s.slice(5);return md>='12-20'||md<='01-20';}
export function judicialBusiness(s:string,orgao:string){return isBusinessDay(s)&&!isSuspended(s,orgao)}
export function judicialAfter(s:string,n:number,orgao:string){let x=s;for(let i=0;i<n;i++){do{x=plusDays(x,1)}while(!judicialBusiness(x,orgao))}return x}
export function internalDate(category:Category, hearing:string){const start=nextBusiness(hearing);if(category==='7')return adjustBusiness(plusDays(start,1));if(category==='8')return adjustBusiness(plusDays(start,15));if(category==='9')return adjustBusiness(plusDays(start,20));return start}
// Datas finais explícitas e inequívocas no próprio ato têm precedência.
// Não extrair datas de audiência, início de período ou de outro ato.
export function explicitFinalDates(quotes:string[]):string[]{
 const found=new Set<string>();
 for(const q of quotes)for(const m of q.matchAll(/\b(?:prazo\s+final|data\s+final|data\s+limite|vencimento|termo\s+final)\s*(?::|=|em\s+|de\s+|para\s+|ser[aá]\s+)?\s*(?:o\s+dia\s+)?(\d{1,2})\s*[/.]\s*(\d{1,2})\s*[/.]\s*(\d{4})\b/gi)){
 const d=`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;try{parseISO(d);found.add(d)}catch{/* data inválida não vira vencimento */}
 }
 return [...found];
}
export type ComputedAct=Act&{datePrazo:string|null;dateFatal:string|null;note:string|null};
export function computeAnalysis(a:Analysis){const alerts:string[]=[];const computed:ComputedAct[]=[];if(!a.audiencia)throw Error('Data da audiência ausente');parseISO(a.audiencia);for(let index=0;index<a.atos.length;index++){
 const act=a.atos[index];let fatal:string|null=null;let note:string|null=null;let datePrazo:string|null=null;
 const n=act.days;const start=act.start_date;const fixed=act.fixed_date;
 try {
  if(act.rule==='fixed'&&fixed){fatal=fixed;parseISO(fatal);if(act.category!=='AUDIENCIA'&&!isBusinessDay(fatal))alerts.push(`${act.title}: data expressa ${br(fatal)} cai em dia não útil; conferir regra aplicável, sem alteração automática.`);}
  if(act.rule==='business_after_hearing'&&n)fatal=judicialAfter(a.audiencia,n,a.orgao);
  if(act.rule==='business_from_date'&&start&&n)fatal=judicialAfter(plusDays(start,-1),n,a.orgao);
  if(act.rule==='calendar_after_hearing'&&n)fatal=plusDays(a.audiencia,n);
  if(act.rule==='calendar_from_date'&&start&&n)fatal=plusDays(start,n);
  if(act.rule==='hours_after_hearing'&&n){fatal=plusDays(a.audiencia,Math.ceil(n/24));note=`Prazo em ${n} horas; confirmar horário de vencimento e regra de contagem.`;}
  if(act.rule==='after_previous'&&n&&act.after_index!==null){const prev=computed[act.after_index];if(!prev?.dateFatal)throw Error('Prazo anterior sem data fatal');fatal=judicialAfter(prev.dateFatal,n,a.orgao);}
  const explicit=act.applies_to_client&&!['AUDIENCIA','JULGAMENTO'].includes(act.category)&&!act.archive_control?explicitFinalDates(act.quotes):[];
  if(explicit.length===1&& !['none','future_notice'].includes(act.rule)){
   if(fatal&&fatal!==explicit[0])alerts.push(`${act.title}: preservada a data final expressa ${br(explicit[0])}, que diverge da contagem automática.`);
   fatal=explicit[0];
  }else if(explicit.length>1)alerts.push(`${act.title}: múltiplas datas finais expressas; conferir a vinculação de cada obrigação.`);
  if(act.rule==='future_notice'){note=null;if(act.category==='OUTROS'&&act.event_description)datePrazo=internalDate(act.category,a.audiencia);}
  if(act.rule==='none')note=act.event_description||'Sem prazo judicial definido.';
  if(act.category==='4'&&['none','future_notice'].includes(act.rule)&&act.event_description&&act.quotes.some(q=>/raz[oõ]es finais/i.test(q)&&/ci[eê]ncia|esclarecimentos/i.test(q)))datePrazo=internalDate('9',a.audiencia);
  if(['6','7','8','9'].includes(act.category)&&['none','future_notice'].includes(act.rule)&&act.quotes.length)datePrazo=internalDate(act.category,a.audiencia);
  if(act.rule!=='future_notice'&&act.rule!=='none'&&!fatal)note='Marco de contagem insuficiente; conferir no PJe.';
  if(fatal){datePrazo=internalDate(act.category,a.audiencia);if(['4','OUTROS'].includes(act.category)&&act.rule==='after_previous'&&act.after_index!==null){const prev=computed[act.after_index];if(prev?.dateFatal)datePrazo=nextBusiness(prev.dateFatal);}
   if(act.rule==='business_from_date'&&start&&act.category!=='7')datePrazo=adjustBusiness(start);
   if(act.rule==='calendar_from_date'&&start&&act.category==='4')datePrazo=adjustBusiness(start);
   if(['9','OUTROS'].includes(act.category)&&act.start_date&&act.rule==='fixed') datePrazo=adjustBusiness(act.start_date);
   if(act.category==='8'&&act.start_date&&act.rule==='fixed') datePrazo=adjustBusiness(act.start_date);
   if(datePrazo>fatal){datePrazo=nextBusiness(a.audiencia);if(datePrazo>fatal){datePrazo=null;alerts.push(`${act.title}: vencimento antes da data de cadastro; revisar imediatamente.`);}else alerts.push(`${act.title}: controle antecipado para não ultrapassar o vencimento.`)}
  }
  if(act.category==='8'&&act.rule==='fixed'&&fixed){fatal=adjustBusiness(plusDays(fixed,7));while(isSuspended(fatal,a.orgao))fatal=nextBusiness(fatal);}
  if(act.category==='9'&&act.clarification&&fixed){fatal=judicialAfter(fixed,7,a.orgao);const laudo=computed.find(x=>x.category==='8'&&x.fixed_date&&x.applies_to_client&&(!act.expert_id||x.expert_id===act.expert_id));if(laudo?.fixed_date)datePrazo=nextBusiness(laudo.fixed_date);}
  if(act.archive_control){datePrazo=nextBusiness(a.audiencia);fatal=adjustBusiness(plusDays(datePrazo,60));while(isSuspended(fatal,a.orgao))fatal=nextBusiness(fatal);}
  if(act.rule==='fixed'&&fixed&&!fatal)throw Error('Data fixa inválida');
 }catch(e){note=`CONFERIR: ${e instanceof Error?e.message:'data inválida'}`;alerts.push(`${act.title}: ${note}`);fatal=null;datePrazo=null}
 computed.push({...act,dateFatal:fatal,datePrazo,note});
 }
 return {computed,alerts,dataInicio:nextBusiness(a.audiencia)};
}

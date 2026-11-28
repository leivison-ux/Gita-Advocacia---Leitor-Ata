import {Analysis} from './calendar';
// Encaminhamento administrativo não equivale a designação pelo juízo de origem.
const referral=/\b(?:devolv\w*|retorn\w*|remet\w*|remess\w*)\s+(?:o processo|os autos|do processo|dos autos)?\s*(?:à|a|ao|para a|para o)\s+(?:Vara|Ju[ií]zo)\s+de origem[^.!?]{0,500}/gi;
export function cejuscReferrals(raw:string):string[]{const s=raw.replace(/\s+/g,' ');if(!/\bCEJUSC\b/i.test(s)||!/concilia[cç][aã]o rejeitada|inconciliad|concilia[cç][aã]o (?:infrut[ií]fera|frustrada)|sem acordo/i.test(s))return [];return [...s.matchAll(referral)].map(m=>m[0]);}
export function suppressCejuscReferrals(a:Analysis,raw:string):string{
 const refs=cejuscReferrals(raw);if(!refs.length)return raw;
 let source=raw.replace(/\s+/g,' ');for(const ref of refs)source=source.replace(ref,'');
 const realPericia=/\b(?:determino|determina-se|defiro|deferida|designo|designa-se)\s+(?:desde já\s+)?(?:a\s+)?(?:realiza[cç][aã]o\s+d[ae]\s+)?(?:per[ií]cia|prova t[eé]cnica)\b|nomeia-se para a realiza[cç][aã]o da per[ií]cia|perito nomeado\s*:/i.test(source);
 for(const x of a.atos){const q=x.quotes.join(' ').replace(/\s+/g,' ');const fromReferral=refs.some(r=>r.includes(q)||q.includes(r)||(/(?:Vara|Ju[ií]zo) de origem/i.test(q)&&/prosseguimento|designa[cç][aã]o|realiza[cç][aã]o/i.test(q)));
 if(x.category==='AUDIENCIA'&&!x.fixed_date&&(!q||fromReferral||/aguardando designa[cç][aã]o/i.test(x.title)))x.applies_to_client=false;
 if(['6','7','8','9'].includes(x.category)&&!realPericia&&(fromReferral||!x.fixed_date&&!x.days))x.applies_to_client=false;
 if(x.category==='OUTROS'&&fromReferral&&!x.days&&!x.fixed_date)x.applies_to_client=false;
 }
 return source;
}

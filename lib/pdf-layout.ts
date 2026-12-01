// PDF.js text items are positioned visually, not necessarily emitted in reading order.
export interface PdfTextItem {str:string;transform:number[];width:number; height?:number;}
export function layoutText(items:PdfTextItem[]):string{
 const rows:{y:number;items:PdfTextItem[]}[]=[];
 for(const item of items){if(!item.str.trim()||!item.transform||item.transform.length<6)continue;const y=item.transform[5];let row=rows.find(r=>Math.abs(r.y-y)<=2);if(!row){row={y,items:[]};rows.push(row);}row.items.push(item);}
 return rows.sort((a,b)=>b.y-a.y).map(row=>{let end:number|undefined;let line='';for(const item of row.items.sort((a,b)=>a.transform[4]-b.transform[4])){const x=item.transform[4];const gap=end===undefined?0:x-end; if(line&&gap>1.2&&!/\s$/.test(line)&&!/^\s/.test(item.str))line+=' ';line+=item.str;end=Math.max(end??x,x+(item.width||0));}return line.trim();}).join('\n');
}

// Corrige duplicação inequívoca: todos os caracteres de "dias" duplicados.
export function repairDuplicatedText(s:string):string {
 return s.replace(/\b(\d)\1\s+ddiiaass\b(,,)?/gi,(_,n,comma)=>n+' dias'+(comma?',':''));
}

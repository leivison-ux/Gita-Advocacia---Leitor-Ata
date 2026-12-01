import {APP_VERSION} from '../../../lib/version';
import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import {EXTRACTION_PROMPT} from '../../../lib/extraction-prompt';
import {Analysis,Act,parseISO} from '../../../lib/calendar';
import {renderReport} from '../../../lib/report';
import {reconcilePericia,repairPdfReadingOrder} from '../../../lib/pericia';
import {layoutText,repairDuplicatedText} from '../../../lib/pdf-layout';
import {reconcileOtherOrders} from '../../../lib/other-orders';
import {reconcileAgreements} from '../../../lib/agreements';
import {validateExtracted} from '../../../lib/validation';
export const runtime='nodejs';
export const maxDuration=300;
const API_TIMEOUT_MS=270_000;
const MAX_BYTES=12*1024*1024;
function err(message:string,code=400){return NextResponse.json({error:message},{status:code});}
export async function POST(req:NextRequest){
 if(!process.env.APP_ACCESS_KEY)return err('Configure APP_ACCESS_KEY na Vercel.',503);
 if(req.headers.get('x-app-access-key')!==process.env.APP_ACCESS_KEY)return err('Senha de acesso incorreta.',401);
 if(!process.env.OPENAI_API_KEY)return err('Configure OPENAI_API_KEY na Vercel.',503);
 const len=Number(req.headers.get('content-length')||0);if(len>MAX_BYTES+100000)return err('PDF acima de 12 MB.',413);
 const started=Date.now();let stage="leitura do documento";
 try{const form=await req.formData();const pasted=String(form.get('texto')||'').trim();const f=form.get('arquivo');let ata='';
 if(f instanceof File&&f.size){if(f.size>MAX_BYTES)return err('PDF acima de 12 MB.',413);if(!f.name.toLowerCase().endsWith('.pdf'))return err('Envie somente arquivos PDF.');const b=Buffer.from(await f.arrayBuffer());if(b.subarray(0,5).toString()!=='%PDF-')return err('PDF inválido.');const parser=(await import('pdf-parse')).default;const parsed=await parser(b,{pagerender:async page=>{const content=await page.getTextContent({normalizeWhitespace:false,disableCombineTextItems:true});return layoutText(content.items);}});ata=String(parsed.text||'').trim();if(ata.length<120&&!pasted)return err('PDF sem texto selecionável; cole o texto ou faça OCR.');}
 if(pasted)ata=ata?`${ata}\n\nTEXTO COMPLEMENTAR:\n${pasted}`:pasted;
 // Corrige a ordem do texto PDF ANTES da extração pela IA.
 const pdfOrderingRepaired=repairPdfReadingOrder(ata)!==ata;
 ata=repairDuplicatedText(repairPdfReadingOrder(ata));
 if(ata.length<80)return err('Inclua uma ata com pelo menos 80 caracteres.');if(ata.length>100000)return err('Envie uma ata por vez (máximo 100 mil caracteres).',413);
 stage='extração pela inteligência artificial';
 console.info('analisar: texto extraído', {chars:ata.length,elapsedMs:Date.now()-started});
 const model=process.env.OPENAI_MODEL||'gpt-6.1-sol';const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY,timeout:API_TIMEOUT_MS,maxRetries:0});
 const response=await client.responses.create({model,instructions:EXTRACTION_PROMPT,input:[{role:'user',content:`Responda exclusivamente em formato JSON válido, conforme as instruções. EXTRAIA OS DADOS DA ATA ABAIXO, SEM CALCULAR DATAS:\n${ata}`}],max_output_tokens:8500,store:false,text:{format:{type:'json_object'}}});
 console.info('analisar: extração concluída', {elapsedMs:Date.now()-started,status:response.status});
 if(response.status==='incomplete')return err('A extração ficou incompleta. Nenhum relatório parcial foi emitido; confira os logs antes de repetir.',502);
 stage='validação e geração do relatório';
 const result=response.output_text?.trim();if(!result)return err('A IA não retornou dados. Verifique limite de tokens e logs.',502);
 let parsed:unknown;try{parsed=JSON.parse(result);}catch{console.error('analisar: JSON inválido ou truncado');return err('A IA retornou dados incompletos. Refaça a análise ou altere o modelo.',502);}
 const {analysis,warnings:validationWarnings}=validateExtracted(parsed,ata);const auditoria=reconcilePericia(analysis,ata);reconcileOtherOrders(analysis,ata);reconcileAgreements(analysis,ata);
 // O diagnóstico usa a comparação anterior à normalização.
 // Uma observação produzida pela IA sobre a ordem defeituosa do extrator
 // não se aplica depois que a posição foi reconstituída a partir do PDF.
 if(pdfOrderingRepaired&&auditoria.expanded.length){analysis.observations=analysis.observations.filter(v=>!/par[aá]grafo[^.]{0,120}falha de ordena[cç][aã]o textual/i.test(v));}if(auditoria.detected&&auditoria.added.length===0&&!analysis.atos.some(a=>a.category==='6'))return err('A perícia foi identificada, mas não foi possível validar a ordem no texto do PDF.',422);analysis.observations.push(...validationWarnings);if(auditoria.pending.length)analysis.observations.push(`Não foi possível ampliar automaticamente a transcrição dos itens ${auditoria.pending.join(', ')}; conferir PDF original.`);const report=renderReport(analysis);
 return NextResponse.json({...report,versao:APP_VERSION,auditoriaPericia:{...auditoria,pdfOrderingRepaired},modelo:model,usage:response.usage,avisos:report.avisos},{headers:{'Cache-Control':'no-store'}});
 }catch(e){const message=e instanceof Error?e.message:'Erro desconhecido';console.error('analisar:',{stage,elapsedMs:Date.now()-started,errorType:e instanceof Error?e.name:'unknown'});
 if(/timed?\s*out|timeout|deadline exceeded/i.test(message)||(e instanceof Error&&e.name==='APIConnectionTimeoutError'))return err(`Tempo limite excedido na etapa de ${stage}. Nenhum relatório parcial foi emitido. Verifique os logs e tente novamente.`,504);
 if(/model_not_found|does not exist|access to model|unsupported model/i.test(message))return err('Modelo indisponível. Configure OPENAI_MODEL para um modelo habilitado.',422);
 if(/insufficient_quota|quota/i.test(message))return err('Sem crédito ou cota disponível na API.',429);
 if(/invalid_api_key|Incorrect API key|401/i.test(message))return err('OPENAI_API_KEY inválida.',401);
 if(/pdf|password protected|invalid pdf/i.test(message))return err('Falha ao extrair texto do PDF.',422);
 if(/Data inválida|Data impossível|Lista de atos|Ato |Categoria\/regra|Citação ausente|Prazo inválido|IA devolveu/i.test(message))return err(`Análise não validada: ${message}`,422);
 return err(`Falha na análise: ${message.slice(0,180)}`,500);
 }
}

import {NextResponse} from 'next/server';
export function GET(){return NextResponse.json({versao:'5.8.0-plugin-044',arquitetura:'extração JSON + cálculo determinístico + reconciliação pericial',modeloPadrao:process.env.OPENAI_MODEL||'gpt-6.1-sol'},{headers:{'Cache-Control':'no-store'}})}

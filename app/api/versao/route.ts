import {APP_VERSION} from '../../../lib/version';
import {NextResponse} from 'next/server';
export function GET(){return NextResponse.json({versao:APP_VERSION,arquitetura:'extração JSON + cálculo determinístico + reconciliação pericial',modeloPadrao:process.env.OPENAI_MODEL||'gpt-6.1-sol'},{headers:{'Cache-Control':'no-store'}})}

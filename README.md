# Gitaí Leitor de Atas — V6.5

Atualização do projeto V5.7 para as regras de formatação do plugin 0.1.47. Preserva login, interface, upload PDF, exportação e reparo de ordem textual da V5.7.

## Alterações
- Razões finais: somente determinação literal do prazo e antecedente necessário se sucessivo.
- Redesignação identificada no bloco e resumo; data, hora, modalidade e credenciais extraídas separadamente.
- Item 8: controle de acompanhamento mesmo com gatilho pendente; data expressa do laudo + 7 dias corridos para controle interno.
- Item 9: omissão quando não há determinação, com frase obrigatória no item 8; futura intimação gera controle +20 dias e vencimento pendente; esclarecimentos separados.
- Recesso separado do calendário operacional; datas judiciais expressas preservadas. Arquivamento: controle de 60 dias.
- Relatório sem comentários genéricos de calendário; avisos materiais separados. Especificação de referência em docs/plugin-0.1.47.md.

## Publicação GitHub / Vercel
1. Extraia este ZIP e substitua os arquivos do repositório existente, mantendo a estrutura na raiz e sem sobrescrever segredos locais.
2. Commit e push na branch conectada à Vercel.
3. Mantenha as variáveis OPENAI_API_KEY, APP_ACCESS_KEY e OPENAI_MODEL na Vercel. Use modelo habilitado na sua conta.
4. Confira /api/versao: deve retornar `7.3.0-plugin-047`.

## Testes
Node 22: `npm install`, `npm run test:dates`, `npm run test:plugin`, `npm run build`.
Os testes locais de calendário, relatório, validação, reconciliação e regressão passaram com TypeScript 5.8.3. Build Next.js e chamada real à API não foram realizados: dependências não disponíveis no cache local. Faça teste de integração após publicar.

## Calendário e limitações
O motor contém feriados nacionais, recesso processual e algumas suspensões específicas do TRT-15 e TRT-2, não um calendário nacional completo de todos os tribunais e municípios. Conferir datas no PJe, especialmente suspensões locais, feriados municipais, prazos em horas e eventos condicionais. Não há sincronização automática com o plugin nem com calendários oficiais. A extração depende do modelo e da qualidade do texto PDF; PDF digitalizado exige OCR externo. A atualização não constitui certificação de equivalência integral ao plugin.
Fontes para suspensões específicas: https://trt15.jus.br/legislacao/normas-institucionais/portarias/portaria-gp-cr-no-0112026 ; https://trt15.jus.br/legislacao/normas-institucionais/portarias/portaria-gp-cr-no-0102026 ; https://ww2.trt2.jus.br/noticias/noticias/noticia/2a-regiao-prorroga-suspensao-de-prazos-processuais-ate-22-de-janeiro .

### V5.9 – comparação com a ata Eloisa
- Extração visual por coordenadas PDF.js, com correção restrita da inversão de julgamento já observada.
- Reconciliação de razões finais facultativas, impugnação do resumo e documento de testemunha diretamente com a fonte.
- Advertências genéricas sem prazo não são agendamentos; o marco de juntada futura não é presumido.
- `npm run test:plugin` inclui regressão Eloisa com trechos reais da ata e resposta simulada do modelo. Não substitui teste de integração com API/Vercel.

### V6.0 – segundo teste Eloisa
Corrige a classificação de documento de testemunha, elimina duplicidade e limita a transcrição da impugnação ao trecho que fixa o prazo.

### V6.1 – terceiro teste Eloisa
Exclui orientações de citação de gravações em peças sem prazo autônomo, inclusive se a IA as classificar como futura intimação. Mantém impugnação do resumo, documento da testemunha, razões finais e sentença.

### V6.2 — teste Eduardo
Distingue ordem de perícia de mera menção ou decisão pendente; preserva PGR e laudos emprestados como OUTROS. Teste com texto extraído da ata, incluindo simulação de categorias periciais incorretas.

### V6.3 — datas em texto simples

Linhas de datas e controle interno sem asteriscos. Nenhuma mudança no cálculo.

### V6.4 — regularização condicional
Recupera ordens expressas de representação processual omitidas ou indevidamente marcadas como facultativas. Alerta quando há possível prazo expresso e nenhum agendamento validado.

### V6.5 — razões finais sem prazo e conclusão para julgamento
Exclui razões finais reiterativas/remissivas sem prazo, evita títulos vazios e recupera o controle da sentença quando os autos são conclusos para julgamento, sem inventar data de ciência.

V6.6: retorno do CEJUSC sem acordo à Vara de origem não gera tarefas de perícia ou audiência ainda não designadas; obrigações expressas preservadas. Resumo sem tarefas apresenta mensagem explícita.

V6.7: não agendar compromisso genérico de comunicar eventual substituição de procuradores, mantendo ordens concretas de representação e comunicação.

V6.8: recupera apontamentos sobre transcrição com prazo vinculado às razões finais, como agendamento autônomo; inclui teste Katia.

V6.9: normaliza acordos homologados em pagamento único, obrigações autônomas e exclusão de contingências ainda não acionadas. Teste Karlleson com dados bancários fictícios.

V7.0: separa prazos comuns sucessivos de complementação documental e manifestação, preservando o prazo final expresso. Teste Vanessa incluído.

V7.1: exceção SODEXO para rol de testemunhas; preserva a determinação na audiência e o prazo para demais clientes.

### V7.3
- Classifica documentos de representação faltantes no item 1.
- Consolida julgamento com intimação posterior em JULGAMENTO, sem audiência autônoma.
- Regressão Maria Marta: três lançamentos.

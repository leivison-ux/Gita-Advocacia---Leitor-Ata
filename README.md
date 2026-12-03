# GITAÍ V9.0 — Motor de interpretação e auditoria de atas

Versão: `9.0.0-plugin-050`.

Nova camada `lib/pericia-validator.ts`, acionada antes das rotinas existentes de recuperação. Reconstrução por blocos completos comprovados e diagnóstico não destrutivo de cobertura. Consulte `docs/MATRIZ_REGRAS_PERICIAIS.md`, `docs/matriz-pericial.json` e `docs/HISTORICO_CORRECOES.md`.

Validação local: 29 scripts de regressão e calendário nacional aprovados. Não houve build completo do Next.js nem chamada à API de produção. As 38 variações estão mapeadas, mas ainda não possuem testes individuais exaustivos.

# Gitaí Leitor de Atas — V8.6

Atualização do projeto V5.7 para as regras de formatação do plugin 0.1.48. Preserva login, interface, upload PDF, exportação e reparo de ordem textual da V5.7.

## Alterações
- V7.6: recupera quesitos concomitantes à réplica, agrupa EPI na diligência, preserva dispensa de comparecimento e padroniza o gatilho do laudo.
- V7.5: preserva a designação literal do julgamento e a intimação posterior, sem novo agendamento.
- Razões finais: somente determinação literal do prazo e antecedente necessário se sucessivo.
- Redesignação identificada no bloco e resumo; data, hora, modalidade e credenciais extraídas separadamente.
- Item 8: controle de acompanhamento mesmo com gatilho pendente; data expressa do laudo + 7 dias corridos para controle interno.
- Item 9: omissão quando não há determinação, com frase obrigatória no item 8; futura intimação gera controle +20 dias e vencimento pendente; esclarecimentos separados.
- Recesso separado do calendário operacional; datas judiciais expressas preservadas. Arquivamento: controle de 60 dias.
- Relatório sem comentários genéricos de calendário; avisos materiais separados. Especificação de referência em docs/plugin-0.1.48.md.

## Publicação GitHub / Vercel
1. Extraia este ZIP e substitua os arquivos do repositório existente, mantendo a estrutura na raiz e sem sobrescrever segredos locais.
2. Commit e push na branch conectada à Vercel.
3. Mantenha as variáveis OPENAI_API_KEY, APP_ACCESS_KEY e OPENAI_MODEL na Vercel. Use modelo habilitado na sua conta.
4. Confira /api/versao: deve retornar `8.6.0-plugin-050`.

## Testes
Node 22: `npm install`, `npm run test:dates`, `npm run test:plugin`, `npm run build`.
Os testes locais de calendário, relatório, validação, reconciliação e regressão passaram com TypeScript 5.8.3. Build Next.js e chamada real à API não foram realizados: dependências não disponíveis no cache local. Faça teste de integração após publicar.

## Calendário e limitações
O motor exclui exclusivamente sábados, domingos e feriados nacionais, sem consultar calendários regionais. O recesso de 20/12 a 20/01 incide apenas na Data fatal quando aplicável. Datas expressas são preservadas segundo as regras existentes. Eventos condicionais dependem da ocorrência do ato. A extração depende do modelo e da qualidade do PDF; não há sincronização automática com o plugin.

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

## V7.7 — plugin 0.1.49
- Regularização e impugnação sucessiva da representação em um controle consolidado; aviso mantém o vencimento original.
- Correção conservadora do padrão duplicado `55 ddiiaass,,` e recuperação da designação integral do julgamento.
- Teste de regressão Cristiane incluído em `npm run test:plugin`.

## V7.8 — plugin 0.1.49

- Reconciliação de calendário pericial expresso: agrupamento do item 6 quando o prazo do perito e o da ciência pelos advogados coincidem; recuperação da entrega do laudo e dos esclarecimentos em atos distintos.
- Item 8: data judicial + 7 dias corridos para controle. Item 9 (esclarecimentos): + 7 dias úteis no calendário nacional.
- Designação não se confunde com advertência condicional sobre eventual redesignação de audiência.
- Regressão Herica: extração incompleta, incorreta e reexecução idempotente.


## V7.9 — tratamento de timeout (plugin 0.1.49)

- A rota de análise permite até 300 segundos; a chamada OpenAI tem timeout de 270 segundos, sem retentativas automáticas.
- Na Vercel, habilite Fluid Compute nas configurações do projeto e publique novamente. Sem Fluid Compute, o plano Hobby limita a função a 60 segundos.
- Logs registram etapas, duração e tamanho do texto, sem registrar seu conteúdo. Falhas de timeout recebem HTTP 504 e mensagens específicas.
- Respostas incompletas da IA não produzem relatórios parciais. Nenhuma regra de agendamento foi alterada.
- Não houve divisão da ata em partes nem mudança de modelo. A análise de atas longas precisa ser validada na Vercel com a API real.

## V8.0 — múltiplas perícias (plugin 0.1.49)

- Reconciliação determinística de nomeações médica e de engenharia com calendário coletivo expresso no formato da ata da Eliane: itens 6, 8 e 9 individualizados por perito. Ergonomia e insalubridade sob o mesmo perito não criam perícias independentes.
- Recuperação de quesitos e assistentes técnicos e de documentos específicos de cada perícia. Cancelamento eventual e comunicação de eventual acordo preservados como orientações no item 6, sem tarefa independente.
- Datas condicionais concisas; datas expressas de entrega e esclarecimentos preservadas com os acréscimos operacionais existentes. Divergências entre calendário expresso e outras ordens da ata geram avisos de conferência jurídica.
- Deduplicação distingue a identidade dos peritos, inclusive quando o comando e o vencimento são iguais. O acompanhamento de esclarecimentos usa o laudo do mesmo perito.
- Mantidos os limites da V7.9: 270 segundos na API e 300 segundos na função. O novo reconciliador está restrito ao padrão de calendário coletivo comprovado; demais formatos dependem das regras gerais de extração e precisam de testes adicionais.
- Teste `npm run test:plugin` inclui caso Eliane, com 13 controles esperados e cenários de extração ausente, incompleta e reordenada. `npm run test:dates` valida calendário nacional. Deploy e chamada real à API não realizados neste ambiente.

## V8.1 — classificação de acordos e custas (plugin 0.1.49)

- Corrige o caso Leandro: recupera pagamento ao reclamante erroneamente classificado como custas, com vencimento expresso preservado durante o recesso.
- Exclui custas dispensadas ou atribuídas exclusivamente à parte adversa nos padrões identificados. Preserva custas efetivamente devidas pelo cliente.
- Mantém cláusulas penais e mora no bloco do acordo, sem tarefa autônoma, recuperando a redação do padrão "Ajustam, na hipótese de inadimplemento, cláusula penal..." diretamente da ata.
- A regra de regularização processual permanece inalterada. Mantidos os limites da V7.9.
- Regressões locais: 22 scripts em `npm run test:plugin`, incluindo o caso Leandro e o caso Karlleson, e `npm run test:dates`. A chamada real à API, compilação integral Next.js e publicação na Vercel precisam de validação externa.

## V8.2 — deduplicação de regularização processual (plugin 0.1.49)

- Recupera a determinação integral do padrão “Em caso de necessidade, fica desde logo deferido o prazo...”, preservando a condição judicial.
- Suprime fragmentos redundantes da mesma ordem com controle temporal equivalente; preserva atos distintos com o mesmo vencimento, índices de prazos sucessivos e identidade pericial.
- O resumo e o corpo utilizam a mesma lista de atos validados. Data prazo da regularização permanece inalterada.
- Atualiza também a versão retornada pelo endpoint `/api/versao` (estava desatualizada).
- `npm run test:plugin`: 23 scripts aprovados, incluindo Rodolfo com entradas completas, parciais, duplicadas e ausentes e duas obrigações distintas de mesmo vencimento. `npm run test:dates`: aprovado. Não executados: build integral Next.js, chamada real da API, publicação Vercel.

## V8.3.0-plugin-049
- Recuperação das ordens periciais relativas no padrão da ata Victoria (nomeação, laudo, manifestação e esclarecimentos), sem inventar termos iniciais.
- Resultado padronizado no padrão identificado; instrução geral reforçada na extração.
- Versão da interface e das rotas da API centralizada em `lib/version.ts`. Atualizar essa constante e a versão do package.json a cada release.
- Regressão: `npm run test:plugin` inclui Victoria; `npm run test:dates` verifica calendário.
- Deploy e análise real pela API exigem validação no ambiente Vercel.

## V8.4.0-plugin-049
- Item 6: Data prazo sem sufixo `(acompanhar)`, inclusive quando a Data fatal depende de comunicação futura.
- Audiências: normalização dos títulos DE INSTRUÇÃO, DE CONCILIAÇÃO e DE ENCERRAMENTO; modalidade ausente exibida como MODALIDADE NÃO INFORMADA. Mesma formatação no corpo e resumo.
- Versão atualizada na constante compartilhada da interface e API e no package.json.

## V8.5.0-plugin-050

- Julgamento sem prazo: bloco literal e linha informativa `Sentença | Sem prazo | Sem prazo`.
- Recuperação independente de laudo relativo, esclarecimentos condicionais, razões finais após ciência e documentos obrigatórios.
- Dispensa de comparecimento preservada.
- Teste de regressão Larissa; versão centralizada na interface e API.

## V8.6.0-plugin-050
- Renumeração da V8.5 para evitar ambiguidade de distribuição. Regras operacionais e plugin 0.1.50 preservados.
- Versão única atualizada na interface, API, metadados e teste de versão.

## V8.7.0-plugin-050
- Preserva ordinal da reclamada na lista explícita da capa, quando identificada sem ambiguidade.
- Recupera designação de julgamento na forma “Determina-se JULGAMENTO”, com intimação posterior e registro Sem prazo.

## V8.8.0-plugin-050
- Recuperação independente de nomeação, quesitos facultativos com prazo e entrega do laudo quando aparecem no mesmo parágrafo, para a construção textual reconhecida. Preserva contatos e locais periciais identificados na fonte; não presume termo inicial do laudo.
- Teste Daniel: cinco agendamentos, sem item 9, com observação obrigatória, contatos e datas; inclui variação de nome e prazos e teste de idempotência.
- 27 scripts locais de regressão e teste do calendário nacional. Plugin permanece 0.1.50. Compilação Next.js e validação de API/Vercel não executadas.

## V8.9.0-plugin-050

- Preserva datas finais explicitamente rotuladas no próprio ato (prazo final, data final, data limite, vencimento e termo final) em vez de substituir pela contagem automática. Mantém as regras de controles internos e de calendário já existentes; datas múltiplas exigem conferência.
- Reconcilia complementação de prova documental e regularização quando a ata remete expressamente à mesma obrigação e ao mesmo prazo, preservando as duas determinações. Não deduplica apenas por datas iguais.
- Preserva a manifestação posterior como ato próprio, com início após a data final anterior.
- Regressão Josefa com texto do PDF original, mudança de página, extração vazia/duplicada/agrupada, variante de datas e idempotência. Testes de prioridade de datas explícitas nas categorias de prazo.
- Versão compartilhada entre tela inicial e API: 8.9.0-plugin-050. Plugin 0.1.50 inalterado.

## V9.1.0-plugin-050 — auditoria independente

- Duas chamadas Responses API independentes em paralelo, com regras compartilhadas e instruções de revisão. `OPENAI_AUDIT_MODEL` é opcional; se ausente, usa `OPENAI_MODEL`. Nenhum relatório final é emitido se uma chamada falhar. A cobrança inclui as duas chamadas.
- A comparação após reconciliação verifica correspondência de controles, quantidade, datas, condições e identificação; checa citações no texto e datas expressas. Divergências não são combinadas automaticamente: a interface mostra o relatório preliminar e permite abrir a segunda leitura, bloqueando os botões de cópia/exportação. Conferir no PJe. O texto ainda pode ser selecionado manualmente; a auditoria não comprova ausência de todos os erros.
- Snapshot de formatação do plugin em `rules/`; `npm run sync:rules` gera o módulo com hash. Consulte `rules/README.md`. Não há sincronização remota automática.
- Matriz de 38 variações ligada a testes anteriores e sondas sintéticas; não confundir com 38 testes ponta a ponta independentes. Workflow GitHub Actions `.github/workflows/validar.yml` executa regressão, calendário e build em pushes/PRs. A publicação deve depender do resultado desse workflow.
- Ambiente atual: instalação npm indisponível por falha de DNS/registro; build completo e chamadas reais à API não foram executados. Testes locais executam os módulos compilados via tsc disponível. Não publicar como versão validada em produção sem CI e teste real na Vercel.

## V9.2.0-plugin-050 — auditoria corretiva e relatório único

A segunda chamada recebe a ata original e o JSON preliminar para revisar o primeiro resultado. A consolidação automática (`lib/corrective-audit.ts`) incorpora controles periciais adicionais quando a citação é localizada no texto, a categoria e o gatilho são compatíveis e o escopo é inequívoco. Também corrige gatilho de ciência dos esclarecimentos quando a determinação literal e a segunda análise o comprovam. Divergências de identidade, datas, dependências, transcrições ou escopo não resolvidas permanecem bloqueadas para conferência. Não escolhe automaticamente o relatório com maior número de atos. O relatório revisado alternativo só é exibido em caso de conferência; as correções fundamentadas têm registro de auditoria. A segunda leitura ocorre após a primeira (130 s por chamada, limite de função 300 s); tempo e consumo podem aumentar. Nenhuma chave adicional é necessária. O pacote preserva a base de regras incorporada na V9.1; não há sincronização remota automática com o plugin. Validação local: `npm run test:plugin`, `npm run test:dates`; compilação Next.js e chamada real da API dependem das dependências e ambiente de produção. Testes locais não provam ausência de omissões na extração real pela IA.

## V9.3.0-plugin-050 — resultado único
A API não entrega um relatório alternativo; a tela exibe somente o relatório consolidado, com um único aviso quando houver inconsistências pendentes. Cópia e exportação permanecem bloqueadas se a conferência for necessária. Auditoria interna mantida. O caso Vicentina é coberto por recuperação da fonte e novo teste de regressão. A auditoria de cobertura reconhece padrões documentados, não garante ausência de omissões em todas as atas. Executar `npm run test:plugin`, `npm run test:dates`, `npm run build` e validar a API real no ambiente de destino.

## V9.4.0-plugin-050 — auditoria geral e numerais por extenso
- Correção do filtro de razões finais (inclusive “em dois dias”). Nova recuperação de ordens simples em dias mesmo se omitidas pelas duas análises. Módulo de reconhecimento de dias, horas e meses sem alterar transcrições; horas e meses ambíguos requerem conferência.
- Nova camada `lib/general-coverage.ts` antes e depois da consolidação: verificação de categorias e coerência com RESULTADO, recuperação conservadora e identificação do pedido de alteração do polo passivo no caso Leonardo. Preserva controles dependentes e datas expressas. Consulte `docs/MATRIZ_GERAL_AGENDAMENTOS.md`.
- Mantidos o relatório único, as regras do plugin V0.1.50, as variáveis de ambiente e a auditoria pericial. Aviso único quando não for possível resolver divergência material.
- Validação: 34 scripts de regressão, incluindo `general-coverage-check.cjs`, teste do calendário e TypeScript estrito dos módulos novos. Não equivale a execução integral da API nem cobertura exaustiva. O workflow de CI realiza o build quando as dependências estiverem disponíveis; a versão deve ser testada na Vercel.

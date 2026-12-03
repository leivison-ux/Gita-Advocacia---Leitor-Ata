# Histórico de correções

## V9.0 — plugin 0.1.50
- Mantém V8.9 e acrescenta reconstrução atômica por nomeação para blocos periciais repetidos com quesitos, agendamento, laudo, manifestação, esclarecimentos e ciência.
- Identidade estável por ordem de nomeação, não por nome fixo do perito.
- Auditoria de cobertura na API, com avisos quando as construções reconhecidas sugerem omissões.
- Teste Josenita, alteração de nomes e prazo, idempotência e alerta simulado.
- Matriz de 38 variações para ampliar cobertura.
- Sem sincronização automática do plugin ou segunda chamada à IA; sem teste da API real ou build Next.js.

## Versões anteriores
Consultar README.md e scripts de regressão preservados.

## 9.1.0 — auditoria dupla
Snapshot de formatação 0.1.50, gerador de regras com hash, segunda extração independente, comparação de relatórios, bloqueio de exportação em caso de divergência, preservação de expert_id, oito sondas adicionais e workflow de CI. Build/API reais pendentes.

## V9.2.0-plugin-050
- Segunda leitura corretiva da ata original e JSON preliminar.
- Consolidação conservadora de controles periciais omitidos com evidência localizada e escopo inequívoco; correção fundamentada do gatilho de ciência.
- Divergências não resolvidas bloqueiam a cópia e exportação, com revisão alternativa disponível.
- Teste `corrective-audit-check.cjs`: recuperação, idempotência, citação inventada, gatilhos, dependência e identidade.
- Mantida a base de regras 0.1.50 da V9.1. Sem sincronização remota automática ou teste real da API neste ambiente.

## V9.3.0-plugin-050
- Relatório único: removida a resposta alternativa da API e sua exibição, bem como o painel de correções automáticas. Alerta único de conferência quando necessário; sem liberar exportação se persistirem divergências materiais.
- Reconstrução a partir da fonte para a família de redações da ata Vicentina, sem depender dos nomes ou do prazo de 40 dias; recuperação dos contatos no item 6, dos quesitos no 7, do prazo relativo do laudo no 8 e dos três controles no 9. Sem presumir o termo inicial.
- Auditoria de cobertura da fonte para o padrão reconhecido e ordens condicionais de esclarecimento. Testa omissão mesmo quando as duas análises coincidem; não é cobertura universal de toda redação judicial.
- Teste `vicentina-check.cjs`: oito controles, gatilhos, literalidade, contato, idempotência, variação e relatório único. Mantidas as regras 0.1.50.
- Build Next.js e API em produção dependem de ambiente com dependências e credenciais. Não há sincronização remota automática do plugin.

## V9.4.0-plugin-050
- Causa confirmada no filtro `finalReasonsQuotes`: “em dois dias” não era reconhecido como prazo. Novo módulo `duration.ts` reconhece números em algarismos, por extenso e com equivalência entre ambos, incluindo dias, horas e meses, sem modificar a transcrição.
- `general-coverage.ts` recupera razões finais e regularizações simples em dias, com citação da fonte, sem depender de uma das análises da IA. Mantém prazos sucessivos e datas expressas já identificados. Durações em horas/meses que não tenham marco validado não recebem nova data automática; geram sinalização nos padrões cobertos.
- Auditoria de cobertura por padrões para regularização, razões finais, quesitos, laudo, manifestação, obrigações documentais, custas, recolhimento, audiência, julgamento e acordo; verifica a coerência do RESULTADO com a fonte e os atos. São sondas de cobertura, não uma análise universal de qualquer redação.
- Identificação ordinal de outras reclamadas pela capa, quando inequívoca; recuperação do requerimento de retificação da autuação e do contexto das partes no padrão do caso Leonardo, sem presumir deferimento.
- Remoção de frase genérica de comparecimento do bloco de regularização quando precedente à ordem. Mantido relatório único, sem aba alternativa, mesma configuração da API e plugin 0.1.50.
- `general-coverage-check.cjs` exercita a ata Ana Paula, variantes numéricas, casos negativos, recuperação e idempotência, a ata Leonardo e sondas de categorias adicionais. Os 33 scripts anteriores continuam no fluxo; 34 scripts executados com sucesso nesta versão, além do calendário. Os scripts históricos não equivalem a testes reais de toda a API com a nova camada.

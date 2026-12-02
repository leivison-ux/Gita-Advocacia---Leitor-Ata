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

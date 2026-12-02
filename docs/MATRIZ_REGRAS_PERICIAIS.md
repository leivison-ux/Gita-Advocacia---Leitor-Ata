# Matriz geral de regras periciais — V9.0

Referência: plugin V0.1.50. Inventário para regressão; não é declaração de cobertura integral.

| ID | Variação | Controle | Casos relacionados (não exaustivos) |
|---|---|---|---|
| P01 | Perícia técnica de insalubridade | 6–9 | tests/daniel-check.cjs, tests/josenita-check.cjs |
| P02 | Perícia médica | 6–9 | tests/josenita-check.cjs, tests/eliane-check.cjs |
| P03 | Perícia ergonômica | 6–9 | tests/eliane-check.cjs |
| P04 | Perícias técnica e médica simultâneas | 6,8,9 por perito | tests/josenita-check.cjs, tests/eliane-check.cjs |
| P05 | Um perito com múltiplos objetos | identificar objetos | tests/eliane-check.cjs |
| P06 | Perito nomeado | 6 | tests/daniel-check.cjs, tests/josenita-check.cjs |
| P07 | Perito a sortear | 6,8 | Mapeada; teste individual a confirmar |
| P08 | Aceitação pendente | 6,8 | Mapeada; teste individual a confirmar |
| P09 | Data de diligência expressa | 6 | Mapeada; teste individual a confirmar |
| P10 | Data a informar | 6 | tests/daniel-check.cjs, tests/josenita-check.cjs |
| P11 | Comunicação da diligência em prazo | 6 | tests/josenita-check.cjs |
| P12 | Antecedência mínima | 6 | tests/victoria-check.cjs |
| P13 | Confirmação do local | 6 separado | Mapeada; teste individual a confirmar |
| P14 | Quesitos obrigatórios | 7 | tests/josenita-check.cjs |
| P15 | Quesitos facultativos | 7 | tests/daniel-check.cjs |
| P16 | Quesitos concomitantes à réplica | 7 | tests/francineide-check.cjs, tests/josenita-check.cjs |
| P17 | Documentos obrigatórios | 7 separado | tests/larissa-check.cjs, tests/eliane-check.cjs |
| P18 | Documentos antes da diligência | 7 | tests/eliane-check.cjs |
| P19 | Exibição de EPI/documentos na diligência | 6 | tests/francineide-check.cjs |
| P20 | Laudo com data expressa | 8 | tests/herica-check.cjs, tests/eliane-check.cjs |
| P21 | Laudo após exame | 8 | tests/josenita-check.cjs, tests/marcia-check.cjs |
| P22 | Laudo após intimação | 8 | Mapeada; teste individual a confirmar |
| P23 | Laudo sem marco inicial | 8 | tests/daniel-check.cjs, tests/victoria-check.cjs |
| P24 | Laudo sem prazo definido | 8 acompanhamento | Mapeada; teste individual a confirmar |
| P25 | Manifestação com prazo expresso | 9 | tests/herica-check.cjs, tests/eliane-check.cjs |
| P26 | Manifestação após futura intimação | 9 | tests/larissa-check.cjs, tests/josenita-check.cjs |
| P27 | Ausência de manifestação ou intimação futura | nota após 8; omitir 9 | tests/daniel-check.cjs |
| P28 | Esclarecimentos condicionados à impugnação | 9 separado | tests/larissa-check.cjs |
| P29 | Esclarecimentos em prazo subsequente | 9 separado | tests/josenita-check.cjs |
| P30 | Ciência após esclarecimentos | 9 separado | tests/josenita-check.cjs, tests/marcia-check.cjs |
| P31 | Nova manifestação após esclarecimentos | 9 separado | Mapeada; teste individual a confirmar |
| P32 | Razões finais após esclarecimentos | 4 | tests/larissa-check.cjs |
| P33 | Audiência de encerramento para acompanhar perícia | AUDIENCIA | tests/larissa-check.cjs |
| P34 | Instrução a designar após perícia | AUDIENCIA | tests/marcia-check.cjs |
| P35 | Pedido de perícia pendente | não gerar 6–9 | tests/eduardo-check.cjs |
| P36 | Perito apenas na capa | não gerar 6–9 | Mapeada; teste individual a confirmar |
| P37 | Nomeação, quesitos e laudo no mesmo parágrafo | 6,7,8 independentes | tests/daniel-check.cjs |
| P38 | Ordens iguais para peritos distintos | 6,8,9 independentes | tests/josenita-check.cjs, tests/eliane-check.cjs |

## Invariantes

- Identificar ordem efetivamente deferida antes de criar controle.
- Identidade de perito distinta impede deduplicação nos itens 6, 8 e 9.
- Compartilhar quesitos apenas se a ordem e prazo forem idênticos; informar abrangência.
- Separar prazo judicial de acompanhamento interno.
- Preservar contatos e fonte; não inventar marcos.
- Auditoria de cobertura sinaliza possíveis omissões nas construções reconhecidas; não garante cobertura de toda redação.

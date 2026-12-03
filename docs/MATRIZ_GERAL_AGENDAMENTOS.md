# Matriz geral de agendamentos — V9.4 / plugin 0.1.50

Esta matriz complementa `MATRIZ_REGRAS_PERICIAIS.md`. A tabela indica a cobertura da nova camada, não implica garantia de classificação universal. O texto judicial original é preservado; datas expressas e regras de dependência têm prioridade. A fonte, não o resumo da IA, é a evidência de obrigação.

| Grupo | Variação | Tratamento | Teste/referência |
|---|---|---|---|
| Numerais | 2 / 02 / dois / 2 (dois) / dois (2) | Normalização de reconhecimento, sem alterar citação | general-coverage-check |
| Numerais | vinte e quatro / quarenta e oito horas | Reconhecer unidade; conferir marco e hora, sem inventar vencimento | general-coverage-check |
| Numerais | três meses | Reconhecer meses, não converter arbitrariamente em dias | general-coverage-check |
| Numerais | 2 (três) | Não presumir equivalência | general-coverage-check |
| Regularização | Prazo simples e comum em dias | Recuperação conservadora de ordem expressa e ausência de dependências | general-coverage-check |
| Regularização | Eventual/condicional | Preservar ordem expressa | ana-cristina-check, josefa-check |
| Regularização | Complementação documental vinculada | Manter agrupamento e data expressa | josefa-check |
| Regularização | Impugnação subsequente da representação adversa | Preservar controle consolidado anterior | cristiane-check |
| Razões finais | Em dois dias / prazo comum / facultada complementação | Recuperar ordem simples; calcular dias pelo calendário | general-coverage-check, simone-check |
| Razões finais | Remissivas/reiterativas sem prazo | Não criar novo prazo | simone-check, general-coverage-check |
| Razões finais | Prazo exclusivo de parte adversa | Não recuperar como prazo comum | general-coverage-check |
| Razões finais | Condicionadas a réplica/esclarecimentos | Não sobrescrever dependência; preservar tratamento anterior | larissa-check |
| Perícias | Nomeação, comunicação, quesitos, laudos, manifestação, esclarecimentos | Matriz pericial anterior, sondas adicionais de cobertura | josenita-check, vicentina-check |
| Outros | Documentos, custas, previdenciário | Sondas de possível ausência de categoria; não inventar obrigação | karlleson-check, josefa-check |
| Acordo | Pagamento homologado | Sonda de possível ausência; preservação do tratamento anterior | general-coverage-check, leandro-acordo-check |
| Acordo | Propostas rejeitadas | Não gerar obrigação de pagamento | general-coverage-check |
| Audiência | Designação ou redesignação efetiva | Sonda de ausência do controle; preservar data, hora e tipo | general-coverage-check, victoria-check |
| Audiência | Simples retorno à origem | Não gerar nova audiência | ilnara-check, general-coverage-check |
| Sentença | Julgamento com intimação posterior | Registro informativo; sonda de ausência | general-coverage-check, camila-check |
| Partes | Ordinais identificáveis na capa | Complementar identificação de outras reclamadas | general-coverage-check |
| Partes | Pedido de inclusão/exclusão sem deferimento expresso | Preservar pedido e posição sem mudar polo | general-coverage-check (Leonardo) |
| Partes | Alteração efetivamente deferida ou ambígua | Preservar decisão da fonte na extração; não inferir com base só na capa | instruções da API; cobertura determinística parcial |
| Relatório | Divergência entre resumo e controles | Sinalizar inconsistência reconhecida na fonte | general-coverage-check |
| Interface | Relatório único | Nenhuma aba ou relatório alternativo enviado | vicentina-check |

## Limites
As sondas têm padrões explícitos; podem não detectar construções novas e podem sinalizar para conferência. Não substituem validação de prazo no PJe. Meses e horas com marco indefinido não têm cálculo automático novo nesta versão. O banco de regressão contém casos específicos; ainda não cobre todas as combinações. A compilação e a chamada real à API dependem da validação no GitHub/Vercel.

# Snapshot versionado das regras

`formatacao-atas.md` é a cópia integral do arquivo de formatação do plugin 0.1.50, extraída do overlay `ata_julgamento_050.zip` (release confirmada pelo Plugin Creator). Os demais conhecimentos estão no prompt existente e nas funções do GITAÍ. O snapshot integral das outras duas skills não foi incorporado: a transferência do arquivo completo do plugin falhou no ambiente atual.

A cada atualização, exportar os arquivos autorizados da nova release do plugin para esta pasta (`formatacao-atas.md`, `analisar-ata.md`, `feriados-mgi.md`), revisar conflitos entre versões, executar `npm run sync:rules` e atualizar `lib/version.ts`. O gerador incorpora os arquivos em `lib/plugin-rules.ts` com hash SHA-256, sem precisar de leitura do sistema de arquivos no runtime da Vercel. O pipeline verifica se a geração está em dia. Isso é sincronização versionada por exportação, NÃO consulta automática da release remota.

Não incluir tokens de acesso, links assinados, segredos ou PDFs de clientes nesta pasta.

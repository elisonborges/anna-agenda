# Homologação institucional — AnnA Agenda

## Evidências técnicas
- Banco central: tabelas de agenda diária, histórico, atribuições, comunicação, distribuição, notificações, roteiros e reprografia presentes.
- PostgreSQL: EXPLAIN das consultas de compilação e fila de impressão executado com sucesso, sem alterar registros.
- Rotas de acesso, pessoas e estudo identificadas no Worker.
- Roteiros sem RLS: consulta de grants exibiu apenas o proprietário; não equivale a teste de autorização por perfil.
- Correção de interface: limpar dados ao trocar instituição, bloquear operações concorrentes e invalidar conferência após trocar seleção.

## Roteiro manual (a executar em ambiente isolado)
Usar escola fictícia, duas turmas, dois docentes, coordenação e perfis distintos. Não disparar e-mails reais. Não ativar IA paga.

| Teste | Resultado esperado | Situação |
|---|---|---|
| Master cadastra escola e habilita Agenda | Escola aparece apenas nos acessos autorizados | Pendente |
| Admin vincula docentes e disciplinas | Cada docente vê seus vínculos | Pendente |
| Professor salva, reabre e envia | Rascunho persistente e envio bloqueia edição | Pendente |
| Outro docente tenta acesso | Registro alheio não é retornado | Pendente |
| Coordenação devolve e aprova | Histórico, original e revisão preservados | Pendente |
| Compilar por turma e data | Apenas aprovados; pendências sinalizadas | Pendente |
| Liberar e reabrir documento | Snapshot persistente e fila sem duplicidade | Pendente |
| Imprimir em A4 e confirmar cópias | Sem truncamento, histórico de cópias | Pendente |
| Trocar instituição e simular erro de rede | Dados anteriores não permanecem na tela | Pendente |
| Roteiros, comunicados e distribuição | Fluxos institucionais e permissões corretos | Pendente |

## Limites
Não houve sessão autenticada, teste físico, envio de e-mail, migração de dados ou validação de IA. Verificar implantação Cloudflare antes do teste. O perfil exclusivo de reprografia foi implementado utilizando o papel central technician, limitado à fila da Agenda. Homologação autenticada e implantação do Worker permanecem pendentes. O PDF autônomo A4 foi implementado no navegador; sua homologação visual e autenticada permanece pendente.

## PDF A4 autônomo
- Exportação local da compilação conferida, de snapshots liberados (individual ou lote) e da caixa editorial autenticada; não usa servidor, CDN ou serviço pago.
- Preserva a impressão anterior. O download não altera a fila, o histórico ou a quantidade de cópias confirmadas.
- Fonte PDF padrão com codificação WinAnsi para português; para caracteres fora desse conjunto, a interface orienta usar a impressão original, sem substituição silenciosa.
- Verificações de estrutura realizadas com dados sintéticos: três tipos de documento, acentos, conteúdo extenso, múltiplas páginas e offsets xref; visualização em leitor PDF, download no navegador e impressão física ainda pendentes.

### Perfil Reprografia
- Permissão individual Agenda e vínculo técnico ativo na instituição; não altera papéis de outros módulos. Nenhum vínculo técnico com Agenda liberada foi encontrado antes da alteração.
- Servidor: GET/PATCH apenas em print-jobs, POST de liberação e demais rotas pedagógicas negados ao técnico; instituição verificada antes da consulta. Coordenação mantém permissões existentes.
- Validar com contas de teste: técnico autorizado, técnico revogado, professor, coordenador, tentativa de troca de instituição, download e registro incremental de cópias. Não homologado com contas reais.

### Acompanhamento institucional
- Consulta somente leitura, escopo institucional e perfil de gestão verificados no servidor; período máximo de 366 dias.
- Indicadores reais de agendas diárias, docentes com lançamentos, roteiros, comunicados, e-mail, caixa editorial e reprografia; sem tabelas novas. Relatório imprimível.
- Critérios: agenda por data da aula; roteiros/comunicados por atualização; distribuição por agendamento; reprografia por liberação, com cópias acumuladas até o momento. Estados atuais, não históricos; disciplinas sem lançamento não computadas. Lista de docentes limitada a 200, com total integral.
- Consulta executada com instituição fictícia, sem dados pessoais ou alterações. Validação autenticada, dados não vazios, isolamento entre instituições e impressão ainda pendentes.

### Central de notificações e pendências
- Tarefas calculadas em tempo real, sem duplicar dados: prazos de roteiros, rascunhos/devoluções da agenda diária, revisão, impressão e documentos recebidos não lidos. Não infere prazos inexistentes.
- Professor: próprios lançamentos e disciplinas; gestão: pendências institucionais; técnico: apenas impressão. Notificações existentes são individuais, com marcação de leitura. A central não altera o agendamento de lembretes nem ativa e-mails.
- Links levam à instituição e ao registro quando presente nas listas dos módulos; registros fora das listas limitadas ou indisponíveis recebem aviso. Tarefas limitadas a 200, totais integrais; notificações recentes limitadas a 100.
- Consulta SQL testada com instituição fictícia (zero registros), sem alterações. Homologação com dados não vazios, sessões autenticadas, links, permissões e deploy ainda pendentes.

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

### Consolidação para produção — 30/11/2026
- Frontend consolidado no commit 2daa070: GitHub Pages confirmou sucesso na execução 46551697555.
- Backend consolidado na branch feature/auditoria-integracao-v090, commit f2e76aa (PR anna-one #249). Mantida a branch de implantação existente para não mesclar históricos divergentes dos demais módulos.
- Workflow deploy-worker-auditoria.yml atualizado no commit 136e92d: valida sintaxe, testes de autenticação/CORS/períodos e rotas protegidas antes/depois do deploy. Execução 46552191053 iniciada; consulte o resultado em https://github.com/elisonborges/anna-one/actions/runs/46552191053.
- Banco: 11 tabelas da Agenda confirmadas; 9 com RLS habilitado. Nas duas tabelas de roteiros sem RLS, os grants consultados são exclusivamente do proprietário neondb_owner. Isso não substitui teste de autorização autenticada; nenhuma alteração estrutural efetuada nesta etapa.
- Lembretes internos respeitam permissões institucionais; envio de e-mail de notificações exige AGENDA_NOTIFICATION_EMAIL_ENABLED=true; distribuição e IA permanecem dependentes de suas configurações explícitas.
- A homologação funcional autenticada com perfis distintos, dados fictícios não vazios, isolamento e impressão física continua necessária. Não registrar aprovação sem evidência.

### Homologação funcional isolada — 30/11/2026
- Testes automatizados em PostgreSQL descartável, 18 tabelas derivadas do esquema central, duas instituições fictícias e seis perfis, JWT Ed25519 assinados com chave exclusiva de teste; sem contas reais nem envio externo.
- Correções: docente pode reenviar disciplina pendente/devolvida na fase de revisão; data de prova opcional pode ser omitida. Frontend 6c8bcef; backend PR #250 e correção 483c5da.
- RLS habilitado e confirmado nas duas tabelas de roteiros do banco central (sem FORCE, preservando o acesso do proprietário); migração versionada em anna-one d1bac41. Nenhum registro real foi modificado.
- Workflow com banco local e execução obrigatória antes do deploy: https://github.com/elisonborges/anna-one/actions/runs/46553547473. Primeira tentativa bloqueou o deploy ao detectar data opcional; correção publicada no repositório e reexecução solicitada. Consultar resultado final da execução.
- Ainda necessária validação manual do login real Neon, navegador, PDF visual e impressão física. Teste isolado não substitui homologação do ambiente produtivo autenticado.

## Atualização de encerramento técnico — 22/12/2026
As evidências e estados acima são registros históricos, não o status atual. Consultar os documentos das etapas 1–7 para as versões consolidadas. As etapas 1–6 estão publicadas, com regressões autenticadas em banco descartável, navegador simulado, proteção de escopo e restauração isolada verificadas. A etapa 7 acrescenta regressões de retorno e links. A validação real de contas, impressão, Resend, custódia de backup e piloto 2027 continua pendente; não foi executada com dados institucionais reais. A meta de desempenho de 500 usuários permanece em aberto. Não retirar dados nem considerar a homologação institucional aprovada sem a evidência correspondente.

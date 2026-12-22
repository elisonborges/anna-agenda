# AnnA Agenda — etapa 12: datas e auditoria da integração AnnA Display

Referência fornecida por Elison: `14_AnnA_Agenda_Educacional_Atualizacao.pdf`, 29/11/2026, 1 página, documento complementar ao Plano Diretor Display v1.3. O PDF descreve planejamento e critérios da integração, não um modelo gráfico de formulário A4.

## Formatação brasileira
Datas estruturadas exibidas em Agenda, prévias, roteiros, comunicados, caixa editorial, distribuição, reprografia e PDF passam a usar dd/mm/aaaa. Carimbos de data/hora usam pt-BR e o fuso America/Fortaleza. Datas de aula são datas civis; não são convertidas para UTC. Campos e calendários de entrada, filtros, payloads de API, snapshots e dados históricos preservam o ISO utilizado internamente. Texto pedagógico livre não é reescrito. Em comunicados, datas estruturadas no início de linhas de eventos também são exibidas no padrão brasileiro.

## Conferência dos itens do documento
| Item do planejamento | Situação verificada |
|---|---|
| Login e cadastro centralizados; Master autoriza | Implementado no Portal e Agenda, inclusive autenticação e escopo institucional validados na homologação. |
| Business como núcleo financeiro; não criar financeiro concorrente | Sem financeiro novo na Agenda. O Worker consulta a permissão efetiva da instituição superior em `business.master_effective_institution_modules`. |
| Calendário, eventos e comunicados internos; manutenção da reprografia | Implementado na Agenda. Homologação simulada e arquivos A4 validados; impressão física pendente. |
| API/eventos Agenda → Connect → Display | Não localizado no código publicado. O Connect contém cadastro de sistemas e mapeamento institucional; a relação `c16` Connect→Agenda continua marcada como planejada no registro. Não equivale a um barramento de calendário/avisos. |
| Display com widgets/cenas e agenda de telas | Infra de widgets, cenas, associação e agendamento existe no Display. Os arquivos de widget, API e Studio inspecionados não incluem fonte específica Agenda. Integração não homologada. |
| Filtros opcionais por unidade, horário, tela e RBAC | Escopo de instituição e filtros próprios da Agenda existem; Display tem agendamento próprio. Falta autorização e filtro específicos para a publicação Agenda→tela. |
| Calendário correto | Calendário e exceções validados internamente com dados fictícios, ainda não sincronizados no Display. |
| Aviso expira | Não localizado mecanismo demonstrado de expiração/revogação dos comunicados da Agenda no Display. |
| Dados de alunos não expostos | O fluxo interno tem controle de acesso e não foi aberto ao público neste ajuste. Critério de não exposição em telas não pode ser aceito antes da integração e dos testes específicos. |
| Preservação, custo e auditoria | Nenhuma base ou infraestrutura nova; ajuste visual sem alterações de dados, credenciais ou caminhos de impressão. |

Evidências:
- Agenda: `arquivo-historico/`, `central-distribuicao/`, `comunicacao-escolar/`, `calendario-letivo/`, `reprografia/`, `assets/agenda-access.js`.
- [Worker Agenda publicado](https://github.com/elisonborges/anna-one/tree/1a06ec37a31c073f7930d545a282835ca6bf8c96/worker-auditoria/src): controle central e filas, sem fonte/evento externo específico para Display.
- [Connect registry](https://github.com/elisonborges/anna-one/blob/main/connect/registry.json) e [mapeamento institucional](https://github.com/elisonborges/anna-one/blob/main/connect/backend/anna-connect-institutions.ts).
- [Display widgets](https://github.com/elisonborges/anna-display/blob/main/widgets.js), [widget-core](https://github.com/elisonborges/anna-display/blob/main/functions/widget-core.js), [API Display](https://github.com/elisonborges/anna-display/blob/main/functions/api/display.js), [Studio](https://github.com/elisonborges/anna-display/blob/main/app.js).

## Próxima etapa recomendada
Implementar integração aditiva de conteúdos aptos à exibição: tipos calendário, evento e aviso, somente campos públicos aprovados, autorização por instituição/unidade/tela, início e término, expiração e revogação fail-closed. Connect propaga eventos idempotentes com auditoria; Display consome widget de leitura com escopo de dispositivo. Testar isoladamente calendário, aviso expirado, revogação, segregação e ausência de nomes/dados de alunos antes da publicação. Preservar a operação e as formas de impressão já implantadas.

Esta etapa não ativa publicação em telas externas nem migração de dados.

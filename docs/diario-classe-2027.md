# AnnA Diário de Classe — P0 — a partir de 2027

## Escopo
Módulo da AnnA Agenda. Reutiliza as atribuições e os lançamentos existentes em `agenda_daily_entries`. Cada data e atribuição possui um registro de origem; o professor confirma explicitamente o conteúdo ministrado e a quantidade real de aulas (1 a 20 por data). O conteúdo sugerido aproveita conteúdo trabalhado e atividade em classe; não incorpora dever de casa automaticamente. Não utiliza IA, frequência, notas ou dados individuais de alunos.

A confirmação é independente da aprovação editorial, pode ser corrigida pelo docente responsável, mantém histórico e sinaliza alterações posteriores na origem. A gestão consulta os registros confirmados e as datas pendentes, sem confirmar em nome de terceiros. Rascunhos de outros professores não são expostos no diário. Confirmações de datas futuras e de 2026 ou anteriores são bloqueadas no servidor. Atribuições inativas ficam disponíveis para consulta, mas não para confirmação.

O painel lista datas existentes e totaliza aulas confirmadas. Ainda não identifica dias letivos sem agenda, nem certifica carga horária, frequência ou o diário oficial.

## Implantação
Branches `feature/agenda-diario-classe-2027` em anna-agenda e anna-one. Não mesclar ou executar migração sem autorização de publicação. Primeiro validar o schema e testes em PostgreSQL descartável; após aprovação, aplicar `worker-auditoria/migrations/agenda-class-diary.sql` no banco central, publicar Worker e somente depois disponibilizar frontend. RLS habilitado nas duas novas tabelas pela migração. Não há migração retrospectiva nem serviço pago.

## Critérios de homologação
- Docente: pré-preenchimento, quantidade real, confirmação explícita, revisão e histórico; impedir data futura/ano anterior a 2027.
- Gestão: consulta por ano/turma/atribuição; sem alteração em nome do docente.
- Isolamento institucional e de autoria; reprografia sem acesso ao diário.
- Confirmar que mudança na Agenda não sobrescreve confirmação anterior.
- Navegação no celular e desktop; testes autenticados e banco descartável antes de produção.

## Próximos incrementos
P1: complementação/importação de registros a partir de 2027 e recuperação de lacunas, sempre com confirmação.
P2: calendário letivo, grade de horários, dias sem lançamento, reposições, carga horária prevista.
P3: diário anual e por período, exportação PDF A4, Word, Excel e modelos institucionais; fechamento formal em incremento posterior.
P4: replicação supervisionada entre turmas.
P5: conferência, pendências, fechamento e reabertura auditada.
P6: planejamento e habilidades curriculares.
P7: IA opcional para organizar textos, sem inventar aulas.
P8: integração autorizada com sistemas externos.

## P1 — Complementação e importação
- Lançamento manual de aula efetivamente realizada, ou CSV UTF-8 separado por ponto e vírgula (cabeçalho `data;aulas;conteudo`), com modelo baixável e conferência antes de gravar.
- Lotes de 1 a 100 datas distintas, do ano selecionado a partir de 2027, não futuras; quantidade inteira de 1 a 20 aulas por data; conteúdo obrigatório, até 12.000 caracteres por linha. Arquivo até 2 MB.
- Somente a atribuição ativa do docente autenticado pode receber importação. A mesma transação cria um rascunho na Agenda, confirmação no diário e registros de auditoria. Não envia à revisão, não dispara e-mails e não sobrescreve datas existentes, inclusive rascunhos. Datas existentes devem ser conferidas pelo registro original. Importação repetida é idempotente em relação às datas.
- Testes de integração cobrem CSV/manual, autoria, datas inválidas/futuras/repetidas, preservação de confirmação anterior e histórico. A homologação de interface e de login real permanece necessária.
- Word, Excel nativo e PDF como entradas ficam para incremento posterior; CSV é suportado por planilhas comuns e não exige serviço externo.

## P2 — Calendário letivo e grade de horários
- A gestão configura período letivo de cada instituição/ano (2027–2100), grade semanal por atribuição (até 20 intervalos por dia, com início/fim e sem sobreposição), feriados/recessos e reposições que seguem a grade de outro dia da semana. Não há feriados presumidos.
- Exceção individual por data permite substituir horários ou cancelar aulas da atribuição. Fechamento institucional tem precedência. Uma grade vazia salva explicitamente representa zero aulas previstas; ausência de configuração não gera previsão ou cobrança.
- A previsão apresenta quantidade de aulas e minutos previstos no período, quantidade prevista até hoje, aulas confirmadas, datas sem lançamento, sem confirmação, com quantidade inferior/excedente, registro sem previsão e datas futuras. Minutos são previstos, não duração efetivamente realizada. Não certifica carga horária legal.
- Docentes consultam suas atribuições e podem abrir a complementação manual em uma data sem registro; não são criados lançamentos fictícios. Gestão configura e consulta; reprografia não tem acesso. Configurações de calendário/grade têm histórico auditável, RLS e escopo institucional. A grade semanal é uma referência para todo o período; alterações pontuais são tratadas por exceções (não há vigência de grades múltiplas ainda).
- Migração aditiva: worker-auditoria/migrations/agenda-diary-calendar.sql. Testes automatizados em PostgreSQL isolado e testes unitários de calendário, feriado, reposição, autorização e cálculos. Homologação visual/autenticada real continua necessária.

## P3 — Relatórios e exportações
- Relatório por instituição, ano (a partir de 2027), atribuição, periodicidade mensal, bimestral, semestral ou anual, com prévia responsiva. Períodos civis; etapas pedagógicas personalizadas da escola e modelos específicos ficam para evolução posterior.
- Reutiliza as rotas protegidas do diário e calendário, sem nova tabela, API, migração ou serviço pago. Os dados de ambos devem pertencer à mesma atribuição, instituição e ano. A consulta é de acompanhamento, não snapshot oficial ou fechamento.
- Exporta somente o conteúdo confirmado pelo docente, com datas, quantidade de aulas, identificação institucional e sinalização de alteração posterior da Agenda. Pendências e divergências ficam em seção separada. Previsões e minutos são exibidos somente quando calendário e grade estiverem configurados; não presumem duração efetivamente ministrada.
- PDF direto A4 com paginação e impressão/salvar PDF pelo navegador (alternativa para caracteres fora da codificação WinAnsi); DOCX e XLSX nativos em OOXML/ZIP, gerados localmente. XLSX com abas Resumo, Aulas confirmadas e Pendências; conteúdos tratados como texto, não fórmulas. Sem upload dos dados a terceiros.
- Workflow de teste gera arquivos fictícios, valida filtros e totais, abre PDF com Poppler, DOCX com python-docx, XLSX com openpyxl e verifica XML/CRC, acentos e texto que aparenta fórmula. Não equivale à homologação visual em Word/Excel/navegador ou impressão física. Não inclui assinatura oficial, notas ou frequência.

## P4 — Replicação entre turmas
- Origem: aula confirmada pelo próprio docente, da mesma instituição e ano letivo, a partir de 2027. Destinos: outras atribuições ativas do mesmo professor e disciplina (comparação sem distinção de maiúsculas), até 50 por operação.
- Conteúdo pré-preenchido e editável por turma; datas e quantidades informadas individualmente, sem presumir realização. Confirmação individual e conferência final explícitas. Datas futuras e duplicidades no lote rejeitadas.
- Transação única: cria rascunhos da Agenda, confirmações do Diário e histórico com identificador da aula de origem. Datas já existentes são preservadas e retornadas ao usuário; destinos não autorizados bloqueiam o lote inteiro. Não envia para revisão ou e-mail. Não modifica a origem. Sem novas tabelas ou custos.
- Testes isolados de autorização, duplicidades, preservação, origem, auditoria e personalização. Homologação de interface com sessão real permanece necessária.

## P5 — Conferência e fechamento institucional
- Períodos civis mensais, bimestrais, semestrais e anuais a partir de 2027. Professor responsável encaminha período terminado, com calendário e grade configurados e sem lacunas, divergências de quantidade, registros sem confirmação ou alterações posteriores da Agenda ainda não reconfirmadas. Gestão aprova ou devolve com justificativa e reabre com justificativa. Fechamento maior pode consolidar menores já fechados; sobreposição parcial ou período maior protegido impede reabertura do menor.
- Bloqueio transacional no banco de novos registros, edição, confirmação, importação, replicação e exclusão nas datas encaminhadas/fechadas. Configuração do calendário/grade pode mudar datas abertas, mas não horários previstos das datas protegidas. Identidade da atribuição protegida. Lock transacional por instituição e ano; RLS em duas novas tabelas. Sem alterações retrospectivas.
- Snapshot do conteúdo confirmado, identificação, previsão, totais e pendências preservado no encaminhamento. Histórico com ação, responsável, data, justificativa, estado e revisão; reenvio gera nova versão. PDF, DOCX e XLSX das versões aprovadas identificam situação histórica e versão; não equivalem a assinatura digital certificada ou declaração de frequência/notas. A tela de relatórios continua exibindo acompanhamento em tempo real, não o snapshot fechado.
- Migração aditiva worker-auditoria/migrations/agenda-diary-closures.sql. Validar em banco isolado antes da produção. Homologação visual e de login real pendente. Períodos letivos personalizados, integração da fila geral de pendências e assinatura formal ficam para evolução posterior.

## P6 — Planejamento curricular e BNCC
- Planejamento por atribuição e ano letivo, período, objeto do conhecimento, competências, estratégias, aulas previstas e habilidades com referencial BNCC, complemento de Computação ou currículo local. Até 200 itens por atribuição, 30 habilidades por item. Códigos e descrições informados e conferidos pelo docente; não é catálogo oficial integral nem validação semântica automática. Referências: https://basenacionalcomum.mec.gov.br/a-base e https://basenacionalcomum.mec.gov.br/historico/ (Resolução CNE/CEB 1/2022).
- Docentes vinculam até 20 itens a cada aula confirmada, com confirmação explícita; gestão consulta e pode planejar, mas não confirma em nome de terceiros. Cobertura por item e habilidades distintas, comparando planejado e trabalhado. Não mede domínio discente. Uma aula pode cobrir mais de um item; totais por item não são somáveis.
- Reutilização de itens do ano anterior, mesma instituição, professor, série e disciplina, como novo planejamento com datas conferidas. Não copia evidências de aulas. Itens vinculados não são editáveis até desvinculação autorizada; períodos protegidos bloqueiam mudanças no plano sobreposto e vínculos.
- Registros e histórico no banco com RLS. Snapshots de fechamento futuros incluem planejamento e vínculos curriculares; versões anteriores continuam intactas. Relatórios e versões fechadas exibem conteúdo curricular associado. Ausência de vínculo não bloqueia fechamento (adoção gradual). Sem IA, catálogo completo, avaliação de alunos ou custo adicional.
- Migração: worker-auditoria/migrations/agenda-diary-curriculum.sql. Testes isolados antes da migração, publicação do backend e frontend após validação. Homologação visual e sessão real ainda necessária.

## P7 — Assistente pedagógico opcional
- Assistente integrado ao Diário, planejamento curricular e fechamento, sem alteração de backend, banco ou permissões. Consulta exclusivamente APIs já autorizadas. Diagnóstico local identifica lacunas, quantidades divergentes, registros não confirmados, alterações posteriores, ausência de vínculo curricular, textos breves, possíveis intenções futuras e repetições; os últimos são alertas heurísticos, não erros obrigatórios. Não interfere no fechamento P5.
- Organização sem IA remove espaços e linhas excedentes sem acrescentar conteúdo. Sugestão curricular por correspondência de termos, apenas entre itens já cadastrados na atribuição, com termos em comum e indicação de período. Nenhuma associação automática ou certificação BNCC. Atalhos para revisão na aula, planejamento e conferência.
- IA generativa real opcional via Ollama local, endpoint fixo http://127.0.0.1:11434/api/chat, modelos permitidos qwen2.5:1.5b e qwen2.5:7b. Requer instalação pelo usuário, download do modelo, CORS restrito à origem oficial, OLLAMA_NO_CLOUD=1, bind loopback e autorização explícita a cada solicitação. Sem fallback remoto, sem credenciais no pedido, sem redirecionamento e sem armazenamento automático da sugestão. Não enviar dados pessoais/sensíveis de estudantes. Referências: https://docs.ollama.com/faq e https://docs.ollama.com/api/chat. Não instala nada nem ativa serviço no computador do professor.
- Modos revisão e proposta de planejamento futuro; saída editável e conferência obrigatória antes de copiar. O professor continua responsável por confirmar fatos e salvar no fluxo normal. A IA pode alucinar; não infere aula ministrada, não altera registros, não fecha períodos e não inventa códigos curriculares por design do prompt (não é garantia semântica). Limite de 6.000 caracteres por pedido; não corta registros silenciosamente. Cancelamento e limite de tempo. A assistência sem modelo permanece disponível em celulares e computadores incompatíveis.
- Testes unitários de organização, correspondência, diagnóstico, consentimento, limites e transporte loopback simulado; regressão de sintaxe e exportações. Integração com modelo instalado e permissão de rede local em navegador real ainda requer homologação física. Custo adicional de infraestrutura zero, sem API paga, com consumo local de memória, armazenamento e energia.

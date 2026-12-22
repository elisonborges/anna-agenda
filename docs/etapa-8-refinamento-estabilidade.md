# Etapa 8 — refinamento e estabilidade
22/12/2026 · preservação do plano e funções existentes.

## Revisora IA
A regra original acordada mantém a validação final humana, sem obrigar edição manual: a IA revisa ortografia, gramática, concordância e pontuação; a gestão pode aceitar integralmente, editar, restaurar o original ou devolver. A IA não modifica o conteúdo pedagógico, não confirma aulas e não libera impressão/distribuição. Não há chamada automática de provedor ao enviar uma agenda.
- Agenda diária, roteiro institucional e comunicação escolar: aprovação muda para “Aceitar sugestão sem editar” apenas se o texto apresentado coincide com a sugestão. Se editado ou restaurado, a opção humana volta. Na agenda diária, o histórico de decisão sinaliza aceite integral ou intervenção humana no campo de observação (original preservado).
- O Worker conserva o modo manual mesmo sem IA; valida estrutura, tamanho, campos vazios, referências numéricas/links, e-mails e negações. A validação não garante o significado semântico: ainda é necessária conferência editorial.
- Provedores configuráveis no servidor (OpenAI já existente; Groq como opção explícita para a Revisora original). Nenhum provedor novo foi ativado, nenhuma chave publicada, nenhum texto real enviado. Não há fallback ou cobrança automática. O modelo e a disponibilidade/cota precisam ser configurados e homologados pelo Master.
- Durante a revisão de roteiro/comunicado, controles conflitantes ficam bloqueados; o retorno de IA de outro escopo é descartado.
- O assistente do Diário (Ollama local opcional) é separado e não foi alterado.

## Desempenho
A consulta compacta da listagem da agenda diária e a consulta do Diário selecionado usam uma só consulta SQL por rota após autorização: vínculos próprios ativos, registros resumidos paginados e atribuição selecionada. O conteúdo do registro continua sob consulta individual, e a autorização é conferida a cada requisição. Sem alteração de dados ou esquema.

## Homologação e operação
As versões anteriores e suas evidências continuam válidas. As regressões usam instituições, contas e modelos de IA fictícios, sem ligação externa. Validação real com perfis, impressão física, recebimento Resend, chave/destino do backup integral e configuração/cota do provedor são ações de homologação dependentes da instituição. Não se ativa serviço pago, nem se exclui registro.

Resultado em ambiente local restrito (PostgreSQL 16.16, 1 núcleo para banco e 1 para cliente): 500 usuários, 1.500 requisições, 4.000→3.000 consultas (-25%), P95 2,949→2,657 s. Meta ≤2 s não atingida; 500 gravações sem falhas. 38 testes Worker incluindo PostgreSQL autenticado e três fluxos IA fictícios; 10 unitários/estáticos na interface e 13 suítes browser mais exportações. PDF A4 fictício conferido visualmente, sem impressão física. Nenhum texto foi enviado a provedor real.

# Etapa 3 — Fluxo editorial e reprografia

## Percurso
1. Professor: Minha Agenda → Agenda diária → atribuição/data. Salvar preserva o registro e mantém o editor aberto, inclusive fora do mês filtrado. Enviar à revisão bloqueia edição.
2. Coordenação: Registros → revisão humana → aprovar ou devolver com justificativa. O docente corrige e reenvia. A revisão por IA continua opcional e depende da configuração institucional.
3. Compilação A4: série, turma e data; prévia mostra registros aprovados, registros ainda não aprovados e atribuições ativas sem lançamento. Uma atribuição anual não prova aula em um determinado dia; confira a rotina antes de marcar a conferência. Não se gera aula automaticamente. Registros existentes não aprovados bloqueiam liberação.
4. Liberar à reprografia registra um snapshot imutável. A fila oferece atalhos para o documento na distribuição interna ou reprografia, mantendo a instituição. Roteiros e comunicados aprovados também oferecem esses atalhos.
5. Distribuição interna: selecionar documento, destinatários autorizados e horário, confirmar. Se qualquer destinatário estiver indisponível, nada é registrado; duplicidades não geram nova entrega. Operador exclusivo de reprografia não recebe documentos na caixa editorial. Filtros de turma consideram o ano do documento pedagógico.
6. Docente: Meus documentos → consultar/download PDF A4 → marcar explicitamente como lido. Seleção institucional e logout central.
7. Reprografia: imprimir/reimprimir ou baixar PDF não altera contagem. Registrar somente novas cópias realmente impressas, com confirmação. Se a resposta falhar, repetir a operação pendente na mesma tela usa o mesmo identificador, evitando contagem dupla. Para incerteza após fechar a página, conferir a fila antes de registrar novamente.

## Validação e preservação
Sem migração nem modificação de registros de produção, sem habilitar IA paga ou e-mail. Testes autenticados em PostgreSQL descartável verificam isolamento, retorno, liberação, entrega atômica, exclusão do perfil técnico e idempotência. Teste navegador simula a jornada de professor, coordenação, caixa interna e reprografia, em desktop e celular. Testes físicos de impressão, sessão real e envio Resend permanecem para homologação. A integração com calendário e horários, incluindo dias sem aula, será aprofundada na etapa 4.

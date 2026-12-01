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
Não houve sessão autenticada, teste físico, envio de e-mail, migração de dados ou validação de IA. Verificar implantação Cloudflare antes do teste. A geração autônoma de PDF e perfil exclusivo de reprografia ainda não estão implementados.

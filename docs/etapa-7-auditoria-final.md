# Etapa 7 — Auditoria de navegação e encerramento técnico
Data: 22/12/2026. Base: etapa 6, PR #43 (Agenda) e PR #335 (Portal/Worker).

## Correções
- O retorno editorial da entrada central não substitui mais uma instituição explícita indisponível por outra instituição. O erro orienta acessar o ambiente habitual; a sessão não é apagada. O servidor continua validando o escopo.
- Minha Agenda rejeita um identificador institucional de docente não autorizado, sem consultar atribuições de outra escola. A navegação sem identificador continua funcional. A troca manual autorizada e os links contextualizados foram preservados.
- Testes novos cobrem ambos os casos, incluindo retorno ao ambiente habitual, recarga e ausência de consultas a outra instituição. Verificação automática das referências estáticas de páginas e recursos integrada ao pipeline de identidade.
- Sem alteração de banco, controle de permissões, registros históricos ou infraestrutura. O Portal mantém sua página de apresentação e acesso central.

## Situação
O plano interno das etapas 1–7 está implementado; a homologação operacional com instituição piloto não deve ser confundida com validação automatizada. 
1. Testar contas reais Master, administração, coordenação, docente (duas instituições) e reprografia; verificar revogação individual, acesso e saída no navegador real.
2. Configurar 2027 na instituição, percorrer primeiro ciclo real (agenda, roteiro, comunicado, impressão física, diário e fechamento). Não inserir dados fictícios em produção.
3. Confirmar entrega Resend apenas após autorização da instituição; modelo Ollama local e integrações externas são opcionais e não ativados automaticamente.
4. Definir custódia de chave, localização independente de cópia integral e política de backup/retenção; janela Neon de 6 horas não é backup duradouro. Sem exclusão automática.
5. Meta P95 <= 2 s em 500 usuários simultâneos ainda não atingida no teste sintético. A etapa 5 reduziu consultas e volume; repetir carga após piloto com critérios realistas, sem sobrecarregar infraestrutura gratuita.

Os relatórios não conferem certificação de notas, frequência, carga horária ou assinatura oficial. O manual deve distinguir funções implementadas de pilotagem real e serviços externos condicionais.

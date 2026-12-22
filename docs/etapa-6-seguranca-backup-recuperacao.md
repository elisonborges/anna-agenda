# Etapa 6 — Segurança, cópia anual e recuperação

## Auditoria verificada em produção (22/12/2026)
- O banco central Neon mantém 25 tabelas operacionais da Agenda com RLS habilitada, sem políticas de acesso direto e sem privilégios explícitos para papéis não proprietários. A API autenticada continua sendo a fronteira de autorização. RLS não é forçada para o proprietário, portanto a validação da aplicação é indispensável.
- As 12 funções Agenda existentes são invocadoras, sem execução pelo papel PUBLIC. Não alteramos permissões globais do ecossistema.
- As contagens de nove tabelas operacionais principais (atribuições, agenda diária, diário, fechamentos, impressão, roteiros, comunicados, entregas e exportações) permaneciam zeradas. Nenhum registro, tabela, branch ou histórico foi removido.
- A configuração do projeto central informa uma janela de recuperação de 21.600 segundos (6 horas), limite lógico de 1 GiB e uma branch histórica da Agenda criada em 05/12, arquivada. Branch arquivada não equivale a backup externo testado. Nenhuma nova branch ou contratação foi criada.

## Cópia anual administrativa
Administração → selecionar instituição → Backup anual e histórico. Disponível somente ao Master ou administrador institucional habilitado, com nova autorização no mesmo SELECT do recorte anual. Coordenação, professor, reprografia e acessos revogados são bloqueados.

1. Gerar chave de recuperação de 32 bytes no navegador (ou usar chave existente adequada). Guardá-la em local protegido, separado do pacote; nunca compartilhá-la pelo GitHub ou chat.
2. Informar ano de 2027 a 2100 e selecionar a chave. Gerar cópia anual; a API consulta uma visão consistente da instituição e não grava registros.
3. O navegador comprime, cifra AES-256-GCM com nonce aleatório, autentica e confere SHA-256 e contagem antes de disponibilizar o .anna. O arquivo de chave não é enviado ao servidor.
4. Abrir o pacote na mesma página, com a chave e a instituição correspondente. Pacotes adulterados, chave incorreta, outra instituição, referências ausentes ou versão incompatível são bloqueados. O formato anterior continua consultável.
5. Até 20.000 linhas e 8 MiB de estimativa de JSON na consulta. Acima disso a API recusa a operação sem pacote parcial; utilizar o utilitário local. O leitor limita o tamanho descompactado a 100 MiB. O arquivo anual não é um dump completo; IDs de usuários são referências ao cadastro central.

O recorte v2 preserva lotes de atribuições e impressões/entregas de roteiros e comunicados originados no ano mesmo quando liberados depois. A comprovação de fechamento examina cobertura do calendário por intervalos fechados, inclusive um período anual civil que abranja o calendário escolar. Nenhuma comprovação autoriza retirada de registros.

## Recuperação integral e retenção
O utilitário local existente no repositório AnnA One continua usando dump PostgreSQL criptografado. Restauração só em destino local vazio denominado anna_restore_*, sem sobrescrever. Reforçada verificação de banco vazio, TLS verificado em conexões remotas e proteção RLS/execução PUBLIC da Agenda restaurada. Demais ACLs e autenticação gerenciada exigem revisão antes de qualquer uso; restauração local não equivale a publicação em produção.

Política operacional proposta: backup diário enquanto houver dados, antes de migrações/fechamentos, manter chave em custódia separada e cópia verificada independente, testar restauração mensal e após mudança relevante. A retenção institucional e legal deve ser aprovada antes de qualquer retirada. Nada é apagado automaticamente; nem histórico arquivado, nem branch, nem dados antigos. A janela de seis horas sozinha não é suficiente para proteção duradoura. A cópia integral real fora da infraestrutura e sua custódia dependem de local administrativo protegido; não foi criada cópia do banco compartilhado com outros módulos nesta etapa. Objetos R2 continuam condicionados à ativação e a backup de binários; não foi contratado armazenamento.

## Testes
Banco PostgreSQL descartável: autorização e isolamento em duas instituições, versão anual, lote de atribuições, impressão em outro ano, fechamento civil, rejeição de pacote parcial e preservação da origem. Navegador: criação de pacote criptografado, abertura com chave, escopo, adulteração/chave incorreta e revogação. Pipeline de recuperação executa dump e restauração integral em banco local isolado, compara contagens/digests, confirma RLS e restrição de funções e bloqueia restaurar sobre destino ocupado. Não utilizar dados fictícios em produção.

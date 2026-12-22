# Etapa 5 — P10.8: desempenho e economia de tráfego

## Diagnóstico e alterações
A extensão de estatísticas `pg_stat_statements` não estava instalada no banco de produção. Não foi criada, não houve reset de estatísticas nem carga em produção. A análise usou código e banco isolado com dados sintéticos. Cinco padrões verificados: colunas desnecessárias, paginação, consultas repetidas, agregação e duplicação de dados nas associações.

- Central Editorial: listagem mensal paginada transfere apenas identificação, turma, disciplina, data e situação; conteúdo integral é buscado ao abrir registro autorizado. Compatibilidade das rotas anteriores preservada.
- Diário: leitura de uma atribuição pode omitir a lista completa já consultada pelo navegador; visão anual reduzida é reutilizada somente na página, por até 30 segundos. Troca de escopo/ano, atualização e gravação invalidam a consulta. Nenhum dado de autorização é armazenado nessa memória.
- Worker: uma consulta de autorização para operações com instituição explícita, em vez de duas; permissões e vínculo são verificados a cada requisição. Lista institucional completa permanece no acesso apropriado.
- Cache opcional e limitado das chaves **públicas** Ed25519 por 30 segundos, apenas no Worker da Agenda; nenhuma sessão, JWT, usuário ou concessão é armazenada. Assinatura e expiração são verificadas em toda chamada, chave expirada não é usada se a atualização falhar. Os demais módulos mantêm o caminho anterior.
- Pendências: total e contagens aproveitam a mesma agregação SQL. Sem migração, novos índices, serviços pagos ou alterações de dados de produção.

## Carga medida
PostgreSQL 16.16 local descartável, 500 docentes fictícios, 90.000 lançamentos, 45.000 confirmações, pool de 8 conexões, buffers 128 MB. Três consultas simultâneas por docente (Agenda mensal, Diário mensal, pendências). Comparação do código anterior com o candidato publicado; a lista otimizada busca o conteúdo sob demanda. JWT realmente assinado, JWKS simulado local, sem latência de rede externa. Não é previsão de capacidade garantida no Cloudflare/Neon.

| Cenário | P95 antes | P95 depois | Falhas |
|---|---:|---:|---:|
| 200 usuários, banco e cliente no mesmo core | 1.847 s | 1.287 s | 0 |
| 500 usuários, banco e cliente no mesmo core | 3.559 s | 3.105 s | 0 |
| 200 usuários, 1 core banco + 1 core cliente | 1.600 s | 1.066 s | 0 |
| 500 usuários, 1 core banco + 1 core cliente | 3.139 s | 2.779 s | 0 |

Para 500 usuários: 5.500 → 4.000 consultas SQL (-27,3%); 27.927.088 → 19.466.588 bytes de resposta (-30,3%); payload de diário da gestão com 500 atribuições: 133.707 → 9.184 bytes (-93,1%). Bytes JSON medidos, não contabilidade de egress do provedor. O consumo de JWKS no lote quente caiu de 1.500 buscas simuladas para zero (um carregamento inicial no lote anterior). Latência real depende de rede, tamanho de textos, compute, arranque frio e outras cargas.

Testes adicionais no cenário com cores separados: 50 usuários sustentados por 10 s, 5.328 requisições, P95 171 ms; 500 gravações simultâneas, P95 434 ms; 50 gravações repetidas rejeitadas, sem sobrescrever. Histórico sintético preservado (90.000 → 90.500 registros exclusivamente por criação solicitada; 45.000 confirmações intactas). Revogação imediata e isolamento entre instituições verificados.

**Resultado:** as melhorias são significativas e seguras; a meta de P95 ≤2 s no pico de 500 usuários com três consultas simultâneas ainda não foi atingida, embora não haja falhas nesse teste. A latência de 200 usuários ficou abaixo da meta. Manter o objetivo de 500 em acompanhamento, sem declarar capacidade de produção garantida nem elevar plano.

## Repetição
Script `worker-auditoria/tests/agenda-performance-p10-8.mjs` e resultados JSON no repositório do Worker. Usar somente banco PostgreSQL vazio em loopback (agenda_test), `BASELINE_SRC` apontando ao código anterior (2460fdfee08cffbd1786b198cb438cdd35045616), pool 8 e uma restrição de CPU documentada. Testes normais do Worker e navegador também obrigatórios. Não utilizar URL de produção, conta ou dados reais.

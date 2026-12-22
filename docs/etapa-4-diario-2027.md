# Etapa 4 — Consolidação operacional do Diário de Classe 2027

Mantidos os recursos P0–P8 e as tabelas existentes, sem migração ou alteração retrospectiva.

- **Diário de Classe:** visão anual da previsão (somente totais, sem transferir a lista anual de datas) na atribuição escolhida. O filtro mensal dos registros permanece independente. Quando faltar calendário ou grade, não se presume aula. A indicação de data ou lançamento abre a confirmação correspondente ou a complementação manual.
- **Calendário:** registra alterações posteriores na Agenda e lançamentos sem previsão entre as pendências; cada divergência conduz à data correta do Diário. Feriados, reposições e exceções por atribuição continuam respeitados. A compilação editorial indica as aulas previstas no calendário ainda sem lançamento e as atribuições sem configuração, sem confundir menção editorial com confirmação de aula.
- **Central de pendências:** datas existentes de 2027 em diante, não futuras, sem confirmação ou com origem alterada, e períodos encaminhados/devolvidos/reabertos. Gestão vê as pendências institucionais; docente apenas as próprias; reprografia não tem acesso. Períodos protegidos não oferecem edição de aulas. Datas ainda sem lançamento constam no calendário, sem gerar registros automaticamente.
- **Fechamento:** atalhos preservam instituição/atribuição/periodicidade/índice exatos; pendências levam diretamente à data para conferência. Fluxo auditado de correção, encaminhamento, aprovação, devolução, reabertura e exportação de versões permanece protegido.
- **Relatórios:** pendências incluem alterações posteriores da Agenda mesmo sem grade configurada; se existir outra divergência na mesma data, ambas aparecem na mesma linha. PDF, Word e Excel continuam locais, sem reproduzir conteúdo não confirmado.
- **Segurança:** os sete ambientes do Diário com seletor institucional e a Central de Pendências rejeitam um vínculo explícito inválido, em vez de escolher outra escola silenciosamente. A replicação exige a instituição e a origem autorizadas no servidor. Nenhuma avaliação, nota ou frequência individual foi introduzida.

## Validação
Testes com banco PostgreSQL isolado e dados fictícios, navegação integrada em desktop e celular, cobertura da troca de instituição, período correto, relatórios, calendário e fluxo de fechamento. O calendário é referência para previsão, não certificação de carga horária ou frequência. Homologação com usuários reais e configuração da instituição piloto permanecem necessárias. A avaliação de carga e custo da infraestrutura gratuita continua na etapa 5.

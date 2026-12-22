# Etapa 2 — Administração institucional e Minha Agenda

## Operação
1. Entre exclusivamente pelo Portal AnnA One.
2. Na Administração, selecione a instituição/unidade autorizada. Os atalhos operacionais mantêm o identificador da unidade. A seleção inicial fica em branco, salvo retorno a uma instituição autorizada.
3. Master: Administração Master e Gestão central de usuários. Administrador institucional: Gestão central para cadastrar/importar usuários, convites, vínculos e permissões; acesso individual à Agenda na aba Usuários e permissões. Coordenação: rotina pedagógica e atribuições, sem gestão de contas.
4. Em Atribuições docentes, vincule professores já habilitados a turmas/disciplinas. Em Importar atribuições, use CSV ou Excel, confira o lote e confirme; os bloqueios impedem gravação parcial. Cadastro/importação de pessoas e atribuições são operações diferentes.
5. Em Minha Agenda, o docente consulta perfil conectado, instituições onde possui papel docente e atribuições ativas próprias. Trocar instituição limpa a lista anterior; respostas atrasadas não substituem a seleção atual. Ausência de vínculos orienta procurar a coordenação.

## Proteção
- O endpoint de pessoas exige Master ou administrador institucional com concessão individual efetiva à Agenda (ou escopo administrativo sem permissões individuais configuradas). Revogação explícita impede acesso direto, inclusive PUT. Contas Master não são alteráveis nessa rota.
- O módulo pai é conferido pela mesma visão de concessões efetivas usada na autorização central (inclusive direitos Business). Não se cria direito automaticamente.
- A lista própria de atribuições é somente leitura, restrita ao professor autenticado, instituição autorizada e vínculos ativos. Não retorna dados de colegas nem conteúdos.
- Nenhuma migração, alteração de dados reais ou serviço pago é necessária.

## Homologação
Testes locais de navegador e contratos; testes autenticados em PostgreSQL isolado no Worker. A homologação com contas reais da instituição e o piloto escolar ainda requerem confirmação operacional.

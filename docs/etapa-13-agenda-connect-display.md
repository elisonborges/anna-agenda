# AnnA Agenda — Etapa 13: avisos institucionais no Display

Implementação autorizada em 22/12/2026, conforme anexo **14_AnnA_Agenda_Educacional_Atualizacao.pdf** e auditoria da etapa 12. Preserva comunicação, impressão, revisão e calendário.

## Operação

1. Entre pelo Portal AnnA One. A Gestão da Agenda oferece **Avisos nas telas**; o Studio Display também oferece **Agendar aviso nesta tela** para dispositivos empresariais vinculados. Nunca compartilhe a chave individual da tela.
2. Master seleciona a instituição/unidade e habilita a integração. Nenhuma instituição é habilitada automaticamente.
3. Master ou administrador institucional com Agenda efetivamente liberada seleciona a unidade, canal e tela. A seleção do Studio inclui os três identificadores, sem credencial. O dispositivo deve existir, estar vinculado e autorizado no Display.
4. Selecione modelo, data e horário do evento (opcional), início e término da divulgação (máximo 31 dias), confira a prévia e confirme. Início/fim de aulas, feriados e dias sem aula exigem correspondência com o calendário institucional vigente.
5. Connect usa o vínculo interno do Worker central para retornar somente modelos, datas, horários e vigência às telas autenticadas. Não há endpoint público para o feed. Player lê a cada 15 s, com autorização do aviso de no máximo 20 s; expiração, revogação, unidade/tela desabilitada e desconexão removem o aviso. A mídia do Display não é alterada.
6. Revogue avisos no histórico. Desativação pelo Master cancela a geração vigente; reativar não republica avisos antigos. Histórico e auditoria persistem.

## Privacidade e escopo

Nesta etapa, nove modelos institucionais fixos. Não exporta texto livre, documentos, nomes, turmas, arquivos, contatos, e-mails, assinaturas ou informações pedagógicas. A exportação de comunicados personalizados exige futuro mecanismo específico de revisão e aprovação. A publicação é um registro deliberado separado: alteração das datas do calendário invalida avisos de calendário anteriores, nunca publica automaticamente novos. Não há publicação real durante a homologação. Não confundir janela autorizada com confirmação visual da televisão.

## Evidências

- Backend: 46 testes locais em PostgreSQL descartável, incluindo autorização, duplicidade, isolamento por unidade/canal/tela, expiração, revogação, calendário alterado e bloqueio de campos livres.
- Neon: migração aditiva aplicada em transação, registros preexistentes preservados; 0 políticas e 0 publicações inicialmente; papel restrito testado, acesso público negado.
- Display: seis testes locais de autorização, projeção de campos, apresentação brasileira e expiração do widget.
- Agenda: navegador com Master, administrador institucional e docente sem permissão; desktop/mobile, ações e datas brasileiras com API simulada.
- Sem recurso pago novo. Homologação ponta a ponta com uma tela física ainda exige dispositivo empresarial autorizado e publicação fictícia controlada pelo usuário.

# AnnA Agenda — recuperação independente (etapa 10)

Master e administrador institucional autenticados geram, no navegador, cada um seu par RSA-3072 (chave pública e chave privada protegida por senha AES-256-GCM/PBKDF2-SHA256). Compartilham exclusivamente os arquivos públicos e conferem os identificadores SHA-256. O serviço não guarda a senha nem a chave privada. A chave privada é uma credencial de posse: quem a tiver juntamente com a senha pode consultar o arquivo para o qual foi autorizado.

A cópia anual continua limitada à instituição selecionada e autorizada pelo Portal. O novo formato `.anna2` contém o pacote anual AES-256-GCM e duas cópias encapsuladas da chave de conteúdo, independentes, por RSA-OAEP SHA-256. Qualquer custodiante pode recuperar a mesma cópia mediante sua chave privada e senha. A interface não autoaprova nem exclui registros. Os arquivos antigos `.anna` continuam legíveis com a chave antiga de 32 bytes. Não há acesso à base integral em nenhum perfil do Arquivo Histórico.

## Operação
1. Master e administrador/custodiante autorizado geram pares distintos. Guardam as chaves privadas e senhas separadamente e trocam apenas as públicas.
2. O Master ou administrador autorizado seleciona instituição, ano e as duas chaves públicas.
3. Baixa a cópia em armazenamento local protegido. Cada custodiante testa, separadamente, a chave privada no próprio computador.
4. Se uma chave for perdida, a outra permite gerar uma nova cópia com novos pares; a rotação usa nova chave de conteúdo. O original não é alterado.
5. Perder todas as chaves privadas ou senhas elimina a possibilidade de recuperação; não existe chave mestra oculta nem redefinição de senha. Uma cópia antiga permanece de posse de quem anteriormente teve acesso.

A cópia integral do PostgreSQL é diferente do arquivo anual: inclui esquemas compartilhados. Somente o Master e um segundo custodiante autorizado ao conjunto completo poderão recebê-la. O kit local Windows v2 implementa o mesmo envelope; o administrador de uma instituição nunca deve receber uma chave pública/privada destinada a conceder-lhe acesso ao dump integral. A autorização do custodiante é institucional e deve ser confirmada pelo Master; a interface não atesta a identidade do titular de um arquivo público.

Testes: recuperação com ambas as chaves, senha incorreta, destinatário não incluído, adulteração, chave duplicada, isolamento institucional, legado e reemissão sem modificar o original; testes na interface desktop e mobile com dados fictícios.

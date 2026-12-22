# Fase 5, parte 5 — Utilizadores e convites (desenho)

Aprovado pela utilizadora a 22/12/2026 ("avança"), depois da proposta na conversa.

## Para quê

Última parte do painel `/admin`. Um administrador passa a gerir a equipa sem abrir o painel do Supabase:
- convidar pessoas;
- escolher a função de cada uma;
- tirar o acesso a quem sai, sem perder o histórico.

Cada pessoa passa a poder escrever o seu nome. Assim, o histórico deixa de mostrar "Membro da equipa sem
nome".

## Objetivos

- Página **Equipa**, só para administradores:
  - lista da equipa;
  - convidar, reenviar e cancelar convites;
  - mudar a função;
  - desativar e reativar contas.
- Página **A minha conta**, para toda a equipa:
  - nome;
  - palavra-passe;
  - estado da verificação em dois passos.
- Convites válidos durante **24 horas**, em vez de 1 hora.
- Tudo regista-se no histórico com o nome de quem fez a alteração.

## Não objetivos

- Eliminar contas de vez. **Decisão da utilizadora:** quem sai é desativado e pode ser reativado. A
  única eliminação é cancelar um convite que nunca foi aceite.
- Registo público e pedidos de acesso. Continuam desativados.
- Mudar o email de uma conta.
- Gerir os fatores da verificação em dois passos de outra pessoa.
- Funções novas. Ficam as três de sempre: Editor, Direção, Administrador.

## Anti-objetivos (seria um fracasso mesmo a funcionar)

- Um não administrador conseguir convidar alguém, mudar uma função ou desativar uma conta por um pedido
  forjado.
- Alguém mudar a própria função, desativar-se a si próprio ou ficar o clube sem nenhum administrador
  ativo.
- Uma conta desativada continuar a entrar, ou a usar uma sessão já aberta.
- A lista ou as mensagens de erro revelarem dados de contas a quem não é administrador.

## Restrições (já existentes, não mudam)

- **Base de dados** (`private.guard_profile_update`):
  - só um administrador com a verificação em dois passos feita nesta sessão (`is_admin()`) muda `role` ou
    `is_active`;
  - nunca no próprio perfil;
  - tem de ficar sempre pelo menos um administrador ativo.
- **Nome:** cada um muda o seu `full_name`, e o administrador muda o de todos (RLS de `profiles`).
- **Conta desativada:** `is_active = false` bloqueia logo, em cada pedido. O `requireStaff` envia a pessoa
  para `/admin/sem-acesso`, e o `has_min_role` do RLS devolve falso.
- **Administradores:** a verificação em dois passos é obrigatória (`decideAccess`). Por isso,
  `requireStaff("admin")` só deixa passar sessões aal2.
- **Convite:** usa `inviteUserByEmail` com a chave secreta, o modelo `supabase/templates/convite.html` e a
  rota `/auth/confirm` (tipo `invite`), que leva a `/admin/nova-palavra-passe`. O perfil nasce como
  Editor (trigger `handle_new_user`); a função escolhida é gravada logo a seguir.
- **Palavras-passe:** `secure_password_change` está ativo.
- O resto: pt-PT, três camadas de autorização, nada de segredos no código.

## Abordagens

1. **Escolhida.** As alterações ao perfil (função, estado, nome) fazem-se com a **sessão do próprio
   administrador**. Assim aplicam-se o RLS e o trigger, e o histórico fica com o nome dele. A chave
   secreta (`createAdminClient`) só é usada no que o Auth não deixa fazer de outra forma:
   - listar os emails e o estado dos convites;
   - enviar ou reenviar um convite;
   - cancelar um convite;
   - bloquear ou desbloquear o acesso ao Auth.

   Em todos estes casos, só depois de `requireStaff("admin")` no servidor.
2. **Tudo com a chave secreta.** É mais simples, mas ignora o RLS e o trigger e deixa o histórico a dizer
   "Sistema". Rejeitada.
3. **Funções SQL `security definer` para convidar e desativar.** O Postgres não envia emails nem controla o
   Auth, por isso a chave secreta seria precisa na mesma. Rejeitada.

Consequência: a regra do `AGENTS.md` sobre `src/lib/supabase/admin.ts` passa a dizer "só para convites e
gestão de contas por administradores, e para o formulário público". O mesmo vale para o comentário no
próprio ficheiro.

## Como funciona

### Menu

- "Equipa" (`/admin/equipa`), para administradores, depois de "Histórico".
- "A minha conta" (`/admin/conta`), para todos, no fim do menu.

### Equipa — lista

**Uma linha por conta**, com:
- o nome, ou "Sem nome";
- o email;
- a função;
- o estado.

**Estados possíveis:**
- **Ativa**;
- **Desativada**;
- **Convite pendente**: o convite foi enviado (`invited_at`) e a pessoa nunca entrou (`last_sign_in_at`
  vazio). Mostra a data de envio;
- **Convite expirado**: convite pendente enviado há mais de 24 horas.

**Ordem e contagem:**
- primeiro as ativas, depois os convites, por fim as desativadas; dentro de cada grupo, por nome;
- a lista mostra o total de contas e não tem paginação (a equipa é pequena).

**Ações por linha:**
- **Mudar função:** um seletor e o botão "Guardar função".
- **Desativar** (pede confirmação) ou **Reativar**.
- **Nos convites:** "Reenviar convite" e "Cancelar convite" (pede confirmação). Os convites não têm mudar
  função nem desativar: a função escolhida no convite fica, e quem foi convidado por engano é cancelado e
  convidado de novo.
- **A linha de quem está a usar o painel:** não tem ações, só a indicação "(a sua conta)".

### Equipa — convidar

A secção "Convidar pessoa" fica sempre visível no fim da página, como "Novo contacto".

**Campos:**
- Nome (obrigatório, até 120 caracteres);
- Email (obrigatório, email válido);
- Função, por omissão Editor.

**No servidor, por esta ordem:**
1. `requireStaff("admin")`.
2. Validação dos campos.
3. Se já existe uma conta com este email: "Já existe uma conta com este email.".
4. `inviteUserByEmail`, com redirecionamento para `/auth/confirm`, como hoje.
5. Grava a função e o nome no perfil novo, **com a sessão do administrador**.
6. Se o passo 5 falhar, apaga o utilizador acabado de criar e mostra o erro. Nunca fica um convite com a
   função errada.

**Resultado:** a página recarrega com "Convite enviado para <email>.".

**Convite para Administrador:** a pessoa é obrigada a ativar a verificação em dois passos no primeiro
acesso, como já acontece hoje.

### Equipa — outras ações (todas com `requireStaff("admin")` primeiro)

- **Mudar função:**
  - `update profiles set role` com a sessão do administrador;
  - erros da base de dados em pt-PT: "Não pode alterar a sua própria função ou estado." e "Tem de existir
    pelo menos um administrador ativo.";
  - mensagem de sucesso: "Função alterada.".
- **Desativar:**
  1. `is_active = false` com a sessão do administrador (o trigger protege a própria conta e o último
     administrador);
  2. com a chave secreta, `updateUserById(id, { ban_duration: "876000h" })`: o Auth deixa de aceitar a
     entrada e o renovar da sessão.

  As sessões já abertas ficam sem acesso no pedido seguinte, porque `is_active` é lido em cada pedido.
  Mensagem: "Conta desativada.".
- **Reativar:** primeiro `ban_duration: "none"`, depois `is_active = true`. Mensagem: "Conta reativada.".
- **Reenviar convite:**
  - só para convites pendentes ou expirados;
  - envia um email novo com uma ligação válida por mais 24 horas;
  - se o Supabase não aceitar `inviteUserByEmail` para um utilizador que já existe, usa-se
    `generateLink({ type: "invite" })` mais o envio do mesmo modelo, ou outra via que o construtor
    confirme localmente, sem mudar o que a pessoa recebe;
  - mensagem: "Convite reenviado.".
- **Cancelar convite:**
  - só se a pessoa nunca entrou;
  - `deleteUser` com a chave secreta; o perfil é apagado em cascata;
  - mensagem: "Convite cancelado.".

### A minha conta

- **Nome:** campo e "Guardar nome", com a sessão da própria pessoa.
- **Palavra-passe:** "Enviar ligação para mudar a palavra-passe". Envia o email de recuperação já existente
  para o próprio endereço. Mensagem: "Enviámos uma ligação para <email>.".

  **Decisão minha:** com `secure_password_change` ativo, mudar a palavra-passe diretamente exige uma nova
  autenticação. A ligação por email reutiliza um fluxo já testado.
- **Verificação em dois passos:** "Ativa" ou "Não ativa", com ligação para `/admin/seguranca` quando não está
  ativa.
- **Aviso no início do painel:** quando o nome está vazio, mostra "Escreva o seu nome em «A minha conta»
  para aparecer no histórico.", com ligação.

### Configuração

- `supabase/config.jsonc`: `otp_expiry` de 3600 para **86400**, que dá ligações de convite e de recuperação
  válidas por 24 horas.
- Pendente para produção: o mesmo valor no painel do Supabase.

### Histórico

Os triggers atuais já registam as alterações de `profiles`:
- funções e estado aparecem como `role_change`;
- o nome aparece como `update`;
- o convite cancelado aparece como `delete`.

Confirmar que as frases ficam certas, por exemplo:
- "Ana mudou a função de «Rui»";
- "Ana alterou o perfil «Rui»";
- "Ana eliminou o perfil «Rui»", ou "um perfil sem nome".

### Testes esperados

- **Unitários:**
  - validação do convite e do nome;
  - derivação do estado (ativa, desativada, convite pendente, convite expirado, com data de referência);
  - tradução dos erros da base de dados;
  - menu ("Equipa" só para administradores).
- **Integração:** as ações recusam editor, Direção e um administrador sem sessão aal2. A recusa vem do
  servidor, e a mesma ação feita por um administrador funciona.
- **e2e:**
  - convidar, receber o email no Mailpit, aceitar e ver a conta "Ativa" com a função escolhida;
  - desativar, ver que essa pessoa fica sem acesso, e reativar;
  - mudar a função;
  - reenviar e cancelar um convite;
  - a própria linha não tem ações;
  - editor e Direção não entram em `/admin/equipa`;
  - "A minha conta": guardar o nome e vê-lo no cabeçalho;
  - pedir a ligação da palavra-passe e recebê-la;
  - nada sai do ecrã a 360 px.

## Deixado ao construtor

- Estrutura dos ficheiros, seguindo as partes anteriores (`src/lib/admin/team/...`, `src/lib/admin/account/...`).
- Como obter os dados de Auth (`listUsers` paginado) e juntá-los aos perfis.
- A via exata de reenvio do convite (ver acima), desde que testada.

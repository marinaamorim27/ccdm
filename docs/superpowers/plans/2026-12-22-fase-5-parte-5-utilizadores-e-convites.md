# Fase 5, parte 5 — Utilizadores e convites: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for
> tracking.

**Objetivo:**
- Um administrador gere a equipa no painel: convidar, reenviar e cancelar convites, mudar a função,
  desativar e reativar contas.
- Cada pessoa gere a sua conta: nome, ligação para mudar a palavra-passe e estado da verificação em dois
  passos.

**Arquitetura:**
- **Sessão do administrador:** função, estado e nome mudam-se com a sessão do próprio administrador.
  Aplicam-se o RLS e o trigger `guard_profile_update`, e o histórico fica com o nome dele.
- **Chave secreta (`createAdminClient`):** só num módulo `server-only`, `src/lib/admin/team/auth-admin.ts`.
  Cada função desse módulo recebe a `StaffSession` e recusa se a sessão não for de um administrador em
  aal2. Usa-se para:
  - listar contas;
  - convidar e reenviar;
  - cancelar convites;
  - bloquear e desbloquear contas.
- **Lógica pura** (estados, ordenação, validação, tradução de erros) em `src/lib/admin/team/rules.ts`, com
  testes unitários.

**Tecnologia:** Next.js 16 (App Router, `cacheComponents`), Supabase Auth Admin API, Zod, Vitest, Playwright
com Mailpit.

**Spec:** `docs/superpowers/specs/2026-12-22-fase-5-parte-5-utilizadores-e-convites-design.md`

## Restrições globais

- Interface e mensagens em português europeu, sem termos técnicos à vista.
- **Autorização:**
  - "Equipa": menu com `minRole: "admin"`, `requireStaff("admin")` em cada página e ação, e a base de dados
    (trigger e RLS, já existentes);
  - "A minha conta": `requireStaff("editor")`.
- **`createAdminClient` só em `src/lib/admin/team/auth-admin.ts`** (e onde já era usado: o formulário
  público). Atualizar o `AGENTS.md` e o comentário de `src/lib/supabase/admin.ts` para: "só para convites e
  gestão de contas por administradores, e para o formulário público".
- Nunca alterar `role` ou `is_active` com a chave secreta, exceto para desfazer um convite que falhou
  (`deleteUser`).
- **Ação na própria conta:** sem botões na interface, e o servidor recusa antes de chamar a base de dados.
- **Textos fixos da spec, tal e qual:**
  - "Já existe uma conta com este email."
  - "Convite enviado para <email>."
  - "Função alterada."
  - "Conta desativada."
  - "Conta reativada."
  - "Convite reenviado."
  - "Convite cancelado."
  - "Não pode alterar a sua própria função ou estado."
  - "Tem de existir pelo menos um administrador ativo."
  - "Enviámos uma ligação para <email>."
  - "Escreva o seu nome em «A minha conta» para aparecer no histórico."
- **Rótulos dos estados:** "Ativa", "Desativada", "Convite pendente", "Convite expirado".
- **Validade das ligações de convite:** 24 horas (`otp_expiry: 86400`).
- **Bloqueio de uma conta:** `ban_duration: "876000h"`; o desbloqueio usa `"none"`.
- **Antes de concluir:** `npm run check`, `npm run build` e `npm run test:e2e`.

## Review Focus

1. **Conta desativada com sessão aberta:** no pedido seguinte, a pessoa vai para `/admin/sem-acesso`, sem
   esperar que a sessão expire. Teste e2e na Task 3.
2. **Pedido forjado** de convite, mudança de função ou desativação, feito com a sessão da Direção: recusado.
   A mesma ação feita por um administrador funciona. Teste e2e nas Tasks 2 e 3.
3. **Último administrador:** a regra da base de dados só pode ser atingida na própria conta, e essa é
   recusada antes pelo servidor. A tradução de 23514 tem teste unitário (Task 1); o pedido forjado na
   própria conta tem teste e2e (Task 3).
4. **Convite com email já existente, com letras maiúsculas ou espaços:** a mensagem é "Já existe uma conta
   com este email." e não é enviado nenhum email. O email é normalizado com `trim().toLowerCase()`. Testes
   unitário e e2e na Task 2.
5. **Uma conta desativada tenta entrar:** vê a mesma mensagem genérica de erro do formulário de entrada,
   sem revelar que a conta existe. Teste e2e na Task 3.

---

### Task 1: Regras, menu e configuração

**Files:**
- Create: `src/lib/admin/team/rules.ts`
- Modify:
  - `src/lib/admin/nav.ts`;
  - `supabase/config.jsonc` (`otp_expiry` 3600 → 86400, na secção de email do Auth);
  - `src/lib/supabase/admin.ts` (comentário);
  - `AGENTS.md` (regra do `admin.ts`).
- Test: `tests/unit/team-rules.test.ts`, `tests/unit/admin-nav.test.ts`

**Interfaces:**
- Produces (em `rules.ts`, sem `server-only`):
  - `type AccountStatus = "active" | "inactive" | "invited" | "expired"`
  - `ACCOUNT_STATUS_LABEL: Record<AccountStatus, string>`
  - `INVITE_VALID_HOURS = 24`
  - `accountStatus(input: { isActive: boolean; invitedAt: string | null; lastSignInAt: string | null }, now: Date): AccountStatus`
    - convite pendente: `invitedAt` preenchido e `lastSignInAt` vazio;
    - expirado: pendente e enviado há mais de 24 horas;
    - caso contrário: ativa ou desativada, conforme `isActive`.
  - `type TeamMember = { id: string; email: string; fullName: string; role: Role; status: AccountStatus; invitedAt: string | null }`
  - `sortTeam(members: TeamMember[]): TeamMember[]`
    - por grupo: ativas → convidadas (pendente e expirado juntos) → desativadas;
    - dentro de cada grupo, por `fullName` com `localeCompare("pt")`; os nomes vazios ficam no fim do grupo,
      ordenados por email.
  - `INVITE_FIELDS = ["full_name", "email", "role"] as const`
  - `parseInviteForm(fd: FormData)`, com o padrão `parseWith`:
    - `full_name`: obrigatório, até 120 caracteres;
    - `email`: `trim().toLowerCase()` e email válido;
    - `role`: um dos `ROLES`.
  - `NAME_FIELDS = ["full_name"] as const`
  - `parseNameForm(fd: FormData)`: `full_name` obrigatório, até 120 caracteres.
  - `profileErrorMessage(error: { code?: string; message?: string } | null): string`:
    - `23514` → "Tem de existir pelo menos um administrador ativo.";
    - `42501` com "própria" na mensagem → "Não pode alterar a sua própria função ou estado.";
    - outro `42501` → "Não tem permissão para fazer esta alteração.";
    - qualquer outro → "Não foi possível guardar. Tente de novo.".
  - `TEAM_MESSAGES`: um objeto com os textos fixos das Restrições globais. "Convite enviado" é uma função
    `(email: string) => string`.

- [ ] **Step 1: Escrever os testes**
  - `tests/unit/team-rules.test.ts`:
    - `accountStatus`: os quatro estados, com `now = new Date("2026-12-22T12:00:00Z")`, incluindo o limite
      das 24 horas exatas, que ainda conta como `"invited"`;
    - `sortTeam`: a ordem dos grupos, um nome vazio no fim e acentos ("Álvaro" antes de "Bruno");
    - `parseInviteForm`: `"  Ana@Exemplo.PT "` passa a `"ana@exemplo.pt"`; recusa um email inválido, um
      nome vazio, um nome com 121 caracteres e `role: "dono"`;
    - `profileErrorMessage`: os quatro casos.
  - `tests/unit/admin-nav.test.ts`:
    - o administrador vê "Equipa" e "A minha conta" no fim, por esta ordem;
    - a Direção e o editor veem "A minha conta" e não veem "Equipa".
- [ ] **Step 2: Correr** `npx vitest run tests/unit/team-rules.test.ts tests/unit/admin-nav.test.ts` →
  falha (o módulo e os itens do menu não existem).
- [ ] **Step 3: Implementar `rules.ts`, os dois itens do menu, o `otp_expiry` e os dois textos** (comentário
  de `admin.ts` e regra do `AGENTS.md`).
  - Itens do menu: `{ href: "/admin/equipa", label: "Equipa", minRole: "admin" }` e
    `{ href: "/admin/conta", label: "A minha conta", minRole: "editor" }`.
  - O `otp_expiry` só se aplica ao Supabase local depois de `npx supabase stop && npx supabase start`.
    Fazê-lo antes da Task 2.
- [ ] **Step 4: Correr os mesmos testes** → passam. Correr `npm run check` → passa.
- [ ] **Step 5: Commit** — `feat(admin): regras da equipa, menu e convites válidos 24 horas`

### Task 2: Equipa — lista e convite

**Files:**
- Create:
  - `src/lib/admin/team/auth-admin.ts` (`server-only`);
  - `src/lib/admin/team/actions.ts`;
  - `src/app/admin/(painel)/equipa/page.tsx`;
  - `src/components/admin/invite-form.tsx`.
- Modify: `tests/e2e/support/staff.ts`
- Test: `tests/e2e/admin-equipa.spec.ts`

**Interfaces:**
- Consumes: Task 1 (`TeamMember`, `accountStatus`, `sortTeam`, `parseInviteForm`, `profileErrorMessage`,
  `TEAM_MESSAGES`).
- Produces:
  - `assertAdmin(session: StaffSession): void`: lança um erro se `session.role !== "admin"` ou se
    `session.aal !== "aal2"`. É chamada no início de cada função exportada de `auth-admin.ts`.
  - `listTeam(session: StaffSession): Promise<TeamMember[]>`:
    - percorre `auth.admin.listUsers({ page, perPage: 200 })` até esgotar;
    - junta os perfis lidos com a sessão do administrador (`createClient()` do servidor);
    - aplica `accountStatus` e `sortTeam`.
  - `findUserByEmail(session, email: string): Promise<{ id: string } | null>`
  - `inviteUser(session, email: string): Promise<{ id: string } | { error: string }>`:
    - chama `inviteUserByEmail(email, { redirectTo: <igual ao teste atual do convite> })`;
    - antes de implementar, ler `tests/e2e/auth.spec.ts` e `supabase/templates/convite.html` para usar o
      mesmo destino.
  - `deleteInvitedUser(session, id: string): Promise<void>`: recusa se o utilizador já entrou alguma vez
    (`last_sign_in_at` preenchido).
  - `inviteMember(prev: InviteFormState, fd: FormData): Promise<InviteFormState>` em `actions.ts`, com esta
    ordem:
    1. `actionGuard("admin")`;
    2. `parseInviteForm`;
    3. `findUserByEmail`, e se existir, o erro no campo email;
    4. `inviteUser`;
    5. `update profiles set role, full_name where id` com a sessão do administrador, com `.select("id")`;
    6. se o passo 5 der erro ou 0 linhas, `deleteInvitedUser` e `profileErrorMessage`;
    7. em caso de sucesso, `redirect("/admin/equipa?convidado=" + encodeURIComponent(email))`.
  - `InviteFormState = EntityFormState<Record<(typeof INVITE_FIELDS)[number], string>>`
  - Em `tests/e2e/support/staff.ts`:
    - `createAdmin(): Promise<StaffUser & { totpSecret: string }>`: cria a conta com a função `admin`;
    - `adminPage(browser, baseURL, admin)`: entra, ativa o TOTP com `mfa.enroll`, eleva a sessão com
      `mfa.challengeAndVerify` e `totp()` (o mesmo padrão de `tests/integration/rls.test.ts`), e põe os
      cookies da sessão aal2 no contexto.

- [ ] **Step 1: Escrever `tests/e2e/admin-equipa.spec.ts`**
  - "um administrador convida uma pessoa e ela entra com a função escolhida":
    1. preenche Nome, Email e Função "Direção" e carrega em "Enviar convite";
    2. vê "Convite enviado para <email>." e a linha com "Convite pendente";
    3. `waitForEmail(email, "Convite para a área de gestão")`, abre a ligação, define a palavra-passe e chega
       a `/admin` com "(Direção)";
    4. o administrador recarrega `/admin/equipa` e a linha mostra "Ativa".
  - "um email já existente é recusado": um email existente escrito com maiúsculas e espaços mostra "Já
    existe uma conta com este email.", o nome escrito fica no campo, e o Mailpit não recebe nenhum email
    novo para esse endereço em 3 s.
  - "a Direção e o editor não entram na Equipa":
    - `/admin/equipa` leva a `/admin?erro=sem-permissao`;
    - o menu não mostra "Equipa".
  - "um convite forjado pela Direção é recusado":
    1. `captureAction` do envio do convite feito pelo administrador para o email A;
    2. `replayAction` com a sessão da Direção para o email B (mesmo corpo, com o email trocado; se o
       corpo for multipart, voltar a capturar);
    3. `adminClient().auth.admin.listUsers` não tem B;
    4. o administrador repete o mesmo pedido e B passa a existir.
  - "a própria linha não tem ações": tem "(a sua conta)" e nenhum botão.
  - "a 360 px nada sai do ecrã": `hasNoHorizontalScroll`.
  - Limpeza: no `afterAll`, `deleteTestUser` de todas as contas criadas, incluindo as convidadas.
- [ ] **Step 2: Correr** `npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-equipa.spec.ts`
  → falha (a página não existe).
- [ ] **Step 3: Implementar `auth-admin.ts`, `inviteMember`, `invite-form.tsx` e a página.**
  - **A página:**
    - `<Suspense>` com um componente interno que faz `const session = await requireStaff("admin")` e
      `listTeam(session)`;
    - título "Equipa" e "N contas";
    - uma linha por pessoa: nome (ou "Sem nome"), email, função (com `ROLE_LABEL`) e estado (com
      `ACCOUNT_STATUS_LABEL`); para os convites, "Enviado a <data de Lisboa>";
    - o aviso `?convidado=` em `role="status"`.
  - **O formulário:** segue `contact-form.tsx` (secção sempre visível "Convidar pessoa", com
    `aria-labelledby`, erros junto ao campo e os valores mantidos). O botão diz "Enviar convite".
- [ ] **Step 4: Correr o mesmo e2e** → passa nos dois projetos (o de telemóvel salta a escrita, como nas
  outras secções). Correr `npm run check` → passa.
- [ ] **Step 5: Commit** — `feat(admin): equipa — lista e convites`

### Task 3: Equipa — ações por pessoa

**Files:**
- Modify:
  - `src/lib/admin/team/auth-admin.ts`;
  - `src/lib/admin/team/actions.ts`;
  - `src/app/admin/(painel)/equipa/page.tsx`.
- Create: `src/components/admin/team-row-actions.tsx`
- Test: `tests/e2e/admin-equipa.spec.ts`

**Interfaces:**
- Consumes: Task 2 (`listTeam`, `assertAdmin`, `inviteUser`, `deleteInvitedUser`) e Task 1
  (`profileErrorMessage`, `TEAM_MESSAGES`).
- Produces:
  - Em `auth-admin.ts`:
    - `setBanned(session, id: string, banned: boolean): Promise<{ error?: string }>`, com
      `ban_duration: "876000h"` para bloquear e `"none"` para desbloquear;
    - `resendInvite(session, id: string): Promise<{ error?: string }>`, só para quem nunca entrou.
  - Em `actions.ts`, todas com `actionGuard("admin")`, `readUuid(fd)` e a recusa de `id === session.id`
    ("Não pode alterar a sua própria função ou estado.") antes de chamar a base de dados:
    - `changeRole(prev, fd)`: `role` validado com `isRole`, `update profiles set role` com a sessão do
      administrador, depois `profileErrorMessage` ou `TEAM_MESSAGES`;
    - `deactivateMember(prev, fd)`: primeiro `is_active = false` (sessão), depois `setBanned(true)`;
    - `reactivateMember(prev, fd)`: primeiro `setBanned(false)`, depois `is_active = true`;
    - `resendMemberInvite(prev, fd)`
    - `cancelInvite(prev, fd)`: `deleteInvitedUser`.

    Cada uma devolve `{ ok: true, message } | { ok: false, message }` e chama `refresh()` quando corre bem.

- [ ] **Step 1: Verificar a via de reenvio contra o Supabase local**
  - Com um script temporário no scratchpad: convidar um email, chamar `inviteUserByEmail` outra vez com o
    mesmo email e ver no Mailpit se chega um segundo email com uma ligação válida.
  - Se o Supabase recusar, usar `generateLink({ type: "invite", email })` ou, em último caso, voltar a
    criar o convite (`deleteUser` mais `inviteUserByEmail`, com a função e o nome repostos com a sessão do
    administrador).
  - Registar a via escolhida no ledger como `Ruling:`.
- [ ] **Step 2: Acrescentar os testes ao `admin-equipa.spec.ts`**
  - "mudar a função": de Editor para Direção mostra "Função alterada." e a linha passa a "Direção". O
    histórico tem "mudou a função de «<nome>»".
  - "desativar e reativar":
    1. uma pessoa com sessão aberta noutro contexto fica em `/admin/sem-acesso` ao recarregar, depois de o
       administrador clicar em "Desativar" e confirmar;
    2. ao tentar entrar em `/admin/entrar`, essa pessoa vê a mensagem genérica de erro;
    3. "Reativar" mostra "Conta reativada.", e a pessoa volta a entrar e chega a `/admin`.
  - "o último administrador não perde a função": o administrador da sessão muda a função de um segundo
    administrador ativo para Editor (funciona). Não há forma de tirar a função ao único administrador
    restante pela interface (a própria linha não tem ações). Teste com `replayAction`: um pedido forjado
    `changeRole` com o próprio id mostra "Não pode alterar a sua própria função ou estado." e a função não
    muda.
  - "reenviar e cancelar um convite":
    - "Reenviar convite" mostra "Convite reenviado." e chega um segundo email;
    - "Cancelar convite", depois de confirmar, mostra "Convite cancelado." e a linha desaparece.
  - "desativar forjado pela Direção é recusado": `captureAction` feito pelo administrador sobre a pessoa A
    e `replayAction` com a sessão da Direção sobre a pessoa B. B continua ativa. O mesmo pedido feito pelo
    administrador desativa B.
- [ ] **Step 3: Correr o e2e** → os testes novos falham.
- [ ] **Step 4: Implementar.**
  - `team-row-actions.tsx` (cliente), conforme o estado:
    - **ativa:** seletor de função com "Guardar função", e "Desativar" com `ConfirmDelete` (texto do botão
      "Desativar"; aviso "A pessoa deixa de conseguir entrar. Pode reativar a conta mais tarde.");
    - **desativada:** "Reativar";
    - **convite pendente ou expirado:** "Reenviar convite" e "Cancelar convite", com `ConfirmDelete`.
  - As mensagens aparecem em `role="status"` (sucesso) ou `role="alert"` (erro).
  - O `ConfirmDelete` precisa de aceitar o rótulo do botão. Se ainda não aceitar, acrescentar uma
    propriedade opcional sem mudar o comportamento atual.
- [ ] **Step 5: Correr o e2e** → passa. Correr `npm run check` → passa.
- [ ] **Step 6: Commit** — `feat(admin): equipa — função, desativar, reativar e convites`

### Task 4: A minha conta e aviso do nome

**Files:**
- Create:
  - `src/app/admin/(painel)/conta/page.tsx`;
  - `src/lib/admin/account/actions.ts`;
  - `src/components/admin/account-forms.tsx`.
- Modify: `src/app/admin/(painel)/page.tsx`
- Test: `tests/e2e/admin-conta.spec.ts`

**Interfaces:**
- Consumes: Task 1 (`parseNameForm`, `NAME_FIELDS`, `TEAM_MESSAGES`).
- Produces:
  - `saveOwnName(prev, fd)`:
    - `actionGuard("editor")`, depois `update profiles set full_name where id = session.id` com a sessão
      da própria pessoa;
    - devolve "Nome guardado." e chama `refresh()`.
  - `sendPasswordLink(prev, fd)`:
    - `actionGuard("editor")`, depois `resetPasswordForEmail(session.email, { redirectTo })`, com o mesmo
      destino de `src/app/admin/recuperar/recover-form.tsx`;
    - devolve `TEAM_MESSAGES` "Enviámos uma ligação para <email>.".

- [ ] **Step 1: Escrever `tests/e2e/admin-conta.spec.ts`**
  - "um editor guarda o seu nome": em `/admin/conta`, escreve "Nome de Teste", carrega em "Guardar nome",
    vê "Nome guardado." e o nome aparece no menu lateral.
  - "o aviso do nome": um editor sem nome vê no início do painel "Escreva o seu nome em «A minha conta»
    para aparecer no histórico.", com ligação para `/admin/conta`. Depois de guardar o nome, o aviso
    desaparece.
  - "pedir a ligação da palavra-passe": vê "Enviámos uma ligação para <email>." e
    `waitForEmail(email, <assunto do modelo de recuperação>)` recebe o email.
  - "estado da verificação em dois passos": um editor sem ela vê "Não ativa" e uma ligação para
    `/admin/seguranca`; o administrador de `adminPage` vê "Ativa".
  - "a 360 px nada sai do ecrã".
- [ ] **Step 2: Correr** → falha.
- [ ] **Step 3: Implementar a página, as duas ações e o aviso.**
  - A página tem três secções: "Nome", "Palavra-passe" e "Verificação em dois passos".
  - O estado da verificação vem de `getAccess()`: `aal === "aal2"` ou um fator verificado. Usar o que
    `loadSession` já calcula; se não estiver exposto, acrescentar `hasVerifiedFactor` à `StaffSession`.
- [ ] **Step 4: Correr** → passa. Correr `npm run check` → passa.
- [ ] **Step 5: Commit** — `feat(admin): a minha conta e aviso do nome`

### Task 5: Verificação, capturas e relatório

**Files:**
- Create: `docs/09-fase-5-parte-5-utilizadores-e-convites.md`
- Modify: `tests/unit/history-labels.test.ts`, se faltarem frases de perfis.

- [ ] **Step 1: Confirmar as frases do histórico para perfis**
  - "mudou a função de «Rui»";
  - "alterou o perfil «Rui»";
  - "eliminou o perfil «Rui»";
  - "criou um perfil".

  Acrescentar os testes que faltarem e corrigir com TDD se alguma falhar.
- [ ] **Step 2: Verificação completa**
  - `npm run format:check`;
  - `npm run check`;
  - `npx supabase db reset`, depois `npx supabase test db`;
  - `npm run test:integration`;
  - `npm run build`;
  - `E2E_SKIP_BUILD=1 npx playwright test` duas vezes.

  Expected: tudo a passar e 0 falhas nas duas execuções.
- [ ] **Step 3: Capturas** a 360 px e no computador de:
  - `/admin/equipa`, com uma conta de cada estado;
  - `/admin/conta`.

  Usar `scripts/capturas-site.mjs`, com o padrão da parte 4 e uma conta temporária de administrador com
  TOTP. Apagar no fim todas as contas criadas.
- [ ] **Step 4: Relatório**, com a estrutura de `docs/08-…`. Configuração externa:
  - no Supabase de produção, a validade das ligações de email em 24 horas
    (*Authentication → Email → Email OTP Expiration* = 86400);
  - o SMTP (Resend) é indispensável para os convites chegarem.

  Commit: `docs: relatório da Fase 5, parte 5`.

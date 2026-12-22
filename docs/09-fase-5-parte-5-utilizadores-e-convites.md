# CCDM — Fase 5, parte 5: utilizadores e convites

Última parte do painel `/admin`.
- Um administrador gere a equipa no painel, sem abrir o Supabase: convidar pessoas, escolher a função,
  desativar e reativar contas, reenviar e cancelar convites.
- Cada pessoa gere a sua conta: nome, palavra-passe e estado da verificação em dois passos.

Documentos de base:
- Desenho: `docs/superpowers/specs/2026-12-22-fase-5-parte-5-utilizadores-e-convites-design.md`
- Plano: `docs/superpowers/plans/2026-12-22-fase-5-parte-5-utilizadores-e-convites.md`

## O que foi feito

### Menu e permissões

| Secção | Quem vê | O que pode fazer |
|---|---|---|
| Equipa | Só administradores | Convidar, mudar a função, desativar, reativar, reenviar e cancelar convites. Nunca na própria conta. |
| A minha conta | Toda a equipa | Mudar o próprio nome, pedir a ligação para mudar a palavra-passe, ver a verificação em dois passos. |

As regras são aplicadas em três camadas:
1. **O menu.**
2. **A verificação no servidor, em cada página e em cada ação.** Um administrador só passa com a
   verificação em dois passos feita nesta sessão.
3. **A base de dados, que já existia:**
   - só um administrador muda funções ou desativa contas;
   - ninguém o faz na própria conta;
   - tem de ficar sempre um administrador ativo.

Os testes repetem pedidos capturados ao administrador com a sessão da Direção. São recusados:
- convidar alguém;
- desativar uma conta.

O mesmo pedido, feito pelo administrador, funciona. Um pedido forjado para mudar a função da própria conta
também é recusado.

### Equipa

- **Lista:** cada linha tem nome, email, função e estado. Os estados são "Ativa", "Desativada", "Convite
  pendente" e "Convite expirado" (mais de 24 horas sem ser aceite).
  - **Ordem:** primeiro as ativas, depois os convites, por fim as desativadas.
  - A linha de quem está a usar o painel diz "(a sua conta)" e não tem botões.
- **Convidar pessoa:** pede nome, email e função.
  - **Email já com conta:** "Já existe uma conta com este email.", mesmo escrito com maiúsculas ou espaços.
    Nenhum email é enviado.
  - **Nome e função:** gravam-se com a sessão do administrador, por isso o histórico mostra quem fez o
    convite.
  - **Se a gravação falhar:** o convite é desfeito, para nunca ficar uma conta com a função errada.
- **Mudar a função:** seletor e "Guardar função".
- **Desativar** (pede confirmação):
  - a pessoa perde o acesso no pedido seguinte, mesmo com uma sessão já aberta;
  - o Auth deixa de aceitar a entrada dela;
  - o nome e o histórico ficam.
- **Reativar:** devolve o acesso.
- **Reenviar convite:** envia um email novo, com outra ligação válida por 24 horas.
- **Cancelar convite** (pede confirmação): só para quem nunca entrou. A conta é apagada.

### A minha conta

- **Nome:** aparece no menu do painel e no histórico. Enquanto estiver vazio, o início do painel mostra
  "Escreva o seu nome em «A minha conta» para aparecer no histórico.".
- **Palavra-passe:** o botão "Enviar ligação para mudar a palavra-passe" usa o mesmo email de recuperação que
  já existia. Mudar a palavra-passe diretamente no painel exigiria uma nova autenticação, por causa da
  proteção ativa no Supabase.
- **Verificação em dois passos:** "Ativa", ou "Não ativa" com uma ligação para a ativar.

### Convites válidos durante 24 horas

As ligações enviadas por email valiam 1 hora; passam a valer 24 horas, o que dá tempo a quem só vê o email à
noite. Este valor aplica-se aos convites e às ligações de recuperação da palavra-passe.

## Ficheiros principais

**Novos**
- `src/lib/admin/team/rules.ts`: estados, ordenação, validação do convite e do nome, mensagens e tradução
  dos erros da base de dados. Sem acesso à base de dados; tem testes unitários.
- `src/lib/admin/team/auth-admin.ts`: o único sítio do painel que usa a chave secreta. Cada função recusa
  se a sessão não for de um administrador com a verificação em dois passos. Serve para:
  - listar a equipa;
  - convidar e reenviar convites;
  - cancelar convites;
  - bloquear e desbloquear contas.
- `src/lib/admin/team/actions.ts`: convidar, mudar a função, desativar, reativar, reenviar e cancelar.
- `src/lib/admin/account/actions.ts`: o próprio nome e a ligação para mudar a palavra-passe.
- `src/app/admin/(painel)/equipa/page.tsx` e `src/app/admin/(painel)/conta/page.tsx`.
- `src/components/admin/invite-form.tsx`, `team-row-actions.tsx` e `account-forms.tsx`.

**Alterados**
- `src/lib/admin/nav.ts`: "Equipa" (administradores) e "A minha conta" (todos).
- `src/app/admin/(painel)/page.tsx`: aviso do nome em falta.
- `src/lib/auth/session.ts`: a sessão indica se a verificação em dois passos está ativa.
- `src/lib/auth/errors.ts`: a conta bloqueada mostra o erro genérico (ver "Problemas").
- `supabase/config.jsonc`: ligações de email válidas 24 horas.
- `AGENTS.md` e `src/lib/supabase/admin.ts`: a regra da chave secreta passa a incluir a gestão de contas
  por administradores, só através de `auth-admin.ts`.

**Testes**
- Unitários: `tests/unit/team-rules.test.ts` (novo), `admin-nav.test.ts`, `auth-errors.test.ts` e
  `history-labels.test.ts`.
- e2e: `tests/e2e/admin-equipa.spec.ts` e `tests/e2e/admin-conta.spec.ts` (novos).
- Apoio aos testes: um administrador com verificação em dois passos (`tests/e2e/support/staff.ts`) e a
  contagem de emails (`tests/support/mailpit.ts`).

## Testes (todos a passar a 22/12/2026)

| Verificação | Resultado |
|---|---|
| `npm run format:check` | sem diferenças |
| `npm run check` (tipos, lint, unitários) | 284 testes unitários a passar |
| `npx supabase test db` (pgTAP, depois de `supabase db reset`) | 89 testes a passar |
| `npm run test:integration` | 40 testes a passar |
| `npm run build` | compilação sem erros |
| `npm run test:e2e`, duas execuções seguidas | 222 a passar, 96 saltados, 0 falhas |

Os testes saltados são os de escrita no projeto do telemóvel (para não duplicar dados) e os que só fazem
sentido num dos dois ecrãs.

**O que os e2e novos cobrem:**
- **Convite completo:** do formulário ao email no Mailpit, à palavra-passe definida, à entrada com a
  função escolhida e à conta "Ativa" na lista.
- **Email repetido:** recusado e nenhum email enviado.
- **Mudar a função:** e a frase correspondente no histórico.
- **Desativar e reativar:**
  - a sessão aberta perde o acesso;
  - a entrada é recusada com o erro genérico;
  - depois de reativar, a pessoa volta a entrar.
- **Convites:** reenviar (chega um segundo email) e cancelar.
- **Pedidos forjados:** pela Direção, e sobre a própria conta.
- **Acesso:** a Direção e o editor não entram na Equipa.
- **A minha conta:**
  - o nome guardado aparece no menu, e o aviso desaparece;
  - a ligação da palavra-passe chega por email;
  - o estado da verificação em dois passos.
- **360 px:** nada sai do ecrã.

**Capturas:** tiradas a 360 px e no computador, com contas temporárias na base de dados local (uma de cada
estado), apagadas no fim. Ficam em `capturas-site/`, fora do git.

## Problemas encontrados e como ficaram

1. **Falha de segurança, corrigida.** Com uma conta bloqueada, o Supabase responde "conta bloqueada" mesmo
   com a palavra-passe errada.
   - O formulário de entrada mostrava "Esta conta está suspensa". Qualquer pessoa conseguiria assim saber
     que um email pertence à equipa.
   - Até esta parte, nenhuma conta era bloqueada, por isso o problema não se via.
   - Passa a mostrar o mesmo erro de sempre ("Email ou palavra-passe incorretos."). Tem um teste unitário e
     um teste e2e.
2. **Histórico de desativações (pendente, menor).** Desativar e reativar uma conta aparece como "mudou a
   função de «…»", porque a base de dados regista função e estado da mesma forma. "Ver o que mudou" mostra
   corretamente o campo alterado.
3. **Detalhes a 360 px (pendente, menor).** Em «A minha conta», a função entre parênteses parte-se a meio
   quando o email é muito longo, e o botão da palavra-passe ocupa duas linhas.

## Configuração externa

Antes de publicar (Fase 8), no Supabase de produção:
- **Validade das ligações:** *Authentication → Emails → Email OTP Expiration* = **86400** (24 horas).
- **SMTP próprio (Resend, decisão D10):** é indispensável. Sem ele, o envio de convites fica limitado a
  poucos emails por hora.
- **Primeiro administrador:** o processo descrito em `docs/03-…` continua a ser o único passo fora do painel.
  Depois disso, todos os outros membros são convidados em "Equipa".

## O que fica para a Fase 6

- Pré-visualização.
- SEO, incluindo o código 404 das páginas com endereço próprio (ver `docs/08-…`).
- Aviso por email quando chega uma mensagem.
- Atualização automática agendada.

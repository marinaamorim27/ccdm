# CCDM — Fase 8: publicação

Data: 23/12/2026. Ramo: `claude/beautiful-pasteur-o5u7r6`.

Desenho: `docs/superpowers/specs/2026-12-23-fase-8-publicacao-design.md`.
Plano: `docs/superpowers/plans/2026-12-23-fase-8-publicacao.md`.

Aprovado com "Aprovar e começar". A Vercel confirmou que o plano Hobby serve (decisão D3).

O site atual em `ccdm.pt` continua no ar, igual, até à etapa B. Nada do que está neste documento o
desliga sem uma autorização tua, dada no momento.

## O que já está feito

### Código (no ramo)

- **Supabase sempre ativo:**
  - `/api/manter-ativo` faz uma leitura mínima à base de dados, uma vez por dia (`vercel.json`, 04:17 UTC,
    com uma margem de até uma hora no plano Hobby);
  - evita que o Supabase gratuito seja pausado por inatividade (D2);
  - só responde a quem traz o `CRON_SECRET`. Sem ele, ou com o segredo errado, responde 401;
  - se o segredo no servidor faltar ou tiver menos de 32 caracteres, recusa tudo.
- **Site de teste fora dos motores de busca:** fora de produção, todas as respostas levam
  `X-Robots-Tag: noindex, nofollow`, além do `robots.txt` a bloquear. Em produção, nenhuma página pública o
  leva.
- **Testes de fumo** (`npm run test:fumo`):
  - só pedidos de leitura, sem contas nem acesso à base de dados;
  - verificam as páginas públicas, os cabeçalhos de segurança, o painel a pedir sessão, o pedido diário a
    pedir o segredo, e a indexação certa para cada etapa;
  - confirmei que distinguem as duas etapas: o modo da etapa A falha num site de produção, e o da etapa B
    falha num site de teste.

### Supabase de produção (na tua conta)

- **Projeto:**
  - `ccdm` (referência `fugtqijyhqscstrfmcqn`), na região Frankfurt (`eu-central-1`), no plano gratuito
    (0 €);
  - URL: `https://fugtqijyhqscstrfmcqn.supabase.co`.
- **Migrações:**
  - `pg_cron` ativado antes de aplicar;
  - as 7 migrações de `supabase/migrations/` aplicadas por ordem, sem alterações;
  - em 28/12/2026, também a `20261228095603_texto_alternativo_opcional`;
  - o histórico de migrações tem as versões dos ficheiros, para um futuro `supabase db push` não as
    repetir;
  - **sem dados de exemplo:** o `seed.sql` nunca foi aplicado.
- **Igual ao local:** comparei dez impressões digitais do esquema entre o Supabase local (onde correm os
  testes) e a produção, e são todas iguais:
  - funções e permissões;
  - políticas RLS e de armazenamento;
  - restrições;
  - colunas;
  - índices;
  - triggers;
  - permissões de tabela e de coluna;
  - buckets;
  - trabalho agendado.
- **Verificado:**
  - 20 tabelas, todas com RLS;
  - nenhuma função `security definer` exposta;
  - os buckets `media-private` (privado) e `media-public`;
  - o trabalho diário que apaga mensagens com mais de 12 meses (03:15 UTC);
  - 0 linhas de conteúdo.
- **Avisos do Supabase (Advisors):**
  - **Segurança:** nenhum.
  - **Desempenho:** só informativos, aceites:
    - 16 colunas `updated_by` sem índice (tabelas pequenas, sem consultas por essa coluna);
    - 59 índices "ainda não usados", o que é normal numa base de dados vazia.

## Etapa A: site novo num endereço de teste

Quem faz cada passo: **tu** (nas tuas contas) ou **eu** (quando me disseres que está feito). Nenhum
segredo passa pelo chat: copias de um painel para o outro.

### A1. Supabase: definições de autenticação (tu)

No painel do projeto `ccdm`:

- [ ] **Authentication → Sign In / Providers → Email:**
  - desligar *Allow new users to sign up*;
  - ligar *Secure password change*;
  - palavra-passe mínima: 10 caracteres, com letras e números;
  - validade do código do email (*Email OTP Expiration*): 86400 segundos (1 dia, para os convites).
- [ ] **Authentication → Multi-Factor:** ligar a verificação em dois passos por aplicação (*TOTP*).
- [ ] **Authentication → Emails → Templates:** copiar o conteúdo dos ficheiros e os assuntos:

  | Modelo                     | Ficheiro                                          | Assunto                                    |
  | -------------------------- | ------------------------------------------------- | ------------------------------------------ |
  | *Invite user*              | `supabase/templates/convite.html`                 | Convite para a área de gestão do CCDM      |
  | *Reset password*           | `supabase/templates/recuperar.html`               | Recuperar a palavra-passe — CCDM           |
  | *Password changed* (aviso) | `supabase/templates/palavra-passe-alterada.html`  | A sua palavra-passe foi alterada — CCDM    |

- [ ] **Authentication → Rate Limits:**
  - entradas: 30 por 5 minutos;
  - verificações de código: 30 por 5 minutos;
  - renovação de sessão: 150 por 5 minutos;
  - emails: 30 por hora, depois do SMTP da A2.
- [ ] **Authentication → URL Configuration** (depois da A4, quando souberes o endereço da Vercel):
  - *Site URL*: `https://<projeto>.vercel.app`;
  - *Redirect URLs*: `https://<projeto>.vercel.app/**`.

### A2. Resend: email dos convites e dos avisos (tu, D10)

O email incluído no Supabase só envia poucas mensagens por hora e não serve para produção.

- [ ] Criar a conta no Resend e acrescentar o domínio `ccdm.pt` (região UE).
- [ ] No DNS de `ccdm.pt`, acrescentar **só** os registos que o Resend indicar:
  - normalmente um MX e um TXT (SPF) no subdomínio `send`, e um TXT (DKIM) em `resend._domainkey`;
  - estes registos **não mexem** no MX do domínio principal, por isso o email `@ccdm.pt` continua a
    funcionar;
  - o site atual também não é afetado.
- [ ] Depois de o Resend dar o domínio como verificado, criar uma chave de API só com permissão de envio.
- [ ] **Supabase → Authentication → Emails → SMTP Settings:**
  - anfitrião `smtp.resend.com`, porta `465`, utilizador `resend`;
  - palavra-passe: a chave do Resend;
  - remetente `nao-responder@ccdm.pt`, nome `CCDM`.

### A3. Cloudflare Turnstile: proteção do formulário (tu)

- [ ] Criar um widget (modo *Managed*) com os domínios `<projeto>.vercel.app`, `ccdm.pt` e
      `www.ccdm.pt`.
- [ ] Guardar a chave do site (pública) e a chave secreta, para a A4.

### A4. Vercel (tu)

- [ ] **Importar o repositório** `marinaamorim27/ccdm`. O nome do projeto define o endereço
      `<projeto>.vercel.app`.
- [ ] **Ramo de produção:** `claude/beautiful-pasteur-o5u7r6` (em *Settings → Environments → Production*,
      ou *Settings → Git*, consoante a versão do painel).

  O `master` ainda tem o site antigo. Na etapa B passa a ser o `master`.
- [ ] **Variáveis de ambiente** (*Settings → Environment Variables*, ambiente *Production*):

  | Variável                               | Valor                                                                   |
  | -------------------------------------- | ----------------------------------------------------------------------- |
  | `NEXT_PUBLIC_SUPABASE_URL`             | `https://fugtqijyhqscstrfmcqn.supabase.co`                              |
  | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → *Project Settings → API Keys* → chave publicável (`sb_publishable_…`) |
  | `SUPABASE_SECRET_KEY`                  | Supabase → *API Keys* → criar uma chave secreta (`sb_secret_…`). **Secreta** |
  | `NEXT_PUBLIC_SITE_URL`                 | `https://<projeto>.vercel.app`                                          |
  | `NEXT_PUBLIC_SITE_ENV`                 | `preview`                                                               |
  | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`       | chave do site do Turnstile                                              |
  | `TURNSTILE_SECRET_KEY`                 | chave secreta do Turnstile. **Secreta**                                 |
  | `CONTACT_FORM_SECRET`                  | texto aleatório com 48 ou mais caracteres. **Secreta**                  |
  | `CRON_SECRET`                          | outro texto aleatório com 48 ou mais caracteres. **Secreta**            |
  | `RESEND_API_KEY`                       | a chave do Resend da A2. **Secreta**                                    |
  | `NOTIFY_FROM`                          | `CCDM <nao-responder@ccdm.pt>`                                          |

  - **Textos aleatórios:** podes usar o gerador de palavras-passe de um gestor de palavras-passe (sem
    símbolos difíceis, 48 caracteres), ou `openssl rand -base64 48`.
  - **Nunca reutilizar** o mesmo texto em dois sítios.
  - As variáveis `NEXT_PUBLIC_…` ficam fixas no momento da publicação: depois de mudar uma, é preciso
    publicar outra vez (*Redeploy*).
- [ ] **Primeira publicação:** a Vercel lê o `master` ao importar, que ainda tem o site antigo. Por
      isso a primeira publicação falha com "No Next.js version detected". É esperado:
  - escolher **Next.js** em *Framework Preset*;
  - mudar o ramo de produção;
  - publicar outra vez (um commit novo no ramo também a desencadeia).
  - se a publicação nova aparecer como *Preview* e não *Production*, o ramo de produção não ficou guardado:
    corrigi-lo e usar **Promote to Production** no menu "…" da publicação.
- [ ] Publicar e abrir `https://<projeto>.vercel.app`. Deve aparecer o site novo, ainda sem conteúdos.
- [ ] Voltar à A1 e preencher o *Site URL* e as *Redirect URLs*.
- [ ] Em *Settings → Cron Jobs*, confirmar que aparece `/api/manter-ativo`, uma vez por dia.

### A5. Primeiro administrador (juntos)

1. [ ] **Tu:** Supabase → *Authentication → Users → Invite user*, com o teu email.
2. [ ] **Tu:** dizes-me que está feito.
3. [ ] **Eu**, com a tua autorização: encontro o teu utilizador pelo email e mudo a função para
       administrador. É a única vez em que se muda uma função fora do painel; os outros membros são
       convidados a partir do painel.
4. [ ] **Tu:**
   - abres o email do convite e defines a palavra-passe;
   - ativas a verificação em dois passos (obrigatória para administradores);
   - convidas a Direção e os editores em *Equipa*.

### A6. Verificação no endereço real (eu ou tu)

- [ ] **Testes de fumo:**

  ```bash
  E2E_BASE_URL=https://<projeto>.vercel.app npm run test:fumo
  ```

  Esta sessão só chega a esse endereço se o anfitrião for permitido na rede do ambiente; se não for,
  pede-me para o acrescentar.
- [ ] **Lighthouse** (meta: 90 ou mais em desempenho, acessibilidade e boas práticas, em telemóvel).
  - **SEO:** nesta etapa a nota fica abaixo de 90 de propósito, porque o site de teste pede para não ser
    indexado. O `npm run lighthouse` falha por isso; a nota de SEO só conta na etapa B.
  - Pode correr-se no [PageSpeed Insights](https://pagespeed.web.dev/), sem instalar nada, ou aqui:

    ```bash
    LIGHTHOUSE_BASE_URL=https://<projeto>.vercel.app npm run lighthouse
    ```
- [ ] **Experimentar à mão:**
  - o formulário de contacto (chega o aviso por email à Direção?);
  - um convite a outra pessoa;
  - recuperar a palavra-passe;
  - publicar e retirar uma notícia com fotografia.
- [ ] **A Direção introduz os conteúdos reais.**
  - O que não estiver confirmado fica por preencher, e o site mostra-o como pendente.
  - As atividades planeadas ficam marcadas como "planeada".

## Etapa B: passagem do domínio (só com a tua autorização, dada no momento)

Antes de começar: a etapa A está toda marcada e aprovaste o site em `<projeto>.vercel.app`.

1. [ ] **Um dia antes:** baixar o TTL dos registos A de `ccdm.pt` e CNAME de `www` para 300 segundos.
       Anotar os valores atuais: são a volta atrás.
2. [ ] **Vercel → Domains:** acrescentar `ccdm.pt` (principal) e `www.ccdm.pt` (a redirecionar para
       `ccdm.pt`). A Vercel mostra os valores DNS a usar.
3. [ ] **No DNS, trocar só:**
   - os registos A de `ccdm.pt`;
   - o CNAME de `www`.

   **Os MX, SPF, DKIM e os registos do Resend ficam iguais.**
4. [ ] Esperar que a Vercel mostre os dois domínios como válidos, com HTTPS. Confirmar que o email
       `@ccdm.pt` continua a receber.
5. [ ] **Vercel → variáveis**, e publicar outra vez:
   - `NEXT_PUBLIC_SITE_URL=https://ccdm.pt`;
   - `NEXT_PUBLIC_SITE_ENV=production`.
6. [ ] **Supabase → URL Configuration:**
   - *Site URL* `https://ccdm.pt`;
   - acrescentar `https://ccdm.pt/**` às *Redirect URLs*.
7. [ ] **Verificar:**

   ```bash
   E2E_BASE_URL=https://ccdm.pt FUMO_ESPERA_INDEXACAO=1 npm run test:fumo
   ```

   e o Lighthouse com `https://ccdm.pt`.
8. [ ] **Só depois de tudo verificado** (eu, com autorização):
   - etiqueta `legacy-v1` no `master` atual (guarda o site antigo);
   - merge do ramo para `master`;
   - na Vercel, o ramo de produção passa a `master`;
   - tu: desligar o GitHub Pages (*Settings → Pages*) e tornar o repositório privado (D9).
9. [ ] **Mais tarde:**
   - enviar o mapa do site na Google Search Console;
   - considerar o HSTS com `includeSubDomains` (só depois de confirmar que todos os subdomínios têm
     HTTPS).

### Voltar atrás

Registos do site antigo (GitHub Pages), anotados a 27/12/2026 no editor de zona do cPanel (servidores
`ns1/ns2/ns3.dnscpanel.com`, TTL 14400):

| Nome      | Tipo  | Valor                                                              |
| --------- | ----- | ------------------------------------------------------------------ |
| `ccdm.pt` | A     | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` |
| `www`     | CNAME | `marinaamorim27.github.io`                                         |

O email (`MX` → `mail.ccdm.pt`, SPF, `default._domainkey`) e os registos do Resend (`resend._domainkey`,
`rsend`, `send`, `_dmarc`) não se mexem em nenhuma etapa.


- **Até ao passo 8 da etapa B:** repor os registos A e CNAME anotados no passo 1 devolve o site antigo em
  minutos, porque continua no GitHub Pages.
- **Depois do passo 8:** reativar o GitHub Pages a partir da etiqueta `legacy-v1`.

## Cópias de segurança (D2: manuais, uma vez por mês)

O plano gratuito do Supabase não tem cópias de segurança que se possam descarregar. Há duas formas, por
ordem de preferência:

- **Num computador que não seja o da empresa,** com a Supabase CLI:

  ```bash
  supabase db dump --linked -f ccdm-esquema.sql
  ```

  ```bash
  supabase db dump --linked --data-only -f ccdm-dados.sql
  ```

  Guardar os ficheiros **fora do repositório**, num sítio só da Direção: têm dados pessoais (as mensagens
  do formulário).
- **Sem instalar nada:** no *Table Editor*, exportar para CSV as tabelas com conteúdo (`news`, `events`,
  `galleries`, `gallery_items`, `media`, `activities`, `schedules`, `teams`, `results`, `pages`,
  `people`, `board_members`, `contact_information`, `locations`, `programs`).
- **As fotografias** estão nos buckets: descarregar a partir de *Storage* quando houver muitas novas.

A estrutura da base de dados está sempre no repositório (`supabase/migrations/`). As cópias são para os
conteúdos.

## Notas

- **Rede desta sessão:** não chega a `*.supabase.co`, `*.vercel.app` nem `ccdm.pt`. Fiz as operações no
  Supabase pela ligação MCP à tua conta. As verificações no endereço real precisam de o anfitrião ser
  permitido, ou de serem feitas por ti.
- **`npm run test:e2e`** passa a correr só os projetos `desktop` e `telemovel`. O projeto `fumo` só corre
  com `npm run test:fumo`.

## Verificação (23/12/2026)

| Verificação                          | Resultado                                     |
| ------------------------------------ | --------------------------------------------- |
| `npm run format:check`               | sem diferenças                                |
| `npm run check` (tipos, lint, Vitest) | 346 testes, todos a passar                   |
| `supabase test db` (pgTAP)           | 106 testes, todos a passar                    |
| `npm run test:integration`           | 40 testes, todos a passar                     |
| `npm run build`                      | sem erros                                     |
| `npm run test:e2e`                   | 271 a passar, 137 saltados de propósito, 0 falhas |
| `npm run test:fumo` (local)          | etapa A e etapa B (com build de produção) a passar |
| gitleaks (histórico do git)          | sem fugas                                     |
| Supabase de produção                 | igual ao local; avisos de segurança: nenhum   |

### Corrigido nesta fase

- **Teste da lista de notícias:** procurava a palavra "agendada" em toda a página e falhava quando outro
  teste publicava, ao mesmo tempo, uma notícia com essa palavra no título. Passou a procurar os títulos de
  exemplo que não podem aparecer. Confirmei que continua a falhar se a notícia agendada de exemplo
  aparecer.

### Risco conhecido (menor, anterior a esta fase)

- **Contacto escondido ainda visível durante alguns minutos:**
  - Numa das execuções completas, um contacto escondido no painel continuou visível em `/contactos` logo
    a seguir.
  - Sozinho, o teste passou 8 vezes em 8, e passou na execução completa seguinte.
  - O código invalida a cache certa. A causa provável é uma página gerada com os dados antigos que acaba
    depois da invalidação e volta a guardar a versão antiga, até ao fim da validade da cache (minutos).
  - Com o tráfego do site do clube é improvável, e corrige-se sozinho. Se acontecer: guardar outra vez,
    ou esperar uns minutos.

## Etapa A: verificação no endereço real (27/12/2026)

Endereço: `https://ccdm-chi.vercel.app` (Vercel, ramo `claude/beautiful-pasteur-o5u7r6`,
`NEXT_PUBLIC_SITE_ENV=preview`). Primeiro administrador: `geral@ccdm.pt`, já com acesso ao painel.

**Testes de fumo** (`E2E_BASE_URL=https://ccdm-chi.vercel.app npm run test:fumo`): 4 de 4 a passar.
Verificam as páginas, os cabeçalhos de segurança (com HSTS da Vercel), o painel a pedir sessão, o pedido
diário a recusar sem segredo, o `robots.txt` a bloquear e o `noindex`.

**Lighthouse** (telemóvel, mediana de 3 medições, sem conteúdos ainda):

| Página        | Desempenho | Acessibilidade | Boas práticas | SEO |
| ------------- | ---------- | -------------- | ------------- | --- |
| `/`           | 99         | 100            | 100           | 69  |
| `/noticias`   | 100        | 100            | 100           | 69  |
| `/agenda`     | 99         | 100            | 100           | 69  |
| `/atividades` | 99         | 100            | 100           | 69  |
| `/galeria`    | 100        | 100            | 100           | 69  |
| `/sobre`      | 99         | 100            | 100           | 69  |
| `/contactos`  | 99         | 100            | 100           | 69  |

- **SEO 69:** é o esperado nesta etapa, porque o site pede para não ser indexado.
- **Repetir com conteúdos:** quando houver notícias e fotografias, voltar a medir, acrescentando páginas
  de detalhe com `LIGHTHOUSE_PATHS`.

```bash
LIGHTHOUSE_BASE_URL=https://ccdm-chi.vercel.app LIGHTHOUSE_PATHS="/,/noticias,/contactos" npm run lighthouse
```

**Ajustes feitos para esta verificação:**
- o projeto `fumo` usa o proxy do ambiente, quando existe (`HTTPS_PROXY`);
- `npm run lighthouse` aceita `LIGHTHOUSE_PATHS`, porque as páginas de detalhe de exemplo não existem no
  site publicado.

**Testes à mão (27/12/2026), feitos pela utilizadora, todos a funcionar:**
- formulário de contacto, com aviso por email;
- convite de um novo membro;
- recuperação da palavra-passe;
- publicar e retirar uma notícia com fotografia.

**Estado da etapa A:** concluída do lado técnico. Segue-se a introdução dos conteúdos reais pela
Direção. A etapa B só começa com autorização explícita.

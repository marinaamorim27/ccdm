# CCDM — Fase 7: testes, acessibilidade, desempenho e segurança

Data: 22/12/2026. Ramo: `claude/beautiful-pasteur-o5u7r6`.

Desenho: `docs/superpowers/specs/2026-12-22-fase-7-testes-e-seguranca-design.md`.
Plano: `docs/superpowers/plans/2026-12-22-fase-7-testes-e-seguranca.md`.

Aprovado com "Aprovar e começar". A revisão de segurança foi feita por mim, com lista de verificação
("faz tu próprio"), e não por um revisor independente.

## O que foi feito

### Acessibilidade e teclado

- **Axe dentro dos testes e2e:**
  - todas as páginas públicas a 360, 768, 1280 e 1920 px, e o painel a 360 e 1280 px;
  - também nos estados que só existem depois de uma ação: menu aberto, formulário com erros e diálogo de
    confirmação aberto.

  Meta: zero violações graves ou críticas (WCAG 2.1 AA).
- **Teclado:**
  - «Saltar para o conteúdo»;
  - menu do telemóvel (Enter, Esc e regresso do foco);
  - formulário de contacto enviado só com o teclado;
  - foco visível;
  - diálogo de eliminar (o foco fica dentro, e o Esc fecha).
- **Corrigido:**
  - o nome acessível do logótipo;
  - o contraste do texto vermelho sobre fundo escuro (novo tom `accent-on-night`, 5:1);
  - o contraste das mensagens de erro;
  - o botão Guardar, que cortava o texto a 360 px;
  - «A minha conta» a 360 px: a função já não se parte a meio.
  - **«Saltar para o conteúdo»:** em 2 de cada 10 tentativas, o foco ficava no início da página e o Tab
    seguinte voltava ao menu. Agora o conteúdo principal recebe o foco (`tabIndex={-1}`) e o Tab seguinte
    entra sempre nele.
  - **A recusa de um ficheiro que não é imagem** passa a ser anunciada aos leitores de ecrã.

### Segurança

Os testes provam o que se pode provar de fora, como faria um atacante:
- **Cabeçalhos em todas as respostas:**
  - CSP só com o próprio site, o Supabase e o Turnstile;
  - `frame-ancestors 'none'`, `nosniff`, `X-Frame-Options`, `Referrer-Policy` e `Permissions-Policy`;
  - sem `X-Powered-By`;
  - `X-Robots-Tag` no painel.
- **Ações repetidas com outra identidade:**
  - um pedido real do painel, repetido sem sessão, não grava nada;
  - o pedido de convite de um administrador, repetido com a sessão de um editor, não cria nenhuma conta.

  Cada um destes testes inclui um controlo: o mesmo pedido, com a sessão certa, grava. Isso prova que a
  recusa vem da falta de permissão, e não de um pedido mal formado.
- **Todas as Server Actions do painel verificam a sessão.** Um teste unitário percorre todos os ficheiros de
  ações e falha se uma ação exportada não o fizer. Confirmei que deteta uma ação a que se retira a
  verificação. As exceções estão escritas, com a razão de cada uma:
  - a entrada e a saída;
  - o formulário público;
  - sair da pré-visualização.
- **Carregamentos:** um ficheiro de texto com o nome `x.jpg` e um SVG com `<script>` são recusados, e nada
  fica na biblioteca.
- **XSS:** um `<script>`, um `<img onerror>`, um `<iframe>` e ligações `javascript:` e `data:` gravados
  diretamente na base de dados não chegam ao HTML público, e não abre nenhum alerta.
- **Pré-visualização:**
  - sem sessão, a rota leva à entrada do painel;
  - não há outras rotas de API.
- **Mapas do código-fonte:** não são servidos.
- **CSP sem violações** nas páginas com formulários (contactos, entrada e nova notícia).
- **Segredos:**
  - o gitleaks corre no CI, em todo o histórico, antes da instalação das dependências;
  - versão e SHA-256 fixos.

**Corrigido nesta revisão:**
- **Caminho de regresso da pré-visualização (Fase 6):** aceitava `/<tab>/outro-site`. Os browsers apagam
  o tab, e o endereço passava a `//outro-site`, isto é, um redirecionamento para outro site depois de sair
  da pré-visualização. Agora segue as mesmas regras que a entrada do painel (teste que falhava antes).
- **Cookies da sessão:** no site publicado (https) passam a ser só enviadas por https e com
  `SameSite=Lax`. Não podem ser `httpOnly`, porque o browser usa a sessão nos carregamentos de
  fotografias e na entrada.
- **CSP no browser:** o Zod (validação dos formulários) testava se podia usar `new Function`, e a CSP
  regista-o como violação. Agora o Zod é configurado sem essa compilação, num só módulo (`src/lib/zod.ts`),
  e uma regra do ESLint obriga todo o código a importá-lo dali.

### Gravações atómicas nas galerias

Duas funções na base de dados, que correm com as permissões de quem chama (o RLS continua a decidir):
- **«Retirar da galeria»:** tira a capa (se for essa fotografia) e a fotografia da galeria, numa só
  operação. Já não pode ficar uma capa sem fotografia.
- **Editar uma fotografia:** grava a legenda e o texto alternativo juntos. Se um falhar, o outro também não
  fica.

A confirmação de eliminar uma galeria vazia diz "Esta galeria não tem fotografias.".

### Equipa, histórico e pré-visualização

- **Histórico:** desativar e reativar uma conta aparecem como "desativou a conta de «Nome»" e "reativou a
  conta de «Nome»", e já não como "mudou a função de".
- **«Cancelar convite»:** só apaga contas com convite enviado que nunca entraram. Uma conta criada de outra
  forma (por exemplo, a primeira conta de administração, criada por SQL) não é apagada, mesmo num pedido
  forjado.
- **Bloqueio do acesso ao desativar:** se falhar, a mensagem diz "A conta foi desativada, mas não foi
  possível bloquear já o acesso. Tente desativar outra vez.".
- **Pré-visualização:**
  - o separador do browser mostra o título do rascunho (notícias, eventos e galerias);
  - a página leva `noindex`.

### Desempenho

- **Lighthouse:** `npm run lighthouse` mede 8 páginas no perfil de telemóvel, 3 vezes cada, e falha se
  alguma mediana ficar abaixo de 90. É uma ferramenta manual: não entra no CI, porque os valores dependem da
  máquina.
- **Corrigido — layout que saltava em /noticias** (CLS 0,31, metade das medições). A lista chega em
  streaming. Durante uns milissegundos, o rodapé aparecia logo abaixo do título e depois era empurrado para
  baixo. Agora, em /noticias e /contactos, o conteúdo principal ocupa pelo menos a altura do ecrã, e o
  rodapé começa sempre abaixo dele.

## Lighthouse (telemóvel, mediana de 3 medições)

Medido contra um build local com as definições de produção:
- `NEXT_PUBLIC_SITE_ENV=production`, para o `robots.txt` permitir a indexação, como no site publicado;
- segredos aleatórios e as chaves de **teste** públicas do Turnstile, só em variáveis da shell e nada
  gravado em ficheiros.

| Página | Desempenho | Acessibilidade | Boas práticas | SEO |
| --- | --- | --- | --- | --- |
| / | 98 | 100 | 100 | 100 |
| /noticias | 98 | 100 | 100 | 100 |
| /noticias/teatro-exemplo | 99 | 100 | 100 | 100 |
| /agenda | 99 | 100 | 100 | 100 |
| /atividades | 99 | 100 | 100 | 100 |
| /galeria | 99 | 100 | 100 | 100 |
| /galeria/treinos-exemplo | 97 | 100 | 100 | 100 |
| /contactos | 94 | 100 | 96 | 100 |

- **Boas práticas em /contactos (96):** a rede deste ambiente bloqueia `challenges.cloudflare.com`, e o
  script do Turnstile não carrega. No site publicado carrega, e a medição deve ser repetida na Fase 8.
- **Num build de desenvolvimento, a SEO dá 69.** Só por causa do `robots.txt`, que bloqueia tudo fora de
  produção, de propósito.
- **Variação:** uma medição isolada de /noticias variou entre 89 e 100 nesta máquina de 4 núcleos (com o
  Chrome, o servidor e o Supabase a partilhá-los). Por isso o script usa a mediana. A meta continua a ser
  90.
- **Momento da medição:** a tabela foi medida antes da última correção de teclado (`tabIndex` no conteúdo
  principal), que não muda nenhum ficheiro descarregado.

## Lista de verificação de segurança

| Ponto | Estado |
| --- | --- |
| RLS ativo em todas as tabelas expostas | OK: 20 tabelas em `public`, todas com RLS; nenhuma vista em `public` |
| Visitantes sem escrita direta | OK: `anon` sem `INSERT`/`UPDATE`/`DELETE` concedidos |
| Funções `security definer` | OK: 5, todas no esquema `private` (não exposto), com `search_path` fixo |
| Funções novas | OK: `security invoker`, `execute` só para `authenticated` (pgTAP) |
| Armazenamento | OK: 2 buckets, 15 MB e só JPEG/PNG/WebP/AVIF; o privado não é público |
| Chave que ignora o RLS | OK: só em `team/auth-admin`, `notify/new-message` e no formulário de contacto, como diz o `AGENTS.md` |
| HTML livre (`dangerouslySetInnerHTML`) | OK: só no JSON-LD, com `<` escapado (teste) |
| Texto rico | OK: guardado como JSON e convertido com uma lista fechada de elementos; só ligações `https:` e `mailto:` |
| Redirecionamentos a partir de parâmetros | Corrigido o da pré-visualização; o do painel já estava protegido |
| Variáveis `NEXT_PUBLIC_*` | OK: nenhum segredo; `env.ts` recusa chaves `sb_secret_` e JWT de `service_role` |
| Pacote do browser | OK: só a chave publicável do Supabase (pública por desenho) |
| Mensagens de erro | OK: só mensagens próprias; os erros internos vão para o registo do servidor |
| Cookies da sessão | Reforçado: `Secure` em https e `SameSite=Lax` |
| CSRF | OK: as Server Actions só aceitam pedidos do próprio site (verificação de origem do Next.js) e a CSP tem `form-action 'self'` |
| SQL injection | OK: só consultas com parâmetros (cliente do Supabase e funções SQL); nenhum SQL montado com texto |
| Registo de contas | OK: registo público desligado (`enable_signup=false`, teste e2e); contas só por convite de um administrador |
| Palavras-passe | OK: geridas pelo Supabase Auth; mínimo de 10 caracteres com letras e números; nunca guardadas pela aplicação |
| Limites de entrada | OK no local: 30 tentativas por 5 minutos e por IP (`supabase/config.jsonc`); confirmar no projeto de produção |
| Formulário público | OK: Turnstile, armadilha, tempo mínimo e limite por IP |
| Dependências | OK: `npm audit` sem vulnerabilidades |
| Segredos no repositório | OK: gitleaks em todo o histórico (97 commits); 2 falsos positivos em testes, excluídos pelo texto exato |

### Riscos aceites

- **CSP com `'unsafe-inline'` nos scripts e estilos.** A alternativa, nonces, obrigaria a gerar todas as
  páginas a cada pedido, e o site público perderia a cache. O risco de XSS é tratado na origem:
  - o texto rico é guardado como JSON e convertido com uma lista fechada de elementos;
  - o JSON-LD é escapado;
  - não há outro HTML livre.

  A CSP continua a bloquear:
  - scripts de outras origens;
  - `eval`;
  - objetos;
  - molduras de outras origens;
  - o envio de formulários para fora.
- **Cookies da sessão sem `httpOnly`** (explicado acima). Se houvesse um XSS, a sessão ficaria exposta.
  Por isso a proteção contra XSS é feita na origem e testada.
- **Pré-visualização a 404 com estado 200.** Com Cache Components, uma página que deixa de existir depois
  de começar a ser enviada fica com estado 200 e `noindex`. Já estava aceite na Fase 6.

## Ficheiros principais

- **Testes e2e:**
  - novos: `acessibilidade.spec.ts`, `teclado.spec.ts`, `seguranca.spec.ts` e `desempenho.spec.ts`, mais
    o apoio `tests/e2e/support/a11y.ts`;
  - alargados: `admin-galerias.spec.ts`, `admin-equipa.spec.ts` e `pre-visualizar.spec.ts`.
- **Testes unitários:**
  - novos: `server-actions-guard.test.ts` e `session-cookies.test.ts`;
  - alargados: `preview-paths.test.ts`, `history-labels.test.ts` e `team-rules.test.ts`.
- **Base de dados:**
  - `supabase/migrations/20261222230000_galerias_operacoes_atomicas.sql`;
  - `supabase/tests/database/05_galerias_atomicas_test.sql`.
- **Configuração e ferramentas:**
  - `src/lib/zod.ts` e `eslint.config.mjs`;
  - `src/lib/supabase/cookie-options.ts` e os três clientes do Supabase;
  - `src/lib/preview/paths.ts`;
  - `.gitleaks.toml` e `.github/workflows/ci.yml`;
  - `scripts/lighthouse.mjs`.
- **Alterações pontuais:**
  - galerias: ações, página da galeria e tipos gerados;
  - equipa: `rules.ts`, `actions.ts` e `auth-admin.ts`;
  - histórico: `labels.ts`;
  - páginas `[slug]` de notícias, agenda e galeria;
  - `<main>` de todas as páginas;
  - `globals.css`, cabeçalho, componentes de formulário, carregador de fotografias e «A minha conta».

## Testes (todos a passar a 22/12/2026)

| Verificação | Resultado |
| --- | --- |
| `npm run format:check` | OK |
| `npm run check` (lint, tipos, unitários) | 334 testes unitários |
| `supabase db reset` + `supabase test db` (pgTAP) | 106 testes |
| `npm run test:integration` | 40 testes |
| `npm run build` | OK |
| `npm run test:e2e`, duas vezes seguidas | 270 passaram, 136 ignorados (só correm num projeto), 0 falharam |
| `npm audit` | 0 vulnerabilidades |
| gitleaks (histórico completo) | sem segredos |
| `npm run lighthouse` | todas as medianas ≥ 90 (tabela acima) |

## Problemas encontrados e como ficaram

- **Imagem Docker do gitleaks:** o registo de contentores serve as camadas a partir de um endereço que a
  rede deste ambiente bloqueia. Usei o binário da página de versões do GitHub, com o SHA-256 confirmado
  pelo ficheiro oficial de somas. O CI faz o mesmo, em vez da imagem Docker prevista no plano.
- **Fotografias de exemplo:** o `supabase db reset` da Tarefa 3 apagou-as do armazenamento local. Voltaram
  a ser carregadas com `npm run local:fotos`, a partir da pasta local, que não está no git.
- **Instabilidade nos e2e:** um teste do painel falhou uma vez por tempo esgotado, com a máquina carregada,
  e passou nas 7 corridas seguintes. Os testes de teclado passaram a esperar que o conteúdo em streaming
  esteja visível antes de carregar no Tab. Com a cache vazia, o primeiro pedido depois do arranque ainda
  mostra «A carregar…».

## Antes de publicar (Fase 8)

1. **Lighthouse:**
   - repetir `npm run lighthouse` contra o endereço definitivo (`LIGHTHOUSE_BASE_URL=https://…`), com o
     Turnstile a carregar;
   - confirmar que as boas práticas em /contactos sobem para 100.
2. **Configuração externa pendente das fases anteriores:**
   - **Resend:** criar a conta, verificar o domínio e pôr no alojamento `RESEND_API_KEY` e `NOTIFY_FROM`;
   - **`NEXT_PUBLIC_SITE_URL`** com o endereço definitivo, em **https**: as cookies `Secure` dependem
     disso;
   - **`NEXT_PUBLIC_SITE_ENV=production`** só no site definitivo;
   - **`CONTACT_FORM_SECRET`** (32 caracteres ou mais) e as chaves reais do Turnstile;
   - **Supabase:**
     - validade dos convites (OTP) de 86400 s;
     - SMTP do Resend;
     - extensão `pg_cron` antes da migração `20261222122311`;
     - primeiro administrador por SQL (docs/03);
     - confirmar no painel do Supabase o registo público desligado e os limites de entrada (30 por
       5 minutos e por IP), que no local vêm de `supabase/config.jsonc`.
3. **HSTS:** depois de confirmar que nenhum subdomínio do clube depende de http simples, acrescentar
   `includeSubDomains`.
4. **Repositório privado** depois da publicação (decisão D9). O gitleaks continua no CI.
5. **Site atual:** só sai depois de o novo estar publicado e testado no endereço definitivo.

## Pormenores deixados para depois (menores)

- O mapa do site lista no máximo 1000 entradas de cada tipo (Fase 6).
- Num rascunho de notícia sem data de publicação, a pré-visualização mostra a data de criação (Fase 6).
- Carregamentos simultâneos para a mesma galeria podem calcular a mesma posição. A ordem continua
  editável com Subir e Descer.
- CSP com nonces: ver «Riscos aceites».

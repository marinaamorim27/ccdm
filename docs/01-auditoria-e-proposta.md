# CCDM — Fase 1: Auditoria e proposta de arquitetura

> Estado: **todas as decisões tomadas a 21/12/2026** (ver secção 3). Nenhum ficheiro do website atual foi alterado.
> Data da auditoria: 21/12/2026. Ramo: `claude/beautiful-pasteur-o5u7r6`.

---

## 0. Resumo

- O website atual é **uma página HTML estática** (`index.html`), uma folha de estilos e uma página
  `admin.html` que é apenas uma lista de atalhos genéricos para o Google. Não há JavaScript, base de dados,
  autenticação nem fotografias.
- **O formulário de inscrição de sócios não funciona**: não tem destino, por isso os pedidos perdem-se e os
  dados pessoais introduzidos (nome, email, telefone) ficam no URL da página.
- Grande parte dos conteúdos é **genérica, contraditória ou não confirmada**: telefone `+351 000 000 000`,
  morada "Rua Principal", dois endereços de email diferentes entre versões, estatísticas ("40+ atletas") sem
  fonte, parceiros fictícios. O logótipo atual **não parece ser o emblema oficial** do clube.
- O GitHub Pages **não permite** autenticação real, base de dados nem lógica no servidor. Os requisitos
  pedidos (painel, permissões, RLS, histórico, formulários protegidos) obrigam a mudar de arquitetura.
- **Recomendação:** Next.js (App Router) + TypeScript + Tailwind CSS + Supabase (PostgreSQL, Auth, Storage, RLS),
  alojado em Vercel ou Netlify, mantendo o domínio `ccdm.pt`. Custo mensal possível: **0 €**, com riscos
  explicados na secção 2.3 e a opção de passar a cerca de 25 US$/mês se a direção preferir eliminá-los.
- A secção 3 lista as **decisões que precisam da tua aprovação**. A secção 4 lista a **informação em falta**
  que só a direção pode dar.

---

## 1. Auditoria

### 1.1 Repositório e tecnologias

| Item | Estado |
|---|---|
| Ficheiros ativos | `index.html` (242 linhas), `admin.html` (193), `styles.css` (371), `assets/logo.svg`, `CNAME`, `.gitignore` |
| Tecnologias | HTML + CSS puros. Sem JavaScript, sem build, sem dependências (`.gitignore` refere `node_modules/` mas não há `package.json`) |
| Tipografia | Montserrat, carregada a partir do Google Fonts |
| Alojamento | GitHub Pages, publicação clássica a partir da raiz do ramo `master` (workflow `pages-build-deployment`) |
| Visibilidade | Repositório **público** |
| Histórico | 29 commits. O primeiro (2022) era o template *Start Bootstrap – Modern Business* (Pug + SCSS + Bootstrap), adaptado em fev/2026 com conteúdos do CCDM e depois apagado. Seguiram-se 3 redesigns via PR (#2 a #6), todos gerados automaticamente, e 9 commits a alternar o `CNAME` em 25/11/2026 |
| Testes, CI, lint | Inexistentes |

O histórico guarda uma versão anterior (`git show b6b6875:src/pug/index.pug`) com conteúdos que **não estão**
na versão atual: valores de quotas, email `ccdm.macieira@gmail.com`, um segundo logótipo e uma secção de
parceiros. Esses conteúdos foram incluídos no inventário (1.4) para não se perderem.

### 1.2 Funcionalidades existentes e o que lhes acontece

| Funcionalidade atual | Funciona? | Proposta |
|---|---|---|
| Página única com secções Sobre / Áreas / Sócios / Contactos | Sim (âncoras) | Dividir em páginas próprias, com conteúdo gerido no painel |
| Formulário "Inscrição de sócio" | **Não**. Não tem `action`: envia por GET para a própria página e os dados ficam visíveis no URL | Substituir por formulário real, guardado na base de dados, com consentimento RGPD e anti-spam. **Decisão D7** |
| Botão "Pagar quotas" (`mailto:tesouraria@ccdm.pt`) | Abre o email, se o endereço existir | Manter como informação gerida no painel. Sem pagamentos online na primeira versão |
| "Quero ser parceiro" (`mailto:`) | Idem | Passa a ser um assunto do formulário de contacto |
| Ligações Facebook / Instagram | Sim | Manter, geridas no painel |
| `admin.html` (atalhos para Sheets, Forms, Calendar, Drive) | Ligações para as páginas iniciais genéricas do Google, sem autenticação, e com a instrução "Substitui os links abaixo" visível ao público | Substituído pelo painel `/admin` autenticado. Se a direção usar folhas Google reais para sócios e quotas, podem continuar a existir à parte (**pergunta P12**) |

Nenhuma funcionalidade é eliminada sem substituto.

### 1.3 Problemas de design, UX e acessibilidade

**Identidade e composição**
- Não há uma única fotografia. O site é composto por blocos de texto em cartões com sombra, cantos muito
  arredondados e botões em forma de cápsula, ou seja, exatamente o aspeto de template que pretendes evitar.
- O destaque principal mostra estatísticas ("3 modalidades", "40+ atletas e artistas", "Destaques 2024")
  sem fonte nem atualização.
- Duas cores de vermelho diferentes entre versões (`#990012` atual, `#D71920` anterior). Não está claro qual
  é a cor oficial.
  *Atualização (21/12/2026):* o emblema enviado pela direção usa um vermelho próximo de `#D82024` e um
  preto próximo de `#202020` (medidos na imagem). O `#990012` do site atual não corresponde ao emblema
  e deixa de ser usado. As cores definitivas confirmam-se com o ficheiro vetorial (P1).
- O logótipo atual (`assets/logo.svg`) é um desenho simples (círculo e triângulo vermelhos com o texto "CCDM")
  e usa a fonte Montserrat dentro de um `<img>`, onde essa fonte não carrega. O logótipo da versão anterior
  é outro desenho. **Nenhum parece ser o emblema oficial.**

**Navegação e mobile**
- Não há menu móvel: os 5 links quebram em várias linhas e o cabeçalho fica muito alto num telemóvel.
- A "Área administrativa" aparece no menu público.
- Não há páginas individuais, nem notícias, agenda ou galeria.

**Acessibilidade**
- O hover do menu (vermelho `#990012` sobre preto `#0b0b0b`) tem contraste de cerca de **2,2:1**, abaixo do
  mínimo WCAG de 4,5:1.
- Não há link "saltar para o conteúdo" nem estilos de foco próprios.
- O formulário não dá qualquer feedback depois de ser enviado.

**SEO e desempenho**
- Não tem meta description, Open Graph, favicon, `sitemap.xml`, `robots.txt` nem dados estruturados.
- Todo o conteúdo está num único URL, por isso não existem páginas indexáveis por modalidade ou notícia.
- O desempenho é bom por ser pequeno, mas o Google Fonts é carregado de servidores Google. Isso transfere o
  IP dos visitantes para terceiros, o que é discutível face ao RGPD.
- O rodapé tem "© 2024" fixo.

### 1.4 Inventário de conteúdos

Legenda: ✅ confirmado · 🟡 provável, por confirmar · ⚠️ contraditório · ❌ em falta ou fictício.

| Conteúdo | Valor encontrado | Estado |
|---|---|---|
| Nome | Centro Cultural e Desportivo de Macieira | ✅ (indicado por ti) |
| Localidade | "Macieira" no site; "Macieira da Maia" no teu pedido | ✅ Macieira da Maia |
| Ano de fundação | 1976 (site atual; o Facebook é `ccdm76`) | 🟡 confirmar ano e data exata |
| Facebook | facebook.com/ccdm76 | 🟡 confirmar que é a página oficial |
| Instagram | instagram.com/ccdmacieira | 🟡 idem |
| Email | `geral@ccdm.pt` e `tesouraria@ccdm.pt` (atual) **vs** `ccdm.macieira@gmail.com` (anterior) | ⚠️ |
| Telefone | `+351 000 000 000` | ❌ fictício |
| Morada / sede | "Rua Principal, Macieira" | ❌ parece fictício |
| Horário da sede | Seg–Sex 18h–22h, Sáb 10h–13h | 🟡 sem confirmação |
| Atividades no site | Futebol, Teatro, Eventos culturais (antes: também "Comunidade") | 🟡 |
| Atividades no teu pedido | Futebol sénior, Atletismo, Ténis de mesa, Futsal, Teatro, Interfreguesias | 🟡 falta o estado de cada uma (ativa / planeada / inativa) |
| Quotas | Antes: efetivo 25 €/ano, jovem 15 €/ano, benemérito valor livre. Agora: mensal / trimestral / anual, sem valores | ⚠️ |
| Formas de pagamento | Transferência, MB Way, presencial na sede | 🟡 |
| Missão e valores | Textos genéricos (gerados) | 🟡 a rever pela direção |
| Parceiros | "Parceiro Local", "Comércio Amigo", "Parceiro Cultural" | ❌ fictícios, não serão migrados |
| Estatísticas | "3 modalidades", "40+ atletas e artistas" | ❌ não migrar sem confirmação |
| História, direção, instalações | — | ❌ em falta |
| Fotografias | Nenhuma no repositório | ❌ em falta |
| Logótipo oficial | — | ❌ em falta (precisamos do ficheiro original, de preferência em vetor) |

Regra de migração: só entram no novo site os conteúdos ✅. Os 🟡 e ⚠️ ficam como **rascunho**, marcados
"Pendente de confirmação" no painel, e não aparecem ao público até a direção os validar.

### 1.5 GitHub Pages e domínio

- O Pages publica o `master` a partir da raiz. O `CNAME` atual é `ccdm.pt` (domínio sem `www`).
- Em 25/11/2026 houve 9 commits a alternar entre `ccdm.pt` e `www.ccdm.pt`, o que indica dificuldades com
  DNS ou HTTPS. **Não consegui verificar** os registos DNS, o certificado nem a configuração do Pages: o
  ambiente onde trabalho não tem acesso a `ccdm.pt` e a API do Pages está bloqueada. Ver P13.
- Desconhece-se se o domínio tem email associado (registos MX). Se existir, **qualquer alteração de DNS tem
  de preservar o email**.

### 1.6 Limitações da arquitetura atual

1. **Não há servidor.** O GitHub Pages só serve ficheiros, por isso não há onde validar sessões nem
   permissões. Qualquer "login" seria apenas no browser, ou seja, contornável.
2. **Não há base de dados.** Atualizar conteúdo obriga a editar HTML e fazer commit.
3. **Não há processamento de formulários.** Seria sempre preciso um serviço externo.
4. O GitHub Pages **não permite definir cabeçalhos HTTP de segurança** (CSP, HSTS configurável, etc.).

### 1.7 Segurança e privacidade

| # | Problema | Gravidade |
|---|---|---|
| S1 | O formulário de sócio envia dados pessoais por GET. Ficam no URL, no histórico do browser e potencialmente em registos, e os pedidos perdem-se | Alta (RGPD e perda de inscrições) |
| S2 | O formulário não tem consentimento nem informação de privacidade | Média (RGPD) |
| S3 | A "área administrativa" é pública e está no menu. Hoje não expõe dados, mas passa a ideia de que um URL escondido é proteção | Baixa |
| S4 | Não há cabeçalhos de segurança (limitação do Pages) | Baixa |
| S5 | O Google Fonts é carregado de terceiros | Baixa (RGPD) |
| S6 | O repositório é público: qualquer chave colocada no código fica exposta para sempre no histórico | Preventivo. Não encontrei segredos no histórico atual |

Para o novo sistema há ainda um ponto sensível: **fotografias de menores** (Interfreguesias, camadas jovens).
Exige consentimento dos encarregados de educação e que as imagens não publicadas não fiquem acessíveis ao
público (ver 2.8).

---

## 2. Proposta técnica

### 2.1 Arquitetura

```
 Visitante ──HTTPS──► Next.js (Vercel/Netlify)
                      ├─ Páginas públicas (Server Components, cache + revalidação por etiquetas)
                      │     └─ leem o Supabase com a chave pública (anon) → o RLS só devolve conteúdo publicado
                      ├─ /admin (rotas protegidas)
                      │     ├─ proxy/middleware: renova a sessão e bloqueia quem não tem sessão
                      │     ├─ Server Actions: validação Zod + verificação de função + escrita
                      │     └─ revalidateTag() → o site público atualiza no próprio momento
                      └─ Formulário de contacto: Turnstile + limite de envios → inserção no servidor
                                 │
                                 ▼
                      Supabase
                      ├─ PostgreSQL + RLS em todas as tabelas (última linha de defesa)
                      ├─ Auth (email + palavra-passe, só por convite, recuperação por email)
                      ├─ Storage: bucket privado (rascunhos) + bucket público (só o publicado)
                      └─ Triggers de auditoria → audit_logs (não podem ser contornados pela aplicação)
```

As permissões são verificadas em **três camadas independentes**: proxy/rota, Server Action e RLS na base de
dados. Esconder botões na interface é apenas conveniência.

### 2.2 Stack e justificação

| Escolha | Porquê | Alternativa considerada |
|---|---|---|
| **Next.js (App Router) + TypeScript** | Renderização no servidor (SEO e desempenho), Server Actions com proteção CSRF de origem incluída, cache com revalidação por etiqueta (publicar → aparece logo, sem deploy), imagens responsivas e fontes alojadas localmente. Muito usado, o que facilita encontrar quem o mantenha no futuro | **Astro**: excelente para sites de conteúdo, mas o painel com sessões e muitas ações no servidor é mais natural em Next |
| **Tailwind CSS** + componentes próprios | Tokens de design centralizados e sem CSS morto. Os componentes acessíveis base vêm do Radix (diálogos, menus), estilizados à medida para não terem o "aspeto shadcn" genérico | CSS Modules: válido, mas mais lento a manter com consistência |
| **Supabase** | Postgres a sério (relações, índices, constraints), autenticação completa (convites, recuperação, MFA), Storage e **RLS**, tudo num serviço com plano gratuito. Sem servidor próprio para manter | **CMS baseado em Git (Decap/Sveltia) + GitHub Pages**: custo zero e sem pausas, mas exige contas GitHub para a direção, cada edição é um commit com 1–2 min de espera, não tem permissões finas, histórico próprio nem formulários. **Payload CMS**: painel pronto, mas acede à base de dados como superutilizador e ignora o RLS que pediste, além de ser mais pesado no plano gratuito |
| **Tiptap** (editor) | O conteúdo é guardado como JSON estruturado e convertido em HTML no servidor, só com elementos permitidos (sem HTML livre), o que elimina XSS por construção | Markdown: menos intuitivo para pessoas não técnicas |
| **Zod** | O mesmo esquema valida os formulários no browser e no servidor | — |
| **Cloudflare Turnstile** | Anti-spam gratuito, sem puzzles de imagens e mais respeitador da privacidade do que o reCAPTCHA | reCAPTCHA (Google) |
| **Resend** (ou Brevo) | SMTP para emails de autenticação e notificações do formulário. **Obrigatório**: o email nativo do Supabase só envia para membros da equipa do projeto e tem limites muito baixos | — |
| **Vitest + Playwright + pgTAP** | Testes unitários, end-to-end e de RLS diretamente na base de dados | — |

### 2.3 Custos e limites dos planos gratuitos

**Supabase Free** (verificado na página oficial de preços em dez/2026): 500 MB de base de dados, 1 GB de
ficheiros, 5 GB de tráfego, 2 projetos ativos. **Os projetos gratuitos são pausados ao fim de 1 semana sem
atividade** e não incluem backups descarregáveis.
- Para o volume de uma associação (dezenas de notícias por ano, algumas centenas de fotografias otimizadas)
  os limites chegam folgadamente, *desde que* as imagens sejam redimensionadas no upload (ver 2.8).
- **Risco de pausa:** o cache faz com que o site público quase não consulte a base de dados, o que agrava o
  risco. Mitigação: uma tarefa agendada diária que faz uma consulta mínima, mais um alerta. Mesmo assim é um
  risco residual.
- **Supabase Pro (cerca de 25 US$/mês):** sem pausa, backups diários e mais limites. **Decisão D2.**

**Alojamento do Next.js** (decisão D3):
- **Vercel Hobby:** é a melhor integração com Next.js, mas os termos limitam o plano a "uso pessoal, não
  comercial". Não há posição oficial clara sobre associações sem fins lucrativos, pelo que convém pedir
  confirmação ao suporte da Vercel antes de depender dele. O Vercel Pro custa cerca de 20 US$/mês.
- **Netlify Free:** permite uso não pessoal e suporta Next.js (App Router, ISR, revalidação). Os limites do
  plano gratuito são por créditos mensais, que confirmarei antes de decidir.
- O código será **portável** entre os dois (sem APIs exclusivas de um fornecedor).

**Outros custos:** Turnstile e Resend são gratuitos nestes volumes. O domínio `.pt` mantém a renovação atual.

### 2.4 Estrutura de pastas

```
ccdm/
├─ src/
│  ├─ app/
│  │  ├─ (site)/                  # website público
│  │  │  ├─ page.tsx              # início
│  │  │  ├─ sobre/ (historia, direcao, instalacoes)
│  │  │  ├─ atividades/[slug]/
│  │  │  ├─ noticias/[slug]/
│  │  │  ├─ agenda/[slug]/
│  │  │  ├─ interfreguesias/
│  │  │  ├─ galeria/[slug]/
│  │  │  ├─ contactos/
│  │  │  └─ privacidade/
│  │  ├─ admin/                   # painel (layout próprio, protegido)
│  │  │  ├─ entrar/  recuperar/  nova-palavra-passe/
│  │  │  ├─ (painel)/ dashboard, noticias, eventos, atividades, horarios,
│  │  │  │            equipas, resultados, galerias, media, paginas,
│  │  │  │            contactos, mensagens, utilizadores, historico
│  │  ├─ auth/confirm/route.ts    # convites e recuperação
│  │  ├─ api/preview/route.ts     # pré-visualização (draft mode)
│  │  ├─ sitemap.ts  robots.ts  opengraph-image.tsx
│  ├─ components/ ui/ site/ admin/
│  ├─ lib/
│  │  ├─ supabase/ server.ts client.ts admin.ts(server-only)
│  │  ├─ data/        # leitura organizada por entidade (news.ts, events.ts, …)
│  │  ├─ actions/     # Server Actions de escrita
│  │  ├─ validation/  # esquemas Zod
│  │  ├─ auth/        # requireRole(), getCurrentProfile()
│  │  └─ richtext/    # renderizador Tiptap → HTML seguro
│  └─ proxy.ts
├─ supabase/
│  ├─ migrations/     # SQL versionado
│  ├─ tests/          # pgTAP (RLS)
│  └─ seed.sql        # apenas conteúdo confirmado + dados de teste locais
├─ tests/ unit/ integration/ e2e/
├─ docs/
└─ .github/workflows/ci.yml
```

### 2.5 Modelo de dados

Colunas comuns aos conteúdos publicáveis: `id uuid`, `slug` (único), `status` (`draft` | `published` |
`archived`), `published_at`, `created_by`, `updated_by`, `created_at`, `updated_at`, `seo_title`,
`seo_description`, `cover_media_id`.

| Tabela | Campos principais | Notas |
|---|---|---|
| `roles` | `key` (`admin`, `direcao`, `editor`), `label`, `rank` | Tabela de referência |
| `profiles` | `id` → `auth.users`, `full_name`, `role` → `roles`, `is_active` | Criado por trigger quando o convite é aceite. A função só pode ser alterada por um administrador |
| `locations` | `name`, `address`, `maps_url`, `lat`, `lng` | Reutilizado em eventos, horários e instalações |
| `people` | `name`, `photo_media_id`, `bio`, `is_public` | Pessoas mostradas no site (direção, responsáveis) |
| `board_members` | `person_id`, `position`, `term_label`, `sort_order` | Direção por mandato |
| `activities` | `name`, `category` (`desporto` \| `cultura` \| `outro`), `operating_status` (`ativa` \| `planeada` \| `suspensa` \| `inativa`), `summary`, `body` (JSON), `location_id` | `operating_status` é **independente** da publicação: uma atividade planeada pode estar publicada e aparecer como "Em preparação", nunca como se estivesse em funcionamento |
| `activity_staff` | `activity_id`, `person_id`, `role_label` | Responsáveis |
| `programs` | `name`, `edition` (ano/época), `body`, `info_for_guardians` | Ex.: Interfreguesias 2026 |
| `teams` | `activity_id`, `program_id?`, `name`, `age_group`, `season`, `competition` | Equipas e escalões |
| `schedules` | `activity_id`, `team_id?`, `weekday`, `start_time`, `end_time`, `location_id`, `valid_from`, `valid_until`, `notes` | CHECK `end_time > start_time` |
| `results` | `team_id`, `program_id?`, `event_id?`, `date`, `opponent`, `score_for`, `score_against`, `result_text` | `result_text` para modalidades por classificação (ex.: atletismo) |
| `news` | `title`, `excerpt`, `body` (JSON), `activity_id?` | |
| `events` | `title`, `body`, `starts_at`, `ends_at`, `all_day`, `location_id`, `activity_id?`, `program_id?` | CHECK `ends_at >= starts_at`. Índice em `starts_at` |
| `galleries` | `title`, `description`, `taken_on`, `activity_id?`, `event_id?` | Álbuns |
| `media` | `storage_path`, `bucket`, `mime`, `width`, `height`, `bytes`, `alt_text`, `caption`, `credit`, `variants` (JSON) | `alt_text` obrigatório para publicar |
| `gallery_items` | `gallery_id`, `media_id`, `position`, `caption` | |
| `pages` | `key` (`sobre`, `historia`, `missao`, `instalacoes`, `ser-socio`, `privacidade`), `title`, `body` | Páginas institucionais |
| `contact_information` | `kind` (`email` \| `phone` \| `address` \| `social` \| `hours`), `label`, `value`, `sort_order`, `is_public` | |
| `contact_messages` | `name`, `email`, `phone?`, `subject` (`geral` \| `socio` \| `parceria` \| `atividade`), `message`, `consent_at`, `status`, `ip_hash` | Sem leitura pública. Eliminação automática ao fim de N meses (D8) |
| `audit_logs` | `actor_id`, `actor_role`, `action` (`insert` \| `update` \| `delete` \| `publish` \| `unpublish` \| `role_change`), `table_name`, `record_id`, `record_label`, `changes` (diferenças em JSON), `created_at` | Escrito **só por triggers** na base de dados. Ninguém o pode editar ou apagar pela aplicação |

**RLS (resumo):**
- Leitura pública (`anon`) apenas quando `status = 'published' AND published_at <= now()`. Nas pessoas,
  também é exigido `is_public`.
- As escritas são decididas por funções `security definer` (`auth_role()`, `has_min_role()`) que leem
  `profiles`, com `is_active` verificado. Usa-se `(select auth.uid())` para manter as políticas rápidas.
- `contact_messages`: sem acesso `anon`. A inserção é feita no servidor depois de validar o Turnstile e o
  limite de envios.
- `profiles.role` e `audit_logs` estão protegidos contra escrita direta.
- Todas as políticas têm testes pgTAP.

### 2.6 Autenticação e permissões

- Email e palavra-passe pelo Supabase Auth, com as palavras-passe guardadas pelo Supabase (bcrypt), nunca
  por nós. **Registo público desativado.** Novos utilizadores só por convite de um administrador.
- Recuperação de palavra-passe por email, com ligação de uso único.
- **MFA (aplicação de autenticação) obrigatório para administradores**, opcional para os restantes (D5).
- Sessão em cookies `HttpOnly`, `Secure` e `SameSite=Lax`, renovada no proxy. Cada Server Action volta a
  verificar o utilizador e a função.

**Matriz aprovada (D4, revista em 21/12/2026: os editores publicam diretamente):**

| Ação | Editor | Direção | Admin |
|---|:-:|:-:|:-:|
| Criar e editar rascunhos (notícias, eventos, galerias, horários, resultados) | ✓ | ✓ | ✓ |
| Publicar e retirar (notícias, eventos, galerias, horários, resultados) | ✓ | ✓ | ✓ |
| Eliminar | só conteúdos criados por si | ✓ | ✓ |
| Modalidades, equipas, páginas institucionais, contactos | — | ✓ | ✓ |
| Ler mensagens do formulário | — | ✓ | ✓ |
| Ver histórico | — | ✓ | ✓ |
| Gerir utilizadores e funções | — | — | ✓ |

### 2.7 Gestão de conteúdos e atualização do site

- **Fluxo:** Rascunho → Publicado (imediato ou agendado) → Retirado/Arquivado. Todas as publicações ficam no histórico com o autor.
- **Editor:** título, texto formatado (negrito, itálico, títulos, listas, citações, ligações), imagens da
  biblioteca, galeria, data de publicação, pré-visualização e eliminação com confirmação.
- **Pré-visualização:** usa o *draft mode* do Next.js, que mostra a página pública real com o rascunho. Só
  funciona com sessão válida.
- **Cache:** ao publicar, editar ou eliminar, a ação chama `revalidateTag()` para essa entidade e as páginas
  afetadas atualizam no momento. A publicação agendada é coberta por uma revalidação periódica de poucos
  minutos.
- Os conteúdos **nunca** ficam escritos nos componentes. Os componentes só têm estrutura e textos de
  interface ("Ver mais", "Próximos eventos").

### 2.8 Fotografias

1. O browser reduz a imagem antes do envio (máx. ~2560 px) e envia-a diretamente para o Storage com um URL
   de upload assinado, emitido pelo servidor só a quem tem permissão.
2. O servidor gera versões WebP (~480/960/1600 px), **remove os metadados EXIF** (incluindo a localização
   GPS) e valida o tipo real do ficheiro (não só a extensão) e o tamanho máximo.
3. **Dois buckets:** `media-private` para os uploads e rascunhos, e `media-public`, que só recebe imagens
   usadas em conteúdos publicados. Ao retirar o conteúdo, a imagem sai do bucket público. Assim, uma
   fotografia de rascunho, por exemplo de menores ainda sem consentimento, nunca fica acessível por URL
   (D6).
4. O texto alternativo é obrigatório antes de publicar.

### 2.9 Formulários públicos

Contacto, com assuntos "Ser sócio" e "Parceria". Proteções: Turnstile, campo armadilha (*honeypot*), tempo
mínimo de preenchimento, limite por IP (hash, sem guardar o IP em claro), validação Zod, consentimento
explícito e ligação à política de privacidade. A direção recebe uma notificação por email e vê as mensagens
no painel.

### 2.10 Segurança na aplicação

Cabeçalhos CSP (com nonce), HSTS, `frame-ancestors 'none'`, Referrer-Policy e Permissions-Policy. Consultas
sempre parametrizadas pelo cliente Supabase (sem SQL concatenado). HTML do editor gerado a partir de lista
de permissões. Validação de ligações (apenas `https:` e `mailto:`). Chave `service_role` só em variáveis de
ambiente do servidor, num módulo `server-only`, usada apenas para convites e formulário. `.env*` no
`.gitignore` e verificação automática de segredos no CI.

### 2.11 Testes

| Tipo | Ferramenta | Exemplos |
|---|---|---|
| Unitários | Vitest | Esquemas Zod, renderizador de texto rico, utilitários de datas e horários |
| RLS | pgTAP (`supabase test db`) | `anon` não lê rascunhos; editor não publica; editor não altera funções; ninguém apaga `audit_logs` |
| Integração | Vitest + Supabase local | Server Actions com utilizadores de cada função |
| End-to-end | Playwright | Visitante redirecionado de `/admin`; editor sem acesso a "Utilizadores"; **criar notícia → publicar → aparece em /noticias**; upload de imagem; formulário de contacto |
| Responsividade e acessibilidade | Playwright (viewports) + axe-core | 360, 768, 1280 e 1920 px; navegação por teclado |
| CI | GitHub Actions | Lint, tipos, testes e build em cada push |

### 2.12 Direção visual (preliminar, a validar na Fase 3)

Ponto de partida, sem logótipo novo:
- **Composição editorial**, como um jornal ou cartaz de coletividade: fotografia real em grande formato,
  datas e horas tratadas como elemento gráfico (à maneira de um cartaz de jogo), filetes finos em vez de
  cartões com sombra, grelha assimétrica.
- **Paleta:** as cores oficiais do emblema (a confirmar) sobre um fundo claro quente, com o vermelho usado
  como acento e não como enchimento.
- **Tipografia:** um par com personalidade (serifa de títulos + sem serifa legível para o texto), alojado
  localmente.
- **Movimento:** apenas transições curtas e funcionais, respeitando `prefers-reduced-motion`.

Na Fase 3 apresento **duas propostas visuais** da página inicial para escolheres antes de avançar para as
restantes páginas.

### 2.13 Plano de migração (sem interrupção do site atual)

1. Criar a etiqueta `legacy-v1` no estado atual (não destrutivo).
2. Desenvolver no ramo de trabalho. O `master` e o GitHub Pages continuam intactos.
3. Criar o projeto Supabase e aplicar as migrations. Carregar **só** o conteúdo confirmado e marcar o resto
   como pendente.
4. Publicar num URL de pré-visualização (`*.vercel.app` ou `*.netlify.app`) para a direção testar e
   introduzir conteúdos reais.
5. Tua aprovação para a passagem a produção.
6. **Passagem do domínio:** baixar o TTL do DNS; adicionar `ccdm.pt` e `www.ccdm.pt` ao alojamento; alterar
   os registos A/CNAME **mantendo os MX**; confirmar HTTPS.
7. Redirecionamentos: `/index.html` → `/`, `/admin.html` → `/admin`.
8. Só depois desativar o GitHub Pages e fazer merge para `master`.
9. **Reversão:** repor os registos DNS anteriores devolve o site antigo em minutos, porque continua no Pages
   até ao passo 8.

### 2.14 Fases seguintes

| Fase | Entregável | Depende de |
|---|---|---|
| 2 | Projeto Next.js, Tailwind, ESLint, Vitest, Playwright, CI, Supabase local | D1–D3 |
| 3 | Sistema de design + 2 propostas visuais da página inicial → restantes páginas públicas | Logótipo, cores e fotografias (P1–P3) |
| 4 | Migrations, RLS, Auth, auditoria, testes pgTAP | D4–D6 |
| 5 | Painel `/admin` completo | Fase 4 |
| 6 | Ligação painel ↔ site, cache, pré-visualização, SEO | Fase 5 |
| 7 | Testes, desempenho, acessibilidade, revisão de segurança | — |
| 8 | Pré-visualização, conteúdos reais, passagem do domínio | Tua autorização + acesso ao DNS |

---

## 3. Decisões

**Decididas a 21/12/2026:** D2 — Supabase gratuito (com tarefa diária contra a pausa e backup manual). D3 — Vercel, depois de a Vercel confirmar que o plano Hobby serve; caso contrário, Netlify. D4 — os editores **publicam diretamente** (matriz em 2.6). D7 — apenas pedido de adesão de sócio nesta versão.

**Aceites a 21/12/2026, conforme a recomendação:** D1, D5, D6, D8, D9 e D10. A D9 (tornar o repositório privado) e a confirmação da Vercel (D3) são ações tuas nas definições do GitHub e da Vercel.


| # | Decisão | Recomendação |
|---|---|---|
| **D1** | Stack Next.js + TypeScript + Tailwind + Supabase | Aprovar |
| **D2** | Supabase gratuito (com tarefa diária contra a pausa e backup manual) ou Pro (cerca de 25 US$/mês) | Começar gratuito e passar a Pro se a direção quiser zero risco de pausa e backups automáticos |
| **D3** | Alojamento: Vercel (confirmar elegibilidade do Hobby) ou Netlify Free | Pedir confirmação à Vercel; se não houver resposta clara, Netlify |
| **D4** | Matriz de permissões (2.6): os editores publicam diretamente? | ~~Revisão prévia~~ → **Decidido: sim, publicam** |
| **D5** | MFA obrigatório para administradores | Sim |
| **D6** | Dois buckets de imagens (rascunhos privados) vs. um bucket público simples | Dois buckets, por causa das fotografias de menores |
| **D7** | Formulário de sócio: pedido de adesão via formulário de contacto (sem gestão de sócios e quotas no painel nesta versão) | Sim. A gestão de sócios e quotas é um módulo futuro com requisitos RGPD próprios |
| **D8** | Prazo de conservação das mensagens do formulário | 12 meses |
| **D9** | Manter o repositório público ou torná-lo privado | Privado (a arquitetura funciona igual nos dois casos) |
| **D10** | Serviço de email (Resend ou Brevo) e remetente (ex.: `nao-responder@ccdm.pt`) | Resend, se o DNS de `ccdm.pt` for acessível |

## 4. Informação em falta (só a direção pode fornecer)

- **P1** Emblema oficial: ✅ recebida uma imagem (21/12/2026). Falta, de preferência, a versão vetorial
  (SVG, PDF ou AI) e a confirmação das cores oficiais.
- **P2** Fotografias reais (atividades, equipas, teatro, sede, eventos) e confirmação de autorização de uso,
  sobretudo de menores.
- **P3** Fonte ou referência tipográfica já usada pelo clube (cartazes, equipamentos), se existir.
- **P4** Data de fundação, história, marcos e património.
- **P5** Composição da direção atual (nomes, cargos, mandato) e autorização para os publicar.
- **P6** Morada da sede, telefone e emails oficiais (resolver o conflito `@ccdm.pt` vs Gmail).
- **P7** Instalações (nomes, moradas, o que existe em cada uma).
- **P8** Para cada modalidade (futebol sénior, atletismo, ténis de mesa, futsal, teatro, outras): estado
  real (ativa / planeada / inativa), horários, locais e responsáveis.
- **P9** Interfreguesias: o que é ao certo (organizador, edição atual, modalidades em que o CCDM participa,
  escalões), calendário e resultados existentes.
- **P10** Quotas: valores e modalidades em vigor, e formas de pagamento.
- **P11** Parceiros reais (se for para os mostrar).
- **P12** A direção usa folhas Google reais para sócios e quotas? Se sim, mantêm-se à parte.
- **P13** Onde está registado o domínio `ccdm.pt` e quem tem acesso ao painel DNS. Há email no domínio?
  O site está a funcionar com HTTPS em `ccdm.pt` e `www.ccdm.pt`?

## 5. Configurações externas que vais ter de fazer (quando chegarmos lá)

1. Criar conta e projeto Supabase (região UE, por exemplo Frankfurt) e partilhar o URL do projeto e a
   chave pública. A chave `service_role` vai **só** para as variáveis de ambiente do alojamento, nunca para
   o chat nem para o código.
2. Criar conta no alojamento (Vercel ou Netlify) ligada ao repositório GitHub.
3. Criar conta Cloudflare (Turnstile) e conta Resend. Adicionar os registos DNS de verificação do email.
4. Na Fase 8: alterar os registos DNS de `ccdm.pt` e desativar o GitHub Pages.

---

### Fontes consultadas sobre planos

- [Supabase — Preços](https://supabase.com/pricing) e [Billing FAQ](https://supabase.com/docs/guides/platform/billing-faq)
- [Vercel — Hobby plan](https://vercel.com/docs/plans/hobby) e [Termos de serviço](https://vercel.com/terms)

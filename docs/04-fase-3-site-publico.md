# CCDM — Fase 3: Design e site público

> Concluída a 22/12/2026 no ramo `claude/beautiful-pasteur-o5u7r6`. Nada foi publicado: o `master`, o site
> atual (GitHub Pages) e qualquer projeto Supabase remoto **não foram alterados**. Tudo foi testado no
> Supabase local, com dados de exemplo que só existem aí.

## Decisões da direção nesta fase

- **Linguagem visual:** escolhida a proposta A ("Cartaz"):
  - vermelho e preto, as cores do equipamento principal;
  - títulos em letra condensada e grande;
  - a data do destaque numa linha de texto, como no jornal, e não em bloco grande.
- **Cabeçalho** (22/12/2026): emblema em versão invertida (figura clara, para se ver no fundo escuro), a
  sigla "CCDM" a negrito e o nome completo por baixo.
- **Conteúdos:** as páginas leem já da base de dados. O site mostra só o que a direção publicar no painel.

## O que foi feito

### Páginas públicas

| Endereço | Conteúdo |
|---|---|
| `/` | Título fixo com o nome do clube (desde 28/12/2026). Por baixo, um destaque com a seguinte ordem de prioridade: (1) o próximo evento; (2) se não houver, a última notícia; (3) se também não houver, o resumo e a fotografia da página `apresentacao`. Seguem-se as secções de atividades, agenda, notícias, ser sócio e contactos |
| `/atividades`, `/atividades/[slug]` | Estado de funcionamento, texto, horários, equipas, responsáveis públicos, local, próximos eventos e notícias |
| `/agenda`, `/agenda/[slug]` | Próximos eventos e, à parte, os passados. Um evento continua em "próximos" durante todo o dia em que acontece |
| `/noticias`, `/noticias/[slug]` | Lista com 12 por página (`?pagina=N`) e cada notícia com o texto formatado do painel |
| `/galeria`, `/galeria/[slug]` | Álbuns e fotografias, todas com texto alternativo |
| `/sobre` | Páginas `historia`, `missao` e `instalacoes`, mais a direção (só as pessoas marcadas como públicas) |
| `/contactos` | Contactos públicos e o formulário. `?assunto=socio` pré-seleciona "Ser sócio" |
| `/privacidade` | Página `privacidade` |

O que ainda não foi publicado aparece como **"Informação em preparação."** ou **"Sem … publicados."**.
Nunca aparece texto provisório inventado. Verifiquei todas as páginas com a base de dados vazia: todas
respondem sem erro.

### Como o site lê os conteúdos (`src/lib/data/public.ts`)

- **Cliente sem sessão e sem cookies:** usa a chave pública, por isso vê exatamente o que o RLS mostra a um
  visitante.
- **Dupla verificação:** o código volta a filtrar `status = published` e `published_at <= agora`. Assim, uma
  política mal configurada não expõe rascunhos. Uma notícia agendada para o futuro só aparece nessa data.
- **Cache de poucos minutos** (`'use cache'`), com etiquetas por tipo de conteúdo. Na Fase 6, o painel usa
  estas etiquetas para atualizar o site no momento em que a direção publica.
- **Imagens:** só aparecem se estiverem no bucket `media-public`, marcadas como públicas e com texto
  alternativo.

### Texto formatado (`src/lib/richtext/render.tsx`)

O texto escrito no painel é guardado como JSON e convertido em elementos por uma lista fechada:
parágrafos, títulos, listas, citações, negrito, itálico, quebras de linha e ligações.

- Não existe HTML livre, o que evita XSS por construção.
- As ligações só aceitam `https:` e `mailto:`; uma ligação `javascript:` fica como texto simples.

### Formulário de contacto

Por esta ordem, tudo no servidor (Server Action `src/lib/contact/actions.ts`):

1. **Código de tempo assinado:** recusa envios feitos menos de 3 s depois de o formulário ser mostrado, e
   formulários com mais de 24 h.
2. **Validação dos campos** com Zod; as mensagens de erro estão em português.
3. **Consentimento obrigatório**, com um aviso curto junto à caixa: quem lê as mensagens e que são guardadas
   12 meses (D8).
4. **Campo armadilha** para robôs. Quando vem preenchido, o servidor responde "enviada" mas não grava nada.
5. **Turnstile da Cloudflare**, quando as chaves estão configuradas.
6. **Limite de 3 mensagens por hora por ligação.** Só se guarda um código (hash) do IP, nunca o IP.
7. **Gravação** com o cliente admin, que é o único uso previsto para ele no site público.

Fora do desenvolvimento local, se faltar `CONTACT_FORM_SECRET` ou `TURNSTILE_SECRET_KEY`, o formulário
**recusa** mensagens em vez de as aceitar sem proteção.

### Dados de exemplo (só no Supabase local)

- `supabase/seed.sql` tem tudo marcado "(exemplo)". Inclui de propósito casos difíceis:
  - uma atividade em rascunho e uma planeada;
  - uma notícia agendada para o futuro;
  - pessoas não públicas;
  - um título com 120 caracteres;
  - uma ligação `javascript:`.
- `supabase db push` não aplica o seed, por isso estes dados nunca chegam à produção.
- `npm run local:fotos` carrega as 3 fotografias no Storage local. As fotografias continuam fora do git e
  sem metadados EXIF.

### Retirado

- As páginas `/propostas`, a proposta B ("Jornal") e as suas fontes.
- A versão do emblema sem fundo, que deixou de ser usada.

## Ficheiros principais

- **Páginas:** `src/app/(site)/**`, `src/app/not-found.tsx`.
- **Componentes:** `src/components/site/*` (cabeçalho, rodapé, listas, partes de página, formulário) e
  `src/components/home/cartaz/*`.
- **Leitura:** `src/lib/data/{public,types,static-params}.ts`, `src/lib/supabase/public.ts` e
  `src/lib/media.ts`.
- **Formulário:** `src/lib/contact/{actions,config,schema,state,token,turnstile}.ts`.
- **Texto e configuração do site:** `src/lib/richtext/render.tsx`, `src/lib/site.ts` e
  `src/lib/format/dates.ts`.
- **Dados de exemplo e capturas:** `supabase/seed.sql`, `scripts/fotos-locais.mjs` e
  `scripts/capturas-site.mjs`.
- **Testes:**
  - e2e: `tests/e2e/{site,atividades,agenda-noticias,galeria-sobre,contactos}.spec.ts`;
  - unitários: `tests/unit/{media,richtext,contact-*,turnstile,home-empty,dates}.test.*`;
  - integração: `tests/integration/public-data.test.ts`.

## Testes (todos a passar a 22/12/2026)

| Verificação | Resultado |
|---|---|
| `npm run format:check` | ✅ |
| `npm run check` (lint, tipos, unitários) | ✅ 91 testes |
| `npx supabase test db` (pgTAP) | ✅ |
| `npm run test:integration` (RLS e leituras públicas) | ✅ 28 testes |
| `npm run build` | ✅ |
| `npm run test:e2e` (computador e telemóvel) | ✅ 98 testes (6 ignorados de propósito: os envios do formulário correm só num dos dois formatos) |
| Todas as páginas com a base de dados vazia | ✅ verificado manualmente |

## Problemas encontrados e como ficaram

1. **Conteúdo inexistente nem sempre responde com o código 404.**
   - **O que acontece:** com a cache desta versão do Next, uma página que não foi gerada no build começa a ser
     enviada antes de se saber se o conteúdo existe. O visitante vê a página "não encontrada" e o Next
     marca-a com `noindex`, mas o código HTTP pode ser 200. É comportamento documentado.
   - **Como ficou:** o efeito para quem visita e para o Google é o mesmo. Um 404 verdadeiro obrigaria a
     consultar a base de dados em cada pedido.
2. **A verificação Turnstile não foi testada contra a Cloudflare.**
   - **O que acontece:** a rede desta sessão não chega a `challenges.cloudflare.com`.
   - **Como ficou:** testei-a com a resposta da Cloudflare simulada. **Falta confirmar na pré-visualização
     (Fase 8).**
3. **Um build pode reaproveitar dados guardados em cache por um build anterior.**
   - **O que acontece:** vi isto ao testar com a base de dados vazia e voltar a encher.
   - **Como ficou:** atualiza-se sozinho em cerca de um minuto, e em CI cada build começa do zero. Na Fase 6
     a publicação no painel passa a atualizar o site de imediato.
4. **O IP vem dos cabeçalhos do alojamento.**
   - **O que acontece:** os cabeçalhos usados são `x-real-ip` e `x-forwarded-for`. A Vercel e a Netlify
     preenchem-nos e não deixam o visitante falsificá-los. Num alojamento sem esse proxy, o limite por
     ligação podia ser contornado.

## Configuração externa ainda necessária (antes de publicar)

| Onde | O quê |
|---|---|
| Cloudflare Turnstile | Criar um widget para `ccdm.pt`. A chave do site vai para `NEXT_PUBLIC_TURNSTILE_SITE_KEY` e a chave secreta para `TURNSTILE_SECRET_KEY` |
| Alojamento (Vercel) | `CONTACT_FORM_SECRET` com 32 ou mais caracteres aleatórios (`openssl rand -base64 48`), em produção e em pré-visualização |
| Direção, no painel (Fase 5) | Escrever e publicar os conteúdos institucionais:<br>• páginas `apresentacao` (destaque da página inicial quando não há eventos nem notícias), `historia`, `missao`, `instalacoes` e `privacidade`;<br>• contactos;<br>• direção (com autorização de cada pessoa para aparecer no site);<br>• atividades e horários |
| Resend (D10) | Email de aviso à direção quando chega uma mensagem (Fase 6). Até lá, as mensagens ficam guardadas para o painel |

## O que fica para as fases seguintes

- **Fase 5:** painel de gestão.
- **Fase 6:**
  - atualização imediata ao publicar;
  - pré-visualização de rascunhos;
  - sitemap, Open Graph e dados estruturados;
  - email de aviso das mensagens.
- **Interfreguesias:** a página depende de a direção esclarecer o que é (P9).

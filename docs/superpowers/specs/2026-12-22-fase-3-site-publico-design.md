# Fase 3 (parte 2) — Site público ligado à base de dados

Direção visual aprovada a 22/12/2026: proposta A ("Cartaz"):
- data do destaque em texto;
- "CCDM" em letras no topo escuro;
- emblema original, sem fundo, só nas secções claras.

A 22/12/2026 a direção decidiu também que as páginas leem já da base de dados.

## Intenção
O site público passa a mostrar só o que a direção publicar no painel. Quando ainda não houver nada
publicado, mostra mensagens simples em vez de conteúdos inventados. O painel (Fase 5) só tem de escrever na
base de dados para o site mudar.

## Objetivos
- **Página inicial** com a proposta A, alimentada pela base de dados:
  - destaque: o próximo evento publicado; senão a última notícia; senão a apresentação do clube (página
    `apresentacao`, se publicada);
  - atividades, agenda (próximos eventos), notícias, ser sócio, contactos.
- **Páginas públicas**, todas no estilo da proposta A:
  - `/atividades` e `/atividades/[slug]`: estado de funcionamento, texto, horários publicados, equipas,
    local, responsáveis públicos, próximos eventos e notícias da atividade;
  - `/agenda` (próximos eventos e, à parte, os passados) e `/agenda/[slug]`;
  - `/noticias` (lista paginada) e `/noticias/[slug]`;
  - `/galeria` e `/galeria/[slug]`;
  - `/sobre`: páginas `historia`, `missao` e `instalacoes`, se publicadas, e a direção (cargos e pessoas
    marcadas como públicas);
  - `/contactos`: contactos públicos e formulário; `?assunto=socio` pré-seleciona "Ser sócio";
  - `/privacidade`: página `privacidade`, se publicada.
- **Formulário de contacto** com as proteções aprovadas na Fase 1:
  - validação no servidor (Zod), campo armadilha, tempo mínimo de preenchimento e Turnstile;
  - limite por IP, guardando só um hash e nunca o IP em claro;
  - consentimento explícito, com aviso curto no próprio formulário: finalidade, quem lê e conservação de
    12 meses (D8);
  - gravação com o cliente admin, que é exatamente o uso previsto em `admin.ts`.
- **Texto formatado** (JSON do editor) convertido em elementos React por uma lista de permissões:
  - parágrafos, títulos 2–4, listas, citações, negrito, itálico, quebras de linha e ligações;
  - ligações só `https:` e `mailto:`;
  - nenhum HTML livre.
- **Imagens** de conteúdos publicados servidas a partir do bucket `media-public`, com o texto alternativo
  guardado na base de dados.
- **Conteúdos de exemplo só no Supabase local** (`supabase/seed.sql`), marcados "(exemplo)", para
  desenvolvimento, testes e capturas. Não vão para produção (`db push` não aplica o seed).
- **Limpeza:** apagar a rota `/propostas`, a proposta B (componentes e fontes) e os dados de exemplo em
  TypeScript.

## Fora do âmbito (fases seguintes)
- Painel de gestão (Fase 5).
- Atualização imediata ao publicar (`revalidateTag` nas ações do painel), pré-visualização de rascunhos,
  sitemap, Open Graph e dados estruturados (Fase 6).
- Email de notificação à direção quando chega uma mensagem (precisa da chave do Resend; Fase 6 ou 8). As
  mensagens ficam guardadas e visíveis no painel.
- Página das Interfreguesias (programas). Fica para quando a direção esclarecer o que é (P9).

## Anti-objetivos
- Conteúdo inventado no site real. As páginas institucionais em falta mostram "Informação em preparação",
  não um texto provisório.
- Uma atividade planeada apresentada como em funcionamento.
- Páginas em branco ou com erro quando não há dados.
- Aceitar a mensagem do formulário sem as verificações do servidor, ou confiar em validação feita só no
  browser.

## Restrições
- Next.js 16 com Cache Components:
  - as leituras públicas usam `'use cache'` com `cacheTag` por entidade e `cacheLife` curta (`minutes`);
  - as leituras usam um cliente Supabase **sem cookies** (chave pública), por isso só veem o que o RLS
    permite a visitantes;
  - os `cacheTag` ficam prontos para a Fase 6.
- Supabase local nas portas 643xx. O seed só corre no ambiente local.
- Variáveis novas: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY` (só no servidor). Em
  desenvolvimento e testes usam-se as chaves de teste públicas da Cloudflare. `CONTACT_IP_SALT` (só no
  servidor) serve para o hash do IP.
- A CSP já permite o Turnstile.
- pt-PT, WCAG AA, foco visível, telemóvel primeiro.

## Abordagens consideradas
1. **Ler já da base de dados, com dados de exemplo só no local** (escolhida pela direção): não se refaz
   trabalho e nunca há conteúdo falso no site real.
2. Páginas só com exemplos: mais rápido de mostrar, mas a ligação aos dados ficava toda para depois.

## Decisões deixadas a quem constrói
- Paginação (12 por página).
- Composição de cada página dentro da linguagem da proposta A.
- Os nomes das funções de leitura.
- Limite do formulário: 3 mensagens por hora por IP e tempo mínimo de 3 s.

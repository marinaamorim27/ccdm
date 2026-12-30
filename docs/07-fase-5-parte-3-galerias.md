# CCDM — Fase 5, parte 3: galerias

Terceira de cinco partes do painel `/admin`. As galerias de fotografias passam a gerir-se no painel:
- criar uma galeria;
- carregar várias fotografias de uma vez;
- ordená-las e escolher a capa;
- escrever legendas;
- publicar.

- Desenho: `docs/superpowers/specs/2026-12-22-fase-5-parte-3-galerias-design.md`
- Plano: `docs/superpowers/plans/2026-12-22-fase-5-parte-3-galerias.md`

## O que foi feito

### Menu e permissões

| Secção | Quem vê | O que pode fazer |
|---|---|---|
| Galerias | Editores e Direção | Os editores criam e alteram qualquer galeria e eliminam só as que criaram. A Direção elimina qualquer uma. |

As regras são aplicadas em três camadas:
1. o menu;
2. a verificação no servidor, em cada página e em cada ação;
3. o RLS do Postgres, que já existia.

Há um teste que envia um pedido forjado com a sessão de um editor para eliminar a galeria de outra pessoa.
O pedido é recusado. No mesmo teste, a Direção repete exatamente o mesmo pedido e ele funciona. Isso prova
que a recusa vem do servidor e não de um erro no próprio teste.

### Lista e nova galeria

- **A lista mostra, por galeria:**
  - a capa (ou a primeira fotografia, se não houver capa);
  - o título;
  - a data;
  - o número de fotografias;
  - o estado.

  Tem pesquisa pelo título, filtro por estado e páginas.
- **"Nova galeria" pede só:**
  - o título;
  - a data (por omissão, o dia de hoje em Lisboa);
  - a descrição.

  A galeria é criada em rascunho e abre logo a sua página, pronta para receber fotografias.

### Página da galeria

A página tem três partes, por esta ordem.

**1. Dados da galeria:**
- título, data, descrição, atividade e evento;
- em "Mais opções": endereço, título e descrição para pesquisa;
- os mesmos botões das notícias: Guardar, Publicar, Agendar, Retirar do site.

Regras de publicação:
- Publicar ou agendar uma galeria sem fotografias é recusado com "Acrescente pelo menos uma fotografia antes
  de publicar."
- Ao publicar sem capa escolhida, a primeira fotografia passa a ser a capa.

**2. Acrescentar fotografias:**
- escolhem-se várias fotografias de uma vez;
- há um texto alternativo comum, opcional desde 28/12/2026, com a ajuda "Descreva o que se vê, por exemplo «Jogo CCDM contra
  Adversário, 13 de dezembro». Depois pode melhorar o texto de cada fotografia.";
- aparece o aviso "Fotografias de menores precisam de autorização dos pais.";
- as fotografias sobem duas de cada vez, com o progresso anunciado aos leitores de ecrã ("A carregar 3 de
  40…");
- cada fotografia é independente: as que falham (ficheiro que não é imagem, mais de 15 MB, sessão expirada,
  rede) aparecem numa lista com a razão e um botão "Tentar de novo";
- as outras entram na galeria normalmente.

**3. Fotografias (grelha):**
- 2 colunas no telemóvel, 4 no tablet e 5 no computador;
- "Juntar da biblioteca" procura fotografias já carregadas, pelo texto alternativo. Juntar a mesma
  fotografia duas vezes é recusado com "Esta fotografia já está na galeria.";
- cada fotografia tem estas ações:
  - **Subir e Descer;**
  - **Editar:** a legenda é desta galeria; o texto alternativo muda a fotografia em todo o site, e a ajuda
    di-lo;
  - **Usar como capa;**
  - **Retirar da galeria:** a fotografia continua na biblioteca. Uma galeria publicada não fica sem
    fotografias: retirar a última é recusado com "Uma galeria publicada precisa de pelo menos uma
    fotografia. Retire-a do site primeiro." Se a fotografia retirada era a capa, a galeria fica sem capa.

**Eliminar uma galeria:** só aparece ao autor e à Direção. As fotografias ficam na biblioteca, e a
confirmação diz quantas são.

### Fotografias públicas e privadas

Uma fotografia só fica pública quando é usada em conteúdo publicado. O painel nunca muda isto diretamente:
passa sempre pela mesma regra da parte 1. Assim:
- publicar uma galeria torna públicas as suas fotografias;
- retirá-la do site ou eliminá-la volta a torná-las privadas, se não forem usadas noutro sítio publicado.

Há um teste de integração que confirma estas passagens.

### No site

- As fotografias aparecem pela ordem do painel. Fotografias com a mesma posição ficam pela ordem de entrada.
- Uma galeria sem capa escolhida usa a primeira fotografia, tanto na lista `/galeria` como na página da
  galeria.
- As alterações feitas no painel aparecem logo no site.

## Ficheiros principais

- **Lógica do painel:** `src/lib/admin/galleries/`
  - `schema.ts`: validação dos dados;
  - `rules.ts`: regras de publicação e de capa, e mensagens fixas;
  - `queries.ts`: lista e página da galeria;
  - `actions.ts`: criar, gravar, eliminar, acrescentar, ordenar, capa, legenda, retirar e juntar;
  - `upload.ts`: envios em paralelo e o resumo final.
- **Outros ficheiros da lógica do painel:**
  - `src/lib/admin/media/file-check.ts`: verificação do ficheiro antes de enviar;
  - `src/lib/admin/order-db.ts`: `writeGalleryOrder`;
  - `src/lib/admin/events/queries.ts`: `eventOptions`;
  - `src/lib/admin/nav.ts`: menu "Galerias".
- **Componentes:** `src/components/admin/`
  - novos: `gallery-form`, `gallery-uploader`, `gallery-grid`, `gallery-item-form`, `library-search`;
  - alterados: `move-buttons` e `confirm-delete` ganharam opções para campos extra e textos próprios, sem
    mudar o comportamento existente.
- **Páginas:** `src/app/admin/(painel)/galerias/` (lista, `nova`, `[id]`).
- **Site público:** `src/lib/data/public.ts` (ordem das fotografias e capa de recurso).
- **Testes:**
  - unitários: `tests/unit/{gallery-rules,gallery-schema,gallery-upload,file-check}.test.ts` e
    `admin-nav.test.ts`;
  - integração: `tests/integration/galleries.test.ts`;
  - e2e: `tests/e2e/admin-galerias.spec.ts`;
  - pgTAP: novo caso em `supabase/tests/database/02_conteudos_test.sql` (um editor não elimina a galeria de
    outra pessoa).

## Testes (todos a passar a 22/12/2026)

| Comando | Resultado |
|---|---|
| `npm run format:check` | sem diferenças |
| `npm run check` (tipos, lint, unitários) | 229 testes |
| `npx supabase test db` (RLS, pgTAP) | 78 testes |
| `npm run test:integration` | 39 testes |
| `npm run build` | sem erros |
| `npm run test:e2e` | 176 a passar, em duas corridas completas seguidas; 68 saltados de propósito |

Os 68 testes saltados são de dois tipos:
- os testes que gravam dados correm só no computador;
- cinco testes existem só para o telemóvel.

**Os novos testes e2e cobrem:**
- criar uma galeria e ver recusada a publicação sem fotografias;
- carregar 3 fotografias de uma vez, a 360 px, com o texto comum;
- um ficheiro inválido que falha sozinho, enquanto os outros entram, com "Tentar de novo";
- "Subir" muda a ordem no site;
- "Usar como capa" muda a capa na lista do site;
- "Retirar da galeria" não apaga a fotografia da biblioteca;
- não se retira a última fotografia de uma galeria publicada;
- retirar a capa e publicar usa a primeira fotografia;
- a legenda editada aparece no site;
- juntar da biblioteca a mesma fotografia duas vezes é recusado;
- um editor não elimina a galeria de outra pessoa, num envio forçado, com a Direção como controlo;
- largura de 360 px sem deslocação horizontal.

**Capturas:** no computador e no telemóvel, revistas, em `capturas-site/` (fora do git):
- `/admin/galerias`;
- uma galeria com fotografias;
- a página pública da galeria.

Foram feitas com uma conta temporária da Direção e uma galeria temporária. As duas foram apagadas no fim.

## Problemas encontrados e como ficaram

- **A página da galeria não mostrava as mudanças numa galeria em rascunho.**
  - **Problema:** depois de "Usar como capa" ou "Retirar", a base de dados mudava mas a página continuava
    igual. Numa galeria em rascunho nenhuma etiqueta do site muda, e voltar ao mesmo endereço mostrava a
    versão guardada no browser.
  - **Solução:** as ações da grelha pedem ao Next que volte a gerar a página (`refresh()`), em vez de
    redirecionar para ela. Os e2e encontraram o problema e confirmam a correção.
- **Duas falhas encontradas nas capturas, ambas corrigidas com teste:**
  - o botão dizia "Carregar 0 fotografias" antes de se escolher alguma; agora diz "Carregar fotografias";
  - na lista do painel, uma galeria sem capa mostrava um quadrado vazio; agora mostra a primeira fotografia,
    como o site.
- **Avisos "upstream image response failed … 400" durante o e2e.** São os mesmos das partes anteriores. A
  limpeza dos testes apaga as imagens enquanto a página ainda as pede. Só existem no ambiente de testes.
- **Data em formato inglês nas capturas.** O browser das capturas está em inglês. Num browser em português
  aparece dia/mês/ano.
- **Uma conta de capturas antiga** ("captura-editor") tinha ficado na base de testes local deste ambiente.
  Foi apagada com a desta parte. Não existia em mais nenhum sítio.

**Pontos menores que ficam registados, sem correção nesta parte:**
- Ao eliminar uma galeria vazia, a confirmação diz "As 0 fotografias continuam na biblioteca."
- "Retirar" faz duas gravações separadas: primeiro tira a capa, depois apaga a ligação. Se a segunda falhar,
  a galeria fica sem capa.
- "Editar" também faz duas gravações separadas: primeiro a legenda, depois o texto alternativo. Se a segunda
  falhar, só a legenda fica gravada.
- Com dois envios em paralelo, duas fotografias podem ficar com a mesma posição. Nesse caso a ordem segue a
  data de entrada, como diz o desenho, e corrige-se no primeiro "Subir" ou "Descer".

## Configuração externa

Nenhuma nova. Continua pendente, antes de publicar:
- `CONTACT_FORM_SECRET`;
- Turnstile;
- Resend;
- domínio.

## O que fica para as partes seguintes

| Parte | Conteúdo |
|---|---|
| 4 | Páginas, contactos, mensagens e história |
| 5 | Utilizadores e convites |

Também ficaram de fora, como diz o desenho:
- a ligação da galeria às páginas de atividade e de evento no site;
- arrastar para ordenar;
- edição de imagem;
- programas.

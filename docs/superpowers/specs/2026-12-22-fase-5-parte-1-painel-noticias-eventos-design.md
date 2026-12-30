# Fase 5, parte 1 — Base do painel, notícias, eventos e fotografias

> Desenho aprovado em conversa a 22/12/2026: forma A (formulários próprios por secção com peças comuns) e
> Fase 5 dividida em cinco partes. Esta é a parte 1.

## Intenção

A direção do CCDM deve conseguir atualizar o site sozinha, depressa e sem medo de estragar nada. O painel
é usado **tanto no telemóvel como no computador**: publicar a notícia do jogo a partir do campo deve ser tão
natural como preparar a agenda com calma em casa.

A parte 1 entrega o que vai ser mais usado:
- a estrutura do painel;
- as notícias e os eventos;
- o envio de fotografias, que é também a parte mais delicada (fotografias de menores, localização GPS).

## Objetivos

1. **Estrutura do painel**
   - Menu com as secções permitidas pela função de cada pessoa: lateral no computador, num botão no
     telemóvel.
   - Página inicial com atalhos ("Nova notícia", "Novo evento") e os conteúdos editados recentemente.
2. **Notícias**
   - Lista com pesquisa por título, filtro por estado e 20 por página. No computador é uma tabela; no
     telemóvel, cartões.
   - Criar, editar, publicar (já ou numa data), retirar e eliminar com confirmação.
3. **Eventos**
   - O mesmo que as notícias.
   - Campos próprios: início, fim opcional, "dia inteiro", local (escolhido da lista de locais ou escrito
     como nota) e atividade associada.
4. **Fotografias**
   - Envio a partir da câmara ou de ficheiros, com texto alternativo obrigatório.
   - Biblioteca para rever, editar o texto alternativo, a legenda e o crédito, e eliminar fotografias que
     não estejam em uso.
   - Escolha da fotografia de capa nos formulários.
5. **Editor de texto**
   - Negrito, itálico, títulos, listas, citações e ligações.
   - Gera exatamente os elementos que o site já sabe mostrar (`src/lib/richtext/render.tsx`).
6. **O site atualiza-se ao publicar**
   - Cada ação invalida as etiquetas de cache dessa entidade, que já existem em `src/lib/data/public.ts`.
   - Assim a direção vê a alteração no site de imediato.
   - *Antecipa uma parte da Fase 6 porque é barato e evita a confusão de "publiquei e não aparece". A
     pré-visualização de rascunhos, o sitemap e o Open Graph continuam na Fase 6.*

## Fora do âmbito (partes seguintes)

- **Parte 2:** atividades, equipas, horários, resultados, pessoas, direção e locais. Até lá, o evento
  escolhe entre os locais que já existem ou usa a nota de local.
- **Parte 3:** galerias.
- **Parte 4:** páginas, contactos, mensagens e histórico.
- **Parte 5:** utilizadores e convites.
- **Fase 6:** pré-visualização de rascunhos, SEO por página e email de aviso.

## Anti-objetivos (falhou, mesmo que funcione)

- Uma fotografia de rascunho acessível por URL público.
- Uma fotografia publicada com a localização GPS ou outros metadados da câmara.
- Uma permissão que só exista porque o botão está escondido.
- Formulários com termos técnicos ("slug", "status", "published_at") à vista de quem não é técnico.
- Perder o texto escrito por causa de um erro de validação ou de uma sessão expirada.
- Qualquer formulário inutilizável num ecrã de 360 px de largura.

## Restrições

- **Autorização nas três camadas:**
  1. proxy;
  2. `requireStaff()` em cada página e em cada Server Action;
  3. RLS.

  As escritas usam o cliente com a sessão do utilizador, **nunca** o cliente admin.
- **Matriz D4:**
  - o editor cria, edita, publica e retira notícias e eventos;
  - só elimina o que criou;
  - a direção e os administradores eliminam tudo.
- **Validação:** todos os dados são validados no servidor com Zod. As mensagens de erro estão em pt-PT,
  junto ao campo respetivo.
- **Interface:** sem conteúdos institucionais escritos nos componentes, apenas textos de interface.
- **Proteções na base de dados que se mantêm:**
  - triggers de autoria e de data de publicação;
  - histórico automático;
  - restrição `media_public_requires_alt`.
- **Fotografias (D6):**
  - `media-private` guarda tudo o que é enviado;
  - `media-public` guarda **só** as fotografias usadas em conteúdo publicado.
- **Next.js 16:** ler a documentação em `node_modules/next/dist/docs` antes de usar cache, Server Actions e
  invalidação.
- **Dependências novas:** versões fixas (Tiptap, sharp).

## Abordagens consideradas (escolha: A)

- **A. Formulários próprios por secção com peças comuns** ✅ Escolhida. Cada formulário usa as palavras
  da direção e as regras próprias de cada conteúdo.
- **B. Motor genérico de listas e formulários.** Mais rápido de alargar, mas gera formulários genéricos e
  obriga a remendos para regras específicas.
- **C. Painel de administração pronto.** Escreve no browser diretamente na base de dados, o que tira a
  verificação no servidor, e é pensado para técnicos.

## Como funciona

### Peças comuns (`src/components/admin/`)

| Peça | O que faz |
|---|---|
| `AdminShell` | Menu, cabeçalho com nome e função, e ligação "Ver site" |
| `ContentList` | Tabela (computador) ou cartões (telemóvel). Mostra título, estado, data e autor; inclui pesquisa, filtro e paginação |
| `StatusBadge` | Rascunho · Publicado · Agendado (publicado com data futura) · Retirado |
| `PublishControls` | "Guardar rascunho", "Publicar", "Agendar…" (data e hora) e "Retirar do site"; descritos abaixo |
| `RichTextEditor` | Tiptap com barra de ferramentas grande, fácil de tocar |
| `PhotoPicker` | Capa atual, "Carregar fotografia" e "Escolher da biblioteca" |
| `ConfirmDelete` | Diálogo com o título do conteúdo e o aviso de que não se pode desfazer |
| `Field`, `FormError` | Já existem e são alargados: erro por campo, campo obrigatório e ajuda |

**`PublishControls` em detalhe:**
- O botão principal muda com o estado do conteúdo:
  - num rascunho é "Publicar";
  - num conteúdo publicado é "Guardar alterações".
- Num conteúdo publicado, "Retirar do site" volta a pô-lo como rascunho e mantém a data da primeira
  publicação. Se for publicado outra vez, a notícia continua com a data original.
- Quando não há alterações por guardar, sair da página não pede confirmação. Se houver alterações, o browser
  avisa antes de sair.

### Fluxo de um formulário

1. O formulário é enviado por uma Server Action com `useActionState`.
2. Em caso de erro, os valores escritos são devolvidos para que nada se perca.
3. A ação faz, por esta ordem:
   1. `requireStaff("editor")`;
   2. validação com Zod;
   3. escrita com o cliente da sessão, sujeito ao RLS;
   4. sincronização da visibilidade das fotografias (ver abaixo);
   5. invalidação da cache;
   6. resposta "Guardado" ou "Publicado", ou redirecionamento para a página de edição depois de criar.
4. **Sessão expirada:** a ação devolve o erro "A sessão terminou. Abra o painel noutro separador, entre e
   volte a guardar." e o formulário mantém-se preenchido.
5. **Endereço do conteúdo** (a coluna `slug`):
   - é gerado a partir do título (sem acentos, minúsculas e hífenes) quando o conteúdo é criado;
   - se o endereço já existir, acrescenta `-2`, `-3`, etc.;
   - fica visível como "Endereço: ccdm.pt/noticias/…" e pode ser alterado em "Mais opções";
   - depois de publicado, mudá-lo mostra um aviso de que as ligações antigas deixam de funcionar.
6. **Datas:** são introduzidas em hora de Lisboa e convertidas no servidor. Os testes cobrem a mudança da
   hora de verão.

### Fotografias

1. **No browser:**
   - a imagem é reduzida para no máximo 2560 px no lado maior e convertida em JPEG por `canvas`;
   - a conversão já descarta o EXIF, mas o passo 3 não depende disso.
2. **Pedido de envio:**
   - a Server Action `requestUpload` verifica a função;
   - devolve um URL de envio assinado para `media-private/envios/<uuid>.jpg`;
   - o ficheiro vai do browser diretamente para o Storage, sem passar pelo limite de tamanho do
     alojamento.
3. **Server Action `finishUpload(path, alt, caption, credit)`:**
   1. descarrega o ficheiro com a sessão do utilizador;
   2. confirma com `sharp` o tipo real (JPEG, PNG, WebP ou AVIF) e o tamanho máximo de 15 MB;
   3. roda a imagem conforme a orientação;
   4. reduz para no máximo 2000 px;
   5. regrava em WebP sem metadados;
   6. guarda em `media-private/fotografias/<uuid>.webp`;
   7. apaga o envio original;
   8. cria a linha em `media` com o texto alternativo, que é obrigatório. Sem texto alternativo, a ação
      recusa o pedido.
4. **Tamanhos da imagem:** não são gerados vários tamanhos. O `next/image` do site já serve o tamanho
   certo a cada ecrã. *A proposta inicial previa variantes; isto simplifica, e a coluna `variants` fica
   vazia.*
5. **Visibilidade** (`syncMediaVisibility(mediaIds)`), depois de cada gravação:
   - se a fotografia está usada em **algum** conteúdo publicado, é copiada para `media-public` (mesmo
     caminho) e a linha fica `bucket = media-public`, `is_public = true`;
   - quando deixa de estar em uso publicado, é apagada de `media-public` e volta a `media-private`;
   - a verificação percorre **todas** as colunas que apontam para `media`: capas de notícias, eventos,
     atividades, programas, galerias e páginas; fotografias de pessoas; itens de galerias. Assim as partes
     seguintes não precisam de mexer aqui.
6. **Publicação agendada:** a fotografia passa a pública no momento em que se agenda, porque nada corre
   no servidor à hora agendada. O URL é impossível de adivinhar, mas isso não conta como proteção.
   - **Mitigação:** o aviso "A fotografia fica pública a partir de agora" aparece ao agendar.
   - Quem agenda já decidiu publicar o conteúdo.
7. **Biblioteca** (`/admin/fotografias`):
   - grelha com miniaturas, servidas por URL assinado de curta duração para as privadas;
   - mostra onde cada fotografia está a ser usada;
   - permite editar o texto alternativo, a legenda e o crédito;
   - só deixa eliminar fotografias sem uso; com uso, a mensagem diz onde estão a ser usadas.

### Texto formatado

- **Extensões Tiptap:** `Document`, `Paragraph`, `Text`, `Heading` (níveis 2 e 3), `BulletList`,
  `OrderedList`, `ListItem`, `Blockquote`, `HardBreak`, `Bold`, `Italic` e `Link` (só `https:` e
  `mailto:`).
- **Ligações:** o editor pede o endereço num campo próprio e recusa outros protocolos.
- **No servidor:**
  - o JSON é validado por um esquema que aceita só estes nós e marcas e limita a profundidade;
  - não se confia no que o browser enviou;
  - o resultado é o que se guarda.

### Invalidação da cache

- Cada ação invalida a etiqueta da entidade (`news`, `events`) e, quando a fotografia muda de bucket, a de
  `media`.
- A API exata (`updateTag` ou `revalidateTag`) é escolhida no plano depois de ler a documentação do
  Next 16.

### Permissões na interface (só para mostrar; quem decide é o servidor)

- **Editor:** vê Notícias, Eventos e Fotografias.
- **Direção e administradores:** veem também as secções das partes seguintes, à medida que forem
  existindo.
- **Botão "Eliminar":** o editor só o vê nos conteúdos que criou.
- **Eliminação recusada pelo RLS** (0 linhas apagadas): a ação devolve "Só pode eliminar conteúdos que
  criou."

### Desenho visual

- **Cores e letra:** as mesmas do site (Barlow, cores da marca), numa versão calma e funcional; o painel
  não imita o "cartaz".
- **Fundo:** claro, para leitura prolongada.
- **Tamanhos:** campos com 44 px de altura e texto a 16 px, para o telemóvel não aumentar a página ao
  escrever.
- **Ações no telemóvel:** os botões de publicação ficam fixos no fundo do ecrã durante a edição.

## Testes que provam a parte 1

- **Unitários:**
  - esquemas Zod de notícia e evento (fim antes do início, datas de verão e inverno);
  - geração do endereço;
  - validação do texto formatado (nós e marcas desconhecidos, `javascript:`, profundidade);
  - decisão da visibilidade de uma fotografia.
- **Integração** (Supabase local):
  - `syncMediaVisibility` publica e retira a fotografia do bucket público;
  - um editor não elimina a notícia de outra pessoa;
  - uma fotografia em rascunho não fica disponível pelo URL público.
- **E2E** (computador e telemóvel):
  - um editor cria uma notícia com fotografia e publica-a, e a notícia aparece em `/noticias` sem esperar;
  - a fotografia publicada não tem EXIF (o teste envia uma imagem com GPS);
  - retirar a notícia faz com que a fotografia deixe de estar acessível;
  - evento com fim antes do início → erro junto ao campo, sem perder o texto;
  - um editor não vê o botão "Eliminar" na notícia de outra pessoa, e o pedido direto é recusado;
  - menu e formulários sem deslocação horizontal em 360 px.

## Deixado ao critério de quem constrói

- Nomes de ficheiros e divisão interna dos componentes.
- O formato exato da barra de ferramentas do editor.
- A ordem e o agrupamento dos campos dentro de cada formulário, desde que os obrigatórios venham primeiro e
  "Mais opções" fique recolhido.

## Decisões minhas para rever

1. Invalidação da cache já nesta parte (antecipação da Fase 6).
2. Uma só versão WebP de no máximo 2000 px, sem variantes.
3. "Retirar do site" volta a rascunho e mantém a data da primeira publicação.
4. Na publicação agendada, a fotografia fica pública ao agendar, com aviso.
5. Locais escolhidos da lista existente ou escritos como nota. A gestão de locais fica para a parte 2.

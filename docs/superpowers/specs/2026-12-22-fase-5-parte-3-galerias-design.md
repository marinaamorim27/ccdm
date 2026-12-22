# Fase 5, parte 3 — Galerias no painel

**Estado:** aprovado na conversa a 22/12/2026 (opção B para o texto alternativo e o desenho proposto).
Este documento escreve o que foi combinado.

## Intenção

Uma pessoa da equipa do clube, no fim de um jogo ou de uma festa, deve conseguir pôr no site as fotografias
do telemóvel em poucos minutos:
1. criar a galeria;
2. carregar as fotografias todas de uma vez;
3. escolher a capa;
4. publicar.

O site público já mostra as galerias publicadas (`/galeria` e `/galeria/<endereço>`). Falta o painel.

## Objetivos

- Uma secção "Galerias" no painel, para editores e Direção.
- Carregar **várias fotografias de uma vez**, no telemóvel ou no computador, com **um texto alternativo
  comum ao lote**.
- Ordenar as fotografias, escrever legendas, escolher a capa, retirar fotografias e juntar fotografias que
  já estejam na biblioteca.
- Publicar, agendar, guardar como rascunho e retirar do site, como nas notícias.

## Fora do âmbito

- **Ligar galerias às páginas de atividades ou eventos no site.** A galeria pode guardar a atividade ou o
  evento a que pertence, mas o site não mostra essa ligação nesta parte. Fica para a Fase 6, com o SEO.
- **Arrastar para ordenar.** Usam-se "Subir" e "Descer", como no resto do painel.
- **Edição de imagem** (recortar ou rodar) e deteção de rostos.
- **Programas** (`program_id`): ficam por usar, como na parte 2.

## O que não pode acontecer

- **Fotografias públicas sem texto alternativo.** A base de dados já o recusa; o painel nunca pode
  contornar essa regra.
- **Uma fotografia em rascunho ou privada ficar visível.** Só fica pública quando é usada em algo
  publicado: é a regra da parte 1 (`syncMediaVisibility`).
- **Perder fotografias ao apagar ou retirar.** Eliminar uma galeria ou retirar uma fotografia nunca apaga a
  fotografia da biblioteca.
- **Um carregamento que falha a meio deixar a galeria num estado confuso.** Cada fotografia sobe por si: as
  que entraram ficam, e as que falharam são indicadas pelo nome, com um botão "Tentar de novo".

## Abordagens consideradas

| Opção | Como funciona | Avaliação |
|---|---|---|
| **A** | Carregar várias; texto alternativo obrigatório em cada uma antes de publicar. | É a mais acessível, mas pesada para 40 fotografias. |
| **B (escolhida)** | Carregar várias com um texto comum do lote; melhorar depois uma a uma. | É rápida no telemóvel, cumpre a regra da base de dados, e numa galeria as fotografias são parecidas. |
| **C** | Uma de cada vez, como hoje. | Não exige trabalho novo, mas é lenta para galerias grandes. |

## Desenho

### Permissões

| Ação | Editor | Direção |
|---|---|---|
| Criar, alterar, publicar e retirar do site | Sim (decisão D4) | Sim |
| Juntar, ordenar e retirar fotografias | Sim | Sim |
| Eliminar a galeria | Só as que criou | Sim |

Cada regra é aplicada em três camadas:
1. o menu;
2. `requireStaff("editor")` nas páginas e `actionGuard("editor")` nas ações;
3. o RLS, que já existe (`galleries` e `gallery_items`).

### Lista `/admin/galerias`

- Mostra o título, a data, o estado (`StatusBadge`), o número de fotografias e a miniatura da capa.
- Tem pesquisa por título, filtro por estado e paginação, como nas notícias (`ListFilters`, `Pagination`).
- O botão "Nova galeria" abre um formulário curto: título, data (por omissão, o dia de hoje em Lisboa) e
  descrição.
  - Ao criar, guarda a galeria em rascunho e abre a sua página, já pronta para acrescentar fotografias.

### Página da galeria `/admin/galerias/<id>`

Tem três blocos, por esta ordem.

**1. Dados**
- **Campos:**
  - título;
  - data;
  - descrição;
  - atividade (opcional);
  - evento (opcional);
  - em "Mais opções": endereço, título SEO e descrição SEO, como nas notícias.
- **Publicação:** `PublishControls`, como nas notícias (Publicar, Agendar, Guardar rascunho e Retirar do
  site).
- **Regras ao publicar:**
  - **Sem fotografias:** a galeria não se publica. A mensagem é "Acrescente pelo menos uma fotografia antes
    de publicar." Esta regra aplica-se também a publicações agendadas.
  - **Sem capa:** ao publicar, a primeira fotografia passa a ser a capa.

**2. Acrescentar fotografias**
- **Carregar do dispositivo:**
  - um campo de ficheiros com `multiple` e `accept="image/*"`; no telemóvel deixa escolher da galeria ou
    tirar fotografias;
  - por baixo, o campo **"Texto alternativo para estas fotografias"**, obrigatório, com a ajuda "Descreva
    o que se vê, por exemplo «Jogo CCDM contra Adversário, 13 de dezembro». Depois pode melhorar o texto de
    cada fotografia.";
  - um aviso curto e fixo: "Fotografias de menores precisam de autorização dos pais.";
  - o botão "Carregar N fotografias".
- **Como funciona o carregamento:**
  1. Cada ficheiro é reduzido no browser (`resizeForUpload`).
  2. O servidor dá um envio (`requestUpload`), e o ficheiro sobe direto para o bucket privado.
  3. Uma nova ação, `addUploadToGallery`, chama `ingestUpload` com o texto comum. Acrescenta a fotografia
     ao fim da galeria, sincroniza a visibilidade e invalida a cache.
- **Progresso:**
  - os ficheiros sobem **dois de cada vez**;
  - aparece "A carregar 7 de 40…", numa região `aria-live`;
  - no fim aparece "40 fotografias acrescentadas." ou "38 acrescentadas; 2 falharam:", seguido dos nomes
    dos ficheiros e do botão "Tentar de novo".
- **Validação no browser, antes de enviar:** os ficheiros que não são imagem ou que passam dos 15 MB
  aparecem logo como falhados, com a razão.
- **Juntar da biblioteca:** reutiliza `PhotoPicker` (pesquisa na biblioteca) e junta a fotografia
  escolhida ao fim da galeria.
  - Se a fotografia já estiver na galeria, a mensagem é "Esta fotografia já está na galeria."

**3. Fotografias da galeria**
- **Grelha de miniaturas:** duas colunas no telemóvel e quatro ou cinco no computador, na ordem da galeria.
- **Cada fotografia tem:**
  - a miniatura;
  - a marca "Capa", se for a capa;
  - "Subir" e "Descer";
  - "Editar", que abre um `InlineEditor` com a legenda e o texto alternativo;
  - "Usar como capa";
  - "Retirar da galeria", que confirma e não apaga a fotografia da biblioteca.
- **Onde se gravam os textos:**
  - a legenda é desta galeria e fica em `gallery_items.caption`;
  - o texto alternativo é da fotografia e fica em `media.alt_text`. Por isso, mudá-lo aqui muda-o em todos
    os sítios onde a fotografia é usada, e a ajuda do campo di-lo.
- **Retirar a capa:** a galeria fica sem capa e, ao publicar, aplica-se a regra da primeira fotografia.
- **Retirar a última fotografia de uma galeria publicada:** é recusado, com a mensagem "Uma galeria
  publicada precisa de pelo menos uma fotografia. Retire-a do site primeiro."
- **Ordem:** guarda-se em `position` (10, 20, 30…), com `reorder` e `writeOrder` da parte 2. O tipo
  `OrderedTable` ganha `gallery_items`, ou uma variante, porque a chave da tabela é composta.

### Eliminar uma galeria

- O botão aparece só a quem pode eliminar: a Direção ou o autor.
- A confirmação diz "As N fotografias continuam na biblioteca."
- Depois de eliminar, a visibilidade de cada fotografia é sincronizada: deixa de ser pública se não for
  usada noutro conteúdo publicado.

### Cache e site

- Todas as ações que mudam uma galeria publicada invalidam as tags `galleries` e `gallery:<endereço>`.
  - Se mudar a capa ou a ordem, a página inicial também muda, se mostrar galerias. A tag `galleries` já
    cobre isso.
- O site público mantém-se como está. Há uma única mudança: uma galeria publicada sem capa (vinda de dados
  antigos) usa a primeira fotografia (`listGalleries` e `getGallery`).

### Menu e outras peças

- `nav.ts` ganha "Galerias" (editor), depois de "Fotografias".
- `ADMIN_PATH` passa a incluir `galleries` e `gallery_items`, para as ligações em "Onde é usada", na página
  de cada fotografia.

## Testes esperados

- **Unitários:**
  - o esquema do formulário;
  - a regra "sem fotografias não publica";
  - a escolha automática da capa;
  - a validação dos ficheiros no browser (tipo e tamanho).
- **Integração:** juntar fotografias a uma galeria publicada torna-as públicas; eliminar a galeria volta a
  torná-las privadas, se não forem usadas noutro sítio.
- **e2e:**
  - o editor cria uma galeria no telemóvel, carrega 3 fotografias de uma vez com o texto comum, escolhe a
    capa, publica, e a galeria aparece em `/galeria` com as 3 fotografias e a capa certa;
  - um carregamento com um ficheiro inválido acrescenta os outros e mostra o nome do que falhou;
  - "Subir" muda a ordem no site;
  - "Retirar da galeria" não apaga a fotografia da biblioteca;
  - publicar sem fotografias é recusado;
  - o editor não elimina a galeria de outra pessoa, mesmo com um pedido forjado; quando a Direção repete o
    mesmo pedido, funciona;
  - a 360 px não há deslocação horizontal.
- **pgTAP:** confirmar que existe o caso "o editor não elimina uma galeria de outro autor"; acrescentá-lo se
  faltar.

## Decisões minhas (para rever)

- **Dois envios em paralelo:** é rápido sem sobrecarregar a rede móvel nem o servidor.
- **A primeira fotografia é a capa por omissão:** evita que uma galeria publicada fique sem imagem na
  lista.
- **O texto alternativo é editado na própria fotografia, e não por galeria:** é a regra da base de dados da
  parte 1. A legenda, essa, é por galeria.
- **Posição das fotografias carregadas:** cada fotografia nova recebe a posição seguinte à maior que já
  existe. Com dois envios em paralelo, duas podem ficar com a mesma posição. O desempate faz-se pela data
  de entrada (`created_at`), no painel e no site. O primeiro "Subir" ou "Descer" volta a numerar tudo de
  10 em 10.
- **A galeria nova fica logo em rascunho:** assim as fotografias têm onde ficar enquanto sobem.

## O que fica para quem constrói

- A disposição exata da grelha.
- A forma de reaproveitar o `PhotoUploader`, extraindo partes comuns ou criando um componente novo.
- Os nomes internos das funções que não são partilhadas com outras partes.

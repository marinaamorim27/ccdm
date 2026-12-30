# Fase 5, parte 2 — Atividades, equipas, horários, resultados, pessoas, direção e locais

> Desenho aprovado em conversa a 22/12/2026 ("avança"), com a opção A para os resultados: aparecem já no
> site, na página de cada atividade. Segue a forma A da parte 1: formulários próprios por secção, com as
> peças comuns que já existem.
>
> As decisões marcadas *(decisão minha)* não foram discutidas. Estão aqui para poderem ser revistas.

## Intenção

A direção deve conseguir manter a estrutura do clube atualizada sem ajuda técnica:
- que atividades existem e em que estado estão;
- quem as orienta;
- quando e onde treinam;
- os resultados mais recentes;
- quem faz parte da direção.

O painel continua a ser usado **tanto no telemóvel como no computador**. O resultado introduzido no fim de um
jogo, ainda no campo, aparece logo no site.

## Objetivos

1. **Atividades:** listar, criar, editar, publicar (já ou agendado), retirar e eliminar.
   - Campos:
     - nome;
     - categoria (Desporto, Cultura ou Outra);
     - estado de funcionamento (Ativa, Planeada, Suspensa ou Inativa);
     - resumo e texto;
     - local habitual;
     - fotografia de capa;
     - endereço.
   - Ordem na lista do site, com "Subir" e "Descer".
   - Na página de cada atividade, por baixo dos dados da atividade e cada um editado no próprio lugar:
     - **Equipas:** nome, escalão, época, competição, notas e "Em atividade".
     - **Horários:** dia da semana, início, fim, equipa (opcional), local, notas, "a partir de" e
       "válido até". Cada horário é publicado ou fica em rascunho.
     - **Responsáveis:** pessoa e função (por exemplo, "Treinador").
2. **Resultados:** um formulário rápido, pensado para o telemóvel.
   - Campos:
     - equipa;
     - data (hoje por omissão);
     - um de dois tipos:
       - **Jogo:** adversário, Casa/Fora/Neutro, golos (ou pontos) marcados e sofridos;
       - **Classificação:** texto livre, como "2.º lugar, 100 m";
     - competição;
     - notas.
   - Lista com filtro por atividade, 20 por página, do mais recente para o mais antigo.
3. **Pessoas:** nome, fotografia, nota biográfica e a caixa "Autorizou aparecer no site".
   - Cada pessoa é registada uma vez e depois escolhida como responsável ou como membro da direção.
4. **Direção:** os membros agrupados por mandato, cada um com pessoa, cargo e mandato (por exemplo,
   "2025–2027"). A ordem acerta-se com "Subir" e "Descer".
5. **Locais:** nome, morada, ligação para o mapa e notas.
   - Eliminar um local que está em uso é recusado, e a mensagem diz onde está a ser usado.
6. **No site público:**
   - **Últimos resultados:** nova secção na página de cada atividade, com os 5 resultados publicados mais
     recentes das suas equipas. Mostra data, equipa, adversário, local do jogo e marcador, ou o texto da
     classificação, e a competição.
   - **Horários futuros:** um horário que só começa mais tarde aparece com "A partir de 7 de setembro"
     *(decisão minha: assim não parece que já está em vigor)*.
   - Cada gravação atualiza já o site, através das etiquetas de cache que existem: `activities`,
     `activity:<endereço>` e `board`.

## Fora do âmbito

- **Programas** (por exemplo, Interfreguesias 2026) e a sua ligação a equipas e resultados. As colunas
  existem na base de dados, mas ficam vazias por agora.
- **Ligação de um resultado a um evento da agenda** (`results.event_id`).
- **Coordenadas dos locais** (latitude e longitude): o site não as usa. A ligação para o mapa chega.
- **SEO por atividade:** fica para a Fase 6, como nas notícias.
- **Página pública de resultados** ou tabela de classificação: só a secção na página da atividade.
- **Parte 3:** galerias. **Parte 4:** páginas, contactos, mensagens e histórico. **Parte 5:** utilizadores
  e convites.

## Anti-objetivos (falhou, mesmo que funcione)

- Uma atividade **planeada** que pareça estar em funcionamento, no site ou na pré-visualização do painel.
- Uma pessoa sem autorização (`is_public = false`) visível no site: nome, função ou fotografia.
- Perder o histórico de resultados por eliminar uma equipa ou uma atividade sem querer.
- Um editor a conseguir alterar atividades, equipas, responsáveis, pessoas ou direção, mesmo que a
  interface o deixe tentar.
- Resultados ou horários inventados, ou texto institucional escrito nos componentes.
- Qualquer formulário inutilizável num ecrã de 360 px de largura.
- Perder o que foi escrito por causa de um erro de validação ou de uma sessão expirada.

## Restrições

- **Autorização em três camadas** (AGENTS.md):
  1. proxy;
  2. `requireStaff`/`actionGuard` com a função mínima certa em cada página e em cada Server Action;
  3. RLS.

  As escritas usam o cliente com a sessão do utilizador, nunca `admin.ts`.
- **Permissões (D4 e RLS já existentes):**

  | Secção | Editor | Direção e Admin |
  |---|---|---|
  | Atividades, equipas, responsáveis | ver | tudo |
  | Horários | criar, editar, publicar; eliminar só os seus | tudo |
  | Resultados | criar, editar, publicar; eliminar só os seus | tudo |
  | Locais | criar e editar | tudo, incluindo eliminar |
  | Pessoas, Direção | — | tudo |

- **Validação:** com Zod no servidor e mensagens em pt-PT junto ao campo. Os limites de tamanho são os da
  base de dados.
- **Ecrãs:** tudo funciona em 360 px. Botões grandes e fáceis de tocar.
- **Testes:**
  - `npm run check`, `npm run build` e `npm run test:e2e` passam;
  - os testes e2e que escrevem dados correm só no projeto `desktop`;
  - os testes não dependem de dados deixados por outros testes (lição da parte 1).

## Abordagens consideradas (escolha: A)

- **A. A atividade como página central** ✅ Escolhida. Equipas, horários e responsáveis são editados dentro
  da página da atividade. É assim que a direção pensa ("o futebol treina à terça"). Resultados, pessoas,
  direção e locais têm secções próprias.
- **B. Uma secção por tabela** (Equipas, Horários e Responsáveis no menu). É mais simples de construir, mas
  obriga a escolher a atividade em cada formulário e espalha a informação de uma atividade por quatro
  ecrãs.
- **C. Tudo num único formulário grande da atividade**, com listas repetíveis. Uma gravação só, mas um erro
  num horário bloqueia a gravação de tudo o resto, e as permissões diferentes (o editor mexe nos horários,
  não na atividade) não cabem num só formulário.

Sobre os resultados, escolheu-se mostrá-los já no site (A) em vez de os gerir só no painel (B), porque dados
que ninguém vê não são mantidos.

## Como funciona

### Menu do painel

| Entrada | Função mínima |
|---|---|
| Atividades | Editor |
| Resultados | Editor |
| Locais | Editor |
| Pessoas | Direção |
| Direção | Direção |

As entradas são acrescentadas a `ADMIN_NAV` a seguir a "Fotografias". Esconder uma entrada não protege
nada: cada página chama `requireStaff` com a função da tabela.

### Atividades

- **Lista** (`/admin/atividades`):
  - mostra nome, categoria, estado de funcionamento, estado de publicação e "Subir"/"Descer" (só para a
    Direção);
  - sem paginação, porque são poucas *(decisão minha)*;
  - "Nova atividade" só aparece à Direção.
- **Página da atividade** (`/admin/atividades/[id]`), por esta ordem:
  1. **Formulário da atividade:**
     - usa o `PublishControls` da parte 1, com Agendar, e o `PhotoPicker`;
     - o endereço fica em "Mais opções";
     - para o editor, os campos aparecem desativados, sem barra de publicação, com a nota "Só a Direção
       altera os dados da atividade." *(decisão minha: o editor precisa de abrir a atividade para gerir os
       horários)*.
  2. **Equipas, Horários e Responsáveis:** três secções irmãs do formulário, nunca dentro dele, porque não
     se aninham formulários.
     - Cada linha mostra um resumo e "Editar".
     - "Editar" abre por baixo um pequeno formulário próprio, com Server Action própria.
     - "Adicionar …" abre um formulário vazio no mesmo sítio.
  3. **Eliminar a atividade** (só a Direção), em baixo.
- **Eliminar em cascata.** A base de dados apaga equipas, horários, responsáveis e resultados quando se
  apaga a atividade.
  - Por isso, eliminar uma atividade **com resultados** é recusado, com a mensagem "Esta atividade tem
    resultados registados. Retire-a do site ou marque-a como Inativa." *(decisão minha)*.
  - Sem resultados, a confirmação diz quantas equipas, horários e responsáveis são apagados com ela.
  - A mesma regra vale para eliminar uma equipa com resultados: a mensagem sugere desmarcar "Em atividade".
- **Estado de funcionamento:**
  - é escolhido com botões de opção, cada um com uma frase de ajuda (por exemplo, Planeada: "Ainda não
    começou. O site mostra-a como planeada.");
  - o selo do painel usa o mesmo componente que o site (`ActivityStatus`).
- **Horários:**
  - não se agendam; um horário é publicado ou fica em rascunho *(decisão minha)*;
  - o fim tem de ser depois do início;
  - "Válido até" não pode ser anterior a "a partir de";
  - os horários publicados só aparecem no site se a atividade também estiver publicada (RLS);
  - o editor elimina só os horários que criou, e a Direção elimina todos.
- **Responsáveis:**
  - escolhe-se a pessoa numa lista;
  - a lista indica as pessoas sem autorização com "(não aparece no site)";
  - a função é texto livre (por exemplo, "Treinador" ou "Encenadora");
  - a ordem acerta-se com "Subir"/"Descer".

### Resultados

- **Lista** (`/admin/resultados`):
  - filtro por atividade e 20 por página;
  - cada linha mostra data, equipa, adversário ou classificação, marcador e estado.
- **Formulário** (`/admin/resultados/novo` e `/admin/resultados/[id]`):
  - **Equipa:** lista agrupada por atividade (`optgroup`). As equipas inativas aparecem no fim, com
    "(inativa)".
  - **Tipo:** "Jogo" ou "Classificação". O tipo mostra os campos certos.
    - O servidor exige marcados e sofridos juntos, ou o texto da classificação, como a restrição da base
      de dados.
    - No tipo Jogo, o texto da classificação é ignorado, e vice-versa.
  - **Botões:** "Publicar" e "Guardar rascunho"; num resultado publicado, "Guardar alterações" e "Retirar
    do site". Não se agenda *(decisão minha)*.
  - **Depois de criar,** fica-se na página do resultado com "Guardado." e a ligação "Registar outro
    resultado". Isto é útil quando há vários jogos no mesmo dia.
- **Site:**
  - `getActivity` passa a trazer os 5 resultados publicados mais recentes das equipas da atividade, por
    `played_on` decrescente;
  - a apresentação é feita num componente novo, `ResultList`;
  - o marcador aparece como "3–1" e o local do jogo como "Casa", "Fora" ou "Neutro";
  - sem resultados, a secção não aparece;
  - as ações de resultados invalidam `activities` e `activity:<endereço>` da atividade da equipa.

### Pessoas

- **Lista** (`/admin/pessoas`):
  - pesquisa por nome;
  - cada linha mostra nome, selo "Aparece no site" ou "Não aparece no site", e onde a pessoa é usada
    (Direção, Responsável de …).
- **Formulário:** nome, fotografia (`PhotoPicker` com o rótulo "Fotografia"), nota biográfica e a caixa
  "Autorizou aparecer no site".
  - A caixa tem esta ajuda: "Marque só com autorização da própria pessoa (ou do encarregado de educação).
    Sem isto, o nome não aparece no site."
- **Fotografias:** depois de gravar, chama-se `syncMediaVisibility`. A regra que já existe
  (`findMediaUses`) torna a fotografia pública quando a pessoa é pública.
- **Eliminar:**
  - a confirmação lista os lugares de onde a pessoa sai: Direção e responsável de cada atividade;
  - a base de dados apaga esses registos em cascata;
  - invalida `board` e `activities`.
- **Cache:** gravar uma pessoa invalida `board` e `activities`, porque o nome aparece nos dois.

### Direção

- **Página** (`/admin/direcao`): os membros agrupados por mandato, cada um com pessoa, cargo e
  "Subir"/"Descer".
  - "Adicionar membro" abre um formulário com pessoa, cargo e mandato.
  - O mandato é texto. Propõe-se o último mandato usado.
- **Site:** a página "Sobre" continua igual. Lista todos os membros pela ordem definida, com o mandato de
  cada um.
  - Quando há um novo mandato, a Direção acrescenta os novos membros e elimina os antigos *(decisão minha:
    a tabela não tem a noção de "mandato em curso" e não se muda a base de dados por isso)*.

### Locais

- **Lista** (`/admin/locais`) e formulário com nome, morada, ligação para o mapa (só `https://`) e notas.
- **Eliminar** (só a Direção):
  - verifica antes onde o local é usado: atividades, horários e eventos;
  - se estiver em uso, recusa e lista os usos, com ligações, como nas fotografias;
  - a base de dados poria esses campos a vazio em silêncio, por isso a verificação é obrigatória.
- **Cache:** gravar um local invalida `activities` e `events`, porque o nome aparece nas páginas de
  atividades e de eventos.

### Ordem ("Subir" e "Descer")

- **Uma Server Action por tabela:** `moveActivity`, `moveTeam`, `moveStaff` e `moveBoardMember`.
- **Como funciona:**
  1. lê a lista do mesmo grupo (as equipas e os responsáveis de uma atividade, os membros de um mandato,
     todas as atividades);
  2. troca a posição com o vizinho;
  3. regrava `sort_order` como 10, 20, 30…, para corrigir valores repetidos.
- **Formulário:** um `<form>` por botão, com o `id` escondido.
- **Sem JavaScript:** funciona na mesma, porque a ação redireciona para a própria página.

### Fotografias da biblioteca

`ADMIN_PATH` passa a incluir `activities` (`/admin/atividades`) e `people` (`/admin/pessoas`). Assim, a
lista "onde está a ser usada" tem ligações para estes conteúdos.

### Peças reutilizadas e novas

- **Reutilizadas:**
  - `PublishControls`, `PhotoPicker`, `RichTextEditor`, `ConfirmDelete`, `Field`/`FormError`,
    `StatusBadge`;
  - `content-form.ts`, `list.ts`, `refreshTags` e `actionGuard`.
- **`slug-db.ts`:** passa a aceitar `"activities"`.
- **Novas:**
  - `InlineEditor`: a linha com "Editar", que abre o formulário no próprio sítio;
  - `MoveButtons`: "Subir" e "Descer";
  - `RadioCards`: as opções com ajuda, usadas no estado de funcionamento e no tipo de resultado;
  - `ResultList`, no site.

## Testes

- **Unitários:**
  - esquemas de atividade, equipa, horário, resultado, pessoa, membro da direção e local, com limites,
    obrigatórios e regras cruzadas (fim depois do início, marcador completo ou classificação);
  - cálculo da nova ordem;
  - formatação do resultado público.
- **Integração** (base de dados local):
  - recusa de eliminar uma atividade ou equipa com resultados;
  - recusa de eliminar um local em uso;
  - `getActivity` devolve só resultados publicados, de atividades publicadas, no máximo 5.
- **e2e** (desktop):
  - a Direção cria uma atividade, uma equipa, um horário e um responsável, publica, e vê tudo na página
    pública;
  - o editor regista um resultado no telemóvel e vê-o no site;
  - o editor não consegue gravar a atividade: os campos estão desativados e um envio forçado é recusado;
  - pessoa sem autorização não aparece no site;
  - membros da direção e a sua ordem;
  - local em uso não se elimina;
  - "Subir"/"Descer".
- **pgTAP:** as permissões destas tabelas já estão cobertas em `02_conteudos_test.sql`. Acrescenta-se o
  caso "o editor elimina um resultado que não criou" (recusado), se ainda não existir.

## Deixado a quem constrói

- **Cópia das mensagens de ajuda:** segue o tom da parte 1.
- **`InlineEditor` e `<details>`:** se o `InlineEditor` usar `<details>`, a gravação tem de manter o
  formulário aberto quando há erros.
- **Lista de pessoas** nos formulários de responsável e de direção: um `<select>` simples basta para as
  dezenas de pessoas esperadas.
- **Ficheiros e nomes:** a divisão exata segue o padrão de `src/lib/admin/news/` (`schema.ts`,
  `queries.ts`, `actions.ts`).

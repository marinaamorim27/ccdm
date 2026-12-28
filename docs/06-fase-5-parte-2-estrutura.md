# CCDM — Fase 5, parte 2: atividades, equipas, horários, resultados, pessoas, direção e locais

Segunda de cinco partes do painel `/admin`. Agora a estrutura do clube também se gere no painel:
- as atividades, com as suas equipas, horários e responsáveis;
- os resultados;
- as pessoas;
- a direção;
- os locais.

- Desenho: `docs/superpowers/specs/2026-12-22-fase-5-parte-2-painel-estrutura-design.md`
- Plano: `docs/superpowers/plans/2026-12-22-fase-5-parte-2-painel-estrutura.md`

## O que foi feito

### Menu e permissões

| Secção | Quem vê | O que pode fazer |
|---|---|---|
| Atividades | Editores e Direção | Os editores veem a atividade só para leitura e gerem os horários. A Direção altera tudo. |
| Resultados | Editores e Direção | Os editores registam resultados e eliminam só os que registaram. A Direção elimina qualquer um. |
| Locais | Editores e Direção | Os editores criam e alteram locais. Só a Direção elimina. |
| Pessoas | Só Direção | |
| Direção | Só Direção | |

Cada regra é aplicada em três camadas:
1. o menu;
2. a verificação no servidor, em cada página e em cada ação;
3. o RLS do Postgres.

Há testes que enviam pedidos forjados com a sessão de um editor. Esses pedidos são recusados. No mesmo
teste, a Direção repete o mesmo pedido e ele funciona, o que prova que a recusa vem do servidor e não de um
erro no próprio teste.

### Atividades

- **Lista:** com o estado de cada atividade. Os botões "Subir" e "Descer" mudam a ordem no site; só a
  Direção os vê.
- **Página de cada atividade:** reúne tudo o que lhe pertence.
  - **Dados:** nome, categoria, estado de funcionamento, resumo, texto, local e fotografia. Cada estado de
    funcionamento tem uma explicação curta: Em funcionamento, Planeada, Suspensa ou Inativa.
  - **Equipas:** escalão, época, competição e "Em atividade". Só as equipas em atividade aparecem no site.
  - **Horários:** dia, horas, equipa, local, notas, "A partir de" e "Válido até". Cada horário publica-se ou
    fica em rascunho.
  - **Responsáveis:** uma pessoa e a sua função. Quem não autorizou aparecer no site fica marcado com "(não
    aparece no site)".
- **Eliminar uma atividade ou equipa com resultados é recusado.** O painel sugere marcá-la como Inativa, ou
  desmarcar "Em atividade" na equipa. Assim, os resultados não se perdem.

### Resultados

- **Formulário pensado para o telemóvel:**
  - escolhe-se a equipa, agrupada por atividade;
  - escolhe-se o tipo:
    - **Jogo:** adversário, Casa/Fora/Neutro e marcador;
    - **Classificação:** por exemplo «2.º lugar, 100 m»;
  - publica-se.
- **Depois de gravar** o painel volta à lista de resultados, com a confirmação no topo.
- **Lista** filtrável por atividade.
- **No site:** cada atividade ganha a secção "Últimos resultados", com os 5 resultados publicados mais
  recentes.

### Horários no site

- Um horário com "A partir de" numa data futura aparece com "A partir de 7 de setembro".
- Um horário cujo "Válido até" já passou deixa de aparecer.
- O dia de referência é o de Lisboa.

### Pessoas, direção e locais

- **Pessoas:**
  - pesquisa por nome;
  - a caixa "Autorizou aparecer no site";
  - a lista dos sítios onde cada pessoa aparece.

  Ao eliminar uma pessoa, o painel mostra de onde ela também sai.
- **Direção:**
  - os membros ficam agrupados por mandato, do mais recente para o mais antigo;
  - "Subir" e "Descer" mudam a ordem dentro do mandato;
  - os membros acrescentam-se na própria página.
- **Locais:**
  - ligação ao mapa (só endereços https);
  - a lista "Onde é usado".

  Eliminar um local em uso é recusado; o painel diz onde está a ser usado.

## Ficheiros principais

- **Lógica do painel:** `src/lib/admin/`
  - `activities/`, `teams/`, `schedules/`, `staff/`, `results/`, `people/`, `board/`, `locations/`: o
    esquema, as consultas e as ações de cada um;
  - `order.ts` e `order-db.ts`: Subir e Descer;
  - `fields.ts`: validação comum.
- **Componentes:** `src/components/admin/`
  - formulários: `activity-form`, `team-form`, `schedule-form`, `staff-form`, `result-form`,
    `person-form`, `board-member-form`, `location-form`;
  - secções da página da atividade: `activity-sections`;
  - peças reutilizáveis: `move-buttons`, `radio-cards`, `inline-editor`, `form-messages`.
- **Páginas:** `src/app/admin/(painel)/`, com as rotas `atividades`, `resultados`, `pessoas`, `direcao` e
  `locais`.
- **Site público:**
  - `src/lib/data/public.ts`: resultados e validade dos horários;
  - `src/lib/data/results.ts`;
  - `src/lib/data/schedule.ts`;
  - `src/components/site/result-list.tsx`;
  - `src/app/(site)/atividades/[slug]/page.tsx`.
- **Testes:**
  - unitários: `tests/unit/*` (novos);
  - integração: `tests/integration/structure-rules.test.ts`;
  - e2e: `tests/e2e/admin-{atividades,atividade-detalhe,resultados,pessoas,direcao,locais}.spec.ts`;
  - pgTAP: novo caso em `supabase/tests/database/02_conteudos_test.sql`.

## Testes (todos a passar a 22/12/2026)

| Comando | Resultado |
|---|---|
| `npm run format:check` | sem diferenças |
| `npm run check` (tipos, lint, unitários) | 208 testes |
| `npx supabase test db` (RLS, pgTAP) | 77 testes |
| `npm run test:integration` | 38 testes |
| `npm run build` | sem erros |
| `npm run test:e2e` | 163 a passar, em duas corridas completas seguidas; 57 saltados de propósito |

Os 57 saltados são de dois tipos:
- os testes que gravam dados correm só no computador;
- cinco testes existem só para o telemóvel.

**Os novos testes e2e cobrem:**
- o percurso completo: a Direção cria a equipa, o horário e o responsável, e tudo aparece no site;
- "A partir de";
- erros de validação que mantêm o que foi escrito;
- responsáveis duplicados;
- recusas forçadas para o editor:
  - gravar uma atividade ou equipa;
  - eliminar o horário ou o resultado de outra pessoa;
- um resultado registado no telemóvel que aparece no site;
- uma classificação;
- "Retirar do site";
- largura de 360 px sem deslocação horizontal.

As capturas no computador e no telemóvel estão em `capturas-site/` e foram revistas:
- a página da atividade;
- o novo resultado;
- a direção;
- a página pública com "Últimos resultados".

## Problemas encontrados e como ficaram

- **Listas que voltavam ao vazio depois de um erro.**
  - **Problema:** depois de um erro de validação, o React repõe o formulário, e um `<select>` não segue
    o novo valor. O dia da semana voltava a "Escolha…".
  - **Solução:** a peça comum `SelectField` corrige isto. Também melhora os formulários de notícias e de
    eventos.
- **Testes antigos que falhavam quando correm muitos em paralelo.** Os testes agora limpam e contam só os
  seus próprios dados. Não havia defeito no limite de mensagens do servidor.
  - **Contactos:** cada processo, ao terminar, apagava todas as mensagens de teste, incluindo as que outro
    processo ainda contava para o limite por hora.
  - **Fotografias:** um teste contava todas as imagens da base de dados.
  - **Lista de atividades:** outro teste contava todas as atividades publicadas.
- **Avisos "upstream image response failed … 400" durante o e2e.** São os mesmos da parte 1 e só existem
  no ambiente de testes.
- **Data em formato inglês nas capturas.** O browser das capturas está em inglês; num browser em português
  aparece dia/mês/ano.

## Configuração externa

Nenhuma nova. Continua pendente, antes de publicar:
- `CONTACT_FORM_SECRET`;
- Turnstile;
- Resend;
- domínio.

## O que fica para as partes seguintes

| Parte | Conteúdo |
|---|---|
| 3 | Galerias |
| 4 | Páginas, contactos, mensagens e história |
| 5 | Utilizadores e convites |

Também ficaram de fora, como diz o desenho:
- programas;
- ligação de um resultado a um evento;
- coordenadas dos locais;
- SEO por atividade;
- uma página pública só de resultados.

# CCDM — Fase 5, parte 4: páginas, contactos, mensagens e histórico

Quarta de cinco partes do painel `/admin`. A Direção passa a gerir no painel:
- os textos fixos do site (as cinco páginas institucionais);
- os contactos do clube;
- as mensagens que chegam pelo formulário de contacto.

Passa também a consultar o histórico de alterações. As mensagens com mais de 12 meses são eliminadas
automaticamente.

- Desenho: `docs/superpowers/specs/2026-12-22-fase-5-parte-4-paginas-contactos-mensagens-historico-design.md`
- Plano: `docs/superpowers/plans/2026-12-22-fase-5-parte-4-paginas-contactos-mensagens-historico.md`

## O que foi feito

### Menu e permissões

| Secção | Quem vê | O que pode fazer |
|---|---|---|
| Páginas | Só a Direção | Escrever, publicar, agendar e retirar do site as cinco páginas fixas. |
| Contactos | Só a Direção | Criar, alterar, ordenar, esconder do site e eliminar contactos. |
| Mensagens | Só a Direção | Ler, mudar o estado, responder por email e eliminar. |
| Histórico | Só a Direção | Só leitura. |

As regras são aplicadas em três camadas:
1. o menu (um editor não vê as quatro secções);
2. a verificação no servidor, em cada página e em cada ação;
3. o RLS do Postgres, que já existia (esta parte acrescentou testes que o protegem).

Para cada secção com escrita há um teste que repete, com a sessão de um editor, um pedido capturado à
Direção. O pedido é recusado. A Direção repete o mesmo pedido e ele funciona, o que prova que a recusa vem
do servidor.

No início do painel, a Direção vê "N mensagens novas" (ou "1 mensagem nova"), com ligação para a caixa de
entrada. O aviso só aparece quando há mensagens novas, e um editor nunca o vê.

### Páginas

- **A lista mostra sempre as cinco páginas**: História, Missão, Instalações, Política de privacidade e
  Apresentação. Cada uma indica onde aparece no site e o estado: "Publicada", "Rascunho", "Agendada",
  "Retirada do site" ou "Ainda não escrita".
- **Editar** tem título, resumo, texto, fotografia e, em "Mais opções", o título e a descrição para pesquisa.
  Os botões são os das notícias: Guardar, Publicar, Agendar e Retirar do site.
- Uma página "ainda não escrita" é criada quando é gravada pela primeira vez. Não há botão para eliminar.
- Um endereço que não é uma das cinco páginas mostra "página não encontrada".
- Ao gravar, o site é atualizado logo: a fotografia fica pública ou privada conforme o estado, e as páginas
  "Sobre", "Privacidade" e a inicial voltam a ser geradas.

### Contactos

- **Lista** pela ordem do site, com Subir/Descer, "Editar" e "Eliminar". Os contactos escondidos têm a
  indicação "Escondido do site".
- **"Novo contacto"**, no fim da página, pede:
  - o tipo (Email, Telefone, Morada, Rede social, Horário, Outro);
  - o nome (por exemplo, «Secretaria»);
  - o valor;
  - a ligação, quando se aplica;
  - "Mostrar no site".
- **A ligação é criada no servidor:**
  - email: `mailto:`, depois de validar o endereço;
  - telefone: `tel:`, só algarismos, espaços e um `+` inicial; os espaços não entram na ligação;
  - rede social: ligação obrigatória, só `https://`;
  - outro: ligação opcional, só `https://`;
  - morada e horário: sem ligação.
- Os erros aparecem junto ao campo e o texto escrito fica no formulário.

### Mensagens

- **Caixa de entrada:** as mais recentes primeiro, 30 por página. Filtros por estado (por omissão, todas
  exceto as arquivadas) e por assunto. Cada linha mostra o nome, o assunto, a data, o início da mensagem e o
  estado; as novas aparecem a negrito.
- **Mensagem:** nome, email, telefone, assunto, data de chegada, data do consentimento e o texto completo,
  mostrado como texto simples (nunca como HTML).
  - Abrir uma mensagem "Nova" marca-a como "Lida". Isto acontece no browser, depois de a mensagem aparecer
    no ecrã. Um pedido antecipado da página (*prefetch*) não a marca como lida, e há um teste para isso.
  - "Responder por email" abre o programa de email com o assunto "Re: <assunto>".
  - "Marcar como respondida" e "Arquivar" registam quem tratou a mensagem e quando.
  - "Marcar como nova" apaga esse registo e volta à caixa de entrada, com o aviso "Mensagem marcada como
    nova.".
  - "Eliminar" pede confirmação.
- A nota "As mensagens são eliminadas automaticamente 12 meses depois de chegarem." aparece na caixa de
  entrada e em cada mensagem.

### Eliminação automática (decisão D8)

Uma migração nova ativa a extensão `pg_cron` e cria a função `private.purge_old_contact_messages()`.
- A função apaga as mensagens com mais de 12 meses e devolve quantas apagou.
- Corre todos os dias às 03:15 (hora UTC), com o nome `ccdm-eliminar-mensagens-antigas`.
- Nem visitantes nem utilizadores com sessão a podem executar.
- O histórico regista estas eliminações como feitas pelo "Sistema", sem dados pessoais.

### Histórico

- Só leitura, os mais recentes primeiro, 50 por página. Filtros por pessoa (incluindo "Sistema") e por tipo
  de conteúdo.
- **Cada linha:** data e hora de Lisboa e uma frase em português, por exemplo "Maria Silva publicou a
  notícia «Festa de Natal»".
  - Ações: criou, alterou, eliminou, publicou, retirou do site, mudou a função de.
  - Quando o conteúdo ainda existe e tem página no painel, o nome é uma ligação para ela.
  - Quem fez aparece pelo nome. Os outros casos são "Membro da equipa sem nome", "Conta removida" e
    "Sistema" (alterações feitas fora do painel ou pela eliminação automática).
- **"Ver o que mudou"** (nas alterações) mostra os campos com nomes em português, no formato "antes → depois":
  - datas em hora de Lisboa, "sim/não" e estados traduzidos;
  - texto formatado, identificadores, textos longos e campos sem tradução aparecem só como "alterado";
  - nunca há nomes técnicos de tabelas ou campos à vista.
- **Dados pessoais:** as mensagens aparecem pelo assunto («Ser sócio»), nunca pelo nome, email ou texto. As
  fotografias não mostram o caminho do ficheiro.

## Ficheiros principais

**Base de dados**
- `supabase/migrations/20261222122311_mensagens_eliminacao_automatica.sql`: `pg_cron`, função e tarefa
  diária.

**Regras (sem acesso à base de dados, com testes unitários)**
- `src/lib/admin/pages/catalog.ts`: as cinco páginas, onde aparecem e os estados no feminino.
- `src/lib/admin/pages/schema.ts`: validação do formulário das páginas.
- `src/lib/admin/contacts/schema.ts`: validação dos contactos e criação das ligações.
- `src/lib/admin/messages/rules.ts`: estados, regras de "quem tratou", resumo de uma linha e ligação de
  resposta.
- `src/lib/admin/history/labels.ts`: dicionário do histórico (tabelas, ações, campos, valores).

**Consultas e ações**
- `src/lib/admin/{pages,contacts,messages,history}/queries.ts`
- `src/lib/admin/{pages,contacts,messages}/actions.ts`

**Páginas do painel e componentes**
- `src/app/admin/(painel)/paginas/page.tsx` e `paginas/[chave]/page.tsx`
- `src/app/admin/(painel)/contactos/page.tsx`
- `src/app/admin/(painel)/mensagens/page.tsx` e `mensagens/[id]/page.tsx`
- `src/app/admin/(painel)/historico/page.tsx`
- `src/components/admin/page-form.tsx`, `contact-form.tsx` e `mark-read.tsx`

**Alterados**
- `src/lib/admin/nav.ts`: as quatro secções no menu, só para a Direção.
- `src/app/admin/(painel)/page.tsx`: aviso das mensagens novas.
- `src/lib/admin/order-db.ts`: os contactos podem ser ordenados.
- `src/lib/admin/media/visibility.ts`: o "onde é usada" de uma fotografia leva à página certa.
- `src/app/(site)/{atividades,agenda,noticias,galeria}/[slug]/page.tsx`: correção descrita em "Problemas".

**Testes**
- Unitários:
  - `tests/unit/pages-catalog.test.ts`, `page-schema.test.ts`, `admin-contact-schema.test.ts`;
  - `message-rules.test.ts` e `history-labels.test.ts`;
  - `admin-nav.test.ts` (atualizado).
- pgTAP:
  - `supabase/tests/database/04_mensagens_test.sql` (novo);
  - casos novos em `02_conteudos_test.sql`.
- Integração: `tests/integration/messages.test.ts`.
- e2e: `tests/e2e/admin-paginas.spec.ts`, `admin-contactos.spec.ts`, `admin-mensagens.spec.ts` e
  `admin-historico.spec.ts`.

## Testes (todos a passar a 22/12/2026)

| Verificação | Resultado |
|---|---|
| `npm run format:check` | sem diferenças |
| `npm run check` (tipos, lint, unitários) | 266 testes unitários a passar |
| `npx supabase test db` (pgTAP, depois de `supabase db reset`) | 89 testes a passar |
| `npm run test:integration` | 40 testes a passar |
| `npm run build` | compilação sem erros |
| `npm run test:e2e`, duas execuções seguidas | 203 a passar, 85 saltados, 0 falhas |

Os testes saltados são os testes de escrita no projeto do telemóvel (para não duplicar dados) e os testes
que só fazem sentido num dos dois ecrãs.

**O que os e2e novos cobrem:**
- **Páginas:** escrever e publicar «Instalações» e vê-la em «Sobre»; retirá-la e ver de novo "Informação em
  preparação."
- **Contactos:**
  - criar um telefone e ver a ligação `tel:` no site;
  - mudar a ordem;
  - esconder um contacto;
  - recusar um telefone com letras sem perder o texto escrito.
- **Mensagens:**
  - uma mensagem nova fica lida ao abrir, mas não por aparecer na lista;
  - responder por email, arquivar, voltar a nova, eliminar;
  - o aviso no início do painel.
- **Histórico:** a frase em português, a ligação, "Ver o que mudou" e o filtro por pessoa.
- **Todas as secções:** o editor não entra e os pedidos forjados são recusados; nada sai do ecrã a 360 px.

**Capturas:** tiradas no computador e a 360 px, com uma conta temporária da Direção e uma mensagem de exemplo
na base de dados local. Ambas foram apagadas no fim. As capturas ficam em `capturas-site/`, que não vai
para o git.

## Problemas encontrados e como ficaram

1. **Gravar um contacto partia as páginas de atividades, eventos, notícias e álbuns (erro anterior a esta
   parte, corrigido).**
   - O rodapé de todas as páginas mostra os contactos. Gravar um contacto obriga o site a gerar de novo todas
     as páginas.
   - Nas páginas com endereço próprio (`/atividades/…`, `/agenda/…`, `/noticias/…`, `/galeria/…`), o Next
     falhava e respondia com erro 500. Até agora nenhuma ação do painel mexia nos contactos, por isso o erro
     nunca tinha aparecido.
   - Em produção, bastaria a Direção gravar um contacto para essas páginas deixarem de abrir.
   - Correção: essas quatro rotas declaram `export const instant = false`. Isto desliga só a validação de
     "navegação instantânea"; as páginas continuam pré-geradas.
   - Há um teste novo: grava um contacto e abre uma página de cada tipo.
2. **"Marcar como nova" voltava logo a "Lida".** Ao ficar na mensagem, o componente que marca como lida
   corria outra vez. Agora "Marcar como nova" volta à caixa de entrada. Foi encontrado pelo e2e.
3. **Testes que contavam dados de outros testes:**
   - um teste pgTAP antigo contava todos os registos do histórico das mensagens; agora conta só os da sua
     mensagem;
   - o ficheiro de testes unitários dos contactos do painel tinha o mesmo nome que o dos testes do
     formulário público e substituiu-o; os 6 testes originais foram repostos e o novo ficheiro chama-se
     `admin-contact-schema.test.ts`.
4. **O Next 16 guarda escondida a página anterior.** Por isso alguns testes passaram a procurar só o texto
   visível. Não afeta quem usa o site.
5. **Endereços inexistentes podem responder com código 200 (pendente).**
   - Em `/noticias/endereço-que-não-existe` (e nas outras três rotas acima), o site mostra "página não
     encontrada", mas o primeiro pedido pode responder com o código 200 em vez de 404.
   - Medi antes da correção do ponto 1: respondia sempre 200. Depois da correção, responde 404 em parte dos
     casos.
   - Fica para a Fase 6 (SEO): os motores de pesquisa podem tratar estes endereços como páginas
     verdadeiras.

## Configuração externa

- **Supabase de produção:** ativar a extensão `pg_cron` (Database → Extensions) antes de aplicar a migração
  `20261222122311_mensagens_eliminacao_automatica.sql`. Sem isso, a migração falha.
- Nada mais: não há chaves nem serviços novos.

## O que fica para as partes seguintes

- **Parte 5:** utilizadores e convites. Também dar nome às pessoas da equipa; até lá, os perfis sem nome
  aparecem como "Membro da equipa sem nome".
- **Fase 6:**
  - aviso por email quando chega uma mensagem (Resend, decisão D10);
  - pré-visualização;
  - SEO, incluindo o código 404 do ponto 5.
- **Sem prazo definido:** quanto tempo guardar o histórico.

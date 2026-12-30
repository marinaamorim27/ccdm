# Fase 6 — Ligação painel ↔ site: pré-visualização, SEO, aviso por email e agendadas (desenho)

Aprovado pela utilizadora a 22/12/2026 ("avança até ao fim"). Fica a valer a proposta da conversa, com a
escolha recomendada para os avisos: contas ativas da Direção e de administrador, email curto sem dados
pessoais.

## Para quê

Fechar a ligação entre o painel e o site público:
- a equipa vê o rascunho tal como vai ficar antes de publicar;
- o site é bem lido pelos motores de pesquisa e pelas redes sociais;
- a Direção sabe que chegou uma mensagem sem ter de abrir o painel;
- as publicações agendadas aparecem sozinhas.

## Objetivos

1. **Pré-visualizar** notícias, eventos, galerias e páginas fixas na página pública real, só para quem
   tem sessão da equipa.
2. **SEO:**
   - mapa do site;
   - título e descrição de pesquisa vindos do painel;
   - imagem de partilha (Open Graph);
   - endereço canónico;
   - dados estruturados (clube, eventos, notícias);
   - páginas inexistentes nunca indexadas.
3. **Aviso por email** de cada mensagem nova do formulário.
4. **Publicações agendadas:** provar com um teste que aparecem sozinhas.

## Não objetivos

- Pré-visualizar atividades, resultados, locais, pessoas e Direção. Não têm rascunho: o que se grava já é
  público.
- Pré-visualizar a "Apresentação" na página inicial. **Decisão minha:** só aparece na página inicial quando
  não há eventos nem notícias. O botão mostra essa explicação em vez de abrir a página.
- Mudar o anti-spam do formulário, que já está feito.
- Um mecanismo de publicação ao minuto. A atualização em poucos minutos chega, como previa a proposta
  inicial (secção 2.7).

## Anti-objetivos

- Um visitante sem sessão da equipa ver um rascunho, mesmo com a ligação de pré-visualização.
- Uma fotografia de rascunho ficar pública por causa da pré-visualização. Na pré-visualização, as imagens
  privadas são mostradas por ligações assinadas e temporárias.
- O email de aviso levar dados pessoais de quem escreveu.
- A mensagem perder-se porque o email falhou.

## Restrições

- Next.js 16 com Cache Components:
  - o Draft Mode faz as funções `'use cache'` correr de novo em cada pedido, e nada é guardado em cache;
  - o Draft Mode só se liga e desliga em Route Handlers ou Server Actions;
  - `cookies()` não pode ser usado dentro de `'use cache'`.
- **Código 404:** com Cache Components, `notFound()` depois de a resposta começar mantém o código 200, e o
  Next junta `<meta name="robots" content="noindex">` (documentação: `file-conventions/loading.md`, "Status
  codes"). Isto acontece nas páginas com endereço próprio desconhecido.

  **Decisão minha:** aceitar esta resposta "não encontrada sem indexação", como recomenda a documentação, e
  prová-la com um teste. A alternativa era consultar a base de dados no `proxy` em cada pedido, o que a
  documentação desaconselha.
- **Chave secreta (`createAdminClient`):** o aviso precisa dos emails das contas da Direção, e o formulário
  público já pode usar esta chave. O aviso fica no mesmo fluxo do formulário.
- **Variáveis de ambiente novas** (só no servidor):
  - `RESEND_API_KEY`;
  - `NOTIFY_FROM` (remetente, por exemplo `CCDM <nao-responder@ccdm.pt>`).

  Sem a chave, em desenvolvimento e nos testes o email vai para o Mailpit local (`MAILPIT_URL`, API
  `POST /api/v1/send`). Em produção sem chave, regista-se o erro e não se envia nada.

## Abordagens

**Pré-visualização**
- **Escolhida:** Draft Mode do Next, ligado por um Route Handler que confirma a sessão da equipa. A página
  pública lê o rascunho com a sessão da pessoa, por isso o RLS continua a decidir o que se vê.
- **Rejeitada:** uma página própria no painel que imitasse a pública. Duplica componentes e mostraria algo
  diferente do site real.

**Aviso por email**
- **Escolhida:** chamada HTTP direta à API do Resend (sem SDK), corrida depois da resposta ao visitante
  (`after()` do Next).
- **Rejeitada:** um gatilho na base de dados. Teria de chamar a internet a partir do Postgres, com segredos
  guardados lá.

## Como funciona

### Pré-visualização

**Entrada:** `GET /api/pre-visualizar?tipo=<noticia|evento|galeria|pagina>&id=<uuid>`.
1. Exige uma sessão da equipa válida (`getAccess("editor")`, decisão `ok`). Sem ela, redireciona para a
   entrada do painel.
2. Lê o conteúdo com a sessão da pessoa: o RLS permite à equipa ler rascunhos.
3. Calcula o endereço público a partir da base de dados, nunca de um parâmetro, para não haver
   redirecionamentos abertos:
   - notícia: `/noticias/<slug>`;
   - evento: `/agenda/<slug>`;
   - galeria: `/galeria/<slug>`;
   - páginas `historia`, `missao`, `instalacoes`: `/sobre`;
   - página `privacidade`: `/privacidade`.
4. `draftMode().enable()` e redireciona.

Um tipo ou id inválido, ou a página "apresentacao", dá 404.

**Nas páginas públicas** (as quatro de detalhe, `/sobre` e `/privacidade`):
- Se o Draft Mode estiver ligado **e** houver sessão da equipa válida, os dados vêm de leitores de
  pré-visualização:
  - sem filtro de estado nem de data;
  - lidos com o cliente da sessão;
  - fotografias privadas com URL assinado (1 hora).
- Caso contrário, usam-se os leitores públicos de sempre.

**Faixa no topo**, só em pré-visualização: "Pré-visualização. Esta página mostra o rascunho e pode ainda não
estar publicada.", com o botão "Sair da pré-visualização". O botão é uma Server Action que faz `disable()`
e volta ao mesmo endereço.

**No painel:** um botão "Pré-visualizar" (ligação que abre noutra aba) nos formulários de notícia, evento,
galeria e página. Só aparece depois de gravar pela primeira vez, porque é preciso o id.

### SEO

- **Mapa do site** (`app/sitemap.ts`):
  - páginas fixas: `/`, `/noticias`, `/agenda`, `/atividades`, `/galeria`, `/sobre`, `/contactos`,
    `/privacidade`;
  - mais as notícias, eventos, galerias e atividades publicados, com a data de alteração.
  - Fora de produção, o `robots` já bloqueia tudo; o mapa existe na mesma.
- **Metadados por página:**
  - título e descrição: o título e a descrição de pesquisa do painel, ou o título e o resumo;
  - canónico: o endereço da página;
  - Open Graph e Twitter: título, descrição e imagem. A imagem é a fotografia de capa publicada, ou o
    emblema do clube (`/icon.png`) quando não há capa;
  - tipo: `article` nas notícias, `website` nas restantes.
- **Dados estruturados (JSON-LD):**
  - página inicial: `SportsOrganization`, com o nome do site e o endereço;
  - evento: `Event`, com o nome, a data de início, o local se existir e a imagem;
  - notícia: `NewsArticle`, com o título, a data de publicação e a imagem.

  Só com dados da base de dados, nada inventado.
- **Endereço inexistente:** página "não encontrada" com `noindex`, como descrito nas restrições. Teste:
  `/noticias/<inexistente>` tem `meta robots noindex`.

### Aviso por email

- Depois de gravar a mensagem, o formulário agenda com `after()` o envio de `notifyNewMessage(id, subject)`.
- **Destinatários:** os emails das contas com perfil ativo e função Direção ou Administrador, que nunca
  foram bloqueadas.
- **Assunto:** "Nova mensagem no site: <assunto traduzido>".
- **Texto:** "Chegou uma mensagem nova pelo formulário de contacto do site (assunto: <assunto>). Para a ler,
  entre no painel: <SITE_URL>/admin/mensagens/<id>". Nunca leva o nome, o email, o telefone nem o texto da
  mensagem.
- **Se o envio falhar:** regista o erro no servidor, e a mensagem continua no painel.
- **Envio:** com `RESEND_API_KEY`, `POST https://api.resend.com/emails`. Sem a chave e fora de produção,
  vai para o Mailpit.

### Publicações agendadas

Teste e2e:
1. cria uma notícia publicada com `published_at` 60 segundos no futuro;
2. confirma que ainda não aparece em `/noticias`;
3. confirma que aparece sozinha em menos de 4 minutos.

O tempo vem da cache "minutes" do Next: renova a cada 60 s e serve dados antigos no máximo 5 min.

## Testes esperados

- **Unitários:**
  - construção dos metadados e do JSON-LD a partir dos dados;
  - texto do email (sem dados pessoais);
  - escolha do transporte de email;
  - endereço público de cada tipo pré-visualizado.
- **e2e:**
  - pré-visualizar uma notícia em rascunho mostra o texto e a faixa; sair da pré-visualização volta ao
    "não encontrada";
  - um visitante com a mesma ligação, sem sessão, vai para a entrada do painel e não vê o rascunho;
  - a fotografia de um rascunho aparece na pré-visualização com URL assinado e continua inacessível pelo
    endereço público;
  - `sitemap.xml` tem uma notícia publicada e não tem um rascunho;
  - metadados e JSON-LD de uma notícia;
  - o endereço inexistente tem `noindex`;
  - enviar o formulário de contacto faz chegar ao Mailpit, para uma conta da Direção, um email sem o
    nome nem o texto de quem escreveu;
  - a notícia agendada aparece sozinha.

## Deixado ao construtor

A organização dos ficheiros, seguindo os padrões existentes:
- `src/lib/seo/`;
- `src/lib/notify/`;
- `src/lib/data/preview.ts`;
- `src/app/api/pre-visualizar/route.ts`.

# CCDM — Fase 6: ligação entre o painel e o site

Data: 22/12/2026. Ramo: `claude/beautiful-pasteur-o5u7r6`.

Desenho: `docs/superpowers/specs/2026-12-22-fase-6-ligacao-painel-site-design.md`.
Plano: `docs/superpowers/plans/2026-12-22-fase-6-ligacao-painel-site.md`.

Aprovado com "avança até ao fim". Os avisos de mensagens novas vão para as contas da Direção e de
administrador, com um email curto e sem dados pessoais.

## O que foi feito

### Pré-visualização de rascunhos

- **No painel:** nas notícias, eventos, galerias e páginas fixas que ainda não estão publicados, há uma
  ligação **"Pré-visualizar"**. Abre noutra aba a página pública real, com o rascunho.
- **No topo dessa página:** uma faixa, "Pré-visualização. Esta página mostra o rascunho e pode ainda não
  estar publicada.", com o botão **"Sair da pré-visualização"**.
- **Só funciona com sessão da equipa.** Fica verificado em dois sítios:
  - na entrada (`/api/pre-visualizar`);
  - em cada página que mostra o rascunho.

  Um visitante com a ligação vai para a entrada do painel. Quem sai do painel, mesmo com o cookie de
  pré-visualização, volta a ver só o que está publicado.
- **Endereço de destino:** é calculado a partir da base de dados, lida com a sessão da pessoa e por isso
  sujeita às regras de acesso da base de dados (RLS). Nunca vem de um parâmetro, por isso não há
  redirecionamentos para fora do site.
- **Fotografias privadas:** aparecem por ligações assinadas válidas durante uma hora. Nenhuma passa para o
  bucket público por ser pré-visualizada.
- **Páginas fixas:**
  - História, Missão e Instalações abrem em `/sobre`;
  - a Política de privacidade abre em `/privacidade`;
  - a "Apresentação" só aparece na página inicial quando não há eventos nem notícias, por isso o painel
    explica isso em vez de oferecer a pré-visualização.

### SEO e partilha

- **Mapa do site:** `/sitemap.xml` tem as páginas fixas e todas as notícias, eventos, galerias e atividades
  publicados, com a data da última alteração. O `robots.txt` já apontava para ele.
- **Título e descrição:** os campos "título e descrição para pesquisa" do painel passam a ser usados. Sem
  eles, usa-se o título e o resumo.
- **Em todas as páginas públicas:** endereço canónico, e imagem e texto de partilha (Open Graph e Twitter).
  A imagem é a fotografia de capa publicada, ou o emblema do clube quando não há capa.
- **Dados estruturados para o Google:**
  - clube, na página inicial;
  - evento, em cada evento;
  - notícia, em cada notícia.

  Só com dados da base de dados.
- **Endereços inexistentes:** mostram "não encontrada" e ficam marcados para não serem indexados (`noindex`).
  Com a forma como o Next.js 16 envia as páginas, a resposta começa antes de se saber que o conteúdo não
  existe, por isso o código HTTP fica 200. A etiqueta `noindex` é a solução que a documentação do Next.js
  recomenda; a alternativa seria consultar a base de dados em cada pedido antes de responder.

### Aviso por email de mensagens novas

- **Quem recebe:** quando chega uma mensagem pelo formulário de contacto, as contas da Direção e de
  administrador recebem um email. Só contas ativas, que já entraram no painel e que não estão bloqueadas.
- **O email:**
  - assunto: "Nova mensagem no site: <assunto>";
  - texto: uma ligação para a mensagem no painel;
  - nunca leva o nome, o email, o telefone nem o texto de quem escreveu.
- **Quando é enviado:** depois de o visitante receber a resposta. Se o envio falhar, o erro fica registado
  no servidor e a mensagem continua no painel.
- **Por onde sai:**
  - em produção, pelo Resend (decisão D10);
  - em desenvolvimento, sem chave, vai para a caixa local (Mailpit);
  - num site publicado sem chave, não envia nada e regista o erro.

### Publicações agendadas

Já funcionavam: os dados do site renovam-se a cada minuto. Um teste novo cria uma notícia agendada para
daqui a um minuto e confirma que:
- não aparece antes da hora;
- aparece sozinha depois, sem ninguém mexer no painel.

Na prática, uma notícia agendada para as 18:00 aparece até cerca das 18:02.

## Ficheiros principais

**SEO**
- `src/lib/seo/metadata.ts` (`pageMetadata`)
- `src/lib/seo/json-ld.ts`
- `src/lib/seo/site-url.ts`
- `src/components/site/json-ld.tsx`
- `src/app/sitemap.ts`
- `src/lib/data/public.ts` (`listSitemapEntries`)
- os metadados das páginas em `src/app/(site)/**` e em `src/app/layout.tsx`

**Aviso por email**
- `src/lib/notify/text.ts`
- `src/lib/notify/mail.ts`
- `src/lib/notify/recipients.ts`
- `src/lib/notify/new-message.ts`
- `src/lib/contact/actions.ts` (agenda o aviso com `after()`)
- `.env.example`

**Pré-visualização**
- `src/app/api/pre-visualizar/route.ts`
- `src/lib/data/preview.ts`
- `src/lib/preview/paths.ts`
- `src/lib/preview/actions.ts`
- `src/components/site/preview-banner.tsx`
- `src/components/admin/preview-link.tsx`
- as páginas de notícia, evento, galeria, `/sobre` e `/privacidade`
- os editores do painel
- `src/lib/data/public.ts`: os leitores de detalhe passaram a ter uma versão base (`readNews`, `readEvent`,
  `readGallery`, `readPage`), que serve o site e a pré-visualização.

**Regras do projeto**
- `AGENTS.md` e `src/lib/supabase/admin.ts`: o cliente admin também escolhe quem recebe o aviso, dentro do
  fluxo do formulário público.

## Testes (todos a passar a 22/12/2026)

| Verificação | Resultado |
| --- | --- |
| `npm run format:check` | OK |
| `npm run check` (tipos, lint, unitários) | 310 testes unitários |
| `supabase db reset` + `supabase test db` (pgTAP) | 89 testes |
| `npm run test:integration` | 40 testes |
| `npm run build` | OK |
| `npm run test:e2e`, duas vezes seguidas | 238 passaram, 104 ignorados (só correm num projeto), 0 falharam |

**Testes novos**
- **Unitários:**
  - `seo-metadata.test.tsx`: metadados, JSON-LD e um título com `</script>` que não fecha o script;
  - `notify.test.ts`:
    - texto do email sem dados pessoais;
    - escolha entre Resend, Mailpit e nenhum envio;
    - falhas de rede e respostas de erro devolvem `false` sem lançar erros;
    - destinatários;
  - `preview-paths.test.ts`: endereços de cada tipo e caminhos de regresso que não saem do site.
- **e2e:**
  - `seo.spec.ts`: mapa do site, canónico, partilha, JSON-LD e `noindex`;
  - `aviso-mensagem.spec.ts`: o email chega à Direção sem o nome nem o texto de quem escreveu;
  - `pre-visualizar.spec.ts`: equipa, visitante, cookie depois de sair, tipo inválido, ligação no painel e
    página fixa em `/sobre`;
  - `agendadas.spec.ts`: demora cerca de 2 minutos.

**Capturas:** a faixa de pré-visualização foi vista a 360 px e no computador. O texto e o botão cabem sem
deslocação horizontal.

## Problemas encontrados e como ficaram

- **Mapa do site nos testes:** o mapa é gerado e guardado em cache. Quando os testes criam uma notícia
  diretamente na base de dados, sem passar pelo painel, o mapa só se atualiza ao fim de cerca de um minuto,
  e o teste espera por isso. Pelo painel, a atualização é imediata, como antes.
- **Um erro de tipos que o compilador apanhou:** ao preparar a pré-visualização, `.map(toNews)` passaria o
  número da linha como endereço da fotografia. Corrigido para `.map((row) => toNews(row))`.
- **Fotografias privadas e o otimizador de imagens:** o otimizador do Next só aceita o bucket público, e
  guardaria cópias. As fotografias assinadas da pré-visualização passam ao lado dele: aparecem sem
  redimensionamento, só na pré-visualização.

**Pormenores deixados para depois (menores):**
- Na pré-visualização, o título do separador do browser é o genérico do site, porque os metadados usam os
  dados publicados.
- O mapa do site lista no máximo 1000 entradas de cada tipo.
- Num rascunho de notícia sem data de publicação, a pré-visualização mostra a data de criação.

## Configuração externa (produção, antes da Fase 8)

1. **Resend:**
   - criar a conta;
   - verificar o domínio do remetente;
   - pôr no alojamento `RESEND_API_KEY` e `NOTIFY_FROM` (por exemplo
     `CCDM <nao-responder@dominio-do-clube.pt>`).

   Sem isto, o site publicado não envia avisos e regista o erro.
2. **`NEXT_PUBLIC_SITE_URL`** com o endereço definitivo: é usado no mapa do site, nos canónicos, nas imagens
   de partilha e na ligação dos avisos.
3. **`NEXT_PUBLIC_SITE_ENV=production`** só no site definitivo: é o que permite a indexação.
4. **Pendentes das fases anteriores:** validade dos convites (OTP) de 86400 s, SMTP do Resend no Supabase,
   extensão `pg_cron`, e o primeiro administrador criado por SQL (docs/03).

## O que fica para a Fase 7

Testes e revisão de segurança de todo o site e do painel, incluindo os pormenores menores acima e os das
fases anteriores.

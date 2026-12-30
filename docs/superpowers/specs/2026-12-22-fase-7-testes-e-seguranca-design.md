# Fase 7 — Testes, acessibilidade, desempenho e revisão de segurança (desenho)

Aprovado a 22/12/2026, com a resposta "faz tu próprio": a revisão de segurança é minha, feita com uma
lista de verificação, sem revisor independente. O resto do desenho é o proposto na conversa.

## Para quê

Deixar o site e o painel prontos para publicar (Fase 8), com provas de que:
- são acessíveis;
- são rápidos no telemóvel;
- resistem aos ataques habituais.

Fecham-se também os pormenores adiados que afetam quem usa o site ou o painel.

## Objetivos

1. **Acessibilidade automática.** Testes axe (`@axe-core/playwright`, regras WCAG 2.1 A e AA) a:
   - todas as páginas públicas;
   - as páginas do painel de cada função, incluindo formulários e a entrada.

   Meta: zero violações das categorias `serious` e `critical`.

   Corre a 360, 768, 1280 e 1920 px:
   - as páginas públicas em todas as larguras;
   - o painel a 360 e 1280 px.

   Nas mesmas larguras confirma-se que não há deslocação horizontal.
2. **Teclado.** Testes de:
   - "Saltar para o conteúdo";
   - menu do telemóvel (abre, Esc fecha, o foco volta ao botão);
   - formulário de contacto feito só com o teclado;
   - diálogo de confirmação do painel (foco preso e Esc);
   - foco visível nos elementos interativos.
3. **Desempenho.** Lighthouse no telemóvel, com o perfil por omissão, contra o build de produção local, em:
   - início;
   - notícias e uma notícia;
   - agenda;
   - atividades;
   - galeria e uma galeria;
   - contactos.

   Meta: 90 ou mais em desempenho, acessibilidade, boas práticas e SEO. O que ficar abaixo é corrigido ou
   explicado no relatório (por exemplo, o que só acontece com o Supabase local). É uma medição manual por
   script (`npm run lighthouse`), não entra no CI.
4. **Segurança: revisão minha com lista de verificação**, registada no relatório, e testes automáticos para
   o que se possa provar:
   - **Cabeçalhos em todas as respostas:**
     - CSP sem origens externas além do Supabase e do Turnstile;
     - `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy` e `Permissions-Policy`;
     - `X-Robots-Tag` no painel;
     - HSTS em produção.
   - **Cada Server Action do painel** chamada sem sessão é recusada sem gravar nada. Cada ação de
     administrador chamada por um editor é recusada.
   - **Uploads:** um ficheiro que não é imagem, com extensão `.jpg`, é recusado; um SVG é recusado.
   - **XSS:** texto rico com `<script>`, `javascript:` em ligações e atributos `on*` não chega ao HTML
     público.
   - **Rotas e ficheiros:** nenhuma rota de API devolve dados sem sessão. Os ficheiros de `public/` e os
     mapas de código (source maps) não expõem segredos.
5. **Segredos no CI.** O gitleaks corre sobre todo o histórico em cada envio. Antes de ligar, corro-o aqui
   sobre todo o histórico para confirmar que está limpo.
6. **Pormenores adiados que afetam pessoas:**

   **Galerias:**
   - **(a) "As 0 fotografias continuam na biblioteca."** A confirmação de eliminar uma galeria vazia passa a
     dizer que não tem fotografias.
   - **(b) "Retirar" uma fotografia** passa a ser uma só operação na base de dados: tira a capa e apaga a
     ligação, ou não faz nada.
   - **(c) "Editar" uma fotografia de galeria** grava a legenda e o texto alternativo numa só operação.

   **Equipa e conta:**
   - **(d) Histórico:** desativar e reativar uma conta aparecem como "desativou a conta de…" e "reativou a
     conta de…".
   - **(e) "Cancelar convite"** só apaga contas que têm convite enviado e nunca entraram (confirma
     `invited_at`).
   - **(f) Se o bloqueio falhar ao desativar:** a mensagem diz que a conta ficou desativada mas o acesso
     ainda não foi bloqueado, e pede para tentar outra vez.
   - **(g) 360 px:** na Equipa e em «A minha conta», a função e o botão da palavra-passe não se partem a
     meio.

   **Pré-visualização:**
   - **(h)** O título do separador mostra o título do rascunho.

## Não objetivos

- Revisor independente (decisão da utilizadora).
- **Mudar a CSP para nonces.** Obrigaria a gerar todas as páginas a cada pedido e perderia a cache.
  Justificado em `src/lib/security/headers.ts`. Fica registado no relatório como risco aceite.
- **Pormenores puramente cosméticos ou de efeito mínimo.** Ficam registados com a razão:
  - posições iguais com envios em paralelo (a ordem continua determinada);
  - limite de 1000 entradas por tipo no mapa do site;
  - data de criação num rascunho de notícia sem data.
- Testes de carga.

## Anti-objetivos

- Esconder violações de acessibilidade desligando regras do axe. Uma regra só pode ser excluída com uma
  razão escrita no teste e no relatório.
- Corrigir uma falha de segurança sem um teste que a reproduza primeiro.
- Baixar metas do Lighthouse para passar.

## Restrições

- Ferramentas novas só como dependências de desenvolvimento:
  - `@axe-core/playwright`;
  - Lighthouse via `npx`, que não fica no `package.json`;
  - gitleaks via imagem Docker no CI (`ghcr.io/gitleaks/gitleaks`).
- O Chromium pré-instalado serve o Lighthouse (`CHROME_PATH=/opt/pw-browsers/...` ou o do Playwright).
- Alterações à base de dados (b, c) por migração nova, com funções `security invoker`, para que o RLS
  continue a decidir. Cada uma tem teste pgTAP.
- Português europeu em tudo.

## Abordagens

**Acessibilidade**
- **Escolhida:** axe dentro do Playwright, que já tem sessões por função e dados de teste.
- **Rejeitada:** pa11y. Uma ferramenta a mais, e sem as sessões do painel.

**Gravações atómicas (b, c)**
- **Escolhida:** funções SQL `security invoker`, chamadas por `rpc`. Correm numa só transação e o RLS
  aplica-se como antes.
- **Rejeitada:** reordenar as duas gravações. Reduz o problema, mas não o resolve.

**Segredos**
- **Escolhida:** gitleaks em Docker. Não precisa de licença nem de chaves.
- **Rejeitada:** a verificação de segredos do GitHub (secret scanning). Depende das definições do
  repositório; complementa, mas não substitui.

## Deixado ao construtor

- A organização dos testes e o nome das migrações.
- A forma exata do script do Lighthouse.

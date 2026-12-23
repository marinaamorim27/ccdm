# Fase 8 — Publicação: desenho

Data: 23/12/2026. Aprovado com "sim", que respondeu também que a Vercel confirmou o plano Hobby (D3).

## Intenção

Pôr o site novo no ar em `ccdm.pt` sem que o site atual saia do ar antes de o novo estar testado no
endereço real, com os conteúdos reais introduzidos pela direção, e com volta atrás em minutos.

## Objetivos

- **Etapa A** (não toca no site atual):
  - projeto Supabase de produção;
  - site novo num endereço `*.vercel.app`, não indexado;
  - primeiro administrador;
  - verificação no endereço real (testes de fumo, Lighthouse);
  - a direção começa a preencher.
- **Etapa B** (só com autorização explícita, dada no momento):
  - `ccdm.pt` e `www.ccdm.pt` passam a apontar para a Vercel, mantendo o email;
  - HTTPS confirmado;
  - depois: desligar o GitHub Pages, merge para `master` e repositório privado (D9).

## Não-objetivos

- Conteúdos institucionais: são introduzidos pela direção no painel. O que não estiver confirmado fica
  pendente. Os dados de exemplo (`supabase/seed.sql`) nunca vão para produção.
- Pagamentos, área de sócios e outras funcionalidades novas.
- Cópias de segurança automáticas com dados pessoais fora do Supabase (ver «Cópias de segurança»).

## Anti-objetivos (falha mesmo que "funcione")

- O site atual em `ccdm.pt` sai do ar antes de o novo ser aprovado.
- O email `@ccdm.pt` deixa de funcionar porque os registos MX foram mexidos.
- Um segredo aparece no repositório, num registo ou no chat.
- O endereço de teste é indexado pelos motores de busca.
- Uma operação na produção (migração, SQL, DNS) é feita sem autorização.

## Restrições

- **O que é meu e o que é teu:**
  - **eu**, pela ligação da sessão à tua conta Supabase: criar o projeto, aplicar migrações e correr SQL;
  - **tu:** contas da Vercel, Resend e Cloudflare Turnstile, as definições de Auth do painel Supabase, o
    DNS de `ccdm.pt`, e as definições do GitHub (Pages e visibilidade).
- **Segredos:** são copiados por ti, de painel para painel, e nunca passam pelo chat:
  - a chave secreta do Supabase;
  - a chave do Resend;
  - a chave secreta do Turnstile;
  - `CONTACT_FORM_SECRET`;
  - `CRON_SECRET`.
- **Rede desta sessão:** não chega a `*.supabase.co`, `*.vercel.app` nem `ccdm.pt` (só o servidor MCP do
  Supabase). As verificações no endereço real são feitas por ti, ou por mim, se o anfitrião for permitido
  na rede da sessão.
- **Plano gratuito do Supabase (D2):** o projeto é pausado ao fim de 7 dias sem atividade.

## Abordagem

Escolhida no plano aprovado em docs/01 (2.13), com a Vercel:
1. endereço de teste;
2. aprovação;
3. DNS;
4. só depois desligar o Pages.

Alternativas consideradas:
- **Mudar o DNS logo:** mais rápido, mas sem período de teste com conteúdos reais. A volta atrás seria a
  mesma, mas os visitantes veriam um site vazio.
- **Netlify:** só se a Vercel recusasse o Hobby (não é o caso).

## Desenho

### Ramo de produção durante a etapa A

A Vercel publica por omissão o `master`, que tem o site antigo. Durante a etapa A, o **ramo de produção do
projeto Vercel é `claude/beautiful-pasteur-o5u7r6`**: o endereço de produção da Vercel
(`<projeto>.vercel.app`) fica público, sem a proteção de pré-visualização, para a direção testar.

Variáveis da etapa A:
- `NEXT_PUBLIC_SITE_ENV=preview`: o `robots.txt` bloqueia tudo e as páginas levam `noindex`;
- `NEXT_PUBLIC_SITE_URL=https://<projeto>.vercel.app`.

Na etapa B, depois do merge, o ramo de produção passa a `master`, e as variáveis mudam para `production` e
`https://ccdm.pt`.

### Supabase de produção (eu, com a tua autorização na execução)

- **Projeto:** `ccdm`, plano gratuito, região Frankfurt (`eu-central-1`). Custo 0 €, confirmado pela
  ferramenta de custo antes de criar.
- **Ordem:**
  1. ativar `pg_cron`;
  2. aplicar as 7 migrações de `supabase/migrations/`, por ordem, sem o seed;
  3. corrigir o histórico de migrações para as versões dos nomes dos ficheiros, para que um futuro
     `supabase db push` não as repita.
- **Verificar com SQL de leitura:**
  - RLS em todas as tabelas;
  - funções `security definer` só em `private`;
  - os 2 buckets;
  - o trabalho do `pg_cron`;
  - os conselheiros de segurança do Supabase sem avisos graves.

### Definições do painel Supabase (tu, com um guia passo a passo)

- **URL:** Site URL e redirect URLs (o endereço `vercel.app` agora; `https://ccdm.pt/**` na etapa B).
- **Contas e palavras-passe:**
  - registo público desligado;
  - palavra-passe com 10 ou mais caracteres, com letras e números;
  - *Secure password change*;
  - MFA TOTP ligado.
- **Emails:**
  - validade dos convites: 86400 s;
  - os 3 modelos de `supabase/templates/`, com os assuntos de `supabase/config.jsonc`;
  - SMTP do Resend.
- **Limites de entrada** iguais aos de `supabase/config.jsonc`.

### Vercel e serviços (tu, com um guia passo a passo)

- **Vercel:**
  - importar o repositório;
  - ramo de produção como acima;
  - as variáveis de `.env.example`, mais `CRON_SECRET`.
- **Resend:** verificar o domínio `ccdm.pt` (registos TXT/MX de subdomínio do Resend, sem tocar nos MX do
  domínio principal). Depois, `RESEND_API_KEY` e `NOTIFY_FROM=CCDM <nao-responder@ccdm.pt>`.
- **Cloudflare Turnstile:** um widget para `<projeto>.vercel.app`, `ccdm.pt` e `www.ccdm.pt`. Depois,
  `NEXT_PUBLIC_TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY`.

### Manter o Supabase ativo (código novo)

- **Rota:** `GET /api/manter-ativo`.
- **Autorização:** só responde com `Authorization: Bearer <CRON_SECRET>`. Sem isso responde 401, e o
  segredo é comparado em tempo constante.
- **O que faz:** uma leitura mínima à base de dados com a chave publicável (uma linha de `site_settings`,
  ou equivalente público). Responde `{ ok: true }`, sem dados.
- **Agendamento:** `vercel.json` com um *cron* diário (o Hobby permite 1 por dia, com hora aproximada).
- **Testes:** sem segredo, 401; com o segredo errado, 401; com o certo, 200 e uma leitura feita.

### Cópias de segurança (D2: manual)

- **Guia:** `supabase db dump` (esquema e dados) feito por ti, uma vez por mês, guardado fora do
  repositório. O guia inclui o comando e onde guardar.
- **Porque não automático:** uma cópia automática no GitHub levaria dados pessoais (mensagens do
  formulário) para os artefactos do repositório.

### Primeiro administrador (juntos)

1. Convidas o teu email no painel Supabase.
2. Dizes-me que está feito.
3. Eu corro, com a tua autorização, o `update public.profiles set role = 'admin' …` para esse utilizador.
4. Entras, defines a palavra-passe e ativas a verificação em dois passos.

### Verificação no endereço real (fim da etapa A)

- **Testes de fumo** contra `E2E_BASE_URL=https://<projeto>.vercel.app`, só leitura:
  - páginas públicas e cabeçalhos;
  - `robots.txt` a bloquear;
  - entrada do painel;
  - sem escrita de dados.
- **Lighthouse** com `LIGHTHOUSE_BASE_URL`.
- **Quem corre:** eu, se a rede da sessão o permitir; senão, deixo os comandos.

### Etapa B: passagem do domínio (só com autorização explícita no momento)

1. Baixar o TTL dos registos A/CNAME de `ccdm.pt` (um dia antes).
2. Na Vercel, acrescentar `ccdm.pt` (principal) e `www.ccdm.pt` (redireciona para o principal).
3. No DNS, trocar só os registos A de `ccdm.pt` e o CNAME de `www` pelos valores da Vercel. **Os MX, SPF
   e DKIM ficam iguais.**
4. Confirmar o HTTPS nos dois e o email `@ccdm.pt` a funcionar.
5. Mudar as variáveis (`production`, `https://ccdm.pt`) e voltar a publicar.
6. Acrescentar `https://ccdm.pt/**` no Supabase.
7. Confirmar o `robots.txt`, o mapa do site e o Lighthouse.
8. Só depois:
   - criar a etiqueta `legacy-v1` no `master` atual;
   - merge do ramo para `master`;
   - ramo de produção da Vercel → `master`;
   - desligar o GitHub Pages;
   - repositório privado.
9. **Volta atrás:** até ao passo 8, repor os registos DNS anteriores devolve o site antigo.

### Guia

`docs/12-fase-8-publicacao.md`: os passos da etapa A e da etapa B, com caixas para marcar, quem faz cada
um, o que copiar de onde para onde (sem valores secretos), e como voltar atrás.

## Deixado para o construtor

- **Leitura da rota `/api/manter-ativo`:** a tabela pública a ler, a mais leve que exista sempre.
- **Correção do histórico de migrações:** o SQL exato, verificado com `list_migrations` antes e depois.
- **Testes de fumo:** quais dos e2e existentes servem, ou um ficheiro novo só de leitura.

# CCDM — Fase 4: Base de dados, autenticação e segurança

> Concluída a 21/12/2026 no ramo `claude/beautiful-pasteur-o5u7r6`. Nada foi publicado. O `master`, o site
> atual (GitHub Pages) e qualquer projeto Supabase remoto **não foram alterados**. Tudo foi feito e testado
> no Supabase local.

## O que foi feito

### Base de dados (5 migrações em `supabase/migrations/`)

| Migração | Conteúdo |
|---|---|
| `…175000_base_perfis_e_permissoes` | Funções (editor, direção, administrador), perfis da equipa e funções auxiliares no esquema `private`, que não é exposto pela API. Regras aplicadas na base de dados: só um administrador **com verificação em dois passos** muda funções ou desativa contas, ninguém altera a própria função e tem de existir sempre pelo menos um administrador ativo |
| `…175100_conteudos` | Tabelas de imagens, locais, pessoas, direção, atividades, programas, equipas, horários, notícias, eventos, resultados, galerias, páginas, contactos e mensagens. O **estado de funcionamento** de uma atividade (ativa, planeada, suspensa, inativa) é separado do estado de **publicação**, para uma atividade planeada nunca aparecer como se estivesse em funcionamento. A autoria e a data de publicação são preenchidas pela base de dados e não podem ser forjadas |
| `…175200_rls_conteudos` | RLS em todas as tabelas, com permissões explícitas (`GRANT`), como exigido pelo Supabase desde 30/10/2026 |
| `…175300_historico` | Registo automático de criações, edições, publicações, remoções e mudanças de função. Só a direção o consulta e ninguém o pode alterar nem apagar. Os dados pessoais das mensagens de contacto não são copiados para o histórico |
| `…175400_armazenamento` | Dois buckets: `media-private` (rascunhos, só para a equipa) e `media-public` (só imagens publicadas). Limite de 15 MB e apenas formatos de imagem. Ninguém de fora da equipa consegue listar ficheiros |

**Quem pode fazer o quê** (decisão D4):

| | Público | Editor | Direção | Administrador |
|---|---|---|---|---|
| Ver conteúdo publicado | ✅ | ✅ | ✅ | ✅ |
| Ver rascunhos | — | ✅ | ✅ | ✅ |
| Criar, editar e publicar notícias, eventos, galerias, horários e resultados | — | ✅ | ✅ | ✅ |
| Apagar esse conteúdo | — | só o que criou | ✅ | ✅ |
| Atividades, equipas, páginas, contactos, direção, pessoas | — | — | ✅ | ✅ |
| Mensagens de contacto e histórico | — | — | ✅ | ✅ |
| Utilizadores e funções | — | — | — | ✅ (com verificação em dois passos) |

O formulário de contacto público **não escreve diretamente** na base de dados. Vai passar por uma Server
Action com validação, Turnstile e limite de envios (Fase 6). Por isso a API recusa inserções anónimas.

### Autenticação na aplicação

- `/admin/entrar` (email e palavra-passe). O erro é o mesmo para palavra-passe errada e para email
  inexistente, para não revelar que contas existem.
- `/admin/recuperar` → email → `/auth/confirm` → `/admin/nova-palavra-passe`. A resposta é a mesma quer a
  conta exista quer não.
- Convites: só por um administrador. O registo público está **desativado** no Supabase.
- Verificação em dois passos (TOTP, decisão D5):
  - `/admin/seguranca` ativa-a e é **obrigatória para administradores**.
  - `/admin/verificacao` pede o código em cada nova sessão de quem a tem ativa.
- `/admin/sem-acesso` para contas desativadas.
- Painel `/admin`: esqueleto com o nome, a função e o botão Sair. O painel completo é feito na Fase 5.
- Autorização em três camadas:
  1. `proxy.ts` (otimista).
  2. `requireStaff()` no servidor, em cada página e Server Action.
  3. RLS no Postgres.
- Os emails de convite, recuperação e aviso de alteração da palavra-passe estão em português
  (`supabase/templates/`).
- O emblema enviado pela direção é usado no ícone do site e na área de gestão. As cores provisórias
  passaram a ser as do emblema: vermelho `#D82024` e preto `#202020`.

## Resultados dos testes

| Verificação | Resultado |
|---|---|
| `npm run format:check` | ✅ |
| `npm run lint` | ✅ sem erros |
| `npm run typecheck` | ✅ |
| `npm test` (unitários) | ✅ 48 testes |
| `npx supabase test db` (pgTAP, RLS e regras por função) | ✅ 75 testes |
| `npm run test:integration` (API real: RLS, perfis e Storage por função) | ✅ 21 testes |
| `npx supabase db advisors` (segurança e desempenho) | ✅ sem problemas |
| `npm run build` | ✅ |
| `npm run test:e2e` (desktop e telemóvel) | ✅ 48 testes |

Os testes de integração foram validados ao contrário: abri temporariamente duas permissões a mais (apagar
notícias e ficheiros de outra pessoa) e os testes falharam como deviam. Depois de as remover voltaram a
passar.

Cobertura dos testes:

- **e2e**:
  - entrada;
  - erro genérico;
  - conta desativada;
  - administrador obrigado a ativar a verificação em dois passos e a usá-la noutro browser;
  - recuperação da palavra-passe pelo email real (Mailpit);
  - convite com a função escolhida;
  - ligação inválida ou reutilizada;
  - registo público recusado;
  - cookie de sessão falso recusado;
  - redirecionamentos abertos bloqueados.
- **Integração**:
  - o público só vê o que está publicado e não escreve nada;
  - um editor não forja a autoria nem apaga conteúdo de outro editor;
  - a direção apaga conteúdo de outro autor;
  - uma conta desativada fica sem acesso;
  - um editor não cria atividades;
  - o histórico é imutável;
  - as mensagens de contacto estão protegidas;
  - ninguém se promove a si próprio;
  - um administrador sem verificação em dois passos não altera funções (com ela, altera);
  - o esquema `private` não está exposto;
  - Storage: ficheiros privados inacessíveis, sem listagem pública, só imagens aceites, apagar só o que é
    seu.
- A CI passou a correr também os testes pgTAP e de integração.

## Problemas encontrados e resolvidos

1. **Falha de segurança detetada pelos testes:** a proteção das funções corria com os privilégios do dono
   da base de dados, por isso considerava todos os pedidos como privilegiados. Foi corrigida
   (`SECURITY INVOKER`) e está coberta por testes.
2. O histórico guardava o nome de quem enviava mensagens de contacto. Passou a guardar só "Mensagem
   (assunto)".
3. O Next.js tentava pré-renderizar a verificação de sessão do `/admin`. Agora a sessão é lida sempre no
   pedido (`connection()`), e nunca fica em cache nem é partilhada entre visitantes.
4. Depois de entrar ou de ativar o código, a navegação interna podia mostrar uma página guardada da sessão
   anterior. Passou a usar uma navegação completa sempre que a sessão muda.
5. O Supabase Auth grava a função (`app_metadata`) **depois** de criar o utilizador, por isso o perfil nasce
   sempre como editor. O convite define a função no perfil logo a seguir. Isto fica implementado assim no
   painel de utilizadores da Fase 5.
6. As portas locais 54322 e 54324 estavam ocupadas neste ambiente. O Supabase local usa portas 643xx.
7. **O envio para o GitHub continua a falhar (403).** O trabalho está guardado em commits locais no ramo
   `claude/beautiful-pasteur-o5u7r6`. É preciso voltar a ligar o GitHub (ver abaixo).

## Configurações externas pendentes

Nenhuma é necessária para continuar o desenvolvimento. São necessárias antes da publicação (Fase 8):

1. **GitHub:** voltar a ligar a conta em <https://claude.ai/connect-github> e confirmar que a aplicação
   Claude do GitHub tem acesso ao repositório `ccdm`. Sem isto não consigo enviar os commits.
2. **Criar o projeto Supabase** (plano gratuito, região UE, por exemplo Frankfurt). Depois:
   - aplicar as migrações com `supabase db push`, com a sua autorização;
   - em *Authentication → URL Configuration*: Site URL `https://ccdm.pt` e redirect URL
     `https://ccdm.pt/**` (e o endereço de pré-visualização da Vercel);
   - desativar *Allow new users to sign up*, palavra-passe mínima de 10 caracteres com letras e números e
     *Secure password change*;
   - ativar MFA TOTP;
   - copiar os três modelos de email de `supabase/templates/` com os assuntos indicados em
     `supabase/config.jsonc`.
3. **SMTP próprio (Resend, decisão D10)**: o email incluído no Supabase só envia poucas mensagens por hora.
   É preciso verificar o domínio `ccdm.pt` no Resend (registos DNS, ver P13) e configurar o SMTP no
   Supabase.
4. **Variáveis de ambiente no alojamento:**
   - `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`;
   - `SUPABASE_SECRET_KEY`, só no servidor e nunca com prefixo `NEXT_PUBLIC_`;
   - `NEXT_PUBLIC_SITE_URL` e `NEXT_PUBLIC_SITE_ENV=production`.
5. **Primeiro administrador:**
   - Convidar o email pelo painel do Supabase (*Authentication → Users → Invite*).
   - No *SQL Editor*, executar
     `update public.profiles set role = 'admin' where id = '<id do utilizador>';`.
     O editor SQL do painel usa uma sessão privilegiada, e esta é a única vez em que é preciso.
   - No primeiro acesso, a pessoa define a palavra-passe e ativa a verificação em dois passos. A partir
     daí os outros membros são convidados a partir do painel.
6. **Tarefa diária contra a pausa por inatividade** do plano gratuito (decisão D2) e cópias de segurança
   manuais: configuradas na Fase 8.

## Informação ainda pendente da direção

O emblema foi recebido (P1). Falta, de preferência, a versão vetorial e a confirmação das cores. Continuam
pendentes P2 (fotografias e autorizações) e P3–P13 (ver `docs/01-auditoria-e-proposta.md`, secção 4).

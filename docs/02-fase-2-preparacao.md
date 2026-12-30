# CCDM — Fase 2: Preparação do projeto

> Concluída a 21/12/2026 no ramo `claude/beautiful-pasteur-o5u7r6`. O `master` e o site em
> produção (GitHub Pages) **não foram alterados**.

## O que foi feito

| Área | Resultado |
|---|---|
| Site antigo | Movido para `legacy/` (preservado, não apagado) e etiqueta `legacy-v1` no `master` |
| Next.js 16.5 | App Router, TypeScript estrito, Cache Components (páginas públicas estáticas, `/admin` dinâmico) |
| Tailwind CSS 4 | Tokens provisórios. O sistema de design definitivo é feito na Fase 3 |
| Supabase | Configuração local versionada (`supabase/config.jsonc`): **registo público desativado**, palavras-passe com 10+ caracteres (letras e números), MFA por aplicação ativo, confirmação de identidade para mudar a palavra-passe |
| Clientes Supabase | Servidor (sessão do utilizador, sujeito a RLS), browser (chave pública) e admin (chave secreta, `server-only`, uso restrito) |
| Variáveis de ambiente | Validadas com Zod no arranque. Uma chave secreta colocada por engano numa variável pública é **recusada**, e os erros nunca mostram valores |
| Proteção do `/admin` | `proxy.ts` renova a sessão e redireciona visitantes para `/admin/entrar`. A página repete a verificação no servidor. O destino depois de entrar (`?next=`) é validado contra redirecionamentos abertos |
| Segurança HTTP | CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, HSTS (produção), sem `X-Powered-By`, `noindex` em `/admin` |
| SEO base | `lang="pt-PT"`, metadados, `robots.txt` que **bloqueia a indexação fora de produção** |
| Endereços antigos | `/index.html` → `/` e `/admin.html` → `/admin` (redirecionamentos permanentes) |
| Testes | Vitest (31 testes unitários) e Playwright (22 testes e2e, desktop + telemóvel) |
| CI | GitHub Actions: formatação, lint, tipos, testes unitários, Supabase local, build e e2e |
| Documentação | `README.md`, `.env.example`, `AGENTS.md` (regras do projeto) |

## Resultados dos testes

| Verificação | Resultado |
|---|---|
| `npm run format:check` | ✅ |
| `npm run lint` | ✅ sem erros |
| `npm run typecheck` | ✅ |
| `npm test` (Vitest) | ✅ 31/31 |
| `npm run build` | ✅ |
| `npm run test:e2e` (Playwright) | ✅ 22/22 |
| `npm audit` | ✅ 0 vulnerabilidades |

Os testes e2e incluem um **controlo positivo**: um utilizador real do Supabase local inicia sessão e
entra no painel. Isto prova que os testes de bloqueio passam porque a proteção funciona, e não
porque o `/admin` bloqueia toda a gente.

## Problemas encontrados

1. **Vitest 3 com vulnerabilidade crítica** (dependência `tinypool`) → atualizado para Vitest 5.
2. **Porta 54322 ocupada** neste ambiente de desenvolvimento → o Supabase local usa as portas 643xx
   (64321 API, 64322 base de dados, 64323 painel, 64324 emails de teste).
3. **Imagens Docker do `ghcr.io` bloqueadas** pela rede deste ambiente → a CLI recorreu ao Docker Hub
   automaticamente. Não afeta o CI nem outros computadores.
4. **CSP sem nonces:** usar nonces obrigaria a renderizar o site a cada pedido e perder a cache. A CSP
   permite scripts inline do Next.js, mas bloqueia scripts de outras origens. A proteção contra XSS
   no conteúdo do editor é feita na origem (Fase 5). Alternativa futura: SRI experimental do Next.js.
5. **MFA:** um comentário da configuração do Supabase dizia que o MFA era exclusivo do plano Pro.
   Verificado: o MFA por aplicação (TOTP) é gratuito em todos os planos. Só o MFA por SMS é pago.
6. **Envio para o GitHub (push) recusado com erro 403**: os commits estão guardados localmente no ramo.

## Configurações externas pendentes

| # | O quê | Quando |
|---|---|---|
| 1 | Voltar a ligar o GitHub em claude.ai e confirmar a aplicação Claude GitHub no repositório (para o push funcionar) | Já |
| 2 | Tornar o repositório privado (D9): GitHub → Settings → General → Danger Zone → Change visibility | Quando quiseres. Não afeta o desenvolvimento, mas o GitHub Pages num repositório privado exige plano pago, por isso **só depois da Fase 8** ou o site atual deixa de funcionar |
| 3 | Pedir à Vercel confirmação de que o plano Hobby serve para uma associação sem fins lucrativos (D3) | Antes da Fase 8 |
| 4 | Enviar o emblema oficial, as cores e fotografias (P1–P3) | **Antes da Fase 3** |

> Nota sobre o ponto 2: na proposta recomendei tornar o repositório privado. Ao preparar esta fase
> confirmei uma consequência: o GitHub Pages gratuito só funciona em repositórios públicos. Tornar
> o repositório privado agora deixaria o ccdm.pt atual offline. Recomendo fazê-lo apenas depois
> da passagem do domínio para o novo alojamento.

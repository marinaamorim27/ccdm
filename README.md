# CCDM — Centro Cultural e Desportivo de Macieira

Website institucional e plataforma de gestão de conteúdos do CCDM (Macieira da Maia).

> Em desenvolvimento. O website em produção em <https://ccdm.pt> continua a ser o site antigo
> (pasta [`legacy/`](legacy/) e etiqueta `legacy-v1`) até à passagem do domínio na Fase 8.

## Tecnologias

- [Next.js](https://nextjs.org) 16 (App Router, Cache Components) + TypeScript
- Tailwind CSS 4
- [Supabase](https://supabase.com): PostgreSQL com RLS, autenticação e armazenamento
- Zod (validação), Vitest (testes unitários), Playwright (testes end-to-end)

A arquitetura e as decisões estão em [`docs/01-auditoria-e-proposta.md`](docs/01-auditoria-e-proposta.md).

## Desenvolvimento local

Requisitos: Node.js 22.12 ou superior e Docker.

```bash
npm install
npm run db:start      # Supabase local (portas 643xx)
npm run env:local     # cria o .env.local com as chaves locais
npm run dev           # http://localhost:3000
```

O painel do Supabase local fica em <http://127.0.0.1:64323> e os emails de teste (convites,
recuperação de palavra-passe) em <http://127.0.0.1:64324>.

## Comandos

| Comando                    | O que faz                                                    |
| -------------------------- | ------------------------------------------------------------ |
| `npm run check`            | Lint + tipos + testes unitários                              |
| `npm test`                 | Testes unitários (Vitest)                                    |
| `npm run test:integration` | Testes de integração contra o Supabase local (RLS e Storage) |
| `npm run test:e2e`         | Build de produção + testes end-to-end (Playwright)           |
| `npm run format`           | Formata o código (Prettier)                                  |
| `npm run db:reset`         | Recria a base de dados local a partir das migrations         |
| `npm run db:test`          | Testes da base de dados e das políticas RLS (pgTAP)          |
| `npm run local:fotos`      | Carrega as fotografias de exemplo no Supabase local          |
| `npm run capturas`         | Capturas das páginas (servidor em :3100) em `capturas-site/` |
| `npm run db:types`         | Gera os tipos TypeScript a partir do esquema local           |

## Variáveis de ambiente

Ver [`.env.example`](.env.example). Regras:

- Só as variáveis `NEXT_PUBLIC_*` chegam ao browser. A chave secreta do Supabase
  (`SUPABASE_SECRET_KEY`) fica **apenas** nas variáveis de ambiente do alojamento.
- Nunca fazer commit de `.env.local` nem de qualquer chave de produção.

## Estrutura

```
src/app/          páginas (site público e /admin)
src/lib/          ambiente, clientes Supabase, autenticação, segurança, SEO
src/proxy.ts      renova a sessão e protege /admin (verificação otimista)
supabase/         configuração local, migrations e testes da base de dados
tests/            unit/, e2e/ e utilitários de teste
legacy/           website antigo (GitHub Pages), mantido como referência
docs/             auditoria, decisões e relatórios de cada fase
```

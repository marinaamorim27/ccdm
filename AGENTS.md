<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Regras do projeto CCDM

- Interface, conteúdos e mensagens de erro em **português europeu** (pt-PT).
- Nunca escrever conteúdos institucionais (datas, nomes, horários, contactos, resultados) nos
  componentes: vêm da base de dados. Informação não confirmada fica como pendente.
- Autorização em três camadas: proxy (otimista) → verificação no servidor em cada página e Server
  Action → RLS no Postgres. Nunca confiar apenas em esconder elementos da interface.
- `src/lib/supabase/admin.ts` ignora o RLS: só para convites e gestão de contas por administradores
  (através de `src/lib/admin/team/auth-admin.ts`) e para o formulário público (gravar a mensagem e
  escolher quem recebe o aviso, em `src/lib/notify/new-message.ts`).
- Chaves secretas apenas em variáveis de ambiente do servidor; nada de segredos no repositório.
- O Supabase local usa as portas 643xx (a 54322 está ocupada neste ambiente de desenvolvimento).
- Antes de concluir: `npm run check`, `npm run build` e `npm run test:e2e`.

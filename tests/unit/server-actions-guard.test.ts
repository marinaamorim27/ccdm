import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Todas as Server Actions do painel verificam a sessão no servidor (segunda
 * camada de autorização). Uma Server Action é um endpoint público: esconder o
 * botão não chega. Este teste falha quando uma ação nova se esquece da guarda.
 */

const ROOT = join(__dirname, "../../src");
const GUARDS = ["actionGuard(", "requireStaff(", "memberGuard(", "getAccess("];

/** Ações que não são do painel, cada uma com a razão. */
const EXCEPTIONS: Record<string, string> = {
  "lib/auth/actions.ts": "entrada, saída, recuperação e verificação: são o próprio fluxo de sessão",
  "lib/contact/actions.ts":
    "formulário público: protegido por Turnstile, armadilha, código de tempo e limite por IP",
  "lib/preview/actions.ts": "sair da pré-visualização só apaga o cookie do próprio visitante",
};

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

/** Corpo de uma função a partir da posição da sua declaração (contagem de chavetas). */
function bodyFrom(source: string, start: number): string {
  // O corpo abre com "{" no fim da linha (os tipos de retorno "{ ok: true }" não).
  const after = source.slice(start);
  const open = start + after.search(/\{\s*\n/);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") depth++;
    else if (source[i] === "}" && --depth === 0) return source.slice(open, i + 1);
  }
  return source.slice(open);
}

function guarded(source: string, body: string, seen = new Set<string>()): boolean {
  if (GUARDS.some((guard) => body.includes(guard))) return true;
  // Uma função auxiliar do mesmo ficheiro que faz a verificação também conta.
  for (const [, name] of body.matchAll(/\b([a-zA-Z_]\w*)\(/g)) {
    if (seen.has(name)) continue;
    seen.add(name);
    const at = source.search(new RegExp(`(?:async )?function ${name}\\b`));
    if (at >= 0 && guarded(source, bodyFrom(source, at), seen)) return true;
  }
  return false;
}

const actionFiles = files(ROOT).filter(
  (path) => /\.tsx?$/.test(path) && /^"use server";/m.test(readFileSync(path, "utf8")),
);

describe("Server Actions", () => {
  it("há ações para verificar", () => {
    expect(actionFiles.length).toBeGreaterThan(10);
  });

  for (const path of actionFiles) {
    const name = relative(ROOT, path);
    if (EXCEPTIONS[name]) continue;
    it(`${name}: todas as ações exportadas verificam a sessão`, () => {
      const source = readFileSync(path, "utf8");
      const unguarded = [...source.matchAll(/export async function (\w+)/g)]
        .filter((match) => !guarded(source, bodyFrom(source, match.index!)))
        .map((match) => match[1]);
      expect(unguarded).toEqual([]);
    });
  }

  it("as exceções continuam a existir (não ficam esquecidas)", () => {
    for (const name of Object.keys(EXCEPTIONS))
      expect(actionFiles.map((path) => relative(ROOT, path))).toContain(name);
  });
});

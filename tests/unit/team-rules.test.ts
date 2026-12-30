import { describe, expect, it } from "vitest";
import {
  accountStatus,
  parseInviteForm,
  profileErrorMessage,
  sortTeam,
  TEAM_MESSAGES,
  deactivationMessage,
  type TeamMember,
} from "@/lib/admin/team/rules";

const now = new Date("2026-12-22T12:00:00Z");

function form(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(values)) fd.set(key, value);
  return fd;
}

describe("accountStatus", () => {
  it("ativa e desativada para quem já entrou", () => {
    const base = { invitedAt: "2026-12-01T10:00:00Z", lastSignInAt: "2026-12-02T10:00:00Z" };
    expect(accountStatus({ ...base, isActive: true }, now)).toBe("active");
    expect(accountStatus({ ...base, isActive: false }, now)).toBe("inactive");
  });
  it("conta criada sem convite e sem entradas é ativa", () => {
    expect(accountStatus({ isActive: true, invitedAt: null, lastSignInAt: null }, now)).toBe(
      "active",
    );
  });
  it("convite pendente até 24 horas exatas", () => {
    expect(
      accountStatus({ isActive: true, invitedAt: "2026-12-21T12:00:00Z", lastSignInAt: null }, now),
    ).toBe("invited");
  });
  it("convite expirado depois de 24 horas", () => {
    expect(
      accountStatus({ isActive: true, invitedAt: "2026-12-21T11:59:59Z", lastSignInAt: null }, now),
    ).toBe("expired");
  });
});

describe("sortTeam", () => {
  const member = (
    id: string,
    fullName: string,
    status: TeamMember["status"],
    email = `${id}@exemplo.pt`,
  ): TeamMember => ({ id, email, fullName, role: "editor", status, invitedAt: null });

  it("ativas, depois convites, depois desativadas; por nome com acentos; sem nome no fim", () => {
    const sorted = sortTeam([
      member("a", "Zé", "inactive"),
      member("b", "", "active", "b@exemplo.pt"),
      member("c", "Bruno", "active"),
      member("d", "Carla", "expired"),
      member("e", "Álvaro", "active"),
      member("f", "Beatriz", "invited"),
      member("g", "", "active", "a@exemplo.pt"),
    ]);
    expect(sorted.map((m) => m.id)).toEqual(["e", "c", "g", "b", "f", "d", "a"]);
  });
});

describe("parseInviteForm", () => {
  const valid = { full_name: "Ana Silva", email: "ana@exemplo.pt", role: "direcao" };
  it("normaliza o email", () => {
    const result = parseInviteForm(form({ ...valid, email: "  Ana@Exemplo.PT " }));
    expect(result.ok && result.data.email).toBe("ana@exemplo.pt");
  });
  it.each([
    ["email", "nao-e-email"],
    ["full_name", ""],
    ["full_name", "a".repeat(121)],
    ["role", "dono"],
  ])("recusa %s = %j", (field, value) => {
    const result = parseInviteForm(form({ ...valid, [field]: value }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors[field]).toBeTruthy();
  });
});

describe("profileErrorMessage", () => {
  it("traduz os erros da base de dados", () => {
    expect(profileErrorMessage({ code: "23514", message: "x" })).toBe(
      "Tem de existir pelo menos um administrador ativo.",
    );
    expect(
      profileErrorMessage({
        code: "42501",
        message: "Não pode alterar a sua própria função ou estado.",
      }),
    ).toBe("Não pode alterar a sua própria função ou estado.");
    expect(profileErrorMessage({ code: "42501", message: "Apenas administradores" })).toBe(
      "Não tem permissão para fazer esta alteração.",
    );
    expect(profileErrorMessage(null)).toBe("Não foi possível guardar. Tente de novo.");
  });
  it("mensagens fixas", () => {
    expect(TEAM_MESSAGES.invited("ana@exemplo.pt")).toBe("Convite enviado para ana@exemplo.pt.");
    expect(TEAM_MESSAGES.passwordLink("ana@exemplo.pt")).toBe(
      "Enviámos uma ligação para ana@exemplo.pt.",
    );
  });
});

describe("deactivationMessage", () => {
  it("com o acesso bloqueado, não há aviso (a página mostra «Conta desativada.»)", () => {
    expect(deactivationMessage(true)).toBeNull();
  });

  it("se o bloqueio falhou, diz que a conta ficou desativada e pede para repetir", () => {
    expect(deactivationMessage(false)).toBe(
      "A conta foi desativada, mas não foi possível bloquear já o acesso. Tente desativar outra vez.",
    );
    expect(TEAM_MESSAGES.deactivatedNotBanned).toBe(deactivationMessage(false));
  });
});

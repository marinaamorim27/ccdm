import "server-only";
import { SESSION_EXPIRED } from "@/lib/admin/messages";
import type { Role } from "@/lib/auth/roles";
import { getAccess, requireStaff, type StaffSession } from "@/lib/auth/session";

/**
 * Verificação no início de cada Server Action do painel. Sem sessão (por
 * exemplo, expirou a meio da edição) devolve a mensagem em vez de
 * redirecionar, para o formulário manter o que foi escrito. Nos restantes
 * casos (conta inativa, verificação em dois passos, função insuficiente)
 * comporta-se como requireStaff.
 */
export async function actionGuard(
  minRole: Role = "editor",
): Promise<{ ok: true; session: StaffSession } | { ok: false; message: string }> {
  const { decision } = await getAccess(minRole);
  if (decision.kind === "login") return { ok: false, message: SESSION_EXPIRED };
  return { ok: true, session: await requireStaff(minRole) };
}

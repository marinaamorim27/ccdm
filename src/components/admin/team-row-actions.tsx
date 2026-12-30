"use client";

import { useActionState } from "react";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { FormError } from "@/components/admin/form-fields";
import {
  cancelInvite,
  changeRole,
  deactivateMember,
  reactivateMember,
  resendMemberInvite,
  type MemberActionState,
} from "@/lib/admin/team/actions";
import type { AccountStatus } from "@/lib/admin/team/rules";
import { ROLE_LABEL, ROLES, type Role } from "@/lib/auth/roles";

type Props = { id: string; name: string; role: Role; status: AccountStatus };

const buttonClass = "min-h-11 border-2 border-ink bg-white px-4 font-medium disabled:opacity-60";

function useMemberAction(
  action: (state: MemberActionState, fd: FormData) => Promise<MemberActionState>,
) {
  return useActionState<MemberActionState, FormData>(action, { status: "idle" });
}

/** Ações de uma pessoa da equipa, conforme o estado da conta. */
export function TeamRowActions({ id, name, role, status }: Props) {
  if (status === "active") return <ActiveActions id={id} name={name} role={role} />;
  if (status === "inactive") return <InactiveActions id={id} name={name} />;
  return <InviteActions id={id} name={name} />;
}

function ActiveActions({ id, name, role }: { id: string; name: string; role: Role }) {
  const [state, action, pending] = useMemberAction(changeRole);
  const selectId = `funcao-${id}`;
  return (
    <div className="mt-3 flex flex-wrap items-end gap-3">
      <form action={action} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="id" value={id} />
        <div className="flex flex-col gap-1">
          <label htmlFor={selectId} className="text-sm font-medium">
            Função
          </label>
          <select
            id={selectId}
            name="role"
            defaultValue={role}
            className="h-11 border border-ink/40 bg-white px-3"
          >
            {ROLES.map((option) => (
              <option key={option} value={option}>
                {ROLE_LABEL[option]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "A guardar…" : "Guardar função"}
        </button>
      </form>
      <ConfirmDelete
        title={name}
        id={id}
        action={deactivateMember}
        labels={{
          trigger: "Desativar",
          triggerAria: `Desativar ${name}`,
          heading: `Desativar «${name}»?`,
          warning: "A pessoa deixa de conseguir entrar. Pode reativar a conta mais tarde.",
          confirm: "Desativar",
          pending: "A desativar…",
        }}
      />
      {state.status === "error" ? (
        <div className="basis-full">
          <FormError message={state.message} />
        </div>
      ) : null}
    </div>
  );
}

function InactiveActions({ id, name }: { id: string; name: string }) {
  const [state, action, pending] = useMemberAction(reactivateMember);
  return (
    <form action={action} className="mt-3">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className={buttonClass}
        aria-label={`Reativar ${name}`}
      >
        {pending ? "A reativar…" : "Reativar"}
      </button>
      {state.status === "error" ? <FormError message={state.message} /> : null}
    </form>
  );
}

function InviteActions({ id, name }: { id: string; name: string }) {
  const [state, action, pending] = useMemberAction(resendMemberInvite);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <form action={action}>
        <input type="hidden" name="id" value={id} />
        <button
          type="submit"
          disabled={pending}
          className={buttonClass}
          aria-label={`Reenviar convite a ${name}`}
        >
          {pending ? "A reenviar…" : "Reenviar convite"}
        </button>
      </form>
      <ConfirmDelete
        title={name}
        id={id}
        action={cancelInvite}
        labels={{
          trigger: "Cancelar convite",
          triggerAria: `Cancelar convite de ${name}`,
          heading: `Cancelar o convite de «${name}»?`,
          warning: "A ligação enviada deixa de funcionar.",
          confirm: "Cancelar convite",
          pending: "A cancelar…",
        }}
      />
      {state.status === "error" ? (
        <div className="basis-full">
          <FormError message={state.message} />
        </div>
      ) : null}
    </div>
  );
}

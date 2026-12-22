import type { Metadata } from "next";
import { Suspense } from "react";
import { InviteForm } from "@/components/admin/invite-form";
import { TeamRowActions } from "@/components/admin/team-row-actions";
import type { TeamNotice } from "@/lib/admin/team/actions";
import { listTeam } from "@/lib/admin/team/auth-admin";
import { ACCOUNT_STATUS_LABEL, TEAM_MESSAGES } from "@/lib/admin/team/rules";
import { ROLE_LABEL } from "@/lib/auth/roles";
import { requireStaff } from "@/lib/auth/session";
import { formatNewsDate } from "@/lib/format/dates";

export const metadata: Metadata = { title: "Equipa", robots: { index: false, follow: false } };

export default function TeamPage(props: PageProps<"/admin/equipa">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <h1 className="text-3xl font-bold">Equipa</h1>
      <p className="mt-2 text-muted">
        Quem entra no painel e com que função. Só os administradores veem esta página.
      </p>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Team searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

const NOTICE: Record<TeamNotice, string> = {
  funcao: TEAM_MESSAGES.roleChanged,
  desativada: TEAM_MESSAGES.deactivated,
  reativada: TEAM_MESSAGES.reactivated,
  reenviado: TEAM_MESSAGES.resent,
  cancelado: TEAM_MESSAGES.cancelled,
};

function notice(params: Record<string, string | string[] | undefined>): string | null {
  const invited = params.convidado;
  if (typeof invited === "string" && invited) return TEAM_MESSAGES.invited(invited);
  const key = params.aviso;
  if (typeof key === "string" && key in NOTICE) return NOTICE[key as TeamNotice];
  return null;
}

async function Team({
  searchParams,
}: {
  searchParams: PageProps<"/admin/equipa">["searchParams"];
}) {
  const session = await requireStaff("admin");
  const [params, members] = await Promise.all([searchParams, listTeam(session)]);
  const message = notice(params);

  return (
    <>
      {message ? (
        <p role="status" className="mt-4 border-l-4 border-ink bg-white px-4 py-3">
          {message}
        </p>
      ) : null}
      <p className="mt-6 text-sm text-muted">
        {members.length === 1 ? "1 conta" : `${members.length} contas`}
      </p>
      <ul className="mt-2 border-t border-ink/15">
        {members.map((member) => {
          const own = member.id === session.id;
          const pending = member.status === "invited" || member.status === "expired";
          return (
            <li key={member.id} className="border-b border-ink/15 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="min-w-0 font-semibold break-words">
                  {member.fullName || <span className="font-normal text-muted">Sem nome</span>}
                  {own ? <span className="font-normal text-muted"> (a sua conta)</span> : null}
                </p>
                <p className={member.status === "active" ? "" : "text-accent-ink"}>
                  {ACCOUNT_STATUS_LABEL[member.status]}
                </p>
              </div>
              <p className="break-all text-muted">{member.email}</p>
              <p className="text-sm">
                {ROLE_LABEL[member.role]}
                {pending && member.invitedAt
                  ? ` · Enviado a ${formatNewsDate(member.invitedAt)}`
                  : null}
              </p>
              {own ? null : (
                <TeamRowActions
                  id={member.id}
                  name={member.fullName || member.email}
                  role={member.role}
                  status={member.status}
                />
              )}
            </li>
          );
        })}
      </ul>
      <section
        aria-labelledby="convidar-pessoa"
        className="mt-8 border border-ink/15 bg-white px-4 py-4"
      >
        <h2 id="convidar-pessoa" className="text-xl font-semibold">
          Convidar pessoa
        </h2>
        <div className="mt-3">
          <InviteForm />
        </div>
      </section>
    </>
  );
}

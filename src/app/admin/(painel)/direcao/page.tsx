import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BoardMemberForm } from "@/components/admin/board-member-form";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { InlineEditor } from "@/components/admin/inline-editor";
import { MovableList } from "@/components/admin/movable-list";
import { MoveButtons } from "@/components/admin/move-buttons";
import { deleteBoardMember, moveBoardMember } from "@/lib/admin/board/actions";
import { listBoardAdmin } from "@/lib/admin/board/queries";
import { latestTerm } from "@/lib/admin/board/schema";
import { personOptions } from "@/lib/admin/people/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Direção", robots: { index: false, follow: false } };

export default function BoardPage() {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <h1 className="text-3xl font-bold">Direção</h1>
      <p className="mt-2 text-muted">
        Quem faz parte da direção, por mandato. A página «Sobre» mostra esta lista pela mesma ordem.
      </p>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Board />
      </Suspense>
    </main>
  );
}

async function Board() {
  await requireStaff("direcao");
  const supabase = await createClient();
  const [groups, people] = await Promise.all([listBoardAdmin(supabase), personOptions(supabase)]);
  const seats = groups.flatMap((group) =>
    group.members.map((member) => ({
      memberId: member.id,
      personId: member.personId,
      term: member.termLabel,
    })),
  );
  return (
    <>
      {people.length === 0 ? (
        <p className="mt-6">
          Primeiro registe as pessoas em{" "}
          <Link href="/admin/pessoas/nova" className="underline underline-offset-4">
            Pessoas
          </Link>
          .
        </p>
      ) : null}
      <div className="mt-6 border border-ink/15 bg-white px-4">
        <InlineEditor
          summary={<span className="font-semibold">Acrescentar membro</span>}
          editLabel="Abrir"
          resetOnSave
        >
          <BoardMemberForm
            id={null}
            idPrefix="novo"
            people={people}
            seats={seats}
            initial={{ person_id: "", position: "", term_label: latestTerm(groups) }}
          />
        </InlineEditor>
      </div>
      {groups.length === 0 ? (
        <p className="mt-8">Ainda não há membros da direção.</p>
      ) : (
        groups.map((group) => (
          <section key={group.term} aria-label={`Mandato ${group.term}`} className="mt-8">
            <h2 className="text-xl font-semibold break-words">Mandato {group.term}</h2>
            <MovableList
              ids={group.members.map((row) => row.id)}
              className="mt-2 border-t border-ink/15"
            >
              {group.members.map((member) => (
                <li key={member.id}>
                  <InlineEditor
                    summary={
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span>
                          <span className="font-semibold break-words">{member.personName}</span>
                          {member.isPublic ? null : (
                            <span className="text-accent-ink"> (não aparece no site)</span>
                          )}
                          <span className="block text-sm text-muted">{member.position}</span>
                        </span>
                        <MoveButtons
                          id={member.id}
                          label={member.personName}
                          action={moveBoardMember}
                        />
                      </div>
                    }
                  >
                    <BoardMemberForm
                      id={member.id}
                      idPrefix={member.id}
                      people={people}
                      seats={seats}
                      initial={{
                        person_id: member.personId,
                        position: member.position,
                        term_label: member.termLabel,
                      }}
                    />
                    <div className="mt-4">
                      <ConfirmDelete
                        title={`${member.personName}, ${member.position}`}
                        id={member.id}
                        action={deleteBoardMember}
                        details={<p>A pessoa continua registada em Pessoas.</p>}
                      />
                    </div>
                  </InlineEditor>
                </li>
              ))}
            </MovableList>
          </section>
        ))
      )}
    </>
  );
}

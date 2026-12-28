import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { InlineEditor, OpenEditorButton } from "@/components/admin/inline-editor";
import { MoveButtons } from "@/components/admin/move-buttons";
import { ScheduleForm } from "@/components/admin/schedule-form";
import { StaffForm } from "@/components/admin/staff-form";
import { StatusBadge } from "@/components/admin/status-badge";
import { TeamForm } from "@/components/admin/team-form";
import type { ActivityEditable } from "@/lib/admin/activities/queries";
import { deleteSchedule } from "@/lib/admin/schedules/actions";
import { deleteStaff, moveStaff } from "@/lib/admin/staff/actions";
import { deleteTeam, moveTeam } from "@/lib/admin/teams/actions";
import { weekdayLabel } from "@/lib/format/dates";

type Option = { value: string; label: string };

const WEEKDAYS: Option[] = [1, 2, 3, 4, 5, 6, 7].map((day) => ({
  value: String(day),
  label: weekdayLabel(day),
}));

export function Section({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="mt-12 scroll-mt-20">
      <h2 id={`${id}-titulo`} className="text-2xl font-bold">
        {title}
      </h2>
      <p className="mt-1 text-muted">{intro}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function AddBox({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 border border-ink/15 bg-white px-4">
      <InlineEditor
        summary={<span className="font-semibold">{label}</span>}
        editLabel="Abrir"
        resetOnSave
      >
        {children}
      </InlineEditor>
    </div>
  );
}

export function TeamsSection({ activity }: { activity: ActivityEditable }) {
  const { teams, canEdit } = activity;
  const playersTab = activity.sections.find((section) => section.kind === "equipas");
  return (
    <Section
      id="equipas"
      title="Dados da equipa"
      intro={
        canEdit
          ? "O nome, a época e a competição. É também a equipa que se escolhe nos resultados."
          : "Só a Direção altera a equipa."
      }
    >
      {canEdit && playersTab ? (
        <p className="mb-4">
          <OpenEditorButton name={playersTab.id}>Acrescentar ou alterar jogadores</OpenEditorButton>
        </p>
      ) : null}
      {teams.length === 0 ? <p>Ainda não há equipas.</p> : null}
      <ul className="border-t border-ink/15">
        {teams.map((team, index) => {
          const summary = (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>
                <span className="font-semibold break-words">{team.name}</span>
                {team.isActive ? null : <span className="text-muted"> (inativa)</span>}
                <span className="block text-sm text-muted">
                  {[team.ageGroup, team.season, team.competition].filter(Boolean).join(" · ")}
                </span>
              </span>
              {canEdit ? (
                <MoveButtons
                  id={team.id}
                  label={team.name}
                  action={moveTeam}
                  first={index === 0}
                  last={index === teams.length - 1}
                />
              ) : null}
            </div>
          );
          return (
            <li key={team.id}>
              {canEdit ? (
                <InlineEditor summary={summary}>
                  <TeamForm
                    id={team.id}
                    activityId={activity.id}
                    idPrefix={`equipa-${team.id}`}
                    initial={{
                      name: team.name,
                      age_group: team.ageGroup,
                      season: team.season,
                      competition: team.competition,
                      notes: team.notes,
                      is_active: team.isActive ? "on" : "",
                    }}
                  />
                  <div className="mt-4">
                    <ConfirmDelete title={team.name} id={team.id} action={deleteTeam} />
                  </div>
                </InlineEditor>
              ) : (
                <div className="border-b border-ink/15 py-3">{summary}</div>
              )}
            </li>
          );
        })}
      </ul>
      {canEdit ? (
        <AddBox label="Acrescentar equipa">
          <TeamForm
            id={null}
            activityId={activity.id}
            idPrefix="nova-equipa"
            initial={{
              name: "",
              age_group: "",
              season: "",
              competition: "",
              notes: "",
              is_active: "on",
            }}
          />
        </AddBox>
      ) : null}
    </Section>
  );
}

export function SchedulesSection({
  activity,
  locations,
}: {
  activity: ActivityEditable;
  locations: Option[];
}) {
  const teams = activity.teams.map((team) => ({ value: team.id, label: team.name }));
  return (
    <Section
      id="horarios"
      title="Horários"
      intro="Os horários publicados só aparecem no site quando a atividade também está publicada."
    >
      {activity.schedules.length === 0 ? <p>Ainda não há horários.</p> : null}
      <ul className="border-t border-ink/15">
        {activity.schedules.map((schedule) => {
          const label = `${weekdayLabel(schedule.weekday)}, ${schedule.startTime}–${schedule.endTime}`;
          return (
            <li key={schedule.id}>
              <InlineEditor
                summary={
                  <span className="flex flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{label}</span>
                      <StatusBadge status={schedule.display} />
                    </span>
                    <span className="text-sm text-muted">
                      {[schedule.teamName, schedule.locationName, schedule.notes]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                }
              >
                <ScheduleForm
                  id={schedule.id}
                  activityId={activity.id}
                  idPrefix={`horario-${schedule.id}`}
                  status={schedule.status}
                  weekdays={WEEKDAYS}
                  teams={teams}
                  locations={locations}
                  initial={{
                    weekday: String(schedule.weekday),
                    start_time: schedule.startTime,
                    end_time: schedule.endTime,
                    team_id: schedule.teamId,
                    location_id: schedule.locationId,
                    notes: schedule.notes,
                    valid_from: schedule.validFrom,
                    valid_until: schedule.validUntil,
                  }}
                />
                {schedule.canDelete ? (
                  <div className="mt-4">
                    <ConfirmDelete title={label} id={schedule.id} action={deleteSchedule} />
                  </div>
                ) : null}
              </InlineEditor>
            </li>
          );
        })}
      </ul>
      <AddBox label="Acrescentar horário">
        <ScheduleForm
          id={null}
          activityId={activity.id}
          idPrefix="novo-horario"
          status={null}
          weekdays={WEEKDAYS}
          teams={teams}
          locations={locations}
          initial={{
            weekday: "",
            start_time: "",
            end_time: "",
            team_id: "",
            location_id: "",
            notes: "",
            valid_from: "",
            valid_until: "",
          }}
        />
      </AddBox>
    </Section>
  );
}

export function StaffSection({
  activity,
  people,
}: {
  activity: ActivityEditable;
  people: Option[];
}) {
  const { staff, canEdit } = activity;
  // Quem já é responsável sai da lista; ao editar, a pessoa da própria linha fica.
  const taken = new Set(staff.map((member) => member.personId));
  const available = (own?: string) =>
    people.filter((person) => person.value === own || !taken.has(person.value));
  return (
    <Section
      id="responsaveis"
      title="Responsáveis"
      intro={
        canEdit
          ? "Quem orienta a atividade. Só aparece no site quem autorizou."
          : "Só a Direção altera os responsáveis."
      }
    >
      {staff.length === 0 ? <p>Ainda não há responsáveis.</p> : null}
      <ul className="border-t border-ink/15">
        {staff.map((member, index) => {
          const summary = (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>
                <span className="font-semibold break-words">{member.personName}</span>
                {member.isPublic ? null : (
                  <span className="text-accent-ink"> (não aparece no site)</span>
                )}
                <span className="block text-sm text-muted">{member.roleLabel}</span>
              </span>
              {canEdit ? (
                <MoveButtons
                  id={member.id}
                  label={member.personName}
                  action={moveStaff}
                  first={index === 0}
                  last={index === staff.length - 1}
                />
              ) : null}
            </div>
          );
          return (
            <li key={member.id}>
              {canEdit ? (
                <InlineEditor summary={summary}>
                  <StaffForm
                    id={member.id}
                    activityId={activity.id}
                    idPrefix={`responsavel-${member.id}`}
                    people={available(member.personId)}
                    initial={{ person_id: member.personId, role_label: member.roleLabel }}
                  />
                  <div className="mt-4">
                    <ConfirmDelete
                      title={`${member.personName}, ${member.roleLabel}`}
                      id={member.id}
                      action={deleteStaff}
                      details={<p>A pessoa continua registada em Pessoas.</p>}
                    />
                  </div>
                </InlineEditor>
              ) : (
                <div className="border-b border-ink/15 py-3">{summary}</div>
              )}
            </li>
          );
        })}
      </ul>
      {canEdit ? (
        <AddBox label="Acrescentar responsável">
          <StaffForm
            id={null}
            activityId={activity.id}
            idPrefix="novo-responsavel"
            people={available()}
            initial={{ person_id: "", role_label: "" }}
          />
        </AddBox>
      ) : null}
    </Section>
  );
}

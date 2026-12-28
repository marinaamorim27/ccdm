import type { ContactItem } from "@/lib/data/types";

const TONES = {
  paper: {
    label: "text-muted",
    link: "underline underline-offset-4 hover:text-accent-ink",
    social: "border-ink hover:bg-ink hover:text-paper",
  },
  night: {
    label: "text-on-night-muted",
    link: "underline-offset-4 hover:underline",
    social: "border-on-night-muted hover:border-paper-deep hover:bg-paper-deep hover:text-ink",
  },
};

/**
 * Contactos do clube. As redes sociais ficam juntas num só grupo e mostram o
 * nome da rede em vez do endereço da página.
 */
export function ContactDetails({
  contacts,
  tone,
  className = "",
  itemClassName = "",
}: {
  contacts: ContactItem[];
  tone: keyof typeof TONES;
  className?: string;
  itemClassName?: string;
}) {
  const styles = TONES[tone];
  const social = contacts.filter((contact) => contact.kind === "social" && contact.href);
  const direct = contacts.filter((contact) => !social.includes(contact));
  return (
    <dl className={className}>
      {direct.map((contact) => (
        <div key={`${contact.kind}:${contact.label}:${contact.value}`} className={itemClassName}>
          <dt className={`text-sm ${styles.label}`}>{contact.label}</dt>
          <dd className="mt-1 text-xl break-words">
            {contact.href ? (
              <a href={contact.href} className={styles.link}>
                {contact.value}
              </a>
            ) : (
              contact.value
            )}
          </dd>
        </div>
      ))}
      {social.length > 0 ? (
        <div className={itemClassName}>
          <dt className={`text-sm ${styles.label}`}>Redes sociais</dt>
          <dd className="mt-2.5 flex flex-wrap gap-3">
            {social.map((contact) => (
              <a
                key={contact.href}
                href={contact.href!}
                className={`inline-flex min-h-11 items-center border-2 px-4 font-semibold ${styles.social}`}
              >
                {contact.label}
              </a>
            ))}
          </dd>
        </div>
      ) : null}
    </dl>
  );
}

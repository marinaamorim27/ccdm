import { FormMessages } from "@/components/admin/form-messages";
import { savedNotice } from "@/lib/admin/content-form";

/** Confirmação no topo de uma lista, depois de gravar num formulário (?guardado=...). */
export function SavedNotice({ value }: { value: string | string[] | undefined }) {
  const message = savedNotice(value);
  return message ? (
    <div className="mt-4">
      <FormMessages saved={message} />
    </div>
  ) : null;
}

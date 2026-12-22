"use server";

import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { safeReturnPath } from "@/lib/preview/paths";

/** Desliga a pré-visualização e volta à mesma página, agora como visitante. */
export async function exitPreview(formData: FormData): Promise<void> {
  (await draftMode()).disable();
  redirect(safeReturnPath(formData.get("path")));
}

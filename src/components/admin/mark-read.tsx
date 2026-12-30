"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { markMessageRead } from "@/lib/admin/messages/actions";

/** Marca a mensagem como lida depois de ela aparecer no ecrã (uma só vez). */
export function MarkRead({ id }: { id: string }) {
  const router = useRouter();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    void markMessageRead(id).then(() => router.refresh());
  }, [id, router]);
  return null;
}

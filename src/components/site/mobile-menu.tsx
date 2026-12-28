"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

type Props = {
  items: { href: string; label: string; children?: { href: string; label: string }[] }[];
  /** Classes do painel e dos botões, definidas por cada proposta. */
  buttonClassName: string;
  panelClassName: string;
  linkClassName: string;
};

/** Menu para ecrãs estreitos: abre e fecha com o teclado e devolve o foco ao botão. */
export function MobileMenu({ items, buttonClassName, panelClassName, linkClassName }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className={`whitespace-nowrap ${buttonClassName}`}
      >
        <span aria-hidden="true" className="mr-2 inline-block w-3 text-center">
          {open ? "×" : "≡"}
        </span>
        Menu
      </button>
      <nav id={panelId} aria-label="Principal" hidden={!open} className={panelClassName}>
        <ul>
          {items.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className={linkClassName} onClick={() => setOpen(false)}>
                {item.label}
              </Link>
              {item.children?.length ? (
                <ul className="pl-5">
                  {item.children.map((child) => (
                    <li key={child.href}>
                      <Link
                        href={child.href}
                        className={linkClassName}
                        onClick={() => setOpen(false)}
                      >
                        {child.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

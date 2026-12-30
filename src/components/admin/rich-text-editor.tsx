"use client";

import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useId, useState } from "react";
import { safeHref } from "@/lib/richtext/render";
import type { RichTextDoc } from "@/lib/richtext/schema";

const EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    code: false,
    codeBlock: false,
    strike: false,
    underline: false,
    horizontalRule: false,
    link: {
      protocols: ["https", "mailto"],
      autolink: false,
      openOnClick: false,
      linkOnPaste: false,
    },
  }),
];

type Tool = {
  label: string;
  active: (editor: Editor) => boolean;
  run: (editor: Editor) => void;
};

const TOOLS: Tool[] = [
  {
    label: "Negrito",
    active: (e) => e.isActive("bold"),
    run: (e) => e.chain().focus().toggleBold().run(),
  },
  {
    label: "Itálico",
    active: (e) => e.isActive("italic"),
    run: (e) => e.chain().focus().toggleItalic().run(),
  },
  {
    label: "Título",
    active: (e) => e.isActive("heading", { level: 2 }),
    run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    label: "Subtítulo",
    active: (e) => e.isActive("heading", { level: 3 }),
    run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    label: "Lista",
    active: (e) => e.isActive("bulletList"),
    run: (e) => e.chain().focus().toggleBulletList().run(),
  },
  {
    label: "Lista numerada",
    active: (e) => e.isActive("orderedList"),
    run: (e) => e.chain().focus().toggleOrderedList().run(),
  },
  {
    label: "Citação",
    active: (e) => e.isActive("blockquote"),
    run: (e) => e.chain().focus().toggleBlockquote().run(),
  },
];

const toolClass =
  "min-h-11 min-w-11 px-3 text-sm font-medium hover:bg-paper aria-pressed:bg-ink aria-pressed:text-white";

/**
 * Editor do texto principal. Guarda o documento em JSON num campo escondido;
 * o servidor volta a validá-lo (parseRichText) antes de gravar.
 */
export function RichTextEditor({
  name,
  label = "Texto",
  initial,
  error,
  readOnly = false,
}: {
  name: string;
  label?: string;
  initial: RichTextDoc;
  error?: string;
  /** Só leitura (por exemplo, para quem não pode alterar o conteúdo). */
  readOnly?: boolean;
}) {
  const id = useId();
  const [json, setJson] = useState(() => JSON.stringify(initial));
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);

  const editor = useEditor({
    extensions: EXTENSIONS,
    content: initial,
    editable: !readOnly,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": `${id}-etiqueta`,
        ...(error ? { "aria-invalid": "true", "aria-describedby": `${id}-erro` } : {}),
        class:
          "texto texto-editor min-h-48 border border-ink/30 bg-white px-3 py-2 text-base outline-none focus:border-ink",
      },
    },
    onUpdate: ({ editor }) => setJson(JSON.stringify(editor.getJSON())),
  });

  const active = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor ? [...TOOLS.map((tool) => tool.active(editor)), editor.isActive("link")] : null,
  });

  function openLink() {
    if (!editor) return;
    setHref((editor.getAttributes("link").href as string | undefined) ?? "https://");
    setLinkError(null);
    setLinkOpen(true);
  }

  function applyLink() {
    if (!editor) return;
    const safe = safeHref(href);
    if (!safe) {
      setLinkError("Use um endereço que comece por https:// ou mailto:.");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: safe }).run();
    setLinkOpen(false);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${id}-etiqueta`} className="font-medium">
        {label}
      </span>
      <div
        role="toolbar"
        aria-label="Formatação do texto"
        hidden={readOnly}
        className="-mb-1.5 flex flex-wrap border border-b-0 border-ink/30 bg-white"
      >
        {TOOLS.map((tool, index) => (
          <button
            key={tool.label}
            type="button"
            className={toolClass}
            aria-pressed={active?.[index] ?? false}
            disabled={!editor}
            onClick={() => editor && tool.run(editor)}
          >
            {tool.label}
          </button>
        ))}
        <button
          type="button"
          className={toolClass}
          aria-pressed={active?.[TOOLS.length] ?? false}
          aria-expanded={linkOpen}
          aria-controls={`${id}-ligacao`}
          disabled={!editor}
          onClick={() => (linkOpen ? setLinkOpen(false) : openLink())}
        >
          Ligação
        </button>
      </div>
      {linkOpen ? (
        <div id={`${id}-ligacao`} className="flex flex-col gap-2 border border-ink/15 bg-white p-3">
          <label htmlFor={`${id}-endereco`} className="text-sm font-medium">
            Endereço da ligação
          </label>
          <input
            id={`${id}-endereco`}
            type="url"
            inputMode="url"
            form="nenhum"
            value={href}
            onChange={(event) => setHref(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyLink();
              }
            }}
            aria-invalid={linkError ? true : undefined}
            aria-describedby={linkError ? `${id}-endereco-erro` : undefined}
            className="h-11 border border-ink/30 px-3 text-base"
          />
          {linkError ? (
            <p id={`${id}-endereco-erro`} className="text-sm font-medium text-accent-ink">
              {linkError}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={applyLink}
              className="min-h-11 bg-ink px-4 font-medium text-white"
            >
              Aplicar ligação
            </button>
            {active?.[TOOLS.length] ? (
              <button
                type="button"
                onClick={() => {
                  editor?.chain().focus().extendMarkRange("link").unsetLink().run();
                  setLinkOpen(false);
                }}
                className="min-h-11 border border-ink/30 px-4"
              >
                Remover ligação
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
      <EditorContent editor={editor} />
      <input type="hidden" name={name} value={json} />
      {error ? (
        <p id={`${id}-erro`} className="text-sm font-medium text-accent-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}

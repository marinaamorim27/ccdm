"use client";

import { useState, useSyncExternalStore, type CSSProperties } from "react";
import { isChristmasSeason } from "@/lib/season";

const FLAKES = 42;

/**
 * Flocos espalhados sem sorteio, para serem sempre os mesmos: o índice decide
 * tudo. Um em cada três é um cristal; os outros são neve miúda.
 */
const flakes = Array.from({ length: FLAKES }, (_, index) => {
  const spread = (step: number) => (index * step) % 1;
  const duration = 11 + spread(0.377) * 12;
  const crystal = index % 3 === 0;
  return {
    crystal,
    style: {
      left: `${spread(0.618) * 100}%`,
      width: `${crystal ? 8 + spread(0.271) * 6 : 2 + spread(0.271) * 2}px`,
      "--deriva": `${(spread(0.443) - 0.5) * 8}rem`,
      animationDuration: `${duration}s`,
      // Negativo: ao abrir a página, a neve já vem a cair.
      animationDelay: `${-spread(0.733) * duration}s`,
    } as CSSProperties,
  };
});

/** Cristal de seis braços, cada um com dois ramos. */
function CrystalPaths() {
  return [0, 60, 120, 180, 240, 300].map((angle) => (
    <path key={angle} transform={`rotate(${angle})`} d="M0 0V-10.5M0 -6.5L-3 -9M0 -6.5L3 -9" />
  ));
}

function Crystal() {
  return (
    <svg viewBox="-12 -12 24 24" fill="none" stroke="white" strokeWidth="1.6" strokeLinecap="round">
      <CrystalPaths />
    </svg>
  );
}

/** Símbolo do botão: um cristal, com o sinal de proibido por cima quando serve para parar. */
function SnowIcon({ stop }: { stop: boolean }) {
  return (
    <svg
      viewBox="-16 -16 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
      className="size-8"
    >
      <CrystalPaths />
      {stop ? (
        <g className="stroke-accent-on-night" strokeWidth="2.6">
          <circle r="14" />
          <path d="M-9.9 -9.9L9.9 9.9" />
        </g>
      ) : null}
    </svg>
  );
}

const subscribe = () => () => {};

/**
 * Neve no site durante a época de Natal. A data é a de quem visita, por isso só
 * se decide no browser: as páginas ficam guardadas em cache. Quem pede menos
 * movimento no sistema não a vê, e os outros podem pará-la no botão, sempre à
 * vista no canto inferior direito.
 */
export function Snow() {
  const season = useSyncExternalStore(
    subscribe,
    () => isChristmasSeason(new Date()),
    () => false,
  );
  const [stopped, setStopped] = useState(false);
  if (!season) return null;
  const label = stopped ? "Mostrar a neve" : "Parar a neve";
  return (
    <>
      <button
        type="button"
        onClick={() => setStopped((value) => !value)}
        data-botao-neve
        aria-label={label}
        title={label}
        className="fixed right-4 bottom-4 z-30 border border-on-night-muted bg-night p-1.5 text-on-night hover:border-on-night motion-reduce:hidden print:hidden"
      >
        <SnowIcon stop={!stopped} />
      </button>
      {stopped ? null : (
        <div
          aria-hidden="true"
          data-neve
          className="pointer-events-none fixed inset-0 z-30 overflow-hidden motion-reduce:hidden print:hidden"
        >
          {flakes.map(({ crystal, style }, index) => (
            // No telemóvel, metade dos flocos: o ecrã é mais estreito.
            <span
              key={index}
              style={style}
              className={`floco ${crystal ? "" : "floco-miudo"} ${index % 2 ? "max-md:hidden" : ""}`}
            >
              {crystal ? <Crystal /> : null}
            </span>
          ))}
        </div>
      )}
    </>
  );
}

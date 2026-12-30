import Image from "next/image";
import type { CSSProperties } from "react";
import type { Photo } from "@/lib/data/types";

/**
 * Fotografia inteira, sem cortes, com altura limitada. As notícias e os eventos
 * usam muitas vezes cartazes verticais, que ficariam ampliados e cortados numa
 * moldura horizontal. A altura máxima vem da variável CSS --altura, definida em
 * className; a largura sai da proporção, para o layout não saltar ao carregar.
 */
export function WholePhoto({
  photo,
  sizes,
  className = "",
  priority = false,
}: {
  photo: Photo;
  sizes: string;
  /** Tem de definir --altura, por exemplo "[--altura:18rem]". */
  className?: string;
  priority?: boolean;
}) {
  const style: CSSProperties = {
    width: `min(100%, calc(var(--altura) * ${photo.width / photo.height}))`,
    height: "auto",
  };
  return (
    <Image
      src={photo.src}
      alt={photo.alt}
      width={photo.width}
      height={photo.height}
      unoptimized={photo.unoptimized}
      sizes={sizes}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      style={style}
      className={className}
    />
  );
}

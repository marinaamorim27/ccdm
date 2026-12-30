/** Imagem já descodificada: um byte por canal, linha a linha. */
export type RawImage = { data: Uint8Array; width: number; height: number; channels: number };

const WHITE = 245;
/** Só tiras finas, até 2% do lado: uma margem maior foi posta de propósito. */
const MAX_SHARE = 0.02;
/** Logo a seguir à tira tem de começar a imagem, e não mais fundo branco. */
const MAX_WHITE_NEXT = 0.5;

/**
 * Zona a guardar quando um cartaz traz, por engano, uma tira branca numa das
 * margens (acontece quando o fundo não chega à borda no programa de desenho).
 * Devolve `null` se não há nada a cortar; uma moldura branca a toda a volta
 * também fica como está.
 */
export function withoutStrayEdges({ data, width, height, channels }: RawImage) {
  const isWhite = (x: number, y: number) => {
    const start = (y * width + x) * channels;
    for (let channel = 0; channel < channels; channel++) {
      if (data[start + channel]! < WHITE) return false;
    }
    return true;
  };

  /** Largura da tira branca de um lado; `at(depth, along)` percorre-o de fora para dentro. */
  const strip = (depthSize: number, length: number, at: (d: number, i: number) => boolean) => {
    const whiteShare = (depth: number) => {
      let white = 0;
      for (let along = 0; along < length; along++) if (at(depth, along)) white++;
      return white / length;
    };
    const limit = Math.floor(depthSize * MAX_SHARE);
    let depth = 0;
    while (depth <= limit && whiteShare(depth) === 1) depth++;
    // A passagem da tira para a imagem pode ficar esbatida numa linha.
    if (depth === 0 || depth > limit || whiteShare(depth + 1) > MAX_WHITE_NEXT) return 0;
    return whiteShare(depth) > MAX_WHITE_NEXT ? depth + 1 : depth;
  };

  const left = strip(width, height, (d, i) => isWhite(d, i));
  const right = strip(width, height, (d, i) => isWhite(width - 1 - d, i));
  const top = strip(height, width, (d, i) => isWhite(i, d));
  const bottom = strip(height, width, (d, i) => isWhite(i, height - 1 - d));

  const sides = [left, right, top, bottom].filter((size) => size > 0).length;
  if (sides === 0 || sides === 4) return null;
  return { left, top, width: width - left - right, height: height - top - bottom };
}

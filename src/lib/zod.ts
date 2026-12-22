import { z } from "zod";

// O Zod testa se pode compilar validações com `new Function`. A CSP do site
// proíbe-o (sem 'unsafe-eval'), e o teste fica registado no browser como
// violação. No modo sem compilação os resultados são os mesmos.
// Todo o código importa o Zod daqui (regra no eslint.config.mjs), para que a
// configuração corra antes de qualquer validação, só onde o Zod é usado.
z.config({ jitless: true });

export { z };

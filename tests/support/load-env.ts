import { existsSync } from "node:fs";

// Carrega o .env.local (chaves de demonstração do Supabase local). O
// carregador do Next ignora o .env.local quando NODE_ENV=test, por isso é
// lido diretamente. Variáveis já definidas (ex.: na CI) têm prioridade.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

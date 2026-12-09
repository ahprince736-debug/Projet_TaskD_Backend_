import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

// Configuration de la CLI Prisma (generate, db pull, validate...).
// L'URL de connexion vient du fichier .env (voir .env.example).
export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: env('DATABASE_URL'),
  },
});

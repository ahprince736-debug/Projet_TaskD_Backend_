// Vérifie la connexion PostgreSQL et la présence des 21 tables attendues.
// Usage : pnpm db:check   (ou npm run db:check)
import 'dotenv/config';
import pg from 'pg';

const EXPECTED = {
  identity: [
    'users', 'delegators', 'collaborators', 'login_attempts', 'sessions',
    'job_profiles', 'cvs', 'experiences', 'cv_skills',
  ],
  offer: [
    'skills', 'offers', 'tasks', 'task_skills', 'files', 'applications',
    'quizzes', 'questions', 'options', 'quiz_attempts', 'attempt_answers',
  ],
};

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL est absente du fichier .env');
  process.exit(1);
}

const client = new pg.Client({ connectionString, connectionTimeoutMillis: 5000 });

try {
  await client.connect();
  const { rows: info } = await client.query(
    'SELECT current_database() AS base, current_user AS utilisateur, version() AS version',
  );
  console.log('Connexion OK :', info[0].base, '/', info[0].utilisateur);
  console.log(info[0].version);

  const { rows } = await client.query(
    `SELECT table_schema, table_name FROM information_schema.tables
     WHERE table_schema = ANY($1)`,
    [Object.keys(EXPECTED)],
  );
  const found = new Set(rows.map((r) => `${r.table_schema}.${r.table_name}`));

  let missing = 0;
  for (const [schema, tables] of Object.entries(EXPECTED)) {
    for (const t of tables) {
      if (!found.has(`${schema}.${t}`)) {
        console.error(`MANQUANTE : ${schema}.${t}`);
        missing++;
      }
    }
  }
  if (missing) {
    console.error(`${missing} table(s) manquante(s) : appliquez db/migrations/*.sql dans l'ordre.`);
    process.exitCode = 1;
  } else {
    console.log('Toutes les tables attendues sont présentes.');
  }
} catch (error) {
  console.error('Échec de la connexion :', error.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}

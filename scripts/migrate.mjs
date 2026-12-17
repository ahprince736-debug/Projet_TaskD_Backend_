// Applique, dans l'ordre, les fichiers SQL numérotés (001_*.sql, 002_*.sql...)
// du dossier où se trouve ce script. Dans l'image Docker : /app/migrations.
//
// Règles :
//  - chaque fichier n'est appliqué qu'une seule fois (suivi dans public.schema_migrations) ;
//  - un fichier déjà appliqué puis modifié provoque une erreur : créez une nouvelle migration ;
//  - un fichier qui ne gère pas lui-même BEGIN/COMMIT est exécuté dans une transaction ;
//  - un verrou empêche deux exécutions simultanées ;
//  - les fichiers qui ne se terminent pas par .sql (par exemple 900_app_role.sh) sont ignorés.
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import pg from 'pg';

const MIGRATIONS_DIR = path.dirname(fileURLToPath(import.meta.url));
const LOCK_ID = 727274; // identifiant arbitraire du verrou de migration

function fail(message) {
  console.error(`ERREUR : ${message}`);
  process.exit(1);
}

function normalize(sql) {
  // Retire le BOM éventuel et unifie les fins de ligne, pour que la somme de contrôle
  // ne dépende pas de l'éditeur ni du système (Windows ou Linux).
  return sql.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) fail('DATABASE_URL est absente (elle vient du fichier .env du serveur)');

const files = (await readdir(MIGRATIONS_DIR))
  .filter((name) => /^\d+.*\.sql$/.test(name))
  .sort();

if (files.length === 0) fail(`aucun fichier de migration (*.sql) trouvé dans ${MIGRATIONS_DIR}`);

const client = new pg.Client({ connectionString });

try {
  await client.connect();
} catch (error) {
  fail(`connexion à la base impossible : ${error.message}`);
}

let applied = 0;

try {
  await client.query('SELECT pg_advisory_lock($1)', [LOCK_ID]);

  await client.query(`
    CREATE TABLE IF NOT EXISTS public.schema_migrations (
      filename   text PRIMARY KEY,
      checksum   text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);

  const { rows } = await client.query('SELECT filename, checksum FROM public.schema_migrations');
  const known = new Map(rows.map((row) => [row.filename, row.checksum]));

  for (const file of files) {
    const sql = normalize(await readFile(path.join(MIGRATIONS_DIR, file), 'utf8'));
    const checksum = createHash('sha256').update(sql).digest('hex');

    if (known.has(file)) {
      if (known.get(file) !== checksum) {
        fail(
          `${file} a été modifié après son application. ` +
            'Ne modifiez jamais une migration déjà appliquée : créez un nouveau fichier numéroté.',
        );
      }
      console.log(`Déjà appliquée : ${file}`);
      continue;
    }

    const manageOwnTransaction = /^\s*BEGIN\s*;/im.test(sql);
    try {
      await client.query(manageOwnTransaction ? sql : `BEGIN;\n${sql}\nCOMMIT;`);
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      fail(`migration ${file} : ${error.message}`);
    }

    await client.query('INSERT INTO public.schema_migrations (filename, checksum) VALUES ($1, $2)', [
      file,
      checksum,
    ]);
    console.log(`Migration appliquée : ${file}`);
    applied += 1;
  }
} finally {
  await client.end().catch(() => undefined);
}

console.log(`OK migrations à jour (${applied} appliquée(s), ${files.length} fichier(s) au total)`);

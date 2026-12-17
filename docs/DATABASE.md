# Base de données TaskD : PostgreSQL + Prisma

## Principe
- **Les migrations SQL (`db/migrations/001…005`) sont la source de vérité** (schémas `identity` et `offer`, triggers `updated_at`, CHECK, index partiels).
- **Prisma sert uniquement à interroger la base** : `prisma/schema.prisma` la décrit, il ne la crée pas.
- N'utilisez **jamais** `prisma migrate dev`, `prisma migrate reset` ni `prisma db push` : ils effaceraient ou casseraient triggers, CHECK et index partiels.

## 1. Préparer la base (sur le PC du collègue)
Les fichiers sont rejouables (`IF NOT EXISTS`) et nécessitent PostgreSQL 14+.

```powershell
# Créer la base une seule fois
psql -h HÔTE -U postgres -c "CREATE DATABASE taskd;"

# Appliquer les migrations dans l'ordre
Get-ChildItem db/migrations/00*.sql | Sort-Object Name | ForEach-Object {
  psql -v ON_ERROR_STOP=1 -h HÔTE -U postgres -d taskd -f $_.FullName
}
```
(Linux/macOS : `for f in db/migrations/00*.sql; do psql -v ON_ERROR_STOP=1 -h HÔTE -U postgres -d taskd -f "$f"; done`)

Contrôle facultatif : `psql -v ON_ERROR_STOP=1 -d taskd -f db/verify_schema.sql` (tout est annulé à la fin, rien n'est conservé).

## 2. Créer un utilisateur dédié pour l'application
Ne connectez pas le backend avec `postgres` (super-utilisateur).

```sql
CREATE ROLE taskd_app LOGIN PASSWORD 'mot-de-passe-solide';
GRANT CONNECT ON DATABASE taskd TO taskd_app;
GRANT USAGE ON SCHEMA identity, offer TO taskd_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA identity, offer TO taskd_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA identity, offer
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO taskd_app;
```
(Pour que `ALTER DEFAULT PRIVILEGES` couvre les futures tables, exécutez-le avec le rôle qui crée les migrations.)

## 3. Autoriser la connexion depuis votre PC
Sur le PC du collègue :
1. `postgresql.conf` : `listen_addresses = '*'` (ou son IP locale), puis redémarrer PostgreSQL.
2. `pg_hba.conf` : ajouter `host  taskd  taskd_app  192.168.1.0/24  scram-sha-256` (adaptez le réseau), puis recharger.
3. Pare-feu Windows : autoriser le port TCP 5432 en entrée, réseau privé uniquement.

## 4. Configurer le backend
```bash
cp .env.example .env        # puis renseigner DATABASE_URL
pnpm install                # (postinstall lance `prisma generate`)
pnpm db:check               # teste la connexion et la présence des 20 tables
pnpm start:dev
```
- `DATABASE_URL` : `DATABASE_URL="postgresql://taskd_app:taskd_appli@localhost:5433/taskd"` (sans `?schema=public`). Encodez les caractères spéciaux du mot de passe (`@` → `%40`).

## 5. Quand la base change
1. Ajouter une nouvelle migration `db/migrations/006_….sql` (jamais modifier une ancienne déjà appliquée).
2. L'appliquer à la base.
3. Mettre `prisma/schema.prisma` à jour (à la main, ou `pnpm prisma:pull` pour comparer), puis `pnpm prisma:generate`.
   Attention : `db pull` modélise mal les index partiels/uniques conditionnels (c'est ce qui avait transformé `questions.options` en relation 1-1). Relisez toujours le résultat.

# Deploy DentalERP 3.2.2

## What changed

The failed GitHub upload contained only root files. Vercel cloned that revision,
ran the package's postinstall lifecycle, and Prisma could not find
`prisma/schema.prisma`. This package restores the complete source tree from the
provided project archive (85 existing models and 12 existing migrations).
The original schema, MySQL provider, migrations, and business logic are unchanged.

- `verify-deployment.cjs --prisma` now checks the schema and config before
  Prisma generation in postinstall.
- `verify-deployment.cjs --build` checks critical application files, locales
  and migrations before building. The prebuild hook also regenerates the
  client, including on a cached deployment.
- Docker's dependency stage copies the verifier as well as Prisma files;
  the builder uses the same prebuild hook.
- `vercel.json` makes the Next.js build commands explicit.
- `.gitignore` excludes environment files, credentials, uploaded documents,
  generated Prisma code, dependencies and outputs. It does not ignore migrations.
- `.nvmrc` selects Node 24; the package's existing Node engine constraints and
  dependency lockfile are preserved.

## Local validation

Extract the ZIP into a new directory, or merge it into your existing project
after making a backup. Keep your real `.env` private and do not overwrite it.

Use a Node.js 24 release that meets the engines in package.json (24.15.0 or newer).
With npm 11, run:

```powershell
npm run verify:source
npm run test:deployment-source
npm install
npm run build
```

Do not suppress lifecycle scripts or set ignoreBuildErrors. Prisma generation
must succeed. If npm prints ESLint peer-dependency warnings, read the final exit
status; those warnings were not the cause of the original failure.

## Correct GitHub upload

Do not upload only the top-level files using the browser. Use Git so that nested
files are included. The ZIP is intentionally clean: it does not contain your
original `.env`, generated client, node_modules or test reports.

For the existing local checkout, first confirm that the remote points to the
intended repository and that the branch is correct:

```powershell
git remote -v
git status
```

If it is the intended checkout of MtechM/ERP-Dental and has the complete source,
stage and inspect the changes:

```powershell
git rm --cached --ignore-unmatch -- .env
git add -A
git status
git diff --cached --stat
git diff --cached --name-only
git ls-files -- prisma/schema.prisma prisma/migrations app lib components hooks messages
```

Before committing, ensure that the last command lists the schema and all source
directories, and that no real secrets, patient uploads, backups or data files
are staged. Remove any additional already-tracked secret files explicitly;
.gitignore alone cannot untrack files previously committed.

Only after review, commit and push to the intended branch (main in the failed
deployment):

```powershell
git commit -m "Fix Vercel build and include complete DentalERP source"
git push origin main
```

If your local project is not a checkout of that repository, clone it into a new
folder first and merge the extracted clean source there. Do not force-push or
overwrite your original project.

**Security:** the inspected public repository already contained a tracked
.env. Treat actual credentials it contained as exposed, rotate them, and arrange
authorized history remediation if needed. Removing the file in the latest
commit does not erase earlier commits. Do not put patient information or
credentials in a public repository.

## Vercel settings

Use the latest commit containing all of the files above:

- Framework Preset: Next.js
- Root Directory: repository root (`./`, or leave blank for root)
- Node.js: 24.x (must satisfy package.json)
- Install Command: `npm install`
- Build Command: `npm run build`

If project settings override the configuration, set them to the values above.
Redeploy using the new commit, not a redeploy of the old incomplete commit.
You can try an uncached build if an earlier build cache is causing issues.

The app uses MySQL, not PostgreSQL. Set environment variables privately in Vercel
for each intended environment; do not commit `.env` or use a localhost database
URL. At minimum, configure the externally reachable MySQL `DATABASE_URL`,
`NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `ENCRYPTION_KEY` and `CRON_SECRET` according
to the existing README and self-hosting instructions. Use independently generated
secrets and different credentials and databases for Preview and Production.
Do not change the datasource provider simply to use a different database add-on.

A successful build is not database provisioning. Run the existing Prisma
migrations separately against the correct database only after authorization and
backup; do not run demo seeding on production. No automatic production migration
was added to the build. Configure durable object storage and background-job
execution appropriate for the hosting environment before using patient files
or scheduled jobs. The original app was designed for a persistent Docker host;
a serverless build does not establish runtime, integration or healthcare-data
production readiness.

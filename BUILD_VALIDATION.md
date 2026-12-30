# Build validation — DentalERP 3.2.2

Date: 30 December 2026  
Toolchain used: Node.js v24.24.0, npm 11.21.3, Prisma 7.10.1, Next.js 16.5.3.

| Check | Observed result |
|---|---|
| Complete source preflight | PASS |
| Missing schema reproduction, empty schema, Docker install, incomplete migration, full-source cases | PASS — 5 of 5 |
| Prisma CLI schema validation | PASS — schema loaded and reported valid |
| Prisma generation from independently extracted ZIP | PASS — Prisma Client 7.10.1 generated into lib/generated/prisma |
| npm install (normal dependencies and postinstall) | PASS — exit 0, 922 packages installed; client generated in postinstall |
| Normal Next.js production build | NOT CERTIFIED — prebuild and Prisma generation succeeded; Next.js entered optimized compilation, then the 240-second validation time limit expired (exit 124). No Next.js compilation error was observed before the limit. |
| Original schema / migration files / business source | PASS — bytes preserved from original archive |
| Original package-lock.json | PASS — bytes preserved; dependencies match package.json |
| Database modifications, live deployment, Docker build | NOT PERFORMED |

An initial bounded npm ci attempt timed out during downloads/extraction. The
subsequent npm install completed successfully. npm printed the existing ESLint
peer-version warnings and dependency deprecation/install-script warnings.
No major-version upgrades or dependency changes were made.

A preliminary clean-extraction Next build using symlinked node_modules could
not resolve Next.js outside the project root. The normal build was retried with
dependencies installed directly in the project, and that resolution error did
not recur. The clean ZIP's Prisma generation test succeeded independently.

No live database credentials were present; no migrations, data writes, or
production deployment were attempted. A full deployment and runtime readiness
decision still requires an uncapped build in the target hosting environment
and configuration of the external MySQL database and other backing services.

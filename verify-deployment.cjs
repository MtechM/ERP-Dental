'use strict'

// Runs before the dependency-generated Prisma client and the Next.js build.
// The Prisma-only mode also supports the Docker dependency stage, which copies
// just the package files, Prisma schema, config and this verifier.
const fs = require('node:fs')
const path = require('node:path')

const PRISMA_FILES = ['package.json', 'prisma.config.ts', 'prisma/schema.prisma']
const BUILD_FILES = [
  ...PRISMA_FILES,
  'package-lock.json',
  'prisma/migrations/migration_lock.toml',
  'prisma/seed.ts',
  'next.config.js',
  'tsconfig.json',
  'app/layout.tsx',
  'app/page.tsx',
  'app/globals.css',
  'lib/prisma.ts',
  'lib/i18n/request.ts',
  'components/providers.tsx',
  'config/nav.ts',
  'messages/en-IN.json',
  'messages/en-US.json',
  'messages/de-DE.json',
  'public/manifest.json',
]
const BUILD_DIRECTORIES = ['app/api', 'components', 'hooks', 'lib', 'messages', 'public']

function isNonEmptyFile(root, relative) {
  try {
    const info = fs.statSync(path.join(root, relative))
    return info.isFile() && info.size > 0
  } catch {
    return false
  }
}

function isNonEmptyDirectory(root, relative) {
  try {
    return fs.readdirSync(path.join(root, relative)).length > 0
  } catch {
    return false
  }
}

function verifyDeployment(root, mode) {
  if (mode !== 'prisma' && mode !== 'build') throw new Error('Expected --prisma or --build')
  const files = mode === 'prisma' ? PRISMA_FILES : BUILD_FILES
  const missing = files.filter(file => !isNonEmptyFile(root, file))
  if (mode === 'build') {
    for (const dir of BUILD_DIRECTORIES) {
      if (!isNonEmptyDirectory(root, dir)) missing.push(dir + '/')
    }
    const migrationDir = path.join(root, 'prisma/migrations')
    let migrations = []
    try {
      migrations = fs.readdirSync(migrationDir, { withFileTypes: true })
        .filter(entry => entry.isDirectory())
        .map(entry => 'prisma/migrations/' + entry.name + '/migration.sql')
    } catch {
      // Missing migrations are included in the diagnostic below.
    }
    if (migrations.length === 0) missing.push('prisma/migrations/<migration>/migration.sql')
    missing.push(...migrations.filter(file => !isNonEmptyFile(root, file)))
  }
  return missing
}

if (require.main === module) {
  const mode = process.argv[2] === '--prisma' ? 'prisma' : process.argv[2] === '--build' ? 'build' : undefined
  if (!mode) {
    console.error('Usage: node verify-deployment.cjs --prisma | --build')
    process.exitCode = 2
  } else {
    const missing = verifyDeployment(__dirname, mode)
    if (missing.length) {
      console.error('[DentalERP] Incomplete source tree. Missing or empty:\n  - ' + missing.join('\n  - '))
      console.error('Commit and push the complete project, including its source directories and Prisma schema. Do not bypass Prisma generation or create an empty schema.')
      process.exitCode = 1
    } else {
      console.log('[DentalERP] ' + (mode === 'prisma' ? 'Prisma source' : 'Build source') + ' preflight passed.')
    }
  }
}

module.exports = { verifyDeployment }

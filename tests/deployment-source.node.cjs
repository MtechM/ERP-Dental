'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { test } = require('node:test')
const { verifyDeployment } = require('../verify-deployment.cjs')

function fixture(t, files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dental-deploy-test-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  for (const [file, content] of Object.entries(files)) {
    const target = path.join(root, file)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, content)
  }
  return root
}

test('complete upload has required application and migration files', () => {
  assert.deepEqual(verifyDeployment(path.resolve(__dirname, '..'), 'build'), [])
})

test('root-files-only upload reports the original missing schema', t => {
  const root = fixture(t, { 'package.json': '{}', 'prisma.config.ts': 'config' })
  assert.deepEqual(verifyDeployment(root, 'prisma'), ['prisma/schema.prisma'])
  assert.ok(verifyDeployment(root, 'build').includes('app/layout.tsx'))
})

test('empty schema is rejected', t => {
  const root = fixture(t, {
    'package.json': '{}', 'prisma.config.ts': 'config', 'prisma/schema.prisma': '',
  })
  assert.deepEqual(verifyDeployment(root, 'prisma'), ['prisma/schema.prisma'])
})

test('Docker dependency stage can generate Prisma without the application', t => {
  const root = fixture(t, {
    'package.json': '{}', 'prisma.config.ts': 'config', 'prisma/schema.prisma': 'schema',
  })
  assert.deepEqual(verifyDeployment(root, 'prisma'), [])
  assert.ok(verifyDeployment(root, 'build').includes('app/layout.tsx'))
})

test('partial migration directory is reported', t => {
  const root = fixture(t, {
    'prisma/migrations/migration_lock.toml': 'provider = "mysql"',
    'prisma/migrations/20260101_example/README.md': 'partial upload',
  })
  assert.ok(verifyDeployment(root, 'build').includes('prisma/migrations/20260101_example/migration.sql'))
})

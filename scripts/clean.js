#!/usr/bin/env node
/**
 * Clears every cache that can serve stale code.
 *
 *   node scripts/clean.js            Metro / Babel / haste caches, Gradle build output, jest cache
 *   node scripts/clean.js --deep     the above + node_modules and a fresh "npm ci" + Gradle caches of this project (.gradle, .cxx)
 */
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const deep = process.argv.includes('--deep')
const rm = (p) => {
  if (fs.existsSync(p)) {
    fs.rmSync(p, { recursive: true, force: true })
    console.log('removed', path.relative(root, p) || p)
  }
}

// Metro and Babel cache live in the temp dir.
for (const name of fs.readdirSync(os.tmpdir())) {
  if (/^(metro|haste-map|react-native-packager-cache|react-)/.test(name)) rm(path.join(os.tmpdir(), name))
}
rm(path.join(root, 'node_modules', '.cache'))

// Gradle: the supported clean task first, then leftovers it does not touch.
const isWin = process.platform === 'win32'
const gradle = isWin ? path.join(root, 'scripts', 'build-android.cmd') : path.join(root, 'android', 'gradlew')
if (fs.existsSync(path.join(root, 'android'))) {
  spawnSync(isWin ? `"${gradle}"` : gradle, isWin ? ['clean'] : ['clean', '--console=plain'], { cwd: isWin ? root : path.join(root, 'android'), stdio: 'inherit', shell: isWin })
  for (const dir of ['build', 'app/build', 'app/.cxx', '.cxx']) rm(path.join(root, 'android', dir))
  if (deep) rm(path.join(root, 'android', '.gradle'))
}

if (deep) {
  rm(path.join(root, 'node_modules'))
  const r = spawnSync('npm', ['ci'], { cwd: root, stdio: 'inherit', shell: isWin })
  if (r.status !== 0) process.exit(r.status ?? 1)
}
console.log('Clean done.')

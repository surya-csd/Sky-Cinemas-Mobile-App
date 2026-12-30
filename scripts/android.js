#!/usr/bin/env node
/**
 * Android commands. Everything here builds the RELEASE variant (minified, Hermes, no dev server needed).
 *
 *   node scripts/android.js run        build + install the release app on the connected device and start it
 *   node scripts/android.js apk        release APK    -> android/app/build/outputs/apk/release
 *   node scripts/android.js aab        release bundle -> android/app/build/outputs/bundle/release
 *   node scripts/android.js clean      gradlew clean
 *   add --clean to run/apk/aab to run "gradlew clean" first and "--rerun-tasks" is not needed after a clean
 *   add --no-daemon / --stacktrace etc. is passed straight on to Gradle
 */
const { spawnSync } = require('node:child_process')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const [command, ...rest] = process.argv.slice(2)
const clean = rest.includes('--clean')
const extra = rest.filter((a) => a !== '--clean')
const tasks = { run: 'installRelease', apk: 'assembleRelease', aab: 'bundleRelease', clean: 'clean' }

if (!tasks[command]) {
  console.error(`Usage: node scripts/android.js <${Object.keys(tasks).join('|')}> [--clean] [gradle flags]`)
  process.exit(2)
}

function gradle(task) {
  // On Windows the project path is too long for the native (CMake/ninja) build, so build-android.cmd maps it to a short drive letter.
  const isWin = process.platform === 'win32'
  const file = isWin ? path.join(root, 'scripts', 'build-android.cmd') : path.join(root, 'android', 'gradlew')
  const args = isWin ? [task, ...extra] : [task, '--console=plain', ...extra]
  const result = spawnSync(isWin ? `"${file}"` : file, args, { cwd: isWin ? root : path.join(root, 'android'), stdio: 'inherit', shell: isWin })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

if (clean && command !== 'clean') gradle('clean')
gradle(tasks[command])

if (command === 'run') {
  // Start the freshly installed app (ignore failures: no device attached means the install step above already failed).
  spawnSync('adb', ['shell', 'monkey', '-p', 'com.skycinemasmobile', '-c', 'android.intent.category.LAUNCHER', '1'], { stdio: 'ignore', shell: process.platform === 'win32' })
}

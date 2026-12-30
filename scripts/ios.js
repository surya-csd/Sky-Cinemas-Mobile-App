#!/usr/bin/env node
/**
 * iOS commands (macOS + Xcode only). Everything builds the RELEASE configuration.
 *
 *   node scripts/ios.js run      build the release app and run it on the simulator (or --device "<name>")
 *   node scripts/ios.js build    archive -> ios/build/SkyCinemasMobile.xcarchive (sign it in Xcode Organizer to ship)
 *   node scripts/ios.js clean    xcodebuild clean + remove build/Pods caches
 *   add --clean to run/build to clean first, --pods to force "pod install"
 */
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const ios = path.join(root, 'ios')
const [command, ...rest] = process.argv.slice(2)
const scheme = 'SkyCinemasMobile'

if (process.platform !== 'darwin') {
  console.error('iOS builds need macOS with Xcode. Run this command on a Mac (the project is ready: ios/SkyCinemasMobile.xcworkspace).')
  process.exit(1)
}
if (!['run', 'build', 'clean'].includes(command)) {
  console.error('Usage: node scripts/ios.js <run|build|clean> [--clean] [--pods] [--device "name"]')
  process.exit(2)
}

const sh = (cmd, args, cwd = root) => {
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit' })
  if (r.status !== 0) process.exit(r.status ?? 1)
}
const flag = (name) => rest.includes(name)

function clean() {
  if (fs.existsSync(path.join(ios, `${scheme}.xcworkspace`))) {
    spawnSync('xcodebuild', ['-workspace', `${scheme}.xcworkspace`, '-scheme', scheme, '-configuration', 'Release', 'clean'], { cwd: ios, stdio: 'inherit' })
  }
  for (const dir of ['build', 'Pods', 'DerivedData']) fs.rmSync(path.join(ios, dir), { recursive: true, force: true })
  fs.rmSync(path.join(process.env.HOME ?? '', 'Library/Caches/ReactNative'), { recursive: true, force: true })
}

if (command === 'clean') {
  clean()
  process.exit(0)
}
if (flag('--clean')) clean()
if (flag('--pods') || !fs.existsSync(path.join(ios, 'Pods'))) sh('pod', ['install'], ios)

if (command === 'run') {
  const device = rest.indexOf('--device')
  sh('npx', ['react-native', 'run-ios', '--mode', 'Release', ...(device >= 0 ? ['--device', rest[device + 1]] : [])])
} else {
  sh('xcodebuild', ['-workspace', `${scheme}.xcworkspace`, '-scheme', scheme, '-configuration', 'Release', '-sdk', 'iphoneos', '-archivePath', 'build/SkyCinemasMobile.xcarchive', 'archive'], ios)
}

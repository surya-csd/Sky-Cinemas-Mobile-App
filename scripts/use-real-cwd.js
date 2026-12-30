// Preloaded into the Gradle "bundle" step (node --require). The Windows build runs from a short drive letter (R:), but Metro
// resolves node_modules through the real path and rejects R:\index.js. Moving into the real folder makes both agree.
if (process.env.SKY_PROJECT_ROOT && process.argv.includes('bundle')) process.chdir(process.env.SKY_PROJECT_ROOT)

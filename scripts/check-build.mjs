import fs from 'node:fs';
import path from 'node:path';
const required = ['app/webm.js','app/tools.js','app/gaming.js','app/replay.js','app/icons.js','app/links.js','app/assets/ridge.webp','app/index.html','app/styles.css','app/app.js','app/features.js','app/core.js','src-tauri/tauri.conf.json'];
const missing = required.filter(file => !fs.existsSync(path.resolve(file)));
if (missing.length) { console.error('Missing build files:', missing.join(', ')); process.exit(1); }
const { features } = await import('../app/features.js');
if (features.length < 100) { console.error(`Expected at least 100 tools, found ${features.length}.`); process.exit(1); }
console.log(`Mount build checks passed: ${features.length} tools, all required files present.`);

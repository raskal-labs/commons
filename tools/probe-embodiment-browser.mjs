// Development-only environment probe; no network navigation or authenticated state.
const {chromium} = await import(process.env.COMMONS_PLAYWRIGHT_MODULE || '/lab/labo/nfc/node_modules/playwright/index.mjs');
const browser = await chromium.launch({headless:true});
try { console.log('Chromium available: ' + browser.version()); }
finally { await browser.close(); }

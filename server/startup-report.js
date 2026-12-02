import { DatabaseSync } from 'node:sqlite';
import { previewChairConfig } from './preview-chair.js';
import { startupActorConfig, startupReport } from './startup-audit.js';

const config = previewChairConfig(process.env, process.env.COMMONS_PROXY_ONLY === '1');
const actor = startupActorConfig(process.env, config);
if (!actor) throw new Error('Supply the audited startup review configuration.');
const db = new DatabaseSync(process.env.COMMONS_DB, { readOnly: true });
try {
  db.exec('BEGIN');
  const report = startupReport(db, config, actor);
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = report.consistent ? 0 : 1;
} finally {
  db.close();
}

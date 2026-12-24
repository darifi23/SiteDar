'use strict';
/**
 * Restore a SiteDar admin export into a local JSON store.
 * Usage: node scripts/restore.js <export.json> [target-db.json]
 * Default target: data/db.json. Sessions/reset tokens are cleared.
 * The export contains password hashes — keep it secret.
 * For Neon, use the admin panel import instead (same export format).
 */
const fs = require('fs');
const path = require('path');

const [, , exportPath, targetArg] = process.argv;
if (!exportPath) {
  console.error('Usage: node scripts/restore.js <export.json> [target-db.json]');
  process.exit(1);
}
const data = JSON.parse(fs.readFileSync(exportPath, 'utf8'));
if (!Array.isArray(data.users) || !Array.isArray(data.sites)) {
  console.error('Invalid export: expected { users: [...], sites: [...] }');
  process.exit(1);
}
const target = targetArg || path.join(__dirname, '..', 'data', 'db.json');
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, JSON.stringify({
  users: data.users, sites: data.sites, sessions: [], resetTokens: [],
}, null, 2));
console.log(`Restored ${data.users.length} users and ${data.sites.length} sites into ${target}`);

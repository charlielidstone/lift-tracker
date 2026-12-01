#!/usr/bin/env node
// schedule-cli.mjs — thin CLI wrapper around the SHARED scheduler core
// (src/lib/scheduleCore.mjs). The slip cron (slip.py) shells out to this so the
// thermal slip and the React app resolve the day's workout with identical logic.
//
// Input: a JSON object on stdin: { schedule, history, date }
//   schedule  7-slot array (JS getDay index), each a type or "Rest"
//   history   [{ date:'YYYY-MM-DD', type, setCount|exercises }]  (logged sessions)
//   date      'YYYY-MM-DD' to resolve (defaults to today, local)
// Output: the resolveSession result as JSON on stdout:
//   { type, scheduled, due, adjusted, dropped, reason }
//
// Usage:  node scripts/schedule-cli.mjs < payload.json
//         echo '{"schedule":[...],"history":[...],"date":"2026-12-01"}' | node scripts/schedule-cli.mjs

import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { resolveSession } from '../src/lib/scheduleCore.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
// (join import kept intentionally in case future flags need file paths; the core
//  import above is the only hard dependency.)
void join;
void __dirname;

function readStdin() {
  return new Promise((resolve) => {
    let buf = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (c) => (buf += c));
    process.stdin.on('end', () => resolve(buf));
  });
}

function localToday() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

(async () => {
  try {
    const raw = (await readStdin()).trim();
    const input = raw ? JSON.parse(raw) : {};
    const schedule = input.schedule ?? [];
    const history = input.history ?? [];
    const date = input.date || localToday();
    const result = resolveSession(schedule, history, date);
    process.stdout.write(JSON.stringify(result));
  } catch (err) {
    process.stderr.write(`schedule-cli error: ${err.message}\n`);
    process.exit(1);
  }
})();

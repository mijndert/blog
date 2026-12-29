// Starts a new note: npm run note -- my-slug "The text of the note"
// The slug becomes the URL (/notes/my-slug/). The text is optional; without it the file has an empty body.

import { existsSync, readdirSync, writeFileSync } from "fs";
import { join } from "path";

const [name, ...words] = process.argv.slice(2);
const slug = (name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
if (!slug) {
  console.error('Give the note a slug: npm run note -- my-slug "The text of the note"');
  process.exit(1);
}

// Notes drop their date from the URL, so a slug can only be used once
const folder = join(import.meta.dirname, '..', 'src', 'notes');
const taken = readdirSync(folder).find(file => file.replace(/^\d{4}-\d{2}-\d{2}-/, '') === `${slug}.md`);
if (taken) {
  console.error(`There is already a note at /notes/${slug}/: src/notes/${taken}`);
  process.exit(1);
}

// Local date and time, written like the other notes: 2026-11-30 14:11:00
const now = new Date();
const pad = n => String(n).padStart(2, '0');
const day = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const time = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

const file = join(folder, `${day}-${slug}.md`);
writeFileSync(file, `---\ndate: ${day} ${time}\n---\n\n${words.join(' ')}\n`);
console.log(`Created src/notes/${day}-${slug}.md, which will be at /notes/${slug}/`);

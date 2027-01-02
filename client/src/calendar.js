// A file for the calendar on your phone or computer. The app has no account and no address of yours, so it can't call you back.
// Your own calendar can, and nothing leaves this browser for it.
import { count } from './words.js';

const two = (n) => String(n).padStart(2, '0');
const day = (d) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}`;
const clock = (d) => `${two(d.getHours())}${two(d.getMinutes())}00`;
const plain = (text) => text.replace(/[\\;,]/g, '\\$&').replace(/\s*\n\s*/g, '\\n');

// A line may have 75 bytes. The rest goes on in the next one, behind a space. Counted in bytes, because a letter can have four of them.
function fold(line) {
  const size = (c) => new TextEncoder().encode(c).length;
  let out = '';
  let room = 75;
  for (const c of line) {
    if (size(c) > room) {
      out += '\r\n ';
      room = 74;
    }
    out += c;
    room -= size(c);
  }
  return out;
}

/** One entry for each day on which pages come back, at the time when the last of them is ready. */
export function calendar(pages, origin, now = new Date()) {
  const days = new Map();
  for (const p of pages.filter((x) => x.review_at)) {
    const at = new Date(Math.max(new Date(p.review_at), now) + 60000); // a minute later, so that the page is there when you look
    const there = days.get(day(at)) || { at, pages: [] };
    days.set(day(at), { at: at > there.at ? at : there.at, pages: [...there.pages, p] });
  }
  const stamp = `${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
  const entries = [...days].map(([id, d]) => [
    'BEGIN:VEVENT',
    `UID:${id}-${d.pages[0].id}@thoughttrace`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${day(d.at)}T${clock(d.at)}`, // no zone: the time on the clock of whoever reads it
    'DURATION:PT10M',
    `SUMMARY:${plain(d.pages.length === 1 ? `Still know it? ${d.pages[0].title}` : `Still know them? ${count(d.pages.length, 'page')}`)}`,
    `DESCRIPTION:${plain(`${d.pages.map((p) => p.title).join('\n')}\nSay what you still know, then look: ${origin}/review`)}`,
    `URL:${origin}/review`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:ThoughtTrace',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT'
  ]);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ThoughtTrace//EN', ...entries.flat(), 'END:VCALENDAR', ''].map(fold).join('\r\n');
}

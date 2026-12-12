const encoder = new TextEncoder();
const utc = instant => new Date(instant).toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';

function stableEventUid(planId, blockId) {
  let hash = 0x6c62272e07bb014262b821756295c58dn;
  for (const byte of encoder.encode(JSON.stringify([planId, blockId]))) {
    hash = BigInt.asUintN(128, (hash ^ BigInt(byte)) * 0x1000000000000000000013bn);
  }
  return hash.toString(16).padStart(32, '0');
}

function summary(title) {
  const text = title.toWellFormed().replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .replace(/[\\,;]/g, '\\$&').replace(/\r\n?|\n/g, '\\n');
  let line = 'SUMMARY:';
  let length = line.length;
  for (const char of text) {
    const bytes = char.charCodeAt(0) < 128 ? 1 : encoder.encode(char).length;
    if (length + bytes > 75) {
      line += '\r\n ';
      length = 1;
    }
    line += char;
    length += bytes;
  }
  return line;
}

export function studyCalendar({ planId, revision, blocks, now }) {
  if (!blocks.length) throw new RangeError('Choose at least one work block.');
  if (!Number.isInteger(revision) || revision < 0 || revision > 2147483647) throw new RangeError('Invalid plan revision.');
  const stamp = utc(now);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Canvas Planning Calendar//Study blocks//EN'];
  for (const block of blocks) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${stableEventUid(planId, block.id)}`,
      `DTSTAMP:${stamp}`,
      `SEQUENCE:${revision}`,
      `DTSTART:${utc(block.startAt)}`,
      `DTEND:${utc(block.endAt)}`,
      summary(block.title),
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR', '');
  return lines.join('\r\n');
}

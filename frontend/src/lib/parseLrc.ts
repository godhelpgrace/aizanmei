export interface LrcLine {
  time: number; // seconds
  text: string;
}

/**
 * Parse LRC format string into sorted array of timed lines.
 */
export function parseLrc(lrc: string): LrcLine[] {
  const lines: LrcLine[] = [];
  const timeRegex = /\[(\d{2}):(\d{2})\.(\d{2,3})\]/g;

  for (const rawLine of lrc.split("\n")) {
    const text = rawLine.replace(/\[.*?\]/g, "").trim();
    if (!text) continue;
    let match: RegExpExecArray | null;
    while ((match = timeRegex.exec(rawLine)) !== null) {
      const min = parseInt(match[1]);
      const sec = parseInt(match[2]);
      const ms = parseInt(match[3].padEnd(3, "0"));
      lines.push({ time: min * 60 + sec + ms / 1000, text });
    }
    timeRegex.lastIndex = 0;
  }

  return lines.sort((a, b) => a.time - b.time);
}

/**
 * Return the index of the currently active lyric line for a given currentTime.
 */
export function getActiveLrcIndex(lines: LrcLine[], currentTime: number): number {
  let idx = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].time <= currentTime) idx = i;
    else break;
  }
  return idx;
}

// Run after rendering the 90 SYNC frames. Requires ffmpeg with libwebp.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const directory = join(import.meta.dirname, '../../public/sequences/sync');
const sheets = 10;
const columns = 3;
const side = 480;

// Interleave angles so the first sheet covers the entire range of rotation.
for (let sheet = 0; sheet < sheets; sheet++) {
  const playlist = Array.from({ length: columns ** 2 }, (_, cell) => {
    const number = String(cell * sheets + sheet + 1).padStart(4, '0');
    return `file 'file:${number}.webp'\nduration 0.04\n`;
  }).join('');
  const data = execFileSync('ffmpeg', [
    '-v', 'error', '-xerror', '-f', 'concat', '-safe', '0',
    '-protocol_whitelist', 'file,pipe', '-i', 'pipe:0',
    // Remove sub-1% alpha noise from resampling the transparent margins.
    '-vf', `scale=${side}:${side}:flags=lanczos,format=yuva420p,lut=a='if(lt(val,3),0,val)',tile=${columns}x${columns}`,
    '-frames:v', '1', '-c:v', 'libwebp', '-quality', '88', '-f', 'webp', 'pipe:1'
  ], { cwd: directory, input: playlist, windowsHide: true });
  if (!data.length) throw new Error(`Failed to encode SYNC preview ${sheet}`);
  writeFileSync(join(directory, `preview-${sheet}.webp`), data);
}

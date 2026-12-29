// Baut die Seite: node bauen.mjs app <app.json> <Ziel>   |  node bauen.mjs zugang <zugang.json> <Ziel>  |  node bauen.mjs lesen <Ziel>
// Der Zugangscode kommt aus der Umgebungsvariable EK_CODE und steht nirgends im Repo.
import { readFileSync as rd, writeFileSync as wr, existsSync } from 'node:fs';
import { pbkdf2Sync, randomBytes, createCipheriv, createDecipheriv, createHash } from 'node:crypto';
const [art, a, b] = process.argv.slice(2), ziel = art === 'lesen' ? a : b;
if (!process.env.EK_CODE) throw new Error('EK_CODE fehlt');
const saltF = ziel + '/salz.txt'; if (!existsSync(saltF)) wr(saltF, randomBytes(16).toString('base64') + '\n');
const salz = rd(saltF, 'utf8').trim(), sauber = t => t.normalize('NFC').toLowerCase().replace(/[^a-z0-9äöüß]+/g, ' ').trim();
const kek = pbkdf2Sync(sauber(process.env.EK_CODE), Buffer.from(salz, 'base64'), 600000, 32, 'sha256');
export const zu = (k, d) => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', k, iv); return Buffer.concat([iv, c.update(d), c.final(), c.getAuthTag()]); };
const auf = (k, d) => { const c = createDecipheriv('aes-256-gcm', k, d.subarray(0, 12)); c.setAuthTag(d.subarray(-16)); return Buffer.concat([c.update(d.subarray(12, -16)), c.final()]); };
if (art === 'app') {
  const bin = zu(kek, rd(a)), h = createHash('sha256').update(bin).digest('hex'), v = h.slice(0, 12);
  wr(ziel + '/app.bin', bin); wr(ziel + '/v.txt', v);
  wr(ziel + '/index.html', rd(new URL('./index.vorlage.html', import.meta.url), 'utf8').replace('%V%', v).replace('%H%', h).replace('%SALZ%', salz));
  console.log('Version', v);
} else if (art === 'zugang') { wr(ziel + '/zugang.bin', zu(kek, rd(a))); console.log('Zugang verschlüsselt'); }
else if (art === 'lesen') process.stdout.write(auf(kek, rd(ziel + '/app.bin')));

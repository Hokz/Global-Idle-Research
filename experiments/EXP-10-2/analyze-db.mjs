// EXP-10-2: lê os logs por transação do pgbench (-l; coluna 3 = latência em µs) e o resumo; imprime uma linha TSV.
import { readdirSync, readFileSync } from 'node:fs';
const [, , name, script, clients, dir] = process.argv;
const lat = [];
for (const f of readdirSync(dir).filter((x) => x.startsWith('pgbench_log'))) {
  for (const line of readFileSync(`${dir}/${f}`, 'utf8').split('\n')) { const c = line.split(' '); if (c.length > 2) lat.push(Number(c[2]) / 1000); }
}
lat.sort((a, b) => a - b);
const q = (p) => (lat.length ? lat[Math.min(lat.length - 1, Math.floor(p * (lat.length - 1) + 0.5))] : NaN);
const sum = readFileSync(`${dir}/summary.txt`, 'utf8');
const tps = /tps = ([0-9.]+)/.exec(sum)?.[1] ?? 'NaN';
const failed = /number of failed transactions: (\d+)/.exec(sum)?.[1] ?? '0';
const f = (x) => (Number.isFinite(x) ? x.toFixed(2) : 'NaN');
process.stdout.write([name, script, clients, lat.length, tps, f(q(0.5)), f(q(0.95)), f(q(0.99)), f(lat.at(-1)), failed].join('\t') + '\n');

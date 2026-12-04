// EXP-08-1: empacota um ponto de entrada com o motor e o domínio do snapshot do PR #143 (somente leitura), com três shims de laboratório.
import * as esbuild from '/home/user/research-local/lab-tools/node_modules/esbuild/lib/main.js';
const S4 = '/home/user/research-local/rd8/s4/packages';
const HERE = new URL('.', import.meta.url).pathname;
const [, , entry, out] = process.argv;
const stub = { name: 'lab-stubs', setup(b) {
  b.onResolve({ filter: /runtime-witness\/verify\.js$|identity\/index\.js$/ }, () => ({ path: `${HERE}shim/empty.ts` }));
} };
await esbuild.build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning', plugins: [stub],
  alias: { '@global-idle/game-engine': `${S4}/game-engine/src/index.ts`, '@global-idle/shared': `${HERE}shim/shared.ts`, '@global-idle/game-data': `${HERE}shim/game-data.ts` } });

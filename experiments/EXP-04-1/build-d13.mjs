import * as esbuild from '/home/user/research-local/lab-tools/node_modules/esbuild/lib/main.js';
const [, , entry, out, engineSrc] = process.argv;
await esbuild.build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: out, sourcemap: 'inline',
  alias: { '@global-idle/game-engine': engineSrc, '@global-idle/shared': '/home/user/research-local/gi-snapshot/packages/shared/src/constants.ts' }, logLevel: 'warning' });

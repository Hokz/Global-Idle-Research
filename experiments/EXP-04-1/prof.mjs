// EXP-04-1: o prof.mjs do EXP-02-2 com uma política do laboratório ligada (POL = json; vazio = P0).
globalThis.__exp031 = process.env.POL ? JSON.parse(process.env.POL) : undefined;
process.argv = [process.argv[0], 'prof.mjs', ...process.argv.slice(2)];
await import('../EXP-02-2/prof.mjs');

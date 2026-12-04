// EXP-03-1 custo: a janela de 90 ticks do cenário D13 do EXP-02-2 com uma política do laboratório ligada.
// Uso: POL='<json>' node cost.mjs <bundle d13> <perfil> <offsets> <aquec> <reps>   (POL vazio = P0)
globalThis.__exp031 = process.env.POL ? JSON.parse(process.env.POL) : undefined;
process.argv = [process.argv[0], 'run.mjs', ...process.argv.slice(2)];
await import('../EXP-02-2/run.mjs');

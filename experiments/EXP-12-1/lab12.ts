// EXP-12-1: pacote = motor do EXP-10-1 com o detector da PDR-6 (engine12.ts) + o modelo de liquidação do contrato final (settle12.ts).
// Empacotar desta pasta: node ../EXP-08-1/build.mjs lab12.ts lab12.bundle.mjs
export * from './engine12.ts';
export * from './settle12.ts';

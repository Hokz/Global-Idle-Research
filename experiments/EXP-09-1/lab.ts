// EXP-09-1: ponto de entrada do pacote. Reusa o harness, a liquidação por membro e os shims do EXP-08-1 (inalterados).
// Empacotar a partir desta pasta: node ../EXP-08-1/build.mjs lab.ts lab.bundle.mjs
export * from '../EXP-08-1/harness.ts';
export * from '../EXP-08-1/settle.ts';
export * from './shared.ts';

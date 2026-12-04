// EXP-10-3: pacote = motor instrumentado do EXP-10-1 + modelo de capacidade dinâmica. Empacotar desta pasta: node ../EXP-08-1/build.mjs lab103.ts lab103.bundle.mjs
export * from '../EXP-10-1/engine10.ts';
export { settleDyn } from './dyncap.ts';

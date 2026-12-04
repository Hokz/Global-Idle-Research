// Shim do laboratório: módulos de persistência que `policy.ts` importa e que `accepts` (pura) não usa.
export const assertCarriedWrite = () => { throw new Error('lab: sem banco'); };
export const assertCharacterGameAccountActive = () => { throw new Error('lab: sem banco'); };

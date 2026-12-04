// Shim do laboratório: os esquemas zod do game-data (zod ausente aqui) viram verificações de `kind` sem transformação.
// O conteúdo autorado já passa pela validação do próprio GI; o laboratório só o lê.
const byKind = (kind: string) => ({ safeParse: (raw: any) => (raw && raw.kind === kind ? { success: true, data: raw } : { success: false, error: new Error(kind) }) });
export const itemSchema = byKind('item');
export const rarityTableSchema = byKind('rarity-table');
export const containerSlotsSchema = byKind('container-slots');
export const serviceSchema = byKind('service');
export const startingGrantSchema = byKind('starting-grant');

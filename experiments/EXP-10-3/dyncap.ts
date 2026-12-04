// EXP-10-3 (R&D-10, continuação autorizada pelo PO em 2026-12-04 12:14 UTC): ORDEM DOS EVENTOS da capacidade dinâmica.
// Regra do PO (3): "dynamic capacityFor(current Base Level), 100% per living member". O que ela NÃO fixa (o Diretor mandou ao Architect/Validar:
// "dynamic capacity event ordering"): em que ponto o "Base Level atual" é lido. Este MODELO do laboratório (não é código do GI) compara três leituras:
//   'static'     — nível fixo do início da caçada (referência; é o que o EXP-09-1 usava);
//   'checkpoint' — o nível gravado no fim de cada avanço (o GI grava baseLevel na liquidação do checkpoint): dentro do span, o nível do início do span;
//   'kill-xp'    — o nível do XP acumulado na ordem do tick, com o XP do abate aplicado ANTES do loot do mesmo abate;
//   'kill-loot'  — idem, com o loot do abate colocado ANTES do XP do mesmo abate.
// O resto é o modelo do EXP-09-1 (shared.ts): elegibilidade coletiva pelos portões reais de settlePartyRewards, pool sem slots, contribuição 100%,
// a queda tira a contribuição, loot que não cabe é rejeitado e o excedente fica retido. Sem Loot Policy (todas aceitam: a OD-5 virou filtro do jogador,
// semântica com o Architect). XP por sobrevivente = experience do abate (XP base cheio), só em abate recompensado coletivamente.
import { BUNDLE, def, capacityFor, settlePartyRewards, placeDrop, rollIdentity, createSeededRandom, type Span } from '../EXP-08-1/harness.ts';
import { levelForXp, xpForLevel } from '@global-idle/game-engine';

export type CapMode = 'static' | 'checkpoint' | 'kill-xp' | 'kill-loot';
const weightOf = (key: string, qty: number) => { const d = def(key); return d.weight * (d.stackable ? qty : 1); };

export async function settleDyn(spans: Span[], n: number, level: number, mode: CapMode, seed: string) {
  const idr = createSeededRandom(`${seed}:identity`);
  const xp = Array.from({ length: n }, () => xpForLevel(level));
  const stored = Array.from({ length: n }, () => level); // baseLevel gravado (modo checkpoint)
  let load = 0, placed = 0, rejected = 0, levelUps = 0, capChanges = 0, lastCap = -1;
  const lvl = (s: number) => (mode === 'static' ? level : mode === 'checkpoint' ? stored[s]! : levelForXp(xp[s]!));
  for (const span of spans) {
    const settled = settlePartyRewards({ fromTick: span.fromTick, toTick: span.toTick, rewards: span.rewards, roster: Array.from({ length: n }, (_, s) => `c${s}`),
      members: Array.from({ length: n }, (_, s) => ({ staminaRemaining: 1e12 as any, activated: true, premium: false,
        ...(span.downedAt[s] === undefined ? {} : { downedAtTick: span.downedAt[s] }) })) });
    const sets = settled.map((r) => new Set(r.rewarded));
    for (let i = 0; i < span.rewards.length; i++) {
      const reward = span.rewards[i]!; const survivors: number[] = reward.recipients;
      const collective = survivors.length > 0 && survivors.every((s) => sets[s]!.has(i));
      const giveXp = () => { if (!collective) return; for (const s of survivors) { const before = levelForXp(xp[s]!); xp[s] = xp[s]! + BigInt(reward.experience); if (levelForXp(xp[s]!) > before) levelUps++; } };
      const cap = () => survivors.reduce((t, s) => t + capacityFor(lvl(s)), 0);
      if (mode !== 'kill-loot') giveXp();
      const c = cap(); if (c !== lastCap) { if (lastCap >= 0) capChanges++; lastCap = c; }
      for (const drop of reward.loot) {
        const key = drop.itemKey, qty = drop.quantity, w = weightOf(key, qty);
        const out: any = await placeDrop(collective ? [0] : [], () => rollIdentity(BUNDLE, key, idr as any), () => true,
          () => (w > 0 && load + w > c ? { collected: 0, reason: 'over-capacity' as const } : { collected: qty, reason: 'ok' as const }));
        if (out.kind === 'placed') { load += w; placed++; } else if (out.reason === 'over-capacity') rejected++;
      }
      if (mode === 'kill-loot') giveXp();
    }
    for (let s = 0; s < n; s++) stored[s] = levelForXp(xp[s]!); // fim do avanço: o GI grava o baseLevel projetado
  }
  return { placed, rejected, load, levelUps, capChanges, finalLevels: xp.map((x) => levelForXp(x)), xpTotal: xp.reduce((a, b) => a + b, 0n) };
}

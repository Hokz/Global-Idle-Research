// EXP-12-1 (R&D-12) — MODELO do laboratório (não é código do GI) da liquidação no contrato final do PO (2026-12-04 até 14:26 UTC):
// elegibilidade coletiva por abate (PF-6), pool sem slots com Σ capacityFor(nível efetivo) CHEIA dos vivos (OD-6r fechada às 14:26),
// nível efetivo com o XP do abate antes do loot do mesmo abate (princípio do Diretor, EXP-10-3 'kill-xp'), filtro da party DEPOIS
// do sorteio de identidade (D1, F2: política da Game Account), dois gatilhos de capacidade (PDR-3), oportunidades inelegíveis à parte
// sem sorteio (emenda 6), fechamento com Depot limitado e pendente durável (emenda 5, PDR-1), resgates, guarda de início (14:26) e
// Gold no BANK uma vez (14:26). Funções REAIS do PR #143: settlePartyRewards, placeDrop, rollIdentity, accepts.
// Cada opção `neg*` liga um CONTROLE NEGATIVO (uma implementação errada de propósito); o teste correspondente precisa pegá-la.
// O que é modelo: pool, Depot em slots, resgate, BANK, cargas individuais, tudo-ou-nada por queda, a Loot Pouch solo em slots.
import { BUNDLE, def, capacityFor, settlePartyRewards, placeDrop, rollIdentity, accepts, createSeededRandom, type Span } from './engine12.ts';
import { levelForXp, xpForLevel } from '@global-idle/game-engine';

export interface Settle12 {
  seed: string; n: number; level: number; policy: any; staminaMs: number[];
  loads: number[];            // carga individual (equipamento + suprimentos): NÃO entra no pool (OD-6r); só o negativo 'net' a usa
  depotSlots: number;         // espaço livre do Depot da conta no fechamento, em slots (modelo)
  pouchSlots?: number;        // só solo (n = 1): a Loot Pouch em slots; cheia conta como gatilho (PDR-3)
  claims: number[];           // slots que o jogador libera no Depot antes de cada resgate
  negNet?: boolean;           // capacidade líquida (capacityFor − carga própria)
  negCheckpointLevel?: boolean; // nível gravado no fim do span
  negFilterSkipsDraw?: boolean; // filtro avaliado ANTES do sorteio (com raridade COMMON) e sem sortear quando recusa
  negDrawIneligible?: boolean;  // registra a oportunidade inelegível sorteando a identidade
  negLostPending?: boolean;     // o que não cabe no Depot é descartado
  negDupClaim?: boolean;        // o resgate é aplicado duas vezes (sem chave de idempotência)
  negDupGold?: boolean;         // o depósito do Gold no BANK é aplicado duas vezes
  negNoStartGuard?: boolean;    // o início não olha o pendente
  negFilterTriggers?: boolean;  // uma queda RECUSADA pelo filtro que não caberia também dispara NOFIT
}
const weightOf = (key: string, qty: number) => { const d = def(key); return d.weight * (d.stackable ? qty : 1); };
const stackable = (key: string) => !!def(key).stackable;
function counted(rng: any) { const c: any = { n: 0 }; c.rng = { next: () => { c.n++; return rng.next(); }, nextInt: (m: number) => { c.n++; return rng.nextInt(m); }, snapshot: () => rng.snapshot() }; return c; }

export async function settle12(spans: Span[], o: Settle12) {
  const n = o.n;
  const idc = counted(createSeededRandom(`${o.seed}:identity`));
  const xp = Array.from({ length: n }, () => xpForLevel(o.level));
  const stored = Array.from({ length: n }, () => o.level);
  const stamina = o.staminaMs.map((ms) => ({ remainingMs: ms, activated: true }));
  const lvl = (s: number) => (o.negCheckpointLevel ? stored[s]! : levelForXp(xp[s]!));
  const room = (s: number) => capacityFor(lvl(s)) - (o.negNet ? o.loads[s]! : 0);
  let load = 0; const admitted: { id: number; key: string; rarity: string; qty: number; w: number }[] = [];
  let gen = 0, genQty = 0, filt = 0, filtQty = 0, wasted = 0, wastedQty = 0, inelOpp = 0, inelDrops = 0, inelQty = 0;
  let goldStored = 0n, goldUnowned = 0n; const xpGiven = Array.from({ length: n }, () => 0n);
  const triggers: { tick: number; type: 'ZERO' | 'NOFIT' | 'POUCH' }[] = [];
  let availPos = true; const pouchKeys = new Set<string>(); let dropId = 0;
  for (const span of spans) {
    const settled = settlePartyRewards({ fromTick: span.fromTick, toTick: span.toTick, rewards: span.rewards, roster: Array.from({ length: n }, (_, s) => `c${s}`),
      members: Array.from({ length: n }, (_, s) => ({ staminaRemaining: stamina[s]!.remainingMs as any, activated: stamina[s]!.activated, premium: false,
        ...(span.downedAt[s] === undefined ? {} : { downedAtTick: span.downedAt[s] }) })) });
    settled.forEach((r, s) => { stamina[s] = { remainingMs: Number(r.staminaRemaining), activated: stamina[s]!.activated || r.activatedAtTick !== null }; });
    const sets = settled.map((r) => new Set(r.rewarded));
    for (let i = 0; i < span.rewards.length; i++) {
      const reward = span.rewards[i]!; const survivors: number[] = reward.recipients;
      const collective = survivors.length > 0 && survivors.every((s) => sets[s]!.has(i));
      if (!collective) {
        // Emenda 6: registrada à parte, sem sorteio (o negativo sorteia para "registrar").
        inelOpp++; goldUnowned += BigInt(reward.gold);
        for (const d of reward.loot) { inelDrops++; inelQty += d.quantity; if (o.negDrawIneligible) rollIdentity(BUNDLE, d.itemKey, idc.rng as any); }
        continue;
      }
      // Emenda 1: XP e Gold entram mesmo com o armazenamento cheio. XP do abate ANTES do loot do mesmo abate.
      goldStored += BigInt(reward.gold);
      for (const s of survivors) { xp[s] = xp[s]! + BigInt(reward.experience); xpGiven[s] = xpGiven[s]! + BigInt(reward.experience); }
      const cap = survivors.reduce((t, s) => t + room(s), 0);
      const check0 = () => { const pos = cap - load > 0; if (availPos && !pos) triggers.push({ tick: reward.tick, type: 'ZERO' }); availPos = pos; };
      check0(); // a queda ou a subida de nível mudou a capacidade
      for (const drop of reward.loot) {
        const key = drop.itemKey, qty = drop.quantity, w = weightOf(key, qty); gen++; genQty += qty;
        if (o.negFilterSkipsDraw && !accepts(o.policy, BUNDLE, key, 'COMMON')) { filt++; filtQty += qty; continue; }
        const out: any = await placeDrop([0], () => rollIdentity(BUNDLE, key, idc.rng as any), (_s, id: any) => accepts(o.policy, BUNDLE, key, id.rarity),
          (_s, id: any) => {
            const pk = `${key}|${id.rarity}|${JSON.stringify(id.affixes)}`;
            if (n === 1 && o.pouchSlots !== undefined && !(stackable(key) && pouchKeys.has(pk)) && pouchKeys.size >= o.pouchSlots) return { collected: 0, reason: 'no-space' as const };
            if (w > 0 && load + w > cap) return { collected: 0, reason: 'over-capacity' as const };
            return { collected: qty, reason: 'ok' as const };
          });
        if (out.kind === 'placed') {
          load += w; const rar = out.identity.rarity; admitted.push({ id: dropId++, key, rarity: rar, qty, w });
          if (n === 1 && o.pouchSlots !== undefined) { const before = pouchKeys.size; pouchKeys.add(`${key}|${rar}|${JSON.stringify(out.identity.affixes)}`); if (before < o.pouchSlots && pouchKeys.size >= o.pouchSlots) triggers.push({ tick: reward.tick, type: 'POUCH' }); }
          check0();
        } else if (out.reason === 'policy') {
          filt++; filtQty += qty;
          if (o.negFilterTriggers && w > 0 && load + w > cap) triggers.push({ tick: reward.tick, type: 'NOFIT' });
        } else { wasted++; wastedQty += qty; triggers.push({ tick: reward.tick, type: out.reason === 'no-space' ? 'POUCH' : 'NOFIT' }); }
      }
    }
    for (let s = 0; s < n; s++) stored[s] = levelForXp(xp[s]!);
  }
  // Conservação do loot gerado elegível (emenda 4), por contagem de quedas e por quantidade.
  const consCount = gen === admitted.length + filt + wasted;
  const consQty = genQty === admitted.reduce((t, a) => t + a.qty, 0) + filtQty + wastedQty;
  // Fechamento (emenda 5, PDR-1): Depot em slots; empilhável com a mesma chave junta; o que não cabe fica pendente (ou some, no negativo).
  const depot = new Map<string, number[]>(); let depotUsed = 0; const pending: typeof admitted = []; const lost: number[] = [];
  const fits = (a: (typeof admitted)[0], free: number) => (stackable(a.key) && depot.has(`${a.key}|${a.rarity}`)) || depotUsed < free;
  const put = (a: (typeof admitted)[0]) => { const k = stackable(a.key) ? `${a.key}|${a.rarity}` : `${a.key}|${a.rarity}|#${a.id}`; if (!depot.has(k)) { depot.set(k, []); depotUsed++; } depot.get(k)!.push(a.id); };
  let free = o.depotSlots;
  for (const a of admitted) { if (fits(a, free)) put(a); else if (o.negLostPending) lost.push(a.id); else pending.push(a); }
  const inDepot = () => [...depot.values()].flat();
  const closeIds = inDepot();
  const consClose = admitted.length === closeIds.length + pending.length && new Set([...closeIds, ...pending.map((p) => p.id)]).size === admitted.length;
  // Gold no BANK (14:26), uma vez pelo ID de operação coletiva.
  const bankOps = new Set<string>(); let bank = 0n;
  const deposit = (op: string, g: bigint) => { if (!o.negDupGold && bankOps.has(op)) return; bankOps.add(op); bank += g; };
  deposit(`${o.seed}:gold`, goldStored); deposit(`${o.seed}:gold`, goldStored); // a segunda chamada simula a repetição do fechamento
  const goldOnce = bank === goldStored;
  // Guarda de início (14:26) e resgates. canStart: sem pendente (ou sem guarda, no negativo).
  const canStart = () => o.negNoStartGuard || pending.length === 0;
  const startLog: { at: string; pending: number; allowed: boolean; runCreated: boolean; claimCreated: boolean }[] = [];
  const tryStart = (at: string) => { const allowed = canStart(); startLog.push({ at, pending: pending.length, allowed, runCreated: allowed, claimCreated: false }); };
  tryStart('close');
  const claimOps = new Set<string>(); let claimCons = true; const claimRows: { before: number; claimed: number; after: number }[] = [];
  o.claims.forEach((freed, c) => {
    free = depotUsed + freed; // o jogador libera `freed` slots (modelo: o Depot ganha espaço)
    const op = `${o.seed}:claim:${c}`;
    const apply = () => {
      const before = pending.length; let claimed = 0; const keep: typeof pending = []; const got: number[] = [];
      for (const a of pending) { if (fits(a, free)) { put(a); claimed++; got.push(a.id); } else keep.push(a); }
      pending.splice(0, pending.length, ...keep);
      return { before, claimed, after: pending.length, got };
    };
    const r = apply(); claimOps.add(op); claimRows.push({ before: r.before, claimed: r.claimed, after: r.after }); if (r.before !== r.claimed + r.after) claimCons = false;
    // A repetição do mesmo resgate (op igual): com idempotência não faz nada; sem ela (negativo), coloca de novo os mesmos IDs.
    if (o.negDupClaim) for (const id of r.got) { depot.set(`dup|${id}`, [id]); depotUsed++; }
    tryStart(`claim${c}`);
  });
  const ids = inDepot(); const uniqueIds = new Set(ids).size === ids.length;
  const consAll = uniqueIds && ids.length + pending.length === admitted.length;
  return {
    gen, genQty, admitted: admitted.length, admittedQty: admitted.reduce((t, a) => t + a.qty, 0), filt, filtQty, wasted, wastedQty,
    inelOpp, inelDrops, inelQty, draws: idc.n, idNext: JSON.stringify(idc.rng.snapshot()), load, triggers,
    xp: xpGiven.map(String), finalLevels: xp.map((x) => levelForXp(x)), goldStored: String(goldStored), goldUnowned: String(goldUnowned), bank: String(bank),
    depotAtClose: closeIds.length, pendingAtClose: admitted.length - closeIds.length - lost.length, lost: lost.length, pendingEnd: pending.length, claimRows, startLog,
    checks: { consCount, consQty, consClose, goldOnce, claimCons, uniqueIds, consAll,
      guard: startLog.every((s) => (s.pending > 0 ? !s.allowed && !s.runCreated && !s.claimCreated : s.allowed)) },
  };
}

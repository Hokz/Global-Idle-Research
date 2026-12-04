// EXP-08-1 — modelo de liquidação de loot do laboratório sobre o registro do motor (Span[]).
// Usa as funções reais do PR #143: settlePartyRewards, lootCandidates, placeDrop (D1), goldShares, rollIdentity, accepts, placeQuantity.
// MODELO do laboratório (não é código do GI): a Loot Pouch e a Capacity em memória, que espelham `placeInPouch` (items/move.ts :459-540):
// plano de colocação primeiro (`no-space`), depois Capacity (`over-capacity`), tudo-ou-nada; o nível fica fixo na corrida
// (o GI usa o nível até o abate, levelForXp) e a carga inicial é um parâmetro (o GI lê a carga real; o laboratório ignora o consumo de poções).
// Variantes de LABORATÓRIO, nunca de produção: D2 (um sorteio de identidade por candidato examinado), D3 (sorteia sempre),
// e as ordens roundRobin e leastLoaded (rotulam PRODUCT_DECISION; o contrato LOCKED é a ordem de slot).
import { BUNDLE, def, capacityFor, settlePartyRewards, settleRewardsByKill, lootCandidates, placeDrop, rollIdentity, accepts, placeQuantity,
  createSeededRandom, goldShares, type Span } from './harness.ts';

export interface Member { characterId: string; level: number; baseLoad: number; policy: any; staminaMs: number; activated?: boolean }
export interface Options { draw?: 'D1' | 'D2' | 'D3'; order?: 'firstFit' | 'roundRobin' | 'leastLoaded'; pouchSpaces?: number; seed: string; path?: 'party' | 'soloReplica' }
export interface DropRecord { tick: number; item: string; qty: number; rarity: string | null; affixes: string; kind: string; slot: number | null; reason: string | null;
  candidates: number[]; pooledRoom: boolean; outsiderRoom: boolean; value: number; evictable: boolean }

// Valores SINTÉTICOS (só o queijo tem preço autorado: o serviço compra a 2 gold). Multiplicador de raridade SINTÉTICO.
export const VALUE: Record<string, number> = { 'item.cheese': 2, 'item.spear': 5, 'item.dagger': 10, 'item.leather-helmet': 12, 'item.coat': 15 };
const RARITY_MULT: Record<string, number> = { COMMON: 1, SEMI_RARE: 2, RARE: 5, MYSTIC: 10, LEGENDARY: 25, STELLAR: 100 };
export const valueOf = (key: string, qty: number, rarity: string) => (VALUE[key] ?? 1) * qty * (RARITY_MULT[rarity] ?? 1);

// Conta as chamadas ao fluxo de identidade (next e nextInt), sem alterar o fluxo.
function counted(rng: any) { const c: any = { n: 0 }; c.rng = { next: () => { c.n++; return rng.next(); }, nextInt: (m: number) => { c.n++; return rng.nextInt(m); } }; return c; }

export async function settleRun(spans: Span[], members: Member[], opt: Options) {
  const n = members.length, SPACES = opt.pouchSpaces ?? 20, draw = opt.draw ?? 'D1', order = opt.order ?? 'firstFit';
  const idc = counted(createSeededRandom(`${opt.seed}:identity`));
  const pouch: any[][] = members.map(() => []); let nextId = 0;
  const stamina = members.map((m) => ({ remainingMs: m.staminaMs, activated: m.activated ?? true }));
  const gold = members.map(() => 0n); let goldPosted = 0n, goldUnrewarded = 0n, goldDropped = 0n;
  const drops: DropRecord[] = []; let attempts = 0, lastReceiver = -1;
  const load = (s: number) => members[s]!.baseLoad + pouch[s]!.reduce((t, r) => t + def(r.definitionKey).weight * (def(r.definitionKey).stackable ? r.quantity : 1), 0);
  const residual = (s: number) => capacityFor(members[s]!.level) - load(s);
  const free = (s: number) => SPACES - pouch[s]!.length;
  const plan = (s: number, key: string, qty: number, id: any) => { const d = def(key);
    return placeQuantity({ definitionKey: key, rarity: id.rarity, affixes: id.affixes, stackable: d.stackable, maxStack: d.maxStack, quantity: qty }, pouch[s]!, free(s)); };
  const place = (s: number, key: string, qty: number, id: any) => {
    attempts++;
    const p = plan(s, key, qty, id);
    if (!p) return { collected: 0, reason: 'no-space' as const };
    const d = def(key); const adding = d.weight * (d.stackable ? qty : 1);
    if (adding > 0 && adding > residual(s)) return { collected: 0, reason: 'over-capacity' as const };
    for (const m of p.merges) pouch[s]!.find((r) => r.id === m.id)!.quantity += m.add;
    for (const size of p.newStacks) pouch[s]!.push({ id: `i${String(nextId++).padStart(7, '0')}`, definitionKey: key, rarity: id.rarity, affixes: id.affixes, quantity: size });
    return { collected: qty, reason: 'ok' as const };
  };
  const ordered = (cands: readonly number[]) => {
    if (order === 'firstFit') return cands;
    if (order === 'roundRobin') { const after = cands.filter((s) => s > lastReceiver), before = cands.filter((s) => s <= lastReceiver); return [...after, ...before]; }
    return [...cands].sort((a, b) => residual(b) - residual(a) || free(b) - free(a) || a - b);
  };
  const roll = (key: string) => rollIdentity(BUNDLE, key, idc.rng as any);
  for (const span of spans) {
    let rewardedFor: (i: number, s: number) => boolean;
    if (opt.path === 'soloReplica') {
      // Réplica do caminho solo (run.ts :1533-1595): o portão do próprio ator; Stamina zero derruba a recompensa inteira.
      const st = settleRewardsByKill({ fromTick: span.fromTick, toTick: span.toTick, rewards: span.rewards, staminaRemaining: stamina[0]!.remainingMs as any, activated: stamina[0]!.activated, premium: false });
      const ticks = new Set(st.rewardedTicks);
      rewardedFor = (i) => ticks.has(span.rewards[i]!.tick);
      stamina[0] = { remainingMs: Number(st.staminaRemaining), activated: stamina[0]!.activated || st.activatedAtTick !== null };
      gold[0] += st.gold; goldPosted += st.gold;
      goldDropped += span.rewards.reduce((t: bigint, r: any) => t + BigInt(r.gold), 0n) - st.gold;
    } else {
      const settled = settlePartyRewards({ fromTick: span.fromTick, toTick: span.toTick, rewards: span.rewards, roster: members.map((m) => m.characterId),
        members: members.map((m, s) => ({ staminaRemaining: stamina[s]!.remainingMs as any, activated: stamina[s]!.activated, premium: false,
          ...(span.downedAt[s] === undefined ? {} : { downedAtTick: span.downedAt[s] }) })) });
      settled.forEach((r, s) => { gold[s] += r.gold; goldPosted += r.gold; stamina[s] = { remainingMs: Number(r.staminaRemaining), activated: stamina[s]!.activated || r.activatedAtTick !== null }; });
      // Ouro testemunhado e não recompensado (Stamina zero): a parte fica sem dono e não é redistribuída (regra D / I14).
      span.rewards.forEach((reward: any, i: number) => { if (!reward.recipients.length) return;
        for (const sh of goldShares(BigInt(reward.gold), reward.recipients)) if (!settled[sh.slotIndex]!.rewarded.includes(i)) goldUnrewarded += sh.share; });
      const sets = settled.map((r) => new Set(r.rewarded));
      rewardedFor = (i, s) => sets[s]!.has(i);
    }
    for (let i = 0; i < span.rewards.length; i++) {
      const reward = span.rewards[i]!;
      const cands = opt.path === 'soloReplica' ? (rewardedFor(i, 0) ? [0] : []) : [...lootCandidates(reward, (s) => rewardedFor(i, s))];
      for (const drop of reward.loot) {
        const key = drop.itemKey, qty = drop.quantity;
        let out: any;
        if (opt.path === 'soloReplica') {
          // Mesma ordem do solo: sem recompensa, nada; com recompensa: identidade, política, colocação.
          if (!cands.length) out = { kind: 'ineligible' };
          else { const id = roll(key);
            if (!accepts(members[0]!.policy, BUNDLE, key, id.rarity)) out = { kind: 'skipped', identity: id, reason: 'policy' };
            else { const p = place(0, key, qty, id); out = p.reason === 'ok' ? { kind: 'placed', slotIndex: 0, identity: id, collected: p.collected } : { kind: 'skipped', identity: id, reason: p.reason }; } }
        } else if (draw === 'D1' || draw === 'D3') {
          if (draw === 'D3' && !cands.length) { roll(key); out = { kind: 'ineligible' }; } // D3: sorteia e descarta
          else out = await placeDrop(ordered(cands), () => roll(key), (s, id: any) => accepts(members[s]!.policy, BUNDLE, key, id.rarity), (s, id: any) => place(s, key, qty, id));
        } else {
          // D2 (rejeitada no design): uma identidade nova por candidato examinado.
          if (!cands.length) out = { kind: 'ineligible' };
          else { const refusals: string[] = []; let id: any = null; out = null;
            for (const s of ordered(cands)) { id = roll(key);
              if (!accepts(members[s]!.policy, BUNDLE, key, id.rarity)) { refusals.push('policy'); continue; }
              const p = place(s, key, qty, id); if (p.reason === 'ok') { out = { kind: 'placed', slotIndex: s, identity: id, collected: qty }; break; } refusals.push(p.reason); }
            if (!out) out = { kind: 'skipped', identity: id, reason: refusals.find((r) => r !== 'policy') ?? 'policy' }; }
        }
        if (out.kind === 'placed') lastReceiver = out.slotIndex;
        const id = out.identity ?? null; const d = def(key); const adding = d.weight * (d.stackable ? qty : 1);
        const newStacksNeeded = d.stackable ? Math.ceil(qty / d.maxStack) : qty;
        const pooledRoom = out.kind === 'skipped' && out.reason !== 'policy'
          && cands.reduce((t, s) => t + free(s), 0) >= newStacksNeeded && cands.reduce((t, s) => t + Math.max(0, residual(s)), 0) >= adding;
        const outsiders = [...Array(n).keys()].filter((s) => !cands.includes(s));
        const outsiderRoom = out.kind !== 'placed' && outsiders.some((s) => plan(s, key, qty, id ?? { rarity: 'COMMON', affixes: [] }) && adding <= residual(s));
        const value = valueOf(key, qty, id?.rarity ?? 'COMMON');
        const evictable = out.kind === 'skipped' && out.reason !== 'policy' && cands.some((s) => pouch[s]!.some((r) => valueOf(r.definitionKey, r.quantity, r.rarity) < value
          && def(r.definitionKey).weight * (def(r.definitionKey).stackable ? r.quantity : 1) + residual(s) >= adding));
        drops.push({ tick: reward.tick, item: key, qty, rarity: id?.rarity ?? null, affixes: id ? JSON.stringify(id.affixes) : '', kind: out.kind, slot: out.slotIndex ?? null,
          reason: out.reason ?? null, candidates: cands, pooledRoom, outsiderRoom, value, evictable });
      }
    }
  }
  return { drops, gold, goldPosted, goldUnrewarded, goldDropped, pouch, identityDraws: idc.n, attempts, stamina };
}

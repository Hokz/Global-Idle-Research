// EXP-09-1 — MODELO do laboratório (não é código do GI) do contrato revisado pelo PO (2026-12-04 01:10 e 01:14 UTC):
// elegibilidade COLETIVA dos sobreviventes (um sobrevivente inelegível → ninguém recebe), XP base cheio por sobrevivente,
// Gold e loot em armazenamento COMPARTILHADO dedicado, sem distribuição individual durante a caçada, slots ilimitados limitados pela
// capacidade compartilhada, a morte remove a contribuição de capacidade do morto, loot novo que não cabe é desperdiçado.
// Usa as funções reais do PR #143: settlePartyRewards (portão de cada membro: Stamina e queda), placeDrop (D1), rollIdentity, accepts.
// O que o PO deixou ABERTO entra como PARÂMETRO, nunca como regra:
//   contrib: 'net'  = contribuição de cada membro = Capacity − carga própria (equipamento e suprimentos);
//            'full' = Capacity inteira (a relação com os suprimentos, que ficam na capacidade individual, não está decidida);
//   shrink:  true  = regra 5 (a queda remove a contribuição); false = referência sem a regra 5, só para medir o efeito dela;
//            "morte" no texto do PO é lida como a queda (downed) da Fase 4 — leitura a confirmar.
//   excedente já coletado quando o pool encolhe: NÃO decidido; o modelo o mantém e só bloqueia novas colocações, e mede o tamanho dele;
//   Loot Policy de um pool compartilhado: não decidida (OD-5); o modelo usa a do slot 0; todos iguais, salvo 'pol0' (só para a invariância de D1);
//   tudo ou nada por queda: parâmetro; capacidade pelos sobreviventes da testemunha do abate;
//   o MOTOR do experimento roda com Stamina ampla (harness do EXP-08-1): XP e tentativas de skill durante a corrida seguem o portão por ator
//   do motor, não a regra coletiva — o modelo só aplica a regra coletiva na liquidação (Gold, XP contabilizado e loot).
//   Stamina: cada membro consome pelo próprio portão (como hoje); se um abate bloqueado coletivamente ativa ou sustenta o consumo
//            não está decidido — no modelo todos começam ativados, então o consumo é só por tempo;
//   penalidade de morte sobre o armazenamento compartilhado: não decidida; o modelo não tira nada e mede o pool em cada queda.
import { BUNDLE, def, capacityFor, settlePartyRewards, placeDrop, rollIdentity, accepts, createSeededRandom, type Span } from '../EXP-08-1/harness.ts';
import { valueOf, type Member } from '../EXP-08-1/settle.ts';

export interface SharedOptions { seed: string; contrib: 'net' | 'full'; shrink: boolean }

function counted(rng: any) { const c: any = { n: 0 }; c.rng = { next: () => { c.n++; return rng.next(); }, nextInt: (m: number) => { c.n++; return rng.nextInt(m); } }; return c; }
const weightOf = (key: string, qty: number) => { const d = def(key); return d.weight * (d.stackable ? qty : 1); };

export async function settleShared(spans: Span[], members: Member[], opt: SharedOptions) {
  const n = members.length;
  const idc = counted(createSeededRandom(`${opt.seed}:identity`));
  const stamina = members.map((m) => ({ remainingMs: m.staminaMs, activated: m.activated ?? true }));
  const room = members.map((m) => capacityFor(m.level) - (opt.contrib === 'net' ? m.baseLoad : 0));
  const pool: Map<string, number> = new Map(); // chave "item|raridade|afixos" → quantidade (sem limite de slots)
  let load = 0, goldStored = 0n, goldUnowned = 0n, xp = 0n, xpBlocked = 0n;
  const burnedDuringBlock = members.map(() => 0); let blockActive = false; let rewardedAfterBlock = 0; let blockedKills = 0, rewardedKills = 0, firstBlockedTick: number | null = null, maxOverflow = 0, refusedWhileOver = 0;
  const drops: any[] = []; const poolAtDown: { slot: number; tick: number; load: number; value: number }[] = [];
  const seenDown = new Set<number>();
  const capAt = (alive: (s: number) => boolean) => members.reduce((t, _m, s) => t + (!opt.shrink || alive(s) ? room[s]! : 0), 0);
  const poolValue = () => [...pool.entries()].reduce((t, [k, q]) => { const [key, rar] = k.split('|'); return t + valueOf(key!, q, rar!); }, 0);
  for (const span of spans) {
    const settled = settlePartyRewards({ fromTick: span.fromTick, toTick: span.toTick, rewards: span.rewards, roster: members.map((m) => m.characterId),
      members: members.map((m, s) => ({ staminaRemaining: stamina[s]!.remainingMs as any, activated: stamina[s]!.activated, premium: false,
        ...(span.downedAt[s] === undefined ? {} : { downedAtTick: span.downedAt[s] }) })) });
    settled.forEach((r, s) => { stamina[s] = { remainingMs: Number(r.staminaRemaining), activated: stamina[s]!.activated || r.activatedAtTick !== null }; });
    const sets = settled.map((r) => new Set(r.rewarded));
    const activeBefore = blockActive; let blockedInSpan = 0;
    for (let i = 0; i < span.rewards.length; i++) {
      const reward = span.rewards[i]!;
      const downedNow = (s: number) => span.downedAt[s] !== undefined && span.downedAt[s]! <= reward.tick;
      for (let s = 0; s < n; s++) if (downedNow(s) && !seenDown.has(s)) { seenDown.add(s); poolAtDown.push({ slot: s, tick: span.downedAt[s]!, load, value: poolValue() }); }
      // Sobreviventes = os recipients do abate (a testemunha do motor só lista atores vivos). Coletivo: todos precisam estar elegíveis.
      const survivors: number[] = reward.recipients;
      const collective = survivors.length > 0 && survivors.every((s) => sets[s]!.has(i));
      const G = BigInt(reward.gold);
      if (!collective) { blockedKills++; blockedInSpan++; blockActive = true; goldUnowned += G; xpBlocked += BigInt(reward.experience) * BigInt(survivors.length); firstBlockedTick ??= reward.tick; }
      else { rewardedKills++; blockActive = false; if (firstBlockedTick !== null) rewardedAfterBlock++; goldStored += G; xp += BigInt(reward.experience) * BigInt(survivors.length); }
      // Capacidade pelos sobreviventes da testemunha (regra A: um membro caído NESTE tick ainda é destinatário deste abate).
      const cap = capAt((s) => survivors.includes(s));
      if (load > cap) maxOverflow = Math.max(maxOverflow, load - cap);
      const policy = members[0]!.policy; // política do pool: parâmetro (OD-5); a variante pol0 muda a do slot 0
      for (const drop of reward.loot) {
        const key = drop.itemKey, qty = drop.quantity, w = weightOf(key, qty);
        // D1 sobre o pool: um sorteio de identidade por queda, só se há "candidato" (o abate foi recompensado coletivamente).
        const out: any = await placeDrop(collective ? [0] : [], () => rollIdentity(BUNDLE, key, idc.rng as any),
          (_s, id: any) => accepts(policy, BUNDLE, key, id.rarity),
          (_s, _id: any) => {
            // Tudo ou nada por queda (uma pilha que cabe em parte é perdida inteira): PARÂMETRO; a regra 6 não diz.
            if (w > 0 && load + w > cap) { if (load > cap) refusedWhileOver++; return { collected: 0, reason: 'over-capacity' as const }; }
            return { collected: qty, reason: 'ok' as const };
          });
        if (out.kind === 'placed') { load += w; const k = `${key}|${out.identity.rarity}|${JSON.stringify(out.identity.affixes)}`; pool.set(k, (pool.get(k) ?? 0) + qty); }
        drops.push({ tick: reward.tick, item: key, qty, kind: out.kind, reason: out.reason ?? null, rarity: out.identity?.rarity ?? null,
          affixes: out.identity ? JSON.stringify(out.identity.affixes) : '', value: valueOf(key, qty, out.identity?.rarity ?? 'COMMON') });
      }
    }
    // Stamina gasta DURANTE o bloqueio: consumo do span × fração de abates bloqueados do span (span sem abate: o estado anterior).
    const frac = span.rewards.length ? blockedInSpan / span.rewards.length : (activeBefore ? 1 : 0);
    if (frac > 0) settled.forEach((r, s) => { burnedDuringBlock[s] += Number(r.staminaConsumed) * frac; });
  }
  return { drops, goldStored, goldUnowned, xp, xpBlocked, blockedKills, rewardedKills, firstBlockedTick, load, pool: [...pool.entries()].sort(), poolValue: poolValue(),
    maxOverflow, refusedWhileOver, poolAtDown, identityDraws: idc.n, burnedDuringBlock, rewardedAfterBlock, capAll: room.reduce((a, b) => a + b, 0) };
}

import { CHARM_CATALOG, CHARM_BY_ID, findCharm, isBroadCharm, type CharmId, type CharmInstance, type CharmPool, type CharmRarity } from './charms';
import { createRng, deriveSeed } from './rng';
import { COMBINADA_TUNING } from './tuning';
import { eligibleFusionRecipes, type FusionRecipe } from './fusion';
import { rackExpansionDiscount } from './charmEngine';

export type ServiceId = 'EXTRA_PULL' | 'REEL_SERVICE' | 'DEBT_DELAY' | 'TICKET_SPOTLIGHT' | 'RACK_EXPANSION';

export interface CharmOffer {
  readonly charmId: CharmId;
  readonly rarity: CharmRarity;
  readonly kind: 'BUY' | 'UPGRADE';
  readonly ticketPrice: number;
}

export interface ServiceOffer {
  readonly id: ServiceId;
  readonly name: string;
  readonly description: string;
  readonly currency: 'CASH' | 'TICKETS';
  readonly price: number;
}

export interface ShopState {
  readonly offers: readonly CharmOffer[];
  readonly service: ServiceOffer;
  readonly rerollCost: number;
  readonly rerolled: boolean;
  readonly rackExpansionPrice: number | null;
  readonly containsRare: boolean;
  readonly containsBroad: boolean;
  readonly fusion: FusionRecipe | null;
}

export function shopRerollCost(rerolls: number): number {
  if (rerolls <= 0) return 3;
  if (rerolls === 1) return 5;
  if (rerolls === 2) return 8;
  return 12;
}

export interface ShopInput {
  readonly seed: string;
  readonly matchday: number;
  readonly reroll: number;
  readonly noRareShops: number;
  readonly noBroadShops?: number;
  readonly owned: readonly CharmInstance[];
  readonly rackCapacity: number;
}

const PRICE: Readonly<Record<CharmRarity, number>> = Object.freeze({ Common: 2, Uncommon: 3, Rare: 5, Cursed: 2 });
const UPGRADE_PRICE: Readonly<Record<CharmRarity, number>> = Object.freeze({ Common: 2, Uncommon: 4, Rare: 6, Cursed: 3 });

function rollRarity(value: number): CharmRarity {
  if (value < 0.62) return 'Common';
  if (value < 0.89) return 'Uncommon';
  if (value < 0.98) return 'Rare';
  return 'Cursed';
}

function pickCharm(rarity: CharmRarity, discovery: CharmPool, used: ReadonlySet<CharmId>, owned: readonly CharmInstance[], random: () => number, forbidCursed = false, broadOnly = false): CharmId {
  const eligible = (charm: (typeof CHARM_CATALOG)[number]): boolean => !used.has(charm.id) && findCharm(owned, charm.id)?.level !== 2 && (!forbidCursed || charm.rarity !== 'Cursed') && (!broadOnly || isBroadCharm(charm));
  let pool = CHARM_CATALOG.filter((charm) => charm.pool === discovery && charm.rarity === rarity && eligible(charm));
  if (pool.length === 0) pool = CHARM_CATALOG.filter((charm) => charm.pool === discovery && eligible(charm));
  if (pool.length === 0) pool = CHARM_CATALOG.filter(eligible);
  if (pool.length === 0) throw new Error('No eligible Charm offers remain.');
  return pool[Math.floor(random() * pool.length)]!.id;
}

function serviceFor(input: ShopInput, random: () => number): ServiceOffer {
  const rackPrice = input.rackCapacity < COMBINADA_TUNING.maxRackCapacity ? COMBINADA_TUNING.rackExpansionPrices[input.rackCapacity - 3]! : null;
  const rackEligible = rackPrice !== null && input.matchday >= Math.max(3, input.rackCapacity - 1) && random() < 0.22;
  if (rackEligible) return { id: 'RACK_EXPANSION', name: 'Rack Expansion', description: 'Add one permanent Charm socket.', currency: 'TICKETS', price: Math.max(1, rackPrice - rackExpansionDiscount(input.owned)) };
  const services: readonly ServiceOffer[] = [
    { id: 'EXTRA_PULL', name: 'Extra Pull', description: 'Add one Play next Matchday.', currency: 'CASH', price: 4 },
    { id: 'REEL_SERVICE', name: 'Reel Service', description: 'Reroll one future reel before lock.', currency: 'CASH', price: 3 },
    { id: 'DEBT_DELAY', name: 'Debt Delay', description: 'Move half the next target to the following Matchday.', currency: 'CASH', price: 3 },
    { id: 'TICKET_SPOTLIGHT', name: 'Ticket Spotlight', description: 'Next Perfect Parlay earns two extra Tickets.', currency: 'CASH', price: 2 },
  ];
  return services[Math.floor(random() * services.length)]!;
}

export function rackExpansionPrice(capacity: number): number | null {
  if (capacity < 3 || capacity >= 8) return null;
  return COMBINADA_TUNING.rackExpansionPrices[capacity - 3]!;
}

export function generateShop(input: ShopInput): ShopState {
  const rng = createRng(deriveSeed(input.seed, `shop:${input.matchday}:reroll:${input.reroll}`));
  const used = new Set<CharmId>();
  const offers: CharmOffer[] = [];
  const guaranteeRare = input.noRareShops >= 2;
  const guaranteeBroad = (input.noBroadShops ?? 0) >= 2;
  for (let index = 0; index < 5; index += 1) {
    let rarity: CharmRarity;
    if (index === 0 && guaranteeRare) rarity = 'Rare';
    else if (input.matchday === 1 && index < 2) rarity = 'Common';
    else rarity = rollRarity(rng.next());
    if (guaranteeRare && rarity === 'Cursed') rarity = 'Uncommon';
    if (rarity === 'Cursed' && offers.some((offer) => offer.rarity === 'Cursed')) rarity = 'Uncommon';
    const starterWeight = input.matchday <= 2 && index < 3 ? 0.82 : 0.58;
    const discovery: CharmPool = rarity === 'Rare' ? 'ADVANCED' : rng.next() < starterWeight ? 'STARTER' : 'ADVANCED';
    const charmId = pickCharm(rarity, discovery, used, input.owned, () => rng.next(), guaranteeRare, guaranteeBroad && index === 0);
    used.add(charmId);
    const definition = CHARM_BY_ID.get(charmId)!;
    const upgrade = findCharm(input.owned, charmId)?.level === 1;
    offers.push({ charmId, rarity: definition.rarity, kind: upgrade ? 'UPGRADE' : 'BUY', ticketPrice: upgrade ? UPGRADE_PRICE[definition.rarity] : PRICE[definition.rarity] });
  }
  const service = serviceFor(input, () => rng.next());
  return {
    offers,
    service,
    rerollCost: shopRerollCost(input.reroll),
    rerolled: input.reroll > 0,
    rackExpansionPrice: rackExpansionPrice(input.rackCapacity),
    containsRare: offers.some((offer) => offer.rarity === 'Rare' || offer.rarity === 'Cursed'),
    containsBroad: offers.some((offer) => isBroadCharm(CHARM_BY_ID.get(offer.charmId)!)),
    fusion: input.matchday >= 3 ? eligibleFusionRecipes(input.owned)[0] ?? null : null,
  };
}

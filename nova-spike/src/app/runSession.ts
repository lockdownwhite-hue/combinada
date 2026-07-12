import {
  agenciaOffers,
  cabalaBuildLabel,
  cabalaById,
  cabalaSynergy,
  type CabalaDefinition,
  type CabalaId,
  type CabalaSynergy,
} from '../core/cabalas';
import { appendRunLedger, createRunLedger, payFinalQuota, runLedgerReconciles, type RunLedger } from '../core/run';
import { RUN_TUNING } from '../core/tuning';
import type { FechaNumber, Outcome } from '../core/types';
import { createBuilderSession, type BuilderSession, type BuilderViewModel } from './builderSession';
import type { FechaRunResult, TeleSession, TeleViewModel } from './teleSession';

export type RunPhase = 'BUILDER' | 'TELE' | 'AGENCIA' | 'FINAL';

export interface RunHudViewModel {
  readonly fechaLabel: string;
  readonly saldo: number;
  readonly quota: number;
  readonly gapLabel: 'FALTA' | 'SOBRA';
  readonly gap: number;
  readonly activeCabala: CabalaDefinition | null;
  readonly activeCabalas: readonly CabalaDefinition[];
  readonly synergy: CabalaSynergy | null;
  readonly buildLabel: string;
  readonly seed: string;
}

export interface AgenciaViewModel {
  readonly offers: readonly CabalaDefinition[];
  readonly visit: 1 | 2;
  readonly equipped: readonly CabalaDefinition[];
  readonly synergy: CabalaSynergy | null;
  readonly nextFecha: FechaNumber;
}

export interface FinalRunViewModel {
  readonly won: boolean;
  readonly title: 'NIVEL SUPERADO' | 'LA CASA COBRA';
  readonly saldoBeforeQuota: number;
  readonly quota: number;
  readonly remainingSaldo: number;
  readonly shortfall: number;
  readonly activeCabala: CabalaDefinition;
  readonly activeCabalas: readonly CabalaDefinition[];
  readonly synergy: CabalaSynergy | null;
  readonly buildLabel: string;
  readonly fechas: readonly FechaRunResult[];
  readonly bestPayout: number;
}

export interface RunViewModel {
  readonly phase: RunPhase;
  readonly fecha: FechaNumber;
  readonly hud: RunHudViewModel;
  readonly builder: BuilderViewModel | null;
  readonly tele: TeleViewModel | null;
  readonly agencia: AgenciaViewModel | null;
  readonly final: FinalRunViewModel | null;
}

export class RunSession {
  private phase: RunPhase = 'BUILDER';
  private fecha: FechaNumber = 1;
  private activeCabalas: CabalaDefinition[] = [];
  private builder!: BuilderSession;
  private tele: TeleSession | null = null;
  private ledger!: RunLedger;
  private currentOffers: readonly CabalaDefinition[] = [];
  private readonly results: FechaRunResult[] = [];
  private finalView: FinalRunViewModel | null = null;
  private agenciaVisits = 0;

  constructor(private readonly seed = 'spike-cartelera-01') {
    this.initialize();
  }

  toggleSelection(fixtureId: string, outcome: Outcome): void {
    if (this.phase === 'BUILDER') this.builder.toggleSelection(fixtureId, outcome);
  }

  adjustStake(delta: number): void {
    if (this.phase === 'BUILDER') this.builder.adjustStake(delta);
  }

  confirmBoleto(): void {
    if (this.phase === 'BUILDER') this.builder.confirm();
  }

  startTele(): boolean {
    if (this.phase !== 'BUILDER') return false;
    const tele = this.builder.startTele();
    if (tele === null) return false;
    this.tele = tele;
    this.phase = 'TELE';
    return true;
  }

  advanceTele(): boolean {
    return this.phase === 'TELE' && this.tele !== null ? this.tele.advance() : false;
  }

  acceptCashOut(): void { this.tele?.acceptCashOut(); }
  rejectCashOut(): void { this.tele?.rejectCashOut(); }
  skipToFinal(): void { this.tele?.skipToFinal(); }

  continueAfterSettlement(): void {
    if (this.phase !== 'TELE' || this.tele?.view().phase !== 'SETTLED') return;
    const result = this.tele.result();
    this.recordFecha(result);
    this.results.push(result);
    this.tele = null;

    if (this.fecha < RUN_TUNING.fechaCount) {
      this.phase = 'AGENCIA';
      this.agenciaVisits += 1;
      this.currentOffers = agenciaOffers(
        this.seed,
        this.fecha as 1 | 2,
        this.activeCabalas.map((cabala) => cabala.id),
      );
      return;
    }
    this.finishRun();
  }

  chooseCabala(id: CabalaId): void {
    if (this.phase !== 'AGENCIA' || this.activeCabalas.length >= RUN_TUNING.cabalaSlotCount) return;
    if (!this.currentOffers.some((offer) => offer.id === id)) throw new Error('La cábala no está en la Agencia.');
    if (this.activeCabalas.some((cabala) => cabala.id === id)) throw new Error('La cábala ya está equipada.');
    this.activeCabalas = [...this.activeCabalas, cabalaById(id)];
    this.fecha = (this.fecha + 1) as FechaNumber;
    this.builder = createBuilderSession(`${this.seed}::fecha-${this.fecha}`, this.ledger.saldo, {
      fecha: this.fecha,
      activeCabalas: this.activeCabalas,
    });
    this.currentOffers = [];
    this.phase = 'BUILDER';
  }

  replay(): void { this.initialize(); }
  getAgenciaVisits(): number { return this.agenciaVisits; }
  getLedger(): RunLedger { return this.ledger; }

  view(): RunViewModel {
    const builder = this.phase === 'BUILDER' ? this.builder.view() : null;
    const tele = this.phase === 'TELE' ? this.tele!.view() : null;
    const saldo = this.finalView?.remainingSaldo ?? tele?.saldo ?? builder?.saldo ?? this.ledger.saldo;
    const finalGapLabel = this.finalView?.won ? 'SOBRA' : 'FALTA';
    const gap = this.finalView !== null
      ? this.finalView.won ? this.finalView.remainingSaldo : this.finalView.shortfall
      : saldo >= RUN_TUNING.finalQuota ? saldo - RUN_TUNING.finalQuota : RUN_TUNING.finalQuota - saldo;
    const synergy = cabalaSynergy(this.activeCabalas);
    return {
      phase: this.phase,
      fecha: this.fecha,
      hud: {
        fechaLabel: `FECHA ${this.fecha}/${RUN_TUNING.fechaCount}`,
        saldo,
        quota: RUN_TUNING.finalQuota,
        gapLabel: this.finalView !== null ? finalGapLabel : saldo >= RUN_TUNING.finalQuota ? 'SOBRA' : 'FALTA',
        gap,
        activeCabala: this.activeCabalas[0] ?? null,
        activeCabalas: Object.freeze([...this.activeCabalas]),
        synergy,
        buildLabel: cabalaBuildLabel(this.activeCabalas),
        seed: this.seed,
      },
      builder,
      tele,
      agencia: this.phase === 'AGENCIA' ? {
        offers: this.currentOffers,
        visit: this.agenciaVisits as 1 | 2,
        equipped: Object.freeze([...this.activeCabalas]),
        synergy,
        nextFecha: (this.fecha + 1) as FechaNumber,
      } : null,
      final: this.finalView,
    };
  }

  private initialize(): void {
    this.phase = 'BUILDER';
    this.fecha = 1;
    this.activeCabalas = [];
    this.ledger = createRunLedger();
    this.builder = createBuilderSession(this.seed, this.ledger.saldo, { fecha: 1, activeCabalas: [] });
    this.tele = null;
    this.currentOffers = [];
    this.results.splice(0);
    this.finalView = null;
    this.agenciaVisits = 0;
  }

  private recordFecha(result: FechaRunResult): void {
    this.ledger = appendRunLedger(this.ledger, 'STAKE_DEBIT', -result.stake, result.fecha);
    this.ledger = appendRunLedger(this.ledger, 'BASE_CREDIT', result.baseCredit, result.fecha);
    if (result.cabalaCredit !== 0) this.ledger = appendRunLedger(this.ledger, 'CABALA_CREDIT', result.cabalaCredit, result.fecha);
    if (this.ledger.saldo !== result.saldoAfter || !runLedgerReconciles(this.ledger)) {
      throw new Error('El ledger de la corrida no reconcilia la Fecha.');
    }
  }

  private finishRun(): void {
    if (this.activeCabalas.length !== RUN_TUNING.cabalaSlotCount) throw new Error('La corrida requiere dos cábalas equipadas.');
    const saldoBeforeQuota = this.ledger.saldo;
    const quotaResult = payFinalQuota(this.ledger);
    this.ledger = quotaResult.ledger;
    const synergy = cabalaSynergy(this.activeCabalas);
    this.finalView = Object.freeze({
      won: quotaResult.won,
      title: quotaResult.won ? 'NIVEL SUPERADO' : 'LA CASA COBRA',
      saldoBeforeQuota,
      quota: RUN_TUNING.finalQuota,
      remainingSaldo: quotaResult.won ? this.ledger.saldo : saldoBeforeQuota,
      shortfall: quotaResult.shortfall,
      activeCabala: this.activeCabalas[0]!,
      activeCabalas: Object.freeze([...this.activeCabalas]),
      synergy,
      buildLabel: cabalaBuildLabel(this.activeCabalas),
      fechas: Object.freeze([...this.results]),
      bestPayout: Math.max(...this.results.map((result) => result.creditedAmount)),
    });
    this.phase = 'FINAL';
  }
}

export function createRunSession(seed?: string): RunSession {
  return new RunSession(seed);
}

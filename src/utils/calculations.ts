import { type AplicacaoRecord, type InsumoType, SETORES_PADRAO } from '../types';

export interface CalculatedMetrics {
  kgHa: number;
  reguaIdeal: number;
  desvioPct: number | null;
  status: 'ok' | 'alerta' | 'critico' | 'neutro';
  ajusteTexto: string;
}

/**
 * Matches spreadsheet formulas:
 * E (KG/HÁ)       = IFERROR(PESO / HÁ, 0)
 * G (RÉGUA IDEAL) = IFERROR(RÉGUA * PROGRAMADO / KG_HA, 0)
 */
export function calcularMetricas(
  ha: number,
  peso: number,
  regua: number,
  programado: number
): CalculatedMetrics {
  const kgHa = ha > 0 && peso > 0 ? peso / ha : 0;
  const reguaIdeal = kgHa > 0 && regua > 0 && programado > 0 ? (regua * programado) / kgHa : 0;

  let desvioPct: number | null = null;
  let status: CalculatedMetrics['status'] = 'neutro';
  let ajusteTexto = 'Preencha HÁ, Peso, Régua e Programado';

  if (kgHa > 0 && programado > 0) {
    desvioPct = ((kgHa - programado) / programado) * 100;
    const absDesvio = Math.abs(desvioPct);

    if (absDesvio <= 5) {
      status = 'ok';
      ajusteTexto = 'Taxa dentro da meta (±5%)';
    } else if (absDesvio <= 15) {
      status = 'alerta';
    } else {
      status = 'critico';
    }

    if (regua > 0 && reguaIdeal > 0 && absDesvio > 5) {
      const diff = reguaIdeal - regua;
      if (diff > 0) {
        ajusteTexto = `Abrir régua de ${fmtNum(regua, 1)} para ${fmtNum(reguaIdeal, 1)} (+${fmtNum(diff, 1)})`;
      } else {
        ajusteTexto = `Fechar régua de ${fmtNum(regua, 1)} para ${fmtNum(reguaIdeal, 1)} (${fmtNum(diff, 1)})`;
      }
    }
  }

  return { kgHa, reguaIdeal, desvioPct, status, ajusteTexto };
}

export interface InsumoSummary {
  insumo: InsumoType;
  totalHa: number;
  pesoTotal: number;
  taxaMedia: number;
  programadoMedio: number;
  reguaMedia: number;
  registros: number;
}

export function isFinalizado(r: AplicacaoRecord): boolean {
  return r.status !== 'em_campo';
}

export function calcularResumoInsumo(
  records: AplicacaoRecord[],
  insumo: InsumoType
): InsumoSummary {
  const filtered = records.filter((r) => r.insumo === insumo && isFinalizado(r));
  const totalHa = filtered.reduce((acc, r) => acc + (r.ha || 0), 0);
  const pesoTotal = filtered.reduce((acc, r) => acc + (r.peso || 0), 0);
  const taxaMedia = totalHa > 0 ? pesoTotal / totalHa : 0;

  const progPositivos = filtered.filter((r) => r.programado > 0);
  const programadoMedio =
    progPositivos.length > 0
      ? progPositivos.reduce((acc, r) => acc + r.programado, 0) / progPositivos.length
      : 0;

  const reguaPositivas = filtered.filter((r) => r.regua > 0);
  const reguaMedia =
    reguaPositivas.length > 0
      ? reguaPositivas.reduce((acc, r) => acc + r.regua, 0) / reguaPositivas.length
      : 0;

  return {
    insumo,
    totalHa,
    pesoTotal,
    taxaMedia,
    programadoMedio,
    reguaMedia,
    registros: filtered.length,
  };
}

export interface SetorSummary {
  setor: string;
  superSimplesHa: number;
  compostoHa: number;
  calcarioHa: number;
  totalHa: number;
}

export function calcularResumoPorSetor(records: AplicacaoRecord[]): SetorSummary[] {
  const finalizados = records.filter(isFinalizado);
  const extraSetores = Array.from(
    new Set(finalizados.map((r) => r.setor).filter((s) => s && !SETORES_PADRAO.includes(s)))
  );
  const todosSetores = [...SETORES_PADRAO, ...extraSetores];

  return todosSetores.map((setor) => {
    const doSetor = finalizados.filter((r) => r.setor === setor);
    const superSimplesHa = doSetor
      .filter((r) => r.insumo === 'super_simples')
      .reduce((acc, r) => acc + (r.ha || 0), 0);
    const compostoHa = doSetor
      .filter((r) => r.insumo === 'composto')
      .reduce((acc, r) => acc + (r.ha || 0), 0);
    const calcarioHa = doSetor
      .filter((r) => r.insumo === 'calcario')
      .reduce((acc, r) => acc + (r.ha || 0), 0);

    return {
      setor,
      superSimplesHa,
      compostoHa,
      calcarioHa,
      totalHa: superSimplesHa + compostoHa + calcarioHa,
    };
  });
}

export function fmtNum(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function fmtInt(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Math.round(value).toLocaleString('pt-BR');
}

export function fmtDateBR(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDecimalInput(raw: string): number {
  if (!raw) return 0;
  const normalized = raw.replace(/\s/g, '').replace(',', '.');
  const num = parseFloat(normalized);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

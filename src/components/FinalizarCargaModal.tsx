import React, { useEffect, useState } from 'react';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Sliders,
  RefreshCw,
  Check,
  Tractor,
} from 'lucide-react';
import { type AplicacaoRecord, INSUMO_CONFIGS } from '../types';
import {
  calcularMetricas,
  fmtInt,
  fmtNum,
  parseDecimalInput,
} from '../utils/calculations';

interface FinalizarCargaModalProps {
  record: AplicacaoRecord | null;
  onClose: () => void;
  onFinalize: (
    id: string,
    ha: number,
    observacao: string,
    startNextWithRegua?: number
  ) => void;
}

export const FinalizarCargaModal: React.FC<FinalizarCargaModalProps> = ({
  record,
  onClose,
  onFinalize,
}) => {
  const [haStr, setHaStr] = useState('');
  const [observacao, setObservacao] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!record) return;
    setHaStr('');
    setObservacao(record.observacao || '');
    setError('');
  }, [record]);

  if (!record) return null;

  const cfg = INSUMO_CONFIGS[record.insumo];
  const ha = parseDecimalInput(haStr);
  const haPrevisto = record.programado > 0 ? record.peso / record.programado : 0;
  const metricas = calcularMetricas(ha, record.peso, record.regua, record.programado);
  const diffRegua =
    metricas.reguaIdeal > 0 && record.regua > 0 ? metricas.reguaIdeal - record.regua : 0;

  const handleConfirm = (startNext: boolean) => {
    if (ha <= 0) {
      setError('Informe quantos hectares (HÁ) o Hércules fez até esvaziar.');
      return;
    }
    const nextRegua =
      startNext && metricas.reguaIdeal > 0
        ? Number(metricas.reguaIdeal.toFixed(2))
        : startNext
        ? record.regua
        : undefined;
    onFinalize(record.id, ha, observacao.trim(), nextRegua);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-xl max-h-[94vh] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-amber-600 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-white/15">
              <Tractor className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-amber-100 font-bold">
                Etapa 2 · Hércules Esvaziou
              </p>
              <h2 className="text-lg font-extrabold leading-tight">
                Informar Hectares e Corrigir Régua
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-5 flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Load Summary from Stage 1 */}
          <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4">
            <div className="flex items-center justify-between mb-3">
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${cfg.badgeBg} ${cfg.badgeText}`}
              >
                {cfg.label}
              </span>
              <span className="text-xs font-bold text-stone-700">{record.setor}</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-white rounded-xl p-2.5 border border-stone-200/70">
                <p className="text-[10px] font-bold uppercase text-stone-400">Peso Balança</p>
                <p className="text-base font-extrabold font-mono-num text-stone-900">
                  {fmtInt(record.peso)} <span className="text-[10px] text-stone-400">kg</span>
                </p>
              </div>
              <div className="bg-white rounded-xl p-2.5 border border-stone-200/70">
                <p className="text-[10px] font-bold uppercase text-stone-400">Régua Usada</p>
                <p className="text-base font-extrabold font-mono-num text-stone-900">
                  {record.regua > 0 ? fmtNum(record.regua, 1) : '—'}
                </p>
              </div>
              <div className="bg-white rounded-xl p-2.5 border border-stone-200/70">
                <p className="text-[10px] font-bold uppercase text-stone-400">Meta (KG/HÁ)</p>
                <p className="text-base font-extrabold font-mono-num text-stone-900">
                  {record.programado > 0 ? fmtInt(record.programado) : '—'}
                </p>
              </div>
            </div>

            {haPrevisto > 0 && (
              <p className="text-xs text-stone-500 text-center mt-2.5">
                Área esperada para bater a meta:{' '}
                <strong className="font-mono-num text-stone-800">{fmtNum(haPrevisto, 2)} HÁ</strong>
              </p>
            )}
          </div>

          {/* Big Hectares Input */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-stone-700 mb-2">
              Quantos Hectares (HÁ) o Hércules fez? *
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="decimal"
                autoFocus
                value={haStr}
                onChange={(e) => {
                  setHaStr(e.target.value);
                  setError('');
                }}
                placeholder="Ex: 2,40"
                className="w-full pl-4 pr-14 py-4 rounded-2xl border-2 border-[#1B4332] text-3xl font-extrabold font-mono-num text-stone-900 focus:outline-none focus:ring-4 focus:ring-emerald-200"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-base font-extrabold text-stone-400">
                HÁ
              </span>
            </div>
          </div>

          {/* GIANT Régua Correction Box */}
          <div
            className={`rounded-2xl p-5 border-2 transition-all ${
              ha <= 0
                ? 'bg-stone-50 border-stone-200'
                : metricas.status === 'ok'
                ? 'bg-emerald-50 border-emerald-400'
                : metricas.status === 'alerta'
                ? 'bg-amber-50 border-amber-400'
                : 'bg-red-50 border-red-400'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-extrabold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-[#1B4332]" />
                Correção da Régua — Próxima Carga
              </span>
              {metricas.desvioPct !== null && (
                <span
                  className={`inline-flex items-center gap-0.5 px-2.5 py-1 rounded-full text-xs font-extrabold font-mono-num ${
                    metricas.status === 'ok'
                      ? 'bg-emerald-200 text-emerald-900'
                      : metricas.status === 'alerta'
                      ? 'bg-amber-200 text-amber-900'
                      : 'bg-red-200 text-red-900'
                  }`}
                >
                  {metricas.desvioPct >= 0 ? (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  )}
                  {metricas.desvioPct >= 0 ? '+' : ''}
                  {fmtNum(metricas.desvioPct, 1)}%
                </span>
              )}
            </div>

            {ha <= 0 ? (
              <p className="text-sm text-stone-500 text-center py-3">
                Digite os hectares feitos acima para calcular qual régua usar na próxima carga.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div className="bg-white rounded-xl p-3 border border-stone-200">
                    <p className="text-[11px] font-bold uppercase text-stone-500">
                      Saiu na Lavoura
                    </p>
                    <p className="text-2xl font-extrabold font-mono-num text-stone-900">
                      {fmtNum(metricas.kgHa, 0)}{' '}
                      <span className="text-xs font-semibold text-stone-400">kg/há</span>
                    </p>
                  </div>

                  <div className="bg-[#1B4332] text-white rounded-xl p-3 shadow-sm">
                    <p className="text-[11px] font-bold uppercase text-emerald-200">
                      Usar Régua
                    </p>
                    <p className="text-3xl font-extrabold font-mono-num leading-tight">
                      {metricas.reguaIdeal > 0 ? fmtNum(metricas.reguaIdeal, 2) : '—'}
                    </p>
                  </div>
                </div>

                {/* Explicit Operator Instruction */}
                <div
                  className={`rounded-xl p-3 flex items-center gap-2.5 text-sm font-extrabold ${
                    metricas.status === 'ok'
                      ? 'bg-emerald-200/70 text-emerald-950'
                      : metricas.status === 'alerta'
                      ? 'bg-amber-200/70 text-amber-950'
                      : 'bg-red-200/70 text-red-950'
                  }`}
                >
                  {metricas.status === 'ok' ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                  )}
                  <span>
                    {metricas.status === 'ok'
                      ? `MANTER régua em ${fmtNum(record.regua, 1)} — dentro da meta (±5%)!`
                      : diffRegua > 0
                      ? `ABRIR régua do Hércules: de ${fmtNum(record.regua, 1)} para ${fmtNum(metricas.reguaIdeal, 2)} (+${fmtNum(diffRegua, 2)})`
                      : diffRegua < 0
                      ? `FECHAR régua do Hércules: de ${fmtNum(record.regua, 1)} para ${fmtNum(metricas.reguaIdeal, 2)} (${fmtNum(diffRegua, 2)})`
                      : metricas.ajusteTexto}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Optional Observação */}
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Observação (opcional)
            </label>
            <input
              type="text"
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              placeholder="Ex: Terreno inclinado, velocidade 7 km/h..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
            />
          </div>

          {/* Action Buttons */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => handleConfirm(true)}
              className="w-full py-3.5 px-4 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] text-white font-extrabold text-sm sm:text-base shadow-md flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>
                Finalizar e Encher Próxima Carga
                {metricas.reguaIdeal > 0 ? ` (Régua ${fmtNum(metricas.reguaIdeal, 2)})` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleConfirm(false)}
              className="w-full py-3 px-4 rounded-xl border-2 border-stone-300 hover:bg-stone-50 text-stone-800 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Apenas Finalizar Esta Carga</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

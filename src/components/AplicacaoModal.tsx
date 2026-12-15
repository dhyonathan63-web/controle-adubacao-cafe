import React, { useEffect, useState } from 'react';
import {
  X,
  Calculator,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Save,
  Calendar,
  FileText,
} from 'lucide-react';
import {
  type AplicacaoRecord,
  INSUMO_CONFIGS,
  INSUMO_ORDER,
  type InsumoType,
  SETORES_PADRAO,
} from '../types';
import {
  calcularMetricas,
  fmtNum,
  parseDecimalInput,
  todayISO,
} from '../utils/calculations';

interface AplicacaoModalProps {
  isOpen: boolean;
  initialInsumo: InsumoType;
  editingRecord: AplicacaoRecord | null;
  onClose: () => void;
  onSave: (data: Omit<AplicacaoRecord, 'id' | 'createdAt' | 'synced'>, editId?: string) => void;
}

export const AplicacaoModal: React.FC<AplicacaoModalProps> = ({
  isOpen,
  initialInsumo,
  editingRecord,
  onClose,
  onSave,
}) => {
  const [insumo, setInsumo] = useState<InsumoType>(initialInsumo);
  const [setor, setSetor] = useState<string>(SETORES_PADRAO[0]);
  const [customSetor, setCustomSetor] = useState<string>('');
  const [useCustomSetor, setUseCustomSetor] = useState<boolean>(false);
  const [haStr, setHaStr] = useState<string>('');
  const [pesoStr, setPesoStr] = useState<string>('');
  const [reguaStr, setReguaStr] = useState<string>('');
  const [programadoStr, setProgramadoStr] = useState<string>('');
  const [data, setData] = useState<string>(todayISO());
  const [observacao, setObservacao] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingRecord) {
      setInsumo(editingRecord.insumo);
      if (SETORES_PADRAO.includes(editingRecord.setor)) {
        setSetor(editingRecord.setor);
        setUseCustomSetor(false);
        setCustomSetor('');
      } else {
        setUseCustomSetor(true);
        setCustomSetor(editingRecord.setor);
      }
      setHaStr(editingRecord.ha ? String(editingRecord.ha).replace('.', ',') : '');
      setPesoStr(editingRecord.peso ? String(editingRecord.peso).replace('.', ',') : '');
      setReguaStr(editingRecord.regua ? String(editingRecord.regua).replace('.', ',') : '');
      setProgramadoStr(
        editingRecord.programado ? String(editingRecord.programado).replace('.', ',') : ''
      );
      setData(editingRecord.data || todayISO());
      setObservacao(editingRecord.observacao || '');
    } else {
      setInsumo(initialInsumo);
      setSetor(SETORES_PADRAO[0]);
      setUseCustomSetor(false);
      setCustomSetor('');
      setHaStr('');
      setPesoStr('');
      setReguaStr('');
      setProgramadoStr('');
      setData(todayISO());
      setObservacao('');
    }
  }, [isOpen, editingRecord, initialInsumo]);

  if (!isOpen) return null;

  const ha = parseDecimalInput(haStr);
  const peso = parseDecimalInput(pesoStr);
  const regua = parseDecimalInput(reguaStr);
  const programado = parseDecimalInput(programadoStr);
  const metricas = calcularMetricas(ha, peso, regua, programado);
  const cfg = INSUMO_CONFIGS[insumo];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const setorFinal = useCustomSetor ? customSetor.trim() : setor;
    if (!setorFinal) {
      setError('Informe o setor da aplicação.');
      return;
    }
    if (ha <= 0) {
      setError('Informe os hectares (HÁ) aplicados (maior que zero).');
      return;
    }
    if (peso <= 0) {
      setError('Informe o peso aplicado (KG) (maior que zero).');
      return;
    }

    onSave(
      {
        insumo,
        setor: setorFinal,
        ha,
        peso,
        regua,
        programado,
        data: data || todayISO(),
        observacao: observacao.trim(),
      },
      editingRecord?.id
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-xl max-h-[94vh] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 bg-[#1B4332] text-white">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-emerald-200 font-semibold">
              {editingRecord ? 'Editar Lançamento' : 'Novo Lançamento de Campo'}
            </p>
            <h2 className="text-lg font-bold leading-tight">
              Registro de Aplicação
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable form body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-5 flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Insumo Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              1. Insumo Aplicado
            </label>
            <div className="grid grid-cols-3 gap-2">
              {INSUMO_ORDER.map((id) => {
                const item = INSUMO_CONFIGS[id];
                const active = insumo === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setInsumo(id)}
                    className={`py-3 px-2 rounded-xl border-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      active
                        ? 'border-[#1B4332] bg-[#1B4332] text-white shadow-sm'
                        : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    {item.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Setor Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                2. Setor (Café 2027)
              </label>
              <button
                type="button"
                onClick={() => setUseCustomSetor((v) => !v)}
                className="text-xs font-semibold text-[#2D6A4F] hover:underline cursor-pointer"
              >
                {useCustomSetor ? 'Usar setores padrão' : '+ Outro setor'}
              </button>
            </div>

            {!useCustomSetor ? (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {SETORES_PADRAO.map((s, idx) => {
                  const active = setor === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSetor(s)}
                      className={`py-2.5 px-2 rounded-xl border-2 text-sm font-bold transition-all cursor-pointer ${
                        active
                          ? 'border-[#2D6A4F] bg-emerald-50 text-[#1B4332]'
                          : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                      }`}
                    >
                      {idx + 1}° Setor
                    </button>
                  );
                })}
              </div>
            ) : (
              <input
                type="text"
                value={customSetor}
                onChange={(e) => setCustomSetor(e.target.value)}
                placeholder="Ex: 7° Setor Café 2027"
                className="w-full px-3.5 py-3 rounded-xl border border-stone-300 text-base font-medium focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            )}
          </div>

          {/* 3. Numeric Measurements */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              3. Dados da Aplicação
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Área Aplicada (HÁ) *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={haStr}
                    onChange={(e) => setHaStr(e.target.value)}
                    placeholder="0,00"
                    className="w-full pl-3.5 pr-10 py-3 rounded-xl border border-stone-300 text-lg font-bold font-mono-num focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                    required
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400">
                    HÁ
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Peso Aplicado (KG) *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={pesoStr}
                    onChange={(e) => setPesoStr(e.target.value)}
                    placeholder="0"
                    className="w-full pl-3.5 pr-10 py-3 rounded-xl border border-stone-300 text-lg font-bold font-mono-num focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                    required
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400">
                    KG
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Abertura da Régua
                </label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={reguaStr}
                    onChange={(e) => setReguaStr(e.target.value)}
                    placeholder="Ex: 4,5"
                    className="w-full pl-3.5 pr-10 py-3 rounded-xl border border-stone-300 text-lg font-bold font-mono-num focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400">
                    POS
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Programado (KG/HÁ)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={programadoStr}
                    onChange={(e) => setProgramadoStr(e.target.value)}
                    placeholder={String(cfg.defaultProgramado)}
                    className="w-full pl-3.5 pr-14 py-3 rounded-xl border border-stone-300 text-lg font-bold font-mono-num focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-stone-400">
                    KG/HÁ
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Live Calculation Preview Card */}
          <div
            className={`rounded-2xl p-4 border-2 transition-colors ${
              metricas.status === 'ok'
                ? 'bg-emerald-50/80 border-emerald-300'
                : metricas.status === 'alerta'
                ? 'bg-amber-50/80 border-amber-300'
                : metricas.status === 'critico'
                ? 'bg-red-50/80 border-red-300'
                : 'bg-stone-50 border-stone-200'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-600">
                <Calculator className="w-4 h-4 text-[#2D6A4F]" />
                <span>Cálculo Automático em Campo</span>
              </div>
              {metricas.desvioPct !== null && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold font-mono-num ${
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

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/90 rounded-xl p-3 border border-stone-200/80">
                <p className="text-[11px] font-semibold uppercase text-stone-500">
                  Taxa Aplicada (KG/HÁ)
                </p>
                <p className="text-2xl font-extrabold font-mono-num text-stone-900 mt-0.5">
                  {metricas.kgHa > 0 ? fmtNum(metricas.kgHa, 1) : '—'}
                </p>
              </div>

              <div className="bg-white/90 rounded-xl p-3 border-2 border-[#2D6A4F]/30">
                <p className="text-[11px] font-bold uppercase text-[#1B4332]">
                  Régua Ideal
                </p>
                <p className="text-2xl font-extrabold font-mono-num text-[#1B4332] mt-0.5">
                  {metricas.reguaIdeal > 0 ? fmtNum(metricas.reguaIdeal, 2) : '—'}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-stone-700">
              {metricas.status === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle
                  className={`w-4 h-4 shrink-0 ${
                    metricas.status === 'critico'
                      ? 'text-red-600'
                      : metricas.status === 'alerta'
                      ? 'text-amber-600'
                      : 'text-stone-400'
                  }`}
                />
              )}
              <span>{metricas.ajusteTexto}</span>
            </div>
          </div>

          {/* 4. Data & Observação */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-stone-600 mb-1">
                <Calendar className="w-3.5 h-3.5" />
                Data da Aplicação
              </label>
              <input
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-stone-600 mb-1">
                <FileText className="w-3.5 h-3.5" />
                Observação (opcional)
              </label>
              <input
                type="text"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Ex: Solo úmido, vento forte..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>
          </div>

          {/* Footer Submit */}
          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3.5 rounded-xl border border-stone-300 text-stone-700 font-bold text-sm hover:bg-stone-50 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-3.5 px-5 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] text-white font-bold text-base shadow-md flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Save className="w-5 h-5" />
              <span>{editingRecord ? 'Atualizar Registro' : 'Salvar Aplicação'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

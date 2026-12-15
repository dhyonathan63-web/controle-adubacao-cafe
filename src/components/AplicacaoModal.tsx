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
  Scale,
  Tractor,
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

export interface NextCargaPrefill {
  insumo: InsumoType;
  setor: string;
  regua: number;
  programado: number;
}

interface AplicacaoModalProps {
  isOpen: boolean;
  initialInsumo: InsumoType;
  editingRecord: AplicacaoRecord | null;
  prefill?: NextCargaPrefill | null;
  onClose: () => void;
  onSave: (data: Omit<AplicacaoRecord, 'id' | 'createdAt' | 'synced'>, editId?: string) => void;
}

export const AplicacaoModal: React.FC<AplicacaoModalProps> = ({
  isOpen,
  initialInsumo,
  editingRecord,
  prefill,
  onClose,
  onSave,
}) => {
  // 'pesagem' = Etapa 1 (Encher Hércules e Pesar, vai pro campo sem HÁ ainda)
  // 'completo' = Lançamento completo já com HÁ feitos
  const [modo, setModo] = useState<'pesagem' | 'completo'>('pesagem');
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
      setModo(editingRecord.status === 'em_campo' ? 'pesagem' : 'completo');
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
    } else if (prefill) {
      setModo('pesagem');
      setInsumo(prefill.insumo);
      if (SETORES_PADRAO.includes(prefill.setor)) {
        setSetor(prefill.setor);
        setUseCustomSetor(false);
        setCustomSetor('');
      } else {
        setUseCustomSetor(true);
        setCustomSetor(prefill.setor);
      }
      setHaStr('');
      setPesoStr('');
      setReguaStr(prefill.regua ? String(prefill.regua).replace('.', ',') : '');
      setProgramadoStr(prefill.programado ? String(prefill.programado).replace('.', ',') : '');
      setData(todayISO());
      setObservacao('');
    } else {
      setModo('pesagem');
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
  }, [isOpen, editingRecord, prefill, initialInsumo]);

  if (!isOpen) return null;

  const ha = parseDecimalInput(haStr);
  const peso = parseDecimalInput(pesoStr);
  const regua = parseDecimalInput(reguaStr);
  const programado = parseDecimalInput(programadoStr);
  const metricas = calcularMetricas(ha, peso, regua, programado);
  const haPrevisto = peso > 0 && programado > 0 ? peso / programado : 0;
  const cfg = INSUMO_CONFIGS[insumo];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const setorFinal = useCustomSetor ? customSetor.trim() : setor;
    if (!setorFinal) {
      setError('Informe o setor da aplicação.');
      return;
    }
    if (peso <= 0) {
      setError('Informe o peso da carga do Hércules na balança (KG).');
      return;
    }
    if (modo === 'completo' && ha <= 0) {
      setError('No modo completo, informe os hectares (HÁ) feitos.');
      return;
    }

    onSave(
      {
        insumo,
        setor: setorFinal,
        ha: modo === 'pesagem' ? 0 : ha,
        peso,
        regua,
        programado,
        data: data || todayISO(),
        observacao: observacao.trim(),
        status: modo === 'pesagem' ? 'em_campo' : 'finalizado',
      },
      editingRecord?.id
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-xl max-h-[94vh] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 bg-[#1B4332] text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-white/15">
              <Scale className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-emerald-200 font-bold">
                {editingRecord
                  ? 'Editar Registro'
                  : prefill
                  ? 'Próxima Carga · Régua Já Corrigida!'
                  : 'Operação Hércules'}
              </p>
              <h2 className="text-lg font-extrabold leading-tight">
                {modo === 'pesagem' ? 'Etapa 1 · Pesagem na Balança' : 'Lançamento Completo'}
              </h2>
            </div>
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
        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4 flex-1">
          {/* Mode Switcher (only when creating new) */}
          {!editingRecord && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-stone-100 border border-stone-200">
              <button
                type="button"
                onClick={() => setModo('pesagem')}
                className={`py-2 px-3 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  modo === 'pesagem'
                    ? 'bg-white text-[#1B4332] shadow-xs'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                1. Pesar e Ir pro Campo
              </button>
              <button
                type="button"
                onClick={() => setModo('completo')}
                className={`py-2 px-3 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  modo === 'completo'
                    ? 'bg-white text-[#1B4332] shadow-xs'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Já Esvaziou (Completo)
              </button>
            </div>
          )}

          {prefill && !editingRecord && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Régua corrigida para <strong>{fmtNum(prefill.regua, 2)}</strong> já preenchida!
                Basta pesar o Hércules e informar o <strong>Peso (KG)</strong>.
              </span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Insumo Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              Insumo no Hércules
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
                    className={`py-2.5 px-2 rounded-xl border-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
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
                Setor (Café 2027)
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
              {modo === 'pesagem' ? 'Dados da Balança e Regulagem' : 'Dados da Aplicação'}
            </label>
            <div className="grid grid-cols-2 gap-3">
              {/* PESO comes FIRST because operator weighs the Hércules first! */}
              <div className={modo === 'pesagem' ? 'col-span-2' : ''}>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Peso da Carga no Hércules (KG) *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="decimal"
                    autoFocus={modo === 'pesagem'}
                    value={pesoStr}
                    onChange={(e) => setPesoStr(e.target.value)}
                    placeholder="Ex: 4500"
                    className="w-full pl-3.5 pr-12 py-3 rounded-xl border-2 border-stone-300 text-xl font-extrabold font-mono-num focus:outline-none focus:border-[#1B4332]"
                    required
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-extrabold text-stone-400">
                    KG
                  </span>
                </div>
              </div>

              {modo === 'completo' && (
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Hectares Feitos (HÁ) *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={haStr}
                      onChange={(e) => setHaStr(e.target.value)}
                      placeholder="0,00"
                      className="w-full pl-3.5 pr-10 py-3 rounded-xl border-2 border-stone-300 text-xl font-extrabold font-mono-num focus:outline-none focus:border-[#1B4332]"
                      required
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-stone-400">
                      HÁ
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Régua Atual do Hércules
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
                  Dose Desejada (KG/HÁ)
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

          {/* Preview Box: Different for Pesagem vs Completo */}
          {modo === 'pesagem' ? (
            <div className="rounded-2xl p-4 bg-amber-50/80 border-2 border-amber-200">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-900 mb-1.5">
                <Tractor className="w-4 h-4 text-amber-700" />
                <span>Previsão desta Carga na Lavoura</span>
              </div>
              {haPrevisto > 0 ? (
                <p className="text-sm text-amber-950">
                  Com <strong className="font-mono-num">{fmtNum(peso, 0)} kg</strong> para meta de{' '}
                  <strong className="font-mono-num">{fmtNum(programado, 0)} kg/há</strong>, esta
                  carga deve render aproximadamente{' '}
                  <strong className="font-mono-num text-base underline">
                    {fmtNum(haPrevisto, 2)} HÁ
                  </strong>
                  . Depois que esvaziar, informe os hectares feitos para corrigir a régua!
                </p>
              ) : (
                <p className="text-xs text-amber-800">
                  Informe o <strong>Peso (KG)</strong> e a <strong>Dose Desejada (KG/HÁ)</strong>{' '}
                  para ver quantos hectares esta carga deve render.
                </p>
              )}
            </div>
          ) : (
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
                  <span>Cálculo Automático da Régua</span>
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
          )}

          {/* 4. Data & Observação */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-stone-600 mb-1">
                <Calendar className="w-3.5 h-3.5" />
                Data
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
                placeholder="Ex: Carga 1, solo úmido..."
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
              className={`flex-1 py-3.5 px-5 rounded-xl text-white font-extrabold text-sm sm:text-base shadow-md flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                modo === 'pesagem'
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-[#1B4332] hover:bg-[#2D6A4F]'
              }`}
            >
              {modo === 'pesagem' ? (
                <>
                  <Tractor className="w-5 h-5" />
                  <span>Confirmar Pesagem → Ir pro Campo</span>
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  <span>{editingRecord ? 'Atualizar Registro' : 'Salvar Aplicação'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  CloudCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  type AplicacaoRecord,
  INSUMO_CONFIGS,
  type InsumoType,
  SETORES_PADRAO,
} from '../types';
import {
  calcularMetricas,
  calcularResumoInsumo,
  fmtDateBR,
  fmtInt,
  fmtNum,
  isFinalizado,
} from '../utils/calculations';

interface InsumoTabViewProps {
  insumo: InsumoType;
  records: AplicacaoRecord[];
  onNewRecord: (insumo: InsumoType) => void;
  onEditRecord: (record: AplicacaoRecord) => void;
  onDeleteRecord: (id: string) => void;
}

export const InsumoTabView: React.FC<InsumoTabViewProps> = ({
  insumo,
  records,
  onNewRecord,
  onEditRecord,
  onDeleteRecord,
}) => {
  const [setorFilter, setSetorFilter] = useState<string>('todos');
  const [search, setSearch] = useState<string>('');

  const cfg = INSUMO_CONFIGS[insumo];
  const summary = calcularResumoInsumo(records, insumo);

  const insumoRecords = records
    .filter((r) => r.insumo === insumo && isFinalizado(r))
    .filter((r) => (setorFilter === 'todos' ? true : r.setor === setorFilter))
    .filter((r) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        r.setor.toLowerCase().includes(q) ||
        r.observacao.toLowerCase().includes(q) ||
        fmtDateBR(r.data).includes(q)
      );
    })
    .sort((a, b) => b.data.localeCompare(a.data) || b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className="w-3 h-12 rounded-full shrink-0"
            style={{ backgroundColor: cfg.color }}
          />
          <div>
            <span className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full mb-1 ${cfg.badgeBg} ${cfg.badgeText}`}>
              Aba: {cfg.sheetName}
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-stone-900">
              {cfg.label}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNewRecord(insumo)}
          className="w-full sm:w-auto px-4 py-3 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Registrar {cfg.shortLabel}</span>
        </button>
      </div>

      {/* 4 Sheet KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-stone-200/90">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
            Total de Hectares
          </p>
          <p className="text-2xl font-extrabold font-mono-num text-stone-900 mt-1">
            {fmtNum(summary.totalHa, 2)} <span className="text-xs font-semibold text-stone-400">HÁ</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-stone-200/90">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
            Peso Total Aplicado
          </p>
          <p className="text-2xl font-extrabold font-mono-num text-stone-900 mt-1">
            {fmtInt(summary.pesoTotal)} <span className="text-xs font-semibold text-stone-400">KG</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-stone-200/90">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
            Taxa Média
          </p>
          <p className="text-2xl font-extrabold font-mono-num text-stone-900 mt-1">
            {fmtNum(summary.taxaMedia, 1)}{' '}
            <span className="text-xs font-semibold text-stone-400">KG/HÁ</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-stone-200/90">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
            Total de Registros
          </p>
          <p className="text-2xl font-extrabold font-mono-num text-stone-900 mt-1">
            {summary.registros}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por setor, data ou observação..."
            className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
          />
        </div>
        <div className="relative sm:w-56">
          <Filter className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={setorFilter}
            onChange={(e) => setSetorFilter(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-stone-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
          >
            <option value="todos">Todos os setores</option>
            {SETORES_PADRAO.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Empty State */}
      {insumoRecords.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-stone-300 p-10 text-center">
          <SlidersHorizontal className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-stone-800">
            Nenhum lançamento de {cfg.label}
          </h3>
          <p className="text-sm text-stone-500 mt-1 mb-4">
            {search || setorFilter !== 'todos'
              ? 'Tente limpar os filtros de busca.'
              : 'Registre a primeira saída no campo para acompanhar taxas e régua ideal.'}
          </p>
          <button
            type="button"
            onClick={() => onNewRecord(insumo)}
            className="px-4 py-2.5 rounded-xl bg-[#1B4332] text-white font-bold text-sm hover:bg-[#2D6A4F] inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo Registro
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Card List (visible on < md) */}
          <div className="space-y-3 md:hidden">
            {insumoRecords.map((r) => {
              const m = calcularMetricas(r.ha, r.peso, r.regua, r.programado);
              return (
                <div
                  key={r.id}
                  className="bg-white rounded-2xl p-4 border border-stone-200/90 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-stone-900">{r.setor}</span>
                        {r.synced && (
                          <span title="Sincronizado com Google Sheets">
                            <CloudCheck className="w-4 h-4 text-emerald-600" />
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-500 font-medium mt-0.5">
                        {fmtDateBR(r.data)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditRecord(r)}
                        className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                        aria-label="Editar"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(r.id)}
                        className="p-2 rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Excluir"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center bg-stone-50 rounded-xl p-2.5">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-stone-400">HÁ</p>
                      <p className="text-sm font-bold font-mono-num text-stone-900">
                        {fmtNum(r.ha, 2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-stone-400">Peso (KG)</p>
                      <p className="text-sm font-bold font-mono-num text-stone-900">
                        {fmtInt(r.peso)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-stone-400">KG/HÁ</p>
                      <p className="text-sm font-bold font-mono-num text-stone-900">
                        {fmtNum(m.kgHa, 1)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-stone-100">
                    <div className="flex items-center gap-3">
                      <span className="text-stone-500">
                        Prog: <strong className="font-mono-num text-stone-800">{r.programado > 0 ? fmtInt(r.programado) : '—'}</strong>
                      </span>
                      <span className="text-stone-500">
                        Régua: <strong className="font-mono-num text-stone-800">{r.regua > 0 ? fmtNum(r.regua, 1) : '—'}</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-stone-500">Ideal:</span>
                      <span
                        className={`px-2 py-0.5 rounded-lg font-mono-num font-bold ${
                          m.status === 'ok'
                            ? 'bg-emerald-100 text-emerald-800'
                            : m.status === 'alerta'
                            ? 'bg-amber-100 text-amber-800'
                            : m.status === 'critico'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        {m.reguaIdeal > 0 ? fmtNum(m.reguaIdeal, 2) : '—'}
                      </span>
                    </div>
                  </div>

                  {r.observacao && (
                    <p className="text-xs text-stone-600 bg-stone-50 px-3 py-2 rounded-lg">
                      {r.observacao}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Table (visible on >= md) */}
          <div className="hidden md:block bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-200">
                    <th className="py-3 px-4">Setor</th>
                    <th className="py-3 px-3 text-right">HÁ</th>
                    <th className="py-3 px-3 text-right">Peso (KG)</th>
                    <th className="py-3 px-3 text-right">Régua</th>
                    <th className="py-3 px-3 text-right">KG/HÁ</th>
                    <th className="py-3 px-3 text-right">Programado</th>
                    <th className="py-3 px-3 text-right">Régua Ideal</th>
                    <th className="py-3 px-3">Data</th>
                    <th className="py-3 px-3">Observação</th>
                    <th className="py-3 px-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {insumoRecords.map((r) => {
                    const m = calcularMetricas(r.ha, r.peso, r.regua, r.programado);
                    return (
                      <tr key={r.id} className="hover:bg-stone-50/80 transition-colors">
                        <td className="py-3 px-4 font-semibold text-stone-900 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span>{r.setor}</span>
                            {r.synced && (
                              <span title="Sincronizado com Google Sheets">
                                <CloudCheck className="w-3.5 h-3.5 text-emerald-600" />
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num">
                          {fmtNum(r.ha, 2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num">
                          {fmtInt(r.peso)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num">
                          {r.regua > 0 ? fmtNum(r.regua, 1) : '—'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num font-bold text-stone-900">
                          {fmtNum(m.kgHa, 1)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num text-stone-600">
                          {r.programado > 0 ? fmtInt(r.programado) : '—'}
                        </td>
                        <td className="py-3 px-3 text-right">
                          {m.reguaIdeal > 0 ? (
                            <span
                              title={m.ajusteTexto}
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono-num font-bold text-xs ${
                                m.status === 'ok'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : m.status === 'alerta'
                                  ? 'bg-amber-100 text-amber-800'
                                  : m.status === 'critico'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-stone-100 text-stone-700'
                              }`}
                            >
                              {m.status === 'ok' ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <AlertTriangle className="w-3 h-3" />
                              )}
                              {fmtNum(m.reguaIdeal, 2)}
                            </span>
                          ) : (
                            <span className="text-stone-400 font-mono-num">—</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-stone-600 whitespace-nowrap font-mono-num text-xs">
                          {fmtDateBR(r.data)}
                        </td>
                        <td className="py-3 px-3 text-stone-600 max-w-[200px] truncate" title={r.observacao}>
                          {r.observacao || '—'}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onEditRecord(r)}
                            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
                            title="Editar"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRecord(r.id)}
                            className="p-1.5 rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer ml-1"
                            title="Excluir"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

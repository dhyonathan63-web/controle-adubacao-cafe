import React from 'react';
import {
  Map,
  Scale,
  Gauge,
  ClipboardList,
  ChevronRight,
  Plus,
  Sprout,
} from 'lucide-react';
import {
  type AplicacaoRecord,
  INSUMO_CONFIGS,
  INSUMO_ORDER,
  type InsumoType,
} from '../types';
import {
  calcularResumoInsumo,
  calcularResumoPorSetor,
  fmtInt,
  fmtNum,
} from '../utils/calculations';

interface ResumoGeralViewProps {
  records: AplicacaoRecord[];
  onSelectInsumo: (insumo: InsumoType) => void;
  onNewRecord: (insumo?: InsumoType) => void;
}

export const ResumoGeralView: React.FC<ResumoGeralViewProps> = ({
  records,
  onSelectInsumo,
  onNewRecord,
}) => {
  const summaries = INSUMO_ORDER.map((id) => calcularResumoInsumo(records, id));
  const totalHa = summaries.reduce((s, x) => s + x.totalHa, 0);
  const totalPeso = summaries.reduce((s, x) => s + x.pesoTotal, 0);
  const taxaMediaGeral = totalHa > 0 ? totalPeso / totalHa : 0;
  const totalRegistros = summaries.reduce((s, x) => s + x.registros, 0);

  const progPositivos = summaries.filter((s) => s.programadoMedio > 0);
  const progMedioGeral =
    progPositivos.length > 0
      ? progPositivos.reduce((s, x) => s + x.programadoMedio, 0) / progPositivos.length
      : 0;

  const setores = calcularResumoPorSetor(records);
  const maxSetorHa = Math.max(...setores.map((s) => s.totalHa), 1);

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/90 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Total Hectares
            </span>
            <Map className="w-4 h-4 text-[#2D6A4F]" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold font-mono-num text-stone-900">
            {fmtNum(totalHa, 2)}
          </p>
          <p className="text-xs text-stone-500 mt-1 font-medium">HÁ acumulados</p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/90 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Peso Aplicado
            </span>
            <Scale className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold font-mono-num text-stone-900">
            {fmtInt(totalPeso)}
          </p>
          <p className="text-xs text-stone-500 mt-1 font-medium">
            kg ({fmtNum(totalPeso / 1000, 2)} ton)
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/90 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Taxa Média Geral
            </span>
            <Gauge className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold font-mono-num text-stone-900">
            {fmtNum(taxaMediaGeral, 1)}
          </p>
          <p className="text-xs text-stone-500 mt-1 font-medium">kg/há médio</p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/90 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Total Registros
            </span>
            <ClipboardList className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold font-mono-num text-stone-900">
            {totalRegistros}
          </p>
          <p className="text-xs text-stone-500 mt-1 font-medium">lançamentos salvos</p>
        </div>
      </div>

      {/* Empty State Banner if no records yet */}
      {records.length === 0 && (
        <div className="bg-gradient-to-br from-[#1B4332] to-[#2D6A4F] rounded-2xl p-6 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-white/15 shrink-0">
              <Sprout className="w-7 h-7 text-emerald-200" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Pronto para iniciar a operação com o Hércules</h3>
              <p className="text-sm text-emerald-100 mt-1 max-w-xl">
                <strong>Etapa 1:</strong> Encha o Hércules, passe na balança e clique em{' '}
                <strong>Nova Carga</strong>. <strong>Etapa 2:</strong> Quando esvaziar na lavoura,
                informe os hectares feitos e o app calcula na hora qual <strong>Régua</strong> usar
                na próxima carga.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNewRecord('super_simples')}
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-white text-[#1B4332] font-bold text-sm hover:bg-emerald-50 transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Pesar 1ª Carga
          </button>
        </div>
      )}

      {/* Resumo por Insumo */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-stone-900">Resumo por Insumo</h2>
            <p className="text-xs text-stone-500">
              Toque em um insumo para ver e lançar registros daquela aba
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-200">
                <th className="py-3 px-4">Insumo</th>
                <th className="py-3 px-3 text-right">Total HÁ</th>
                <th className="py-3 px-3 text-right">Peso Total (KG)</th>
                <th className="py-3 px-3 text-right">Taxa Média</th>
                <th className="py-3 px-3 text-right hidden sm:table-cell">Prog. Médio</th>
                <th className="py-3 px-3 text-right hidden sm:table-cell">Régua Média</th>
                <th className="py-3 px-3 text-right">Reg.</th>
                <th className="py-3 px-2 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {summaries.map((s) => {
                const cfg = INSUMO_CONFIGS[s.insumo];
                return (
                  <tr
                    key={s.insumo}
                    onClick={() => onSelectInsumo(s.insumo)}
                    className="hover:bg-stone-50/90 transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 px-4 font-bold text-stone-900">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: cfg.color }}
                        />
                        <span>{cfg.label}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-num font-semibold text-stone-800">
                      {fmtNum(s.totalHa, 2)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-num font-semibold text-stone-800">
                      {fmtInt(s.pesoTotal)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-num font-semibold text-stone-800">
                      {fmtNum(s.taxaMedia, 1)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-num text-stone-600 hidden sm:table-cell">
                      {s.programadoMedio > 0 ? fmtNum(s.programadoMedio, 0) : '—'}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-num text-stone-600 hidden sm:table-cell">
                      {s.reguaMedia > 0 ? fmtNum(s.reguaMedia, 2) : '—'}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-num">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${cfg.badgeBg} ${cfg.badgeText}`}>
                        {s.registros}
                      </span>
                    </td>
                    <td className="py-3.5 px-2 text-stone-400 group-hover:text-stone-700">
                      <ChevronRight className="w-4 h-4" />
                    </td>
                  </tr>
                );
              })}

              {/* TOTAL GERAL */}
              <tr className="bg-stone-100/80 font-bold text-stone-900 border-t-2 border-stone-200">
                <td className="py-3.5 px-4">TOTAL GERAL</td>
                <td className="py-3.5 px-3 text-right font-mono-num">{fmtNum(totalHa, 2)}</td>
                <td className="py-3.5 px-3 text-right font-mono-num">{fmtInt(totalPeso)}</td>
                <td className="py-3.5 px-3 text-right font-mono-num">
                  {fmtNum(taxaMediaGeral, 1)}
                </td>
                <td className="py-3.5 px-3 text-right font-mono-num hidden sm:table-cell">
                  {progMedioGeral > 0 ? fmtNum(progMedioGeral, 0) : '—'}
                </td>
                <td className="py-3.5 px-3 text-right font-mono-num hidden sm:table-cell">—</td>
                <td className="py-3.5 px-3 text-right font-mono-num">{totalRegistros}</td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Detalhamento de Hectares por Setor (HÁ) */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-stone-900">
              Detalhamento de Hectares por Setor (HÁ)
            </h2>
            <p className="text-xs text-stone-500">
              Progresso acumulado de área aplicada em cada setor do Café 2027
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold text-stone-600">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-600" /> Super Simples
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-600" /> Composto
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Calcário
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-200">
                <th className="py-3 px-4">Setor</th>
                <th className="py-3 px-3 text-right">Super Simples</th>
                <th className="py-3 px-3 text-right">Composto</th>
                <th className="py-3 px-3 text-right">Calcário</th>
                <th className="py-3 px-4 text-right">Total Setor (HÁ)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {setores.map((st) => {
                const ssPct = st.totalHa > 0 ? (st.superSimplesHa / maxSetorHa) * 100 : 0;
                const cpPct = st.totalHa > 0 ? (st.compostoHa / maxSetorHa) * 100 : 0;
                const caPct = st.totalHa > 0 ? (st.calcarioHa / maxSetorHa) * 100 : 0;
                return (
                  <tr key={st.setor} className="hover:bg-stone-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-stone-900">{st.setor}</div>
                      <div className="mt-1.5 h-2 w-full max-w-[200px] bg-stone-100 rounded-full overflow-hidden flex">
                        {ssPct > 0 && (
                          <div
                            className="h-full bg-teal-600"
                            style={{ width: `${ssPct}%` }}
                          />
                        )}
                        {cpPct > 0 && (
                          <div
                            className="h-full bg-amber-500"
                            style={{ width: `${cpPct}%` }}
                          />
                        )}
                        {caPct > 0 && (
                          <div
                            className="h-full bg-blue-600"
                            style={{ width: `${caPct}%` }}
                          />
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-stone-700">
                      {fmtNum(st.superSimplesHa, 2)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-stone-700">
                      {fmtNum(st.compostoHa, 2)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-stone-700">
                      {fmtNum(st.calcarioHa, 2)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-stone-900">
                      {fmtNum(st.totalHa, 2)}
                    </td>
                  </tr>
                );
              })}

              <tr className="bg-stone-100/80 font-bold text-stone-900 border-t-2 border-stone-200">
                <td className="py-3.5 px-4">TOTAL</td>
                <td className="py-3.5 px-3 text-right font-mono-num">
                  {fmtNum(
                    setores.reduce((a, b) => a + b.superSimplesHa, 0),
                    2
                  )}
                </td>
                <td className="py-3.5 px-3 text-right font-mono-num">
                  {fmtNum(
                    setores.reduce((a, b) => a + b.compostoHa, 0),
                    2
                  )}
                </td>
                <td className="py-3.5 px-3 text-right font-mono-num">
                  {fmtNum(
                    setores.reduce((a, b) => a + b.calcarioHa, 0),
                    2
                  )}
                </td>
                <td className="py-3.5 px-4 text-right font-mono-num">
                  {fmtNum(
                    setores.reduce((a, b) => a + b.totalHa, 0),
                    2
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

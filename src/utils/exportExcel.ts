import * as XLSX from 'xlsx';
import { type AplicacaoRecord, INSUMO_CONFIGS, INSUMO_ORDER, type InsumoType } from '../types';
import {
  calcularMetricas,
  calcularResumoInsumo,
  calcularResumoPorSetor,
  fmtDateBR,
  isFinalizado,
} from './calculations';

/**
 * Generates an Excel workbook (.xlsx) matching the exact 4-sheet structure
 * of "CAFE 2027 APLICAÇAO DE COMPOSTO E SUPER SIMPLES E CALCARIO".
 */
export function exportToExcel(records: AplicacaoRecord[]): void {
  const wb = XLSX.utils.book_new();

  // 1. RESUMO GERAL
  const summaries = INSUMO_ORDER.map((id) => calcularResumoInsumo(records, id));
  const totalHaGeral = summaries.reduce((s, x) => s + x.totalHa, 0);
  const totalPesoGeral = summaries.reduce((s, x) => s + x.pesoTotal, 0);
  const taxaMediaGeral = totalHaGeral > 0 ? totalPesoGeral / totalHaGeral : 0;
  const totalRegistros = summaries.reduce((s, x) => s + x.registros, 0);
  const progAvg =
    summaries.reduce((s, x) => s + x.programadoMedio, 0) / (summaries.length || 1);

  const setores = calcularResumoPorSetor(records);

  const resumoRows: (string | number)[][] = [
    ['RESUMO GERAL — APLICAÇÃO DE INSUMOS (CAFÉ 2026/2027)'],
    ['TOTAL HECTARES (HÁ)', '', 'PESO TOTAL APLICADO (KG)', '', 'TAXA MÉDIA GERAL (KG/HÁ)', '', 'TOTAL REGISTROS'],
    [
      Number(totalHaGeral.toFixed(2)),
      '',
      Number(totalPesoGeral.toFixed(2)),
      '',
      Number(taxaMediaGeral.toFixed(2)),
      '',
      totalRegistros,
    ],
    [],
    ['INSUMO', 'TOTAL HÁ', 'PESO TOTAL (KG)', 'TAXA MÉDIA (KG/HÁ)', 'PROGRAMADO MÉDIO', 'RÉGUA MÉDIA', 'REGISTROS'],
    ...summaries.map((s) => [
      INSUMO_CONFIGS[s.insumo].label,
      Number(s.totalHa.toFixed(2)),
      Number(s.pesoTotal.toFixed(2)),
      Number(s.taxaMedia.toFixed(2)),
      Number(s.programadoMedio.toFixed(2)),
      Number(s.reguaMedia.toFixed(2)),
      s.registros,
    ]),
    [
      'TOTAL GERAL',
      Number(totalHaGeral.toFixed(2)),
      Number(totalPesoGeral.toFixed(2)),
      Number(taxaMediaGeral.toFixed(2)),
      Number(progAvg.toFixed(2)),
      '',
      totalRegistros,
    ],
    [],
    ['DETALHAMENTO DE HECTARES POR SETOR (HÁ)'],
    ['SETOR', 'SUPER SIMPLES (HÁ)', 'COMPOSTO (HÁ)', 'CALCÁRIO (HÁ)', 'TOTAL SETOR (HÁ)'],
    ...setores.map((st) => [
      st.setor,
      Number(st.superSimplesHa.toFixed(2)),
      Number(st.compostoHa.toFixed(2)),
      Number(st.calcarioHa.toFixed(2)),
      Number(st.totalHa.toFixed(2)),
    ]),
    [
      'TOTAL',
      Number(setores.reduce((a, b) => a + b.superSimplesHa, 0).toFixed(2)),
      Number(setores.reduce((a, b) => a + b.compostoHa, 0).toFixed(2)),
      Number(setores.reduce((a, b) => a + b.calcarioHa, 0).toFixed(2)),
      Number(setores.reduce((a, b) => a + b.totalHa, 0).toFixed(2)),
    ],
  ];

  const wsResumo = XLSX.utils.aoa_to_sheet(resumoRows);
  wsResumo['!cols'] = [
    { wch: 24 },
    { wch: 18 },
    { wch: 18 },
    { wch: 20 },
    { wch: 20 },
    { wch: 14 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, wsResumo, 'RESUMO GERAL');

  // 2..4. Individual insumo sheets in the same order as the original spreadsheet
  const sheetOrder: InsumoType[] = ['calcario', 'composto', 'super_simples'];

  for (const insumoId of sheetOrder) {
    const cfg = INSUMO_CONFIGS[insumoId];
    const items = records.filter((r) => r.insumo === insumoId && isFinalizado(r));
    const sum = calcularResumoInsumo(records, insumoId);

    const rows: (string | number)[][] = [
      [cfg.sheetTitle],
      ['TOTAL DE HECTARES (HÁ)', '', 'PESO TOTAL APLICADO (KG)', '', 'TAXA MÉDIA (KG/HÁ)', '', 'TOTAL DE REGISTROS'],
      [
        Number(sum.totalHa.toFixed(2)),
        '',
        Number(sum.pesoTotal.toFixed(2)),
        '',
        Number(sum.taxaMedia.toFixed(2)),
        '',
        sum.registros,
      ],
      [],
      ['SETOR', 'HÁ', 'PESO', 'RÉGUA', 'KG/HÁ', 'PROGRAMADO', 'RÉGUA IDEAL', 'DATA', 'OBSERVAÇÃO'],
      ...items.map((r) => {
        const m = calcularMetricas(r.ha, r.peso, r.regua, r.programado);
        return [
          r.setor,
          Number(r.ha.toFixed(2)),
          Number(r.peso.toFixed(2)),
          Number(r.regua.toFixed(2)),
          Number(m.kgHa.toFixed(2)),
          Number(r.programado.toFixed(2)),
          Number(m.reguaIdeal.toFixed(2)),
          fmtDateBR(r.data),
          r.observacao || '',
        ];
      }),
    ];

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [
      { wch: 22 },
      { wch: 10 },
      { wch: 12 },
      { wch: 10 },
      { wch: 12 },
      { wch: 14 },
      { wch: 14 },
      { wch: 12 },
      { wch: 30 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, cfg.sheetName);
  }

  const filename = `CAFE_2027_ADUBACAO_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, filename);
}

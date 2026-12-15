export type InsumoType = 'super_simples' | 'composto' | 'calcario';

export type TabView = 'resumo' | InsumoType;

export type CargaStatus = 'em_campo' | 'finalizado';

export interface AplicacaoRecord {
  id: string;
  insumo: InsumoType;
  setor: string;
  ha: number;
  peso: number;
  regua: number;
  programado: number;
  data: string; // YYYY-MM-DD
  observacao: string;
  createdAt: string;
  status?: CargaStatus; // undefined treated as 'finalizado' for compatibility
  synced?: boolean;
}

export interface InsumoConfig {
  id: InsumoType;
  label: string;
  shortLabel: string;
  sheetName: string;
  sheetTitle: string;
  color: string;
  bgLight: string;
  borderLight: string;
  textDark: string;
  badgeBg: string;
  badgeText: string;
  barColor: string;
  defaultProgramado: number;
  unitHint: string;
}

export const SETORES_PADRAO: string[] = [
  '1° Setor Café 2027',
  '2° Setor Café 2027',
  '3° Setor Café 2027',
  '4° Setor Café 2027',
  '5° Setor Café 2027',
  '6° Setor Café 2027',
];

export const INSUMO_CONFIGS: Record<InsumoType, InsumoConfig> = {
  super_simples: {
    id: 'super_simples',
    label: 'Super Simples',
    shortLabel: 'Super Simples',
    sheetName: 'SAIDA SUPER SIMPLES',
    sheetTitle: 'CONTROLE DE APLICAÇÃO — SUPER SIMPLES (CAFÉ 2026/2027)',
    color: '#0D9488',
    bgLight: 'bg-teal-50',
    borderLight: 'border-teal-200',
    textDark: 'text-teal-900',
    badgeBg: 'bg-teal-100',
    badgeText: 'text-teal-800',
    barColor: '#0D9488',
    defaultProgramado: 400,
    unitHint: 'Ex: 300 a 500 kg/há',
  },
  composto: {
    id: 'composto',
    label: 'Composto Orgânico',
    shortLabel: 'Composto',
    sheetName: 'SAIDA DO COMPOSTO',
    sheetTitle: 'CONTROLE DE APLICAÇÃO — COMPOSTO ORGÂNICO (CAFÉ 2026/2027)',
    color: '#B45309',
    bgLight: 'bg-amber-50',
    borderLight: 'border-amber-200',
    textDark: 'text-amber-900',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-800',
    barColor: '#D97706',
    defaultProgramado: 4000,
    unitHint: 'Ex: 3000 a 6000 kg/há',
  },
  calcario: {
    id: 'calcario',
    label: 'Calcário',
    shortLabel: 'Calcário',
    sheetName: 'SAIDA DE CALCARIO',
    sheetTitle: 'CONTROLE DE APLICAÇÃO — CALCÁRIO (CAFÉ 2026/2027)',
    color: '#2563EB',
    bgLight: 'bg-blue-50',
    borderLight: 'border-blue-200',
    textDark: 'text-blue-900',
    badgeBg: 'bg-blue-100',
    badgeText: 'text-blue-800',
    barColor: '#2563EB',
    defaultProgramado: 2000,
    unitHint: 'Ex: 1500 a 3000 kg/há',
  },
};

export const INSUMO_ORDER: InsumoType[] = ['super_simples', 'composto', 'calcario'];

export const GOOGLE_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1wnYY76iNkhIm6W4YmuWLh4mfHFTvvOSWpcq803DMhTw/edit';

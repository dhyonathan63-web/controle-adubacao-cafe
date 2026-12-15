import React, { useRef, useState } from 'react';
import {
  X,
  FileSpreadsheet,
  Download,
  Upload,
  ExternalLink,
  Copy,
  Check,
  CloudUpload,
  Link2,
} from 'lucide-react';
import { type AplicacaoRecord, GOOGLE_SHEET_URL } from '../types';
import { exportToExcel } from '../utils/exportExcel';
import { exportBackupJSON } from '../utils/storage';
import { APPS_SCRIPT_CODE } from '../utils/sheetsSync';

interface SyncExportModalProps {
  isOpen: boolean;
  records: AplicacaoRecord[];
  webhookUrl: string;
  onSaveWebhook: (url: string) => void;
  onSyncPending: () => Promise<void>;
  onImportRecords: (imported: AplicacaoRecord[]) => void;
  onClose: () => void;
}

export const SyncExportModal: React.FC<SyncExportModalProps> = ({
  isOpen,
  records,
  webhookUrl,
  onSaveWebhook,
  onSyncPending,
  onImportRecords,
  onClose,
}) => {
  const [urlInput, setUrlInput] = useState(webhookUrl);
  const [copied, setCopied] = useState(false);
  const [showScript, setShowScript] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const pendingCount = records.filter((r) => !r.synced).length;

  const handleCopyScript = async () => {
    await navigator.clipboard.writeText(APPS_SCRIPT_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveUrl = () => {
    onSaveWebhook(urlInput);
    setMsg('URL do Google Apps Script salva!');
    setTimeout(() => setMsg(''), 2500);
  };

  const handleSync = async () => {
    setSyncing(true);
    await onSyncPending();
    setSyncing(false);
    setMsg('Envio para a planilha concluído!');
    setTimeout(() => setMsg(''), 3000);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const list = Array.isArray(parsed) ? parsed : parsed.records;
        if (Array.isArray(list)) {
          onImportRecords(list);
          setMsg(`${list.length} registros importados com sucesso!`);
        } else {
          setMsg('Arquivo JSON inválido.');
        }
      } catch {
        setMsg('Erro ao ler o arquivo JSON.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-xl max-h-[92vh] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 bg-stone-900 text-white">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">
              Planilha & Backup
            </p>
            <h2 className="text-lg font-bold">Exportar e Sincronizar</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-5">
          {msg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
              {msg}
            </div>
          )}

          {/* 1. Exportar Excel (.xlsx) */}
          <div className="rounded-2xl border border-stone-200 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-800">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-stone-900 text-sm">
                  Exportar Planilha Excel (.xlsx)
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Gera o arquivo completo com as 4 abas exatas: RESUMO GERAL, SAIDA DE CALCARIO,
                  SAIDA DO COMPOSTO e SAIDA SUPER SIMPLES.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => exportToExcel(records)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Baixar .xlsx ({records.length} reg.)
              </button>
              <a
                href={GOOGLE_SHEET_URL}
                target="_blank"
                rel="noreferrer"
                className="py-2.5 px-4 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-50 font-semibold text-sm flex items-center gap-1.5"
              >
                <ExternalLink className="w-4 h-4" />
                Abrir Google Sheet
              </a>
            </div>
          </div>

          {/* 2. Sincronização automática Google Sheets */}
          <div className="rounded-2xl border border-stone-200 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-blue-100 text-blue-800">
                <Link2 className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-stone-900 text-sm">
                  Envio Direto para o Google Sheets (Opcional)
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Configure um Web App do Google Apps Script na sua planilha para gravar cada
                  lançamento automaticamente na aba correta, mantendo suas fórmulas.
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-xs font-mono-num focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
              <button
                type="button"
                onClick={handleSaveUrl}
                className="px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold hover:bg-stone-800 cursor-pointer"
              >
                Salvar URL
              </button>
            </div>

            {webhookUrl && pendingCount > 0 && (
              <button
                type="button"
                disabled={syncing}
                onClick={handleSync}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <CloudUpload className="w-4 h-4" />
                {syncing
                  ? 'Enviando...'
                  : `Enviar ${pendingCount} registro(s) pendente(s) para a Planilha`}
              </button>
            )}

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowScript((v) => !v)}
                className="text-xs font-bold text-[#2D6A4F] hover:underline cursor-pointer"
              >
                {showScript ? 'Ocultar código Apps Script' : 'Ver passo a passo + código Apps Script'}
              </button>

              {showScript && (
                <div className="mt-2.5 space-y-2">
                  <ol className="text-xs text-stone-600 list-decimal pl-4 space-y-1">
                    <li>Abra sua planilha no Google Sheets e vá em <strong>Extensões → Apps Script</strong>.</li>
                    <li>Cole o código abaixo e clique em <strong>Implantar → Nova implantação → App da Web</strong>.</li>
                    <li>Em <em>Quem pode acessar</em>, selecione <strong>Qualquer pessoa</strong> e copie a URL gerada acima.</li>
                  </ol>
                  <div className="relative">
                    <pre className="bg-stone-900 text-stone-100 p-3 rounded-xl text-[11px] overflow-x-auto max-h-44">
                      {APPS_SCRIPT_CODE}
                    </pre>
                    <button
                      type="button"
                      onClick={handleCopyScript}
                      className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copiado!' : 'Copiar'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 3. Backup JSON */}
          <div className="rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-stone-900 text-sm">Backup Local (JSON)</h3>
              <p className="text-xs text-stone-500">
                Salve ou restaure todos os lançamentos entre celulares/computadores.
              </p>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => exportBackupJSON(records)}
                className="flex-1 sm:flex-none px-3 py-2 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-50 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Backup
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex-1 sm:flex-none px-3 py-2 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-50 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Restaurar
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={handleImportFile}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

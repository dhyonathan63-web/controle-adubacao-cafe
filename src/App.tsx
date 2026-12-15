import React, { useEffect, useState } from 'react';
import {
  Coffee,
  LayoutDashboard,
  FlaskConical,
  Leaf,
  Mountain,
  Plus,
  FileSpreadsheet,
  CheckCircle2,
} from 'lucide-react';
import {
  type AplicacaoRecord,
  INSUMO_CONFIGS,
  type InsumoType,
  type TabView,
} from './types';
import {
  generateId,
  loadRecords,
  loadWebhookUrl,
  saveRecords,
  saveWebhookUrl,
} from './utils/storage';
import { sendRecordToSheetsWebhook } from './utils/sheetsSync';
import { ResumoGeralView } from './components/ResumoGeralView';
import { InsumoTabView } from './components/InsumoTabView';
import { AplicacaoModal } from './components/AplicacaoModal';
import { SyncExportModal } from './components/SyncExportModal';

export function App() {
  const [records, setRecords] = useState<AplicacaoRecord[]>(() => loadRecords());
  const [activeTab, setActiveTab] = useState<TabView>('resumo');
  const [webhookUrl, setWebhookUrl] = useState<string>(() => loadWebhookUrl());

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialInsumo, setModalInitialInsumo] = useState<InsumoType>('super_simples');
  const [editingRecord, setEditingRecord] = useState<AplicacaoRecord | null>(null);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  // Toast
  const [toast, setToast] = useState<string>('');

  useEffect(() => {
    saveRecords(records);
  }, [records]);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((curr) => (curr === message ? '' : curr));
    }, 3200);
  };

  const handleOpenNew = (insumo?: InsumoType) => {
    setEditingRecord(null);
    const defaultInsumo: InsumoType =
      insumo ?? (activeTab === 'resumo' ? 'super_simples' : activeTab);
    setModalInitialInsumo(defaultInsumo);
    setModalOpen(true);
  };

  const handleOpenEdit = (record: AplicacaoRecord) => {
    setEditingRecord(record);
    setModalInitialInsumo(record.insumo);
    setModalOpen(true);
  };

  const handleSaveRecord = async (
    data: Omit<AplicacaoRecord, 'id' | 'createdAt' | 'synced'>,
    editId?: string
  ) => {
    if (editId) {
      setRecords((prev) =>
        prev.map((r) => (r.id === editId ? { ...r, ...data } : r))
      );
      showToast('Lançamento atualizado com sucesso!');
      return;
    }

    const newRecord: AplicacaoRecord = {
      ...data,
      id: generateId(),
      createdAt: new Date().toISOString(),
      synced: false,
    };

    setRecords((prev) => [newRecord, ...prev]);
    const cfg = INSUMO_CONFIGS[data.insumo];
    showToast(`${cfg.shortLabel} salvo (${data.setor})!`);

    // If user configured Google Apps Script webhook, sync automatically
    if (webhookUrl) {
      const res = await sendRecordToSheetsWebhook(webhookUrl, newRecord);
      if (res.ok) {
        setRecords((prev) =>
          prev.map((r) => (r.id === newRecord.id ? { ...r, synced: true } : r))
        );
      }
    }
  };

  const handleDeleteRecord = (id: string) => {
    const rec = records.find((r) => r.id === id);
    if (!rec) return;
    if (
      window.confirm(
        `Excluir o lançamento de ${INSUMO_CONFIGS[rec.insumo].label} em "${rec.setor}"?`
      )
    ) {
      setRecords((prev) => prev.filter((r) => r.id !== id));
      showToast('Registro excluído.');
    }
  };

  const handleSaveWebhook = (url: string) => {
    setWebhookUrl(url);
    saveWebhookUrl(url);
  };

  const handleSyncPending = async () => {
    if (!webhookUrl) return;
    const pending = records.filter((r) => !r.synced);
    for (const rec of pending) {
      const res = await sendRecordToSheetsWebhook(webhookUrl, rec);
      if (res.ok) {
        setRecords((prev) =>
          prev.map((r) => (r.id === rec.id ? { ...r, synced: true } : r))
        );
      }
    }
  };

  const handleImportRecords = (imported: AplicacaoRecord[]) => {
    setRecords((prev) => {
      const existingIds = new Set(prev.map((r) => r.id));
      const newOnes = imported.filter((r) => r && r.id && !existingIds.has(r.id));
      return [...newOnes, ...prev];
    });
    showToast('Backup restaurado!');
  };

  const navItems: { id: TabView; label: string; shortLabel: string; icon: React.ReactNode; count?: number }[] = [
    {
      id: 'resumo',
      label: 'Resumo Geral',
      shortLabel: 'Resumo',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'super_simples',
      label: 'Super Simples',
      shortLabel: 'Super S.',
      icon: <FlaskConical className="w-4 h-4" />,
      count: records.filter((r) => r.insumo === 'super_simples').length,
    },
    {
      id: 'composto',
      label: 'Composto Orgânico',
      shortLabel: 'Composto',
      icon: <Leaf className="w-4 h-4" />,
      count: records.filter((r) => r.insumo === 'composto').length,
    },
    {
      id: 'calcario',
      label: 'Calcário',
      shortLabel: 'Calcário',
      icon: <Mountain className="w-4 h-4" />,
      count: records.filter((r) => r.insumo === 'calcario').length,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col pb-24 md:pb-10">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-[#1B4332] text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div
            onClick={() => setActiveTab('resumo')}
            className="flex items-center gap-3 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Coffee className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight leading-tight">
                Controle de Adubação
              </h1>
              <p className="text-[11px] text-emerald-200 font-medium">
                Café 2026/2027 · Operação de Campo
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSyncModalOpen(true)}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Exportar Excel / Sincronizar Planilha"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
              <span className="hidden sm:inline">Planilha / Excel</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenNew()}
              className="px-3.5 sm:px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#102A1F] text-xs sm:text-sm font-extrabold shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Nova Aplicação</span>
            </button>
          </div>
        </div>

        {/* Desktop Tab Bar */}
        <div className="hidden md:block bg-[#153527] border-t border-white/10">
          <div className="max-w-6xl mx-auto px-6 flex items-center gap-1">
            {navItems.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-emerald-400 text-white bg-white/5'
                      : 'border-transparent text-emerald-100/70 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && tab.count > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono-num bg-white/15 text-emerald-100">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {activeTab === 'resumo' ? (
          <ResumoGeralView
            records={records}
            onSelectInsumo={(insumo) => setActiveTab(insumo)}
            onNewRecord={handleOpenNew}
          />
        ) : (
          <InsumoTabView
            insumo={activeTab}
            records={records}
            onNewRecord={handleOpenNew}
            onEditRecord={handleOpenEdit}
            onDeleteRecord={handleDeleteRecord}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-stone-200 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
        <div className="grid grid-cols-4 h-16">
          {navItems.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 relative ${
                  active ? 'text-[#1B4332] font-bold' : 'text-stone-400 font-medium'
                }`}
              >
                {active && (
                  <span className="absolute top-0 inset-x-4 h-0.5 bg-[#1B4332] rounded-b-full" />
                )}
                {tab.icon}
                <span className="text-[10px] leading-none">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <AplicacaoModal
        isOpen={modalOpen}
        initialInsumo={modalInitialInsumo}
        editingRecord={editingRecord}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveRecord}
      />

      <SyncExportModal
        isOpen={syncModalOpen}
        records={records}
        webhookUrl={webhookUrl}
        onSaveWebhook={handleSaveWebhook}
        onSyncPending={handleSyncPending}
        onImportRecords={handleImportRecords}
        onClose={() => setSyncModalOpen(false)}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto z-50 flex justify-center md:justify-end pointer-events-none">
          <div className="bg-stone-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-sm font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

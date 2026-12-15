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
  Tractor,
  ArrowRight,
  Trash2,
  Download,
  Cloud,
  CloudOff,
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
import { fmtInt, fmtNum, isFinalizado } from './utils/calculations';
import { sendRecordToSheetsWebhook } from './utils/sheetsSync';
import {
  type CloudStatus,
  deleteCloudRecord,
  subscribeCloudRecords,
  upsertCloudRecord,
} from './utils/cloudSync';
import { ResumoGeralView } from './components/ResumoGeralView';
import { InsumoTabView } from './components/InsumoTabView';
import { AplicacaoModal, type NextCargaPrefill } from './components/AplicacaoModal';
import { FinalizarCargaModal } from './components/FinalizarCargaModal';
import { SyncExportModal } from './components/SyncExportModal';
import { InstallAppModal, type BeforeInstallPromptEvent } from './components/InstallAppModal';

export function App() {
  const [records, setRecords] = useState<AplicacaoRecord[]>(() => loadRecords());
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>('conectando');
  const [activeTab, setActiveTab] = useState<TabView>('resumo');
  const [webhookUrl, setWebhookUrl] = useState<string>(() => loadWebhookUrl());

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialInsumo, setModalInitialInsumo] = useState<InsumoType>('super_simples');
  const [editingRecord, setEditingRecord] = useState<AplicacaoRecord | null>(null);
  const [nextPrefill, setNextPrefill] = useState<NextCargaPrefill | null>(null);
  const [finalizingRecord, setFinalizingRecord] = useState<AplicacaoRecord | null>(null);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      // @ts-expect-error Safari standalone flag
      window.navigator.standalone === true)
  );

  // Toast
  const [toast, setToast] = useState<string>('');

  // Real-time Cloud Firestore Sync across ALL devices (PC, Android, iPhone)
  useEffect(() => {
    const initialLocal = loadRecords();
    const unsub = subscribeCloudRecords(
      initialLocal,
      (cloudRecords) => {
        setRecords(cloudRecords);
        saveRecords(cloudRecords);
      },
      (status) => setCloudStatus(status)
    );

    const handleOnline = () => setCloudStatus('online');
    const handleOffline = () => setCloudStatus('offline');
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsub();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // PWA install prompt listener
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      showToast('Aplicativo instalado com sucesso!');
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((curr) => (curr === message ? '' : curr));
    }, 3500);
  };

  const cargasEmCampo = records.filter((r) => r.status === 'em_campo');

  const handleOpenNew = (insumo?: InsumoType) => {
    setEditingRecord(null);
    setNextPrefill(null);
    const defaultInsumo: InsumoType =
      insumo ?? (activeTab === 'resumo' ? 'super_simples' : activeTab);
    setModalInitialInsumo(defaultInsumo);
    setModalOpen(true);
  };

  const handleOpenEdit = (record: AplicacaoRecord) => {
    setNextPrefill(null);
    setEditingRecord(record);
    setModalInitialInsumo(record.insumo);
    setModalOpen(true);
  };

  const syncSingleRecordToSheets = async (rec: AplicacaoRecord) => {
    if (!webhookUrl || !isFinalizado(rec)) return;
    const res = await sendRecordToSheetsWebhook(webhookUrl, rec);
    if (res.ok) {
      const marked: AplicacaoRecord = { ...rec, synced: true };
      setRecords((prev) => prev.map((r) => (r.id === rec.id ? marked : r)));
      upsertCloudRecord(marked).catch(() => {});
    }
  };

  const handleSaveRecord = async (
    data: Omit<AplicacaoRecord, 'id' | 'createdAt' | 'synced'>,
    editId?: string
  ) => {
    if (editId) {
      const existing = records.find((r) => r.id === editId);
      const updated: AplicacaoRecord = {
        ...(existing || {
          id: editId,
          createdAt: new Date().toISOString(),
        }),
        ...data,
      };
      setRecords((prev) => {
        const next = prev.map((r) => (r.id === editId ? updated : r));
        saveRecords(next);
        return next;
      });
      upsertCloudRecord(updated).catch(() => {});
      showToast('Lançamento atualizado para todos!');
      return;
    }

    const newRecord: AplicacaoRecord = {
      ...data,
      id: generateId(),
      createdAt: new Date().toISOString(),
      synced: false,
    };

    setRecords((prev) => {
      const next = [newRecord, ...prev];
      saveRecords(next);
      return next;
    });
    upsertCloudRecord(newRecord).catch(() => {});

    const cfg = INSUMO_CONFIGS[data.insumo];
    if (data.status === 'em_campo') {
      showToast(`Hércules pesado (${fmtInt(data.peso)} kg de ${cfg.shortLabel}) — em campo!`);
    } else {
      showToast(`${cfg.shortLabel} salvo na nuvem (${data.setor})!`);
      await syncSingleRecordToSheets(newRecord);
    }
  };

  const handleFinalizeCarga = async (
    id: string,
    ha: number,
    observacao: string,
    startNextWithRegua?: number
  ) => {
    const target = records.find((r) => r.id === id);
    if (!target) return;

    const updated: AplicacaoRecord = {
      ...target,
      ha,
      observacao,
      status: 'finalizado',
    };

    setRecords((prev) => {
      const next = prev.map((r) => (r.id === id ? updated : r));
      saveRecords(next);
      return next;
    });
    upsertCloudRecord(updated).catch(() => {});
    showToast(`Carga finalizada (${fmtNum(ha, 2)} HÁ) e sincronizada!`);
    await syncSingleRecordToSheets(updated);

    if (startNextWithRegua !== undefined) {
      setEditingRecord(null);
      setNextPrefill({
        insumo: target.insumo,
        setor: target.setor,
        regua: startNextWithRegua,
        programado: target.programado,
      });
      setModalInitialInsumo(target.insumo);
      setModalOpen(true);
    }
  };

  const handleDeleteRecord = (id: string) => {
    const rec = records.find((r) => r.id === id);
    if (!rec) return;
    if (
      window.confirm(
        `Excluir o registro de ${INSUMO_CONFIGS[rec.insumo].label} em "${rec.setor}" para todos os usuários?`
      )
    ) {
      setRecords((prev) => {
        const next = prev.filter((r) => r.id !== id);
        saveRecords(next);
        return next;
      });
      deleteCloudRecord(id).catch(() => {});
      showToast('Registro excluído.');
    }
  };

  const handleSaveWebhook = (url: string) => {
    setWebhookUrl(url);
    saveWebhookUrl(url);
  };

  const handleSyncPending = async () => {
    if (!webhookUrl) return;
    const pending = records.filter((r) => isFinalizado(r) && !r.synced);
    for (const rec of pending) {
      await syncSingleRecordToSheets(rec);
    }
  };

  const handleImportRecords = (imported: AplicacaoRecord[]) => {
    const existingIds = new Set(records.map((r) => r.id));
    const newOnes = imported.filter((r) => r && r.id && !existingIds.has(r.id));
    newOnes.forEach((r) => {
      upsertCloudRecord(r).catch(() => {});
    });
    setRecords((prev) => {
      const next = [...newOnes, ...prev];
      saveRecords(next);
      return next;
    });
    showToast(`${newOnes.length} registro(s) enviados para a nuvem!`);
  };

  const navItems: {
    id: TabView;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    count?: number;
  }[] = [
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
      count: records.filter((r) => r.insumo === 'super_simples' && isFinalizado(r)).length,
    },
    {
      id: 'composto',
      label: 'Composto Orgânico',
      shortLabel: 'Composto',
      icon: <Leaf className="w-4 h-4" />,
      count: records.filter((r) => r.insumo === 'composto' && isFinalizado(r)).length,
    },
    {
      id: 'calcario',
      label: 'Calcário',
      shortLabel: 'Calcário',
      icon: <Mountain className="w-4 h-4" />,
      count: records.filter((r) => r.insumo === 'calcario' && isFinalizado(r)).length,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col pb-24 md:pb-10">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-[#1B4332] text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div
            onClick={() => setActiveTab('resumo')}
            className="flex items-center gap-2.5 sm:gap-3 cursor-pointer min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Coffee className="w-5 h-5 text-emerald-200" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-lg font-extrabold tracking-tight leading-tight truncate">
                  Controle de Adubação
                </h1>
                <span
                  title={
                    cloudStatus === 'online'
                      ? 'Sincronizado em tempo real entre todos os aparelhos'
                      : cloudStatus === 'offline'
                      ? 'Sem sinal — salvando localmente para sincronizar depois'
                      : 'Conectando à nuvem...'
                  }
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                    cloudStatus === 'online'
                      ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/30'
                      : cloudStatus === 'offline'
                      ? 'bg-amber-400/20 text-amber-200 border border-amber-400/30'
                      : 'bg-white/10 text-stone-200'
                  }`}
                >
                  {cloudStatus === 'offline' ? (
                    <CloudOff className="w-3 h-3" />
                  ) : (
                    <Cloud className="w-3 h-3" />
                  )}
                  <span className="hidden xs:inline sm:inline">
                    {cloudStatus === 'online'
                      ? 'Nuvem'
                      : cloudStatus === 'offline'
                      ? 'Offline'
                      : '...'}
                  </span>
                </span>
              </div>
              <p className="text-[11px] text-emerald-200 font-medium truncate">
                Café 2026/2027 · Operação Hércules
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!isInstalled && (
              <button
                type="button"
                onClick={() => setInstallModalOpen(true)}
                className="px-2.5 sm:px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Instalar no PC, Android ou iPhone"
              >
                <Download className="w-4 h-4 text-emerald-300" />
                <span className="hidden md:inline">Instalar App</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSyncModalOpen(true)}
              className="px-2.5 sm:px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Exportar Excel / Sincronizar Planilha"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
              <span className="hidden sm:inline">Planilha / Excel</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenNew()}
              className="px-3 sm:px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#102A1F] text-xs sm:text-sm font-extrabold shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Nova Carga</span>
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
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
        {/* ACTIVE HÉRCULES IN FIELD BANNER (Etapa 1 -> Etapa 2) */}
        {cargasEmCampo.length > 0 && (
          <div className="space-y-2.5">
            {cargasEmCampo.map((carga) => {
              const cfg = INSUMO_CONFIGS[carga.insumo];
              const haPrev = carga.programado > 0 ? carga.peso / carga.programado : 0;
              return (
                <div
                  key={carga.id}
                  className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="p-2.5 rounded-xl bg-amber-500 text-white shrink-0">
                      <Tractor className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-200 text-amber-950">
                          Hércules em Campo
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${cfg.badgeBg} ${cfg.badgeText}`}
                        >
                          {cfg.label}
                        </span>
                        <span className="text-xs font-bold text-stone-700">{carga.setor}</span>
                      </div>
                      <p className="text-sm font-semibold text-stone-800 mt-1.5">
                        Peso: <strong className="font-mono-num">{fmtInt(carga.peso)} kg</strong>
                        {carga.regua > 0 && (
                          <>
                            {' · '}Régua: <strong className="font-mono-num">{fmtNum(carga.regua, 1)}</strong>
                          </>
                        )}
                        {carga.programado > 0 && (
                          <>
                            {' · '}Meta:{' '}
                            <strong className="font-mono-num">{fmtInt(carga.programado)} kg/há</strong>
                          </>
                        )}
                        {haPrev > 0 && (
                          <span className="text-stone-500">
                            {' '}(prev. {fmtNum(haPrev, 2)} HÁ)
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDeleteRecord(carga.id)}
                      className="p-2.5 rounded-xl border border-amber-300 text-amber-800 hover:bg-amber-100 cursor-pointer"
                      title="Cancelar esta carga"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setFinalizingRecord(carga)}
                      className="flex-1 sm:flex-none px-4 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-sm shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>Esvaziou → Informar HÁ</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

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
        prefill={nextPrefill}
        onClose={() => {
          setModalOpen(false);
          setNextPrefill(null);
        }}
        onSave={handleSaveRecord}
      />

      <FinalizarCargaModal
        record={finalizingRecord}
        onClose={() => setFinalizingRecord(null)}
        onFinalize={handleFinalizeCarga}
      />

      <SyncExportModal
        isOpen={syncModalOpen}
        records={records.filter(isFinalizado)}
        webhookUrl={webhookUrl}
        onSaveWebhook={handleSaveWebhook}
        onSyncPending={handleSyncPending}
        onImportRecords={handleImportRecords}
        onClose={() => setSyncModalOpen(false)}
      />

      <InstallAppModal
        isOpen={installModalOpen}
        deferredPrompt={deferredPrompt}
        onPromptUsed={() => setDeferredPrompt(null)}
        onClose={() => setInstallModalOpen(false)}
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

import React, { useState } from 'react';
import {
  X,
  Download,
  Smartphone,
  Monitor,
  Share,
  PlusSquare,
  MoreVertical,
  Copy,
  Check,
  CheckCircle2,
} from 'lucide-react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface InstallAppModalProps {
  isOpen: boolean;
  deferredPrompt: BeforeInstallPromptEvent | null;
  onPromptUsed: () => void;
  onClose: () => void;
}

export const InstallAppModal: React.FC<InstallAppModalProps> = ({
  isOpen,
  deferredPrompt,
  onPromptUsed,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [installing, setInstalling] = useState(false);

  if (!isOpen) return null;

  const appUrl = window.location.href;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

  const handleNativeInstall = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        onPromptUsed();
        onClose();
      }
    } finally {
      setInstalling(false);
    }
  };

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(appUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg max-h-[92vh] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-[#1B4332] text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-white/15">
              <Download className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-emerald-200 font-bold">
                PC · Android · iPhone
              </p>
              <h2 className="text-lg font-extrabold leading-tight">
                Instalar Aplicativo
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          {/* 1-Click Native Install (PC Chrome/Edge & Android Chrome) */}
          {deferredPrompt && (
            <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-400 p-4 space-y-3">
              <div className="flex items-center gap-2 text-emerald-900 font-extrabold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Instalação rápida disponível neste aparelho!</span>
              </div>
              <button
                type="button"
                disabled={installing}
                onClick={handleNativeInstall}
                className="w-full py-3.5 px-4 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] text-white font-extrabold text-base shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-5 h-5" />
                <span>{installing ? 'Instalando...' : 'Instalar Agora neste Aparelho'}</span>
              </button>
            </div>
          )}

          {/* Share link to operator phones */}
          <div className="rounded-2xl border border-stone-200 p-4 space-y-2.5 bg-stone-50">
            <p className="text-xs font-extrabold uppercase tracking-wider text-stone-600">
              Enviar para o celular do operador (WhatsApp)
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={appUrl}
                className="flex-1 px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs font-mono-num text-stone-700"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold hover:bg-stone-800 flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copiado!' : 'Copiar Link'}
              </button>
            </div>
          </div>

          {/* Step-by-step per platform */}
          <div className="space-y-3">
            {/* iPhone */}
            <div
              className={`rounded-2xl border p-4 space-y-2 ${
                isIOS ? 'border-[#1B4332] bg-emerald-50/40' : 'border-stone-200'
              }`}
            >
              <div className="flex items-center gap-2 font-extrabold text-stone-900 text-sm">
                <Smartphone className="w-4 h-4 text-[#1B4332]" />
                <span>No iPhone (Safari)</span>
              </div>
              <ol className="text-xs text-stone-600 space-y-1.5 pl-4 list-decimal">
                <li>
                  Abra o link no navegador <strong>Safari</strong>.
                </li>
                <li className="flex items-center gap-1 flex-wrap">
                  <span>Toque no botão</span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-stone-200 text-stone-800 font-bold">
                    <Share className="w-3 h-3" /> Compartilhar
                  </span>
                  <span>na barra inferior.</span>
                </li>
                <li className="flex items-center gap-1 flex-wrap">
                  <span>Role para baixo e toque em</span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-stone-200 text-stone-800 font-bold">
                    <PlusSquare className="w-3 h-3" /> Adicionar à Tela de Início
                  </span>
                  <span>→ <strong>Adicionar</strong>.</span>
                </li>
              </ol>
            </div>

            {/* Android */}
            <div className="rounded-2xl border border-stone-200 p-4 space-y-2">
              <div className="flex items-center gap-2 font-extrabold text-stone-900 text-sm">
                <Smartphone className="w-4 h-4 text-emerald-700" />
                <span>No Android (Chrome)</span>
              </div>
              <ol className="text-xs text-stone-600 space-y-1.5 pl-4 list-decimal">
                <li>
                  Abra o link no <strong>Google Chrome</strong> e toque em <strong>Instalar App</strong> no topo.
                </li>
                <li className="flex items-center gap-1 flex-wrap">
                  <span>Ou toque nos 3 pontinhos</span>
                  <span className="inline-flex items-center px-1 py-0.5 rounded bg-stone-200 text-stone-800 font-bold">
                    <MoreVertical className="w-3 h-3" />
                  </span>
                  <span>→ <strong>Instalar aplicativo</strong> (ou <em>Adicionar à tela inicial</em>).</span>
                </li>
              </ol>
            </div>

            {/* PC */}
            <div className="rounded-2xl border border-stone-200 p-4 space-y-2">
              <div className="flex items-center gap-2 font-extrabold text-stone-900 text-sm">
                <Monitor className="w-4 h-4 text-blue-700" />
                <span>No Computador (Windows / Mac)</span>
              </div>
              <ol className="text-xs text-stone-600 space-y-1.5 pl-4 list-decimal">
                <li>
                  Abra no <strong>Google Chrome</strong> ou <strong>Microsoft Edge</strong>.
                </li>
                <li>
                  Clique no botão <strong>Instalar App</strong> aqui no topo (ou no ícone de computador/download no canto direito da barra de endereço).
                </li>
                <li>
                  O app cria um atalho na <strong>Área de Trabalho</strong> e abre como programa próprio!
                </li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

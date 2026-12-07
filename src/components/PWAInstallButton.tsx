import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, ExternalLink, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  fullWidth?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  fullWidth = false,
}) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    if (!showGuideModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowGuideModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuideModal]);

  if (isInstalled) {
    return null;
  }

  const appOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';

  const handleDownloadWindowsLauncher = () => {
    const targetUrl = window.location.origin + window.location.pathname;
    const cmdContent = [
      '@echo off',
      'title Dungeon Tool Desktop',
      `set "APP_URL=${targetUrl}"`,
      'where msedge >nul 2>nul && (start "" msedge --app="%APP_URL%" & exit /b)',
      'where chrome >nul 2>nul && (start "" chrome --app="%APP_URL%" & exit /b)',
      'start "" "%APP_URL%"',
    ].join('\r\n');

    const blob = new Blob([cmdContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Dungeon-Tool-Desktop.cmd';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  const modalContent =
    showGuideModal && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setShowGuideModal(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Desktop-App installieren oder herunterladen"
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-[#161B22] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    Als Desktop-App starten (ohne Node.js)
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Du brauchst kein Node.js zu installieren — die App läuft direkt als eigenständiges Windows-Fenster.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Fenster schließen"
                  onClick={() => setShowGuideModal(false)}
                  className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isIOS ? (
                <div className="mt-4 space-y-2 rounded-xl border border-slate-800 bg-[#0D1015] p-4 text-xs text-slate-300">
                  <p className="font-semibold text-[#F5D08A]">Installation auf iPhone / iPad:</p>
                  <p>1. Tippe unten/oben in Safari auf das <strong>Teilen</strong>-Symbol.</p>
                  <p>2. Wähle <strong>Zum Home-Bildschirm</strong>.</p>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  <div className="space-y-2.5 rounded-xl border border-[#D4A14B]/35 bg-[#0D1015] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F5D08A]">
                        Empfohlen: Echte Desktop-App (Edge / Chrome)
                      </span>
                      <span className="rounded border border-emerald-800/60 bg-emerald-950/70 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
                        Offline-fähig
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-300">
                      {isInIframe
                        ? 'Öffne die App zuerst im eigenen Browser-Tab. Klicke dort oben rechts in der Adressleiste auf das Installieren-Symbol (oder auf „Desktop-App installieren“).'
                        : 'Klicke in Chrome oder Edge oben rechts in der Adressleiste auf das App-Installieren-Symbol (oder Menü → Apps → Diese Seite als App installieren).'}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Danach bekommst du ein eigenes Desktop-Icon, Startmenü-Eintrag und ein Fenster ohne Browser-Leiste — genau wie eine .exe.
                    </p>
                    {isInIframe && (
                      <a
                        href={appOrigin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-[#D4A14B] px-3 text-xs font-semibold text-[#0D1015] hover:bg-[#E0B15E]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Im neuen Browser-Tab öffnen zum Installieren
                      </a>
                    )}
                  </div>

                  <div className="space-y-2.5 rounded-xl border border-slate-800 bg-[#0D1015] p-4">
                    <div className="text-xs font-semibold text-slate-200">
                      Alternative: Windows-Desktop-Starter (.cmd)
                    </div>
                    <p className="text-xs leading-relaxed text-slate-400">
                      Lädt eine kleine Start-Datei für deinen Desktop herunter. Ein Doppelklick öffnet das Tool direkt im App-Fenster über Edge oder Chrome — ohne Node.js.
                    </p>
                    <button
                      type="button"
                      onClick={handleDownloadWindowsLauncher}
                      className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#161B22] px-3 text-xs font-medium text-slate-200 hover:border-[#D4A14B] hover:text-white"
                    >
                      <Download className="h-3.5 w-3.5 text-[#D4A14B]" />
                      Dungeon-Tool-Desktop.cmd herunterladen
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="h-8 rounded-lg border border-slate-700 bg-[#0D1015] px-4 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white"
                >
                  Schließen
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="App ohne Node.js als eigenständiges Desktop-Fenster installieren oder herunterladen"
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#0D1015] text-xs font-medium text-slate-300 transition-colors hover:border-[#D4A14B] hover:text-white whitespace-nowrap ${
          fullWidth ? 'h-8 w-full px-3' : 'h-9 px-3 shrink-0'
        }`}
      >
        <Download className="h-3.5 w-3.5 text-[#D4A14B]" />
        <span>{isInstallable ? 'App installieren' : 'Download'}</span>
      </button>
      {modalContent}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-500/50 bg-[#161B22]/95 px-3 py-1.5 text-xs font-medium text-amber-300 shadow-xl backdrop-blur-sm">
      <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
      Offline-Modus — Zwischengespeicherte Daten aktiv
    </div>
  );
};

import React, { useState } from 'react';
import { Check, Copy, Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Suppress install UI once running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const currentUrl =
    typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopyUrl = async () => {
    if (!currentUrl || typeof navigator === 'undefined' || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard write restrictions inside iframes
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-[#E4E7EC] p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-sm font-semibold text-[#111318] truncate">
              Install ToneDeck
            </p>
            <p className="text-xs text-[#5C6470] truncate">
              Offline-ready PWA &amp; Android APK compatible
            </p>
          </div>
        </div>

        {isInstallable ? (
          <button
            type="button"
            onClick={() => void install()}
            className="min-h-[44px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Install App</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            className="min-h-[44px] px-3.5 rounded-xl border border-[#E4E7EC] bg-[#F8F9FB] hover:bg-[#EFF2F6] text-[#111318] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            {isIOS ? 'Install on iOS' : 'Phone & APK'}
          </button>
        )}
      </div>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111318]/45 backdrop-blur-[2px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuideModal(false);
          }}
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-[#E4E7EC] overflow-hidden">
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E4E7EC]">
              <h3
                id="install-guide-title"
                className="font-display text-base font-semibold text-[#111318]"
              >
                {isIOS ? 'Install on iPhone / iPad' : 'Install on Phone or Build APK'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close install instructions"
                className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-[#5C6470] hover:text-[#111318] hover:bg-[#F4F5F7] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4 text-sm text-[#475467]">
              {isIOS ? (
                <ol className="list-decimal list-inside space-y-2">
                  <li>
                    Tap the <strong className="text-[#111318]">Share</strong> button in
                    Safari&apos;s toolbar.
                  </li>
                  <li>
                    Scroll down and tap{' '}
                    <strong className="text-[#111318]">Add to Home Screen</strong>.
                  </li>
                  <li>
                    Tap <strong className="text-[#111318]">Add</strong> to launch
                    ToneDeck full-screen with offline support.
                  </li>
                </ol>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <p className="font-semibold text-[#111318]">
                      Option 1 — Direct Phone Install (Android Chrome)
                    </p>
                    <p className="text-xs leading-relaxed">
                      Open your shared app URL in Chrome on your Android phone, then tap
                      the menu (<strong className="text-[#111318]">⋮</strong>) →{' '}
                      <strong className="text-[#111318]">Install app</strong>.
                    </p>
                  </div>

                  <div className="space-y-1.5 pt-3 border-t border-[#ECEEF2]">
                    <p className="font-semibold text-[#111318]">
                      Option 2 — Package as an Android APK
                    </p>
                    <p className="text-xs leading-relaxed">
                      ToneDeck now includes a compliant Web App Manifest, offline
                      Service Worker, and maskable PNG icons. Paste your deployed URL
                      into <strong className="text-[#111318]">pwabuilder.com</strong> →{' '}
                      <strong className="text-[#111318]">Package for Stores</strong> →{' '}
                      <strong className="text-[#111318]">Android</strong> to download a
                      signed test <code className="font-mono text-[11px]">.apk</code>.
                    </p>
                  </div>

                  {currentUrl && (
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyUrl()}
                        className="w-full min-h-[44px] px-4 rounded-xl border border-[#D8DDE6] bg-[#F8F9FB] hover:bg-[#EFF2F6] text-xs font-semibold text-[#111318] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        {copiedUrl ? (
                          <>
                            <Check className="w-4 h-4 text-[#2563EB]" />
                            <span>App URL Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4 text-[#5C6470]" />
                            <span>Copy App URL</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="px-6 py-4 bg-[#F8F9FB] border-t border-[#E4E7EC]">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#111318] hover:bg-[#1F242D] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

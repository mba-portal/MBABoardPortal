"use client";

import { useEffect, useState } from "react";
import { X, Share, PlusSquare, Download } from "lucide-react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "tb-install-dismissed";

// Mobile-only install affordance. No auto pop-up: a small pill above the
// bottom-nav Settings corner. Hidden entirely on desktop (md:hidden) and
// once the app is already installed.
export function InstallBanner() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showIosHelp, setShowIosHelp] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone || localStorage.getItem(DISMISS_KEY)) return;

    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    setIsIos(ios);
    if (ios) {
      setVisible(true);
      return;
    }
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setVisible(false);
  };

  return (
    <div className="md:hidden fixed right-3 bottom-[76px] z-40 flex flex-col items-end gap-2 pb-[env(safe-area-inset-bottom)]">
      {showIosHelp && (
        <div className="bg-navy-800 text-white rounded-2xl shadow-2xl border border-navy-600 p-4 max-w-[260px]">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-bold">Add to Home Screen</p>
            <button onClick={dismiss} aria-label="Dismiss" className="text-navy-300 hover:text-white">
              <X size={16} />
            </button>
          </div>
          <p className="text-xs text-navy-200 mt-1.5 leading-relaxed">
            Tap <Share size={13} className="inline -mt-0.5" /> <span className="font-semibold">Share</span> in
            Safari, then <PlusSquare size={13} className="inline -mt-0.5" />{" "}
            <span className="font-semibold">Add to Home Screen</span>.
          </p>
        </div>
      )}
      <button
        onClick={async () => {
          if (isIos) {
            setShowIosHelp((v) => !v);
            return;
          }
          if (!deferred) return;
          await deferred.prompt();
          const { outcome } = await deferred.userChoice;
          if (outcome === "accepted") setVisible(false);
          else dismiss();
        }}
        className="inline-flex items-center gap-2 bg-navy-800 text-white text-xs font-semibold rounded-full pl-3.5 pr-4 h-11 shadow-xl border border-navy-600 active:scale-95 transition-transform"
        aria-label="Install MBA Board app"
      >
        <span className="bg-gold-400 text-navy-900 rounded-full p-1"><Download size={13} /></span>
        Install App
      </button>
    </div>
  );
}

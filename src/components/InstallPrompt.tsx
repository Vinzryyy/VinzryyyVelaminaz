import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;

export function InstallPrompt() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      // "Add to Home Screen" is for phones and tablets. On a laptop the pill only
      // covers the page, and the address bar already has its own install button.
      if (!window.matchMedia("(pointer: coarse)").matches) return;
      e.preventDefault();
      deferredPrompt = e as BeforeInstallPromptEvent;
      // Only show if user hasn't dismissed before
      if (!sessionStorage.getItem("pwa-dismissed")) {
        setShow(true);
      }
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!show) return null;

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShow(false);
    }
    deferredPrompt = null;
  };

  const handleDismiss = () => {
    setShow(false);
    sessionStorage.setItem("pwa-dismissed", "1");
  };

  return (
    <div className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 mx-auto w-fit animate-[fade-up_0.3s_ease-out]">
      <div className="flex items-center gap-3 rounded-full border border-hairline bg-card py-1 pl-5 pr-1 shadow-lg shadow-black/50">
        <span className="text-sm text-ink">Add to Home Screen</span>
        <button
          onClick={handleInstall}
          className="min-h-11 rounded-full bg-bloom px-5 text-sm font-semibold text-sumi transition-colors hover:bg-sakura"
        >
          Install
        </button>
        <button
          onClick={handleDismiss}
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:text-ink"
          aria-label="Dismiss install prompt"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

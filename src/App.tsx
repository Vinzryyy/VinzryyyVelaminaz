import { lazy, Suspense, useEffect, useState } from "react";
import { Routes, Route, useLocation, useNavigationType } from "react-router";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SeasonalEffects } from "@/components/SeasonalEffects";
import { SealSplash } from "@/components/SealSplash";
import { EdgeLabel } from "@/components/EdgeLabel";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { InstallPrompt } from "@/components/InstallPrompt";
import { trackPageView } from "@/lib/analytics";
import { useScrollMemory } from "@/lib/scroll";
import { whenIdle } from "@/lib/whenIdle";
import { PAGES, preloadEverything } from "@/pages";

const NotFound = lazy(() => import("@/pages/NotFound"));
const Admin = lazy(() => import("@/pages/Admin"));

// SHA-256 hash of the admin path (without leading slash) so the URL isn't visible in source
const ADMIN_PATH_HASH = "967d2fa83ac1a3eb2e824fe723b21ce38581d0db7f9fe80a657af2c2e70fc022";

async function checkAdminPath(path: string): Promise<boolean> {
  const segment = path.replace(/^\//, "");
  if (!segment) return false;
  const data = new TextEncoder().encode(segment);
  const buf = await crypto.subtle.digest("SHA-256", data);
  const hex = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  return hex === ADMIN_PATH_HASH;
}

/** How long the old page takes to fade out (`.page-exit` in index.css). */
const EXIT_MS = 120;

function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-bloom/30 border-t-crimson" />
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const [isAdminPath, setIsAdminPath] = useState(false);

  // Check if current path is the admin route (hash-verified)
  useEffect(() => {
    checkAdminPath(location.pathname).then(setIsAdminPath);
  }, [location.pathname]);

  // Once the first page stands, fetch the rest, so that a tap opens it without waiting
  useEffect(() => whenIdle(preloadEverything), []);

  // What's on screen. Filters and photos on the same page follow the address at
  // once; another page waits until the old one has faded out.
  const [shown, setShown] = useState({ location, type: navigationType });
  const leaving = location.pathname !== shown.location.pathname;
  if (!leaving && location !== shown.location) setShown({ location, type: navigationType });
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setShown({ location, type: navigationType }), EXIT_MS);
    return () => clearTimeout(timer);
  }, [leaving, location, navigationType]);
  const displayLocation = shown.location;

  useScrollMemory(displayLocation, shown.type);

  // Track page views
  useEffect(() => {
    trackPageView(displayLocation.pathname);
  }, [displayLocation.pathname]);

  return (
    <div className="min-h-screen bg-sumi font-sans text-ink antialiased">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-bloom focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-sumi"
      >
        Skip to content
      </a>
      <SealSplash />
      <SeasonalEffects />
      <Nav />
      <EdgeLabel />
      <main id="main-content">
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <div key={displayLocation.pathname} className={leaving ? "page-exit" : "page-enter"}>
              <Routes location={displayLocation}>
                {PAGES.map(({ path, Page }) => (
                  <Route key={path} path={path} element={<Page />} />
                ))}
                {isAdminPath && <Route path={displayLocation.pathname} element={<Admin />} />}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </div>
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <InstallPrompt />
    </div>
  );
}

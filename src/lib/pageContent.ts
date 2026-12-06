/**
 * Editable page text (hero, profile, contact).
 *
 * What every visitor sees comes from src/content/page.ts. The admin's Page
 * editor saves a draft in this browser's localStorage, and the draft shows
 * only in this browser until "Publish to GitHub" (Export tab) commits it to
 * page.ts along with the events. Before, the text was never published at
 * all: an edit showed on the laptop it was made on and nowhere else.
 */

import { page as publishedPage } from "@/content/page";

const STORAGE_KEY = "vinzryyy-page-content";

export interface PageContent {
  hero: {
    tagline: string;
    verticalKanji: string;
    nameLine1: string;
    nameLine2: string;
  };
  profile: {
    sectionLabel: string;
    bio: string;
    quote: string;
  };
  contact: {
    label: string;
    heading: string;
    description: string;
    email: string;
    instagramUrl: string;
    instagramHandle: string;
  };
  // NOTE: email is kept in the type for backwards compatibility with saved
  // drafts, but it isn't shown on the site and isn't published (see pageToCode).
}

type Section = keyof PageContent;
const SECTIONS: Section[] = ["hero", "profile", "contact"];

/** Used for any field page.ts lacks, so an older or partial file still renders. */
const FALLBACK: PageContent = {
  hero: {
    tagline: "A fan with a camera, capturing the energy and emotion of live events — one frame at a time.",
    verticalKanji: "写真記録",
    nameLine1: "Vinzryyy",
    nameLine2: "Saga",
  },
  profile: {
    sectionLabel: "Profile",
    bio: "",
    quote: "",
  },
  contact: {
    label: "Get in Touch",
    heading: "Say hello",
    description: "",
    email: "",
    instagramUrl: "https://instagram.com/VinzryyySaga",
    instagramHandle: "@VinzryyySaga",
  },
};

/** Drops null/undefined so a missing field falls back instead of blanking. */
function strip(obj: unknown): Record<string, unknown> {
  if (!obj || typeof obj !== "object") return {};
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v != null));
}

function merge(base: PageContent, over: unknown): PageContent {
  const o = (over && typeof over === "object" ? over : {}) as Record<string, unknown>;
  return {
    hero: { ...base.hero, ...strip(o.hero) },
    profile: { ...base.profile, ...strip(o.profile) },
    contact: { ...base.contact, ...strip(o.contact) },
  } as PageContent;
}

/** The published text, as every visitor sees it. */
export const defaultContent: PageContent = merge(FALLBACK, publishedPage);

function sameText(a: PageContent, b: PageContent): boolean {
  return SECTIONS.every((s) =>
    Object.keys({ ...a[s], ...b[s] }).every(
      (k) => k === "email" || (a[s] as Record<string, string>)[k] === (b[s] as Record<string, string>)[k],
    ),
  );
}

function readDraft(): PageContent | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    const draft = merge(defaultContent, JSON.parse(saved));
    // Once a draft has been published it's no longer a draft. The email is
    // never published, so a draft that holds one stays (for the email).
    if (sameText(draft, defaultContent) && !draft.contact.email) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return draft;
  } catch {
    return null;
  }
}

/** The text to show: this browser's draft if there is one, else the published text. */
export function getPageContent(): PageContent {
  return readDraft() ?? merge(defaultContent, {});
}

/** True when this browser holds text edits that visitors don't see yet (the email never publishes). */
export function hasUnpublishedPageContent(): boolean {
  const draft = readDraft();
  return draft !== null && !sameText(draft, defaultContent);
}

export function savePageContent(content: PageContent) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
}

/** Throws the draft away, back to the published text. */
export function resetPageContent() {
  localStorage.removeItem(STORAGE_KEY);
}

export const PAGE_FILE_PATH = "src/content/page.ts";

/**
 * The source of src/content/page.ts for this text. Email is left empty: it
 * isn't shown on the site, and published text ends up in public files.
 */
export function pageToCode(content: PageContent): string {
  const published = merge(FALLBACK, content);
  published.contact = { ...published.contact, email: "" };
  return [
    `import type { PageContent } from "@/lib/pageContent";`,
    ``,
    `// The page text every visitor sees (hero, profile, contact).`,
    `// The admin's "Publish to GitHub" button rewrites this file, together with events.ts.`,
    `export const page: PageContent = ${JSON.stringify(published, null, 2)};`,
    ``,
  ].join("\n");
}

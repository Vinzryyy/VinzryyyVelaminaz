import { describe, it, expect } from "vitest";
import {
  defaultContent,
  getPageContent,
  hasUnpublishedPageContent,
  pageToCode,
  savePageContent,
} from "@/lib/pageContent";
import { page } from "@/content/page";

describe("publishing page text", () => {
  it("writes page.ts without the email", () => {
    const code = pageToCode({ ...defaultContent, contact: { ...defaultContent.contact, email: "me@example.com" } });
    expect(code).toContain("export const page: PageContent");
    expect(code).not.toContain("me@example.com");
    expect(code).toContain('"email": ""');
  });

  it("writes text that reads back the same", () => {
    const edited = { ...defaultContent, hero: { ...defaultContent.hero, tagline: 'A "quoted" tagline' } };
    const json = pageToCode(edited).split("export const page: PageContent = ")[1].replace(/;\s*$/, "");
    expect(JSON.parse(json).hero.tagline).toBe('A "quoted" tagline');
  });

  it("serves the published file to visitors", () => {
    expect(getPageContent().hero.tagline).toBe(page.hero.tagline);
    expect(hasUnpublishedPageContent()).toBe(false);
  });

  it("marks a text edit as unpublished until it's published", () => {
    savePageContent({ ...defaultContent, profile: { ...defaultContent.profile, bio: "New bio" } });
    expect(hasUnpublishedPageContent()).toBe(true);
  });

  it("drops a draft once it matches what's published", () => {
    savePageContent({ ...defaultContent });
    expect(hasUnpublishedPageContent()).toBe(false);
    expect(localStorage.getItem("vinzryyy-page-content")).toBeNull();
  });

  it("keeps an email-only draft without calling it unpublished", () => {
    savePageContent({ ...defaultContent, contact: { ...defaultContent.contact, email: "me@example.com" } });
    expect(getPageContent().contact.email).toBe("me@example.com");
    expect(hasUnpublishedPageContent()).toBe(false);
  });
});

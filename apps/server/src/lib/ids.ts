import { customAlphabet } from "nanoid";

const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const idGen = customAlphabet(ALPHABET, 12);

export const newId = () => idGen();

export const RESERVED_SLUGS = new Set([
  "new", "popular", "all", "home", "create", "settings",
  "admin", "mod", "moderation", "n", "u", "user", "users",
  "api", "media", "static", "public", "assets", "login", "logout",
  "signup", "signin", "register", "about", "help", "support",
]);

const NICHE_RE = /^[a-z0-9_]{3,21}$/;
const HANDLE_RE = /^[a-z0-9_]{3,20}$/;

export function validateNicheSlug(slug: string): string {
  const lower = slug.toLowerCase();
  if (!NICHE_RE.test(lower)) throw new Error("Slug must be 3-21 chars, lowercase letters/numbers/_");
  if (RESERVED_SLUGS.has(lower)) throw new Error("That slug is reserved");
  return lower;
}

export function validateHandle(handle: string): string {
  const lower = handle.toLowerCase();
  if (!HANDLE_RE.test(lower)) throw new Error("Handle must be 3-20 chars, lowercase letters/numbers/_");
  if (RESERVED_SLUGS.has(lower)) throw new Error("That handle is reserved");
  return lower;
}

/** URL slug from a post title, max 60 chars, lowercase, dash-separated. */
export function postSlugFromTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "post";
}

import type { BetriebArt } from "./types";

export const BETRIEB_ARTEN: { value: BetriebArt; label: string }[] = [
  { value: "freiberuflich", label: "Freiberuflich" },
  { value: "gewerblich", label: "Gewerblich" },
];

export const DEFAULT_BETRIEB_NAME = "Mein Betrieb";

/** Cookie, das den zuletzt gewählten Betrieb merkt */
export const BETRIEB_COOKIE = "nexteuer-betrieb";

/** Merkt den Betrieb für Buchungen und Profil. */
export function rememberBetrieb(id: string) {
  try {
    document.cookie = `${BETRIEB_COOKIE}=${encodeURIComponent(id)}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // Cookies nicht verfügbar
  }
}

function pageHref(path: "/" | "/profil" | "/anlagen", betriebId: string | undefined, jahr: number): string {
  const params = new URLSearchParams();
  if (betriebId) params.set("betrieb", betriebId);
  params.set("jahr", String(jahr));
  return `${path}?${params.toString()}`;
}

export function buchungenHref(betriebId: string | undefined, jahr: number): string {
  return pageHref("/", betriebId, jahr);
}

export function anlagenHref(betriebId: string | undefined, jahr: number): string {
  return pageHref("/anlagen", betriebId, jahr);
}

export function profilHref(betriebId: string | undefined, jahr: number): string {
  return pageHref("/profil", betriebId, jahr);
}

/**
 * Where to show a booking after it was saved.
 * Staying in the same business and year needs no navigation.
 */
export function savedBuchungHref(
  currentBusinessId: string,
  currentYear: number,
  targetBusinessId: string,
  datum: string,
): string | null {
  const year = Number(datum.slice(0, 4));
  const targetYear = Number.isInteger(year) ? year : currentYear;
  if (targetBusinessId === currentBusinessId && targetYear === currentYear) return null;
  return buchungenHref(targetBusinessId, targetYear);
}

export function betriebArtLabel(art: BetriebArt): string {
  return art === "gewerblich" ? "Gewerblich" : "Freiberuflich";
}

/** Dateiname-tauglicher Kurzname, z. B. „Büro Müller“ → „buero-mueller“ */
export function businessSlug(name: string): string {
  const slug = name
    .toLocaleLowerCase("de")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return slug || "betrieb";
}

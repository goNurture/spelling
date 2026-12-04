// Nurture product copy is written once, in British spelling. This module turns
// it into American spelling for people in the United States, from the one word
// list in dictionary/source.json, so every app spells the same word the same
// way.
//
// It is for OUR copy only: labels, headings, messages, emails. Never run it
// over what people wrote themselves (session titles, answers, comments), and
// never over identifiers, URLs or stored values.

import { AMERICAN_SPELLING_COUNTRIES, WORDS } from "./dictionary.generated.js";

/** British (the source spelling) or American. */
export type Spelling = "en-GB" | "en-US";

export const BRITISH: Spelling = "en-GB";
export const AMERICAN: Spelling = "en-US";

/** What anyone gets when nothing says otherwise: the spelling copy is written in. */
export const DEFAULT_SPELLING: Spelling = BRITISH;

/** Cookie a person's own choice is kept in, on sites without a profile. */
export const SPELLING_COOKIE = "nurture_spelling";

const AMERICAN_COUNTRIES: ReadonlySet<string> = new Set(AMERICAN_SPELLING_COUNTRIES);

// A run of letters. A word that is part of a path, address, file name or
// identifier ("/organisation", "colour_id", "theme.colour", "a@centre.org") is
// left alone: see isStandalone.
const LETTERS = /\p{L}+/gu;
const JOINED_BEFORE = /[\p{L}\p{N}_/@.\\#$]/u;
const JOINED_AFTER = /[\p{N}_/@\\]/u;
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

function isStandalone(text: string, start: number, end: number): boolean {
  const before = text[start - 1];
  const after = text[end];
  if (before !== undefined && JOINED_BEFORE.test(before)) return false;
  if (after === undefined) return true;
  if (JOINED_AFTER.test(after)) return false;
  // "organisation.name" is a property path; "organisation." ends a sentence.
  if (after === "." && LETTER_OR_DIGIT.test(text[end + 1] ?? "")) return false;
  return true;
}

function eachWord(text: string, visit: (word: string, start: number, end: number) => void): void {
  for (const match of text.matchAll(LETTERS)) {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    if (isStandalone(text, start, end)) visit(match[0], start, end);
  }
}

function matchCase(source: string, target: string): string {
  if (source === source.toLowerCase()) return target;
  if (source === source.toUpperCase() && source.length > 1) return target.toUpperCase();
  if (source[0] === source[0].toUpperCase()) {
    return target[0].toUpperCase() + target.slice(1);
  }
  return target;
}

/** American spelling of one word, or undefined when it is spelled the same. */
export function americanWord(word: string): string | undefined {
  const american = WORDS[word.toLowerCase()];
  return american === undefined ? undefined : matchCase(word, american);
}

/** True when `text` holds a word that is spelled differently in American. */
export function hasBritishSpelling(text: string): boolean {
  let found = false;
  eachWord(text, (word) => {
    if (!found && WORDS[word.toLowerCase()] !== undefined) found = true;
  });
  return found;
}

/** `text` in American spelling. Case is kept: "Colour", "COLOUR", "colour". */
export function americanize(text: string): string {
  let out = "";
  let last = 0;
  eachWord(text, (word, start, end) => {
    const american = americanWord(word);
    if (american === undefined) return;
    out += text.slice(last, start) + american;
    last = end;
  });
  return last === 0 ? text : out + text.slice(last);
}

/** `text` in the given spelling. British text is returned unchanged. */
export function spell(text: string, spelling: Spelling): string {
  return spelling === AMERICAN ? americanize(text) : text;
}

/**
 * Every string in a plain object or array of copy, respelled; anything else
 * (functions, numbers, class instances) is kept as it is. For a module of copy
 * such as a wording table, chosen once per page. Never for data people wrote.
 */
export function spellDeep<T>(value: T, spelling: Spelling): T {
  if (spelling !== AMERICAN) return value;
  if (typeof value === "string") return americanize(value) as T;
  if (Array.isArray(value)) return value.map((item) => spellDeep(item, spelling)) as T;
  if (value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, spellDeep(item, spelling)]),
    ) as T;
  }
  return value;
}

/**
 * `spell` bound to one spelling. Call it on a string, or use it as a template
 * tag, which respells only the text you wrote and never the values put into
 * it, so a name or title someone typed is left as they typed it:
 *
 *   sp("Organisation settings")
 *   sp`Ask your organisation's admin to add ${orgName}.`
 */
export interface Speller {
  (text: string): string;
  (strings: TemplateStringsArray, ...values: unknown[]): string;
}

export function speller(spelling: Spelling): Speller {
  const respell = spelling === AMERICAN ? americanize : identity;
  return ((first: string | TemplateStringsArray, ...values: unknown[]) => {
    if (typeof first === "string") return respell(first);
    let out = respell(first[0]);
    for (let i = 0; i < values.length; i += 1) {
      out += String(values[i]) + respell(first[i + 1]);
    }
    return out;
  }) as Speller;
}

function identity(text: string): string {
  return text;
}

/** A stored or submitted value as a Spelling, or undefined when it is not one. */
export function parseSpelling(value: unknown): Spelling | undefined {
  if (typeof value !== "string") return undefined;
  const v = value.trim().toLowerCase().replace("_", "-");
  if (v === "en-us" || v === "us" || v === "american") return AMERICAN;
  if (v === "en-gb" || v === "gb" || v === "uk" || v === "british") return BRITISH;
  return undefined;
}

/** The spelling people in a country read: American in the US and its territories. */
export function spellingForCountry(country: string | null | undefined): Spelling | undefined {
  if (!country) return undefined;
  const code = country.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return undefined;
  return AMERICAN_COUNTRIES.has(code) ? AMERICAN : BRITISH;
}

export interface SpellingInputs {
  /** The person's own choice, from their preferences or the spelling cookie. Wins. */
  choice?: unknown;
  /**
   * Countries in the order they should be trusted, most first: usually the
   * organisation's country, then the person's profile country, then the
   * country the request comes from (cf-ipcountry / x-vercel-ip-country).
   * The first valid one decides.
   */
  countries?: ReadonlyArray<string | null | undefined>;
  /** When nothing above decides, e.g. the deployment's own default. */
  fallback?: Spelling;
}

/** The one rule every app uses to pick a spelling. */
export function resolveSpelling({ choice, countries = [], fallback }: SpellingInputs): Spelling {
  const chosen = parseSpelling(choice);
  if (chosen) return chosen;
  for (const country of countries) {
    const spelling = spellingForCountry(country);
    if (spelling) return spelling;
  }
  return fallback ?? DEFAULT_SPELLING;
}

/** Country headers set by the edge in front of an app, in the order we trust them. */
export const COUNTRY_HEADERS = ["cf-ipcountry", "x-vercel-ip-country", "x-country-code"] as const;

/** The request's country from edge headers, or undefined. Works with Headers or a plain object. */
export function countryFromHeaders(
  headers: { get(name: string): string | null } | Record<string, string | string[] | undefined>,
): string | undefined {
  for (const name of COUNTRY_HEADERS) {
    const raw =
      typeof (headers as Headers).get === "function"
        ? (headers as Headers).get(name)
        : (headers as Record<string, string | string[] | undefined>)[name];
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (value && /^[A-Za-z]{2}$/.test(value.trim()) && !/^(XX|T1)$/i.test(value.trim())) {
      return value.trim().toUpperCase();
    }
  }
  return undefined;
}

/**
 * The country an organisation's email domain names, when its ending says so:
 * "school.nsw.edu.au" → AU, "school.co.uk" → GB, "district.k12.ca.us" or a
 * ".edu" → US. Undefined for ".com", ".org" and other endings that name no
 * country.
 */
export function countryFromDomain(domain: string | null | undefined): string | undefined {
  const labels = (domain ?? "").trim().toLowerCase().replace(/\.$/, "").split(".");
  const last = labels.at(-1) ?? "";
  if (labels.length < 2) return undefined;
  if (last === "edu") return "US";
  if (last === "uk") return "GB";
  return /^[a-z]{2}$/.test(last) ? last.toUpperCase() : undefined;
}

/**
 * The country in a locale tag, when it has one: "en-US" → US, "en_au" → AU,
 * "en" → undefined. For a platform's own locale setting, such as Microsoft
 * Teams' context.app.locale, an LTI launch's locale or navigator.language.
 */
export function countryFromLocale(locale: string | null | undefined): string | undefined {
  const parts = (locale ?? "").trim().split(/[-_]/);
  const region = parts.slice(1).find((part) => /^[A-Za-z]{2}$/.test(part));
  return region?.toUpperCase();
}

/** Every British word the list knows, for tooling such as the lint rule and codemod. */
export function britishWords(): ReadonlyArray<string> {
  return Object.keys(WORDS);
}

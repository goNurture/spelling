/** British (the source spelling) or American. */
export type Spelling = "en-GB" | "en-US";
export declare const BRITISH: Spelling;
export declare const AMERICAN: Spelling;
/** What anyone gets when nothing says otherwise: the spelling copy is written in. */
export declare const DEFAULT_SPELLING: Spelling;
/** Cookie a person's own choice is kept in, on sites without a profile. */
export declare const SPELLING_COOKIE = "nurture_spelling";
/** American spelling of one word, or undefined when it is spelled the same. */
export declare function americanWord(word: string): string | undefined;
/** True when `text` holds a word that is spelled differently in American. */
export declare function hasBritishSpelling(text: string): boolean;
/** `text` in American spelling. Case is kept: "Colour", "COLOUR", "colour". */
export declare function americanize(text: string): string;
/** `text` in the given spelling. British text is returned unchanged. */
export declare function spell(text: string, spelling: Spelling): string;
/**
 * Every string in a plain object or array of copy, respelled; anything else
 * (functions, numbers, class instances) is kept as it is. For a module of copy
 * such as a wording table, chosen once per page. Never for data people wrote.
 */
export declare function spellDeep<T>(value: T, spelling: Spelling): T;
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
export declare function speller(spelling: Spelling): Speller;
/** A stored or submitted value as a Spelling, or undefined when it is not one. */
export declare function parseSpelling(value: unknown): Spelling | undefined;
/** The spelling people in a country read: American in the US and its territories. */
export declare function spellingForCountry(country: string | null | undefined): Spelling | undefined;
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
export declare function resolveSpelling({ choice, countries, fallback }: SpellingInputs): Spelling;
/** Country headers set by the edge in front of an app, in the order we trust them. */
export declare const COUNTRY_HEADERS: readonly ["cf-ipcountry", "x-vercel-ip-country", "x-country-code"];
/** The request's country from edge headers, or undefined. Works with Headers or a plain object. */
export declare function countryFromHeaders(headers: {
    get(name: string): string | null;
} | Record<string, string | string[] | undefined>): string | undefined;
/**
 * The country an organisation's email domain names, when its ending says so:
 * "school.nsw.edu.au" → AU, "school.co.uk" → GB, "district.k12.ca.us" or a
 * ".edu" → US. Undefined for ".com", ".org" and other endings that name no
 * country.
 */
export declare function countryFromDomain(domain: string | null | undefined): string | undefined;
/**
 * The country in a locale tag, when it has one: "en-US" → US, "en_au" → AU,
 * "en" → undefined. For a platform's own locale setting, such as Microsoft
 * Teams' context.app.locale, an LTI launch's locale or navigator.language.
 */
export declare function countryFromLocale(locale: string | null | undefined): string | undefined;
/** Every British word the list knows, for tooling such as the lint rule and codemod. */
export declare function britishWords(): ReadonlyArray<string>;

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  americanize,
  countryFromDomain,
  countryFromLocale,
  countryFromHeaders,
  hasBritishSpelling,
  parseSpelling,
  resolveSpelling,
  spell,
  spellDeep,
  speller,
  spellingForCountry,
} from "../src/index.js";

test("respells British words and keeps their case", () => {
  assert.equal(americanize("Organisation settings"), "Organization settings");
  assert.equal(americanize("Choose a colour for your favourite labels"), "Choose a color for your favorite labels");
  assert.equal(americanize("COLOUR"), "COLOR");
  assert.equal(americanize("Enrolment was cancelled."), "Enrollment was canceled.");
  assert.equal(americanize("Analysing behaviour in maths"), "Analyzing behavior in math");
  assert.equal(americanize("A well-organised, colourful centre!"), "A well-organized, colorful center!");
});

test("leaves words that are spelled the same alone", () => {
  const same = "Analyses of emphasis: practice, license plates, program code, cancellation.";
  assert.equal(americanize(same), same);
  assert.equal(americanize(""), "");
});

test("leaves paths, identifiers, addresses and property paths alone", () => {
  assert.equal(americanize("/settings/organisation"), "/settings/organisation");
  assert.equal(americanize("colour_id and theme.colour"), "colour_id and theme.colour");
  assert.equal(americanize("mail head@centre.org"), "mail head@centre.org");
  assert.equal(americanize("colour2"), "colour2");
  assert.equal(americanize("End of the organisation."), "End of the organization.");
});

test("spell only changes text for American readers", () => {
  assert.equal(spell("Colour", "en-GB"), "Colour");
  assert.equal(spell("Colour", "en-US"), "Color");
  assert.equal(hasBritishSpelling("Pick a colour"), true);
  assert.equal(hasBritishSpelling("Pick a color"), false);
});

test("countries map to a spelling", () => {
  assert.equal(spellingForCountry("US"), "en-US");
  assert.equal(spellingForCountry("pr"), "en-US");
  assert.equal(spellingForCountry("IE"), "en-GB");
  assert.equal(spellingForCountry("AU"), "en-GB");
  assert.equal(spellingForCountry("XYZ"), undefined);
  assert.equal(spellingForCountry(""), undefined);
});

test("resolveSpelling: choice, then first valid country, then fallback", () => {
  assert.equal(resolveSpelling({ choice: "british", countries: ["US"] }), "en-GB");
  assert.equal(resolveSpelling({ countries: [undefined, "", "US", "GB"] }), "en-US");
  assert.equal(resolveSpelling({ countries: ["IE", "US"] }), "en-GB");
  assert.equal(resolveSpelling({ fallback: "en-US" }), "en-US");
  assert.equal(resolveSpelling({}), "en-GB");
  assert.equal(parseSpelling("en_US"), "en-US");
  assert.equal(parseSpelling("fr"), undefined);
});

test("countryFromHeaders reads edge headers and skips unknown values", () => {
  assert.equal(countryFromHeaders(new Headers({ "cf-ipcountry": "us" })), "US");
  assert.equal(countryFromHeaders(new Headers({ "cf-ipcountry": "XX", "x-vercel-ip-country": "IE" })), "IE");
  assert.equal(countryFromHeaders({ "x-vercel-ip-country": "GB" }), "GB");
  assert.equal(countryFromHeaders({}), undefined);
});

test("speller works as a function and as a template tag that skips values", () => {
  const sp = speller("en-US");
  assert.equal(sp("Organisation"), "Organization");
  const org = "Colour Academy";
  assert.equal(sp`Your organisation is ${org}, in colour.`, "Your organization is Colour Academy, in color.");
  assert.equal(speller("en-GB")`Your organisation is ${org}.`, "Your organisation is Colour Academy.");
});

test("countryFromDomain reads a country from the domain ending", () => {
  assert.equal(countryFromDomain("school.nsw.edu.au"), "AU");
  assert.equal(countryFromDomain("school.co.uk"), "GB");
  assert.equal(countryFromDomain("district.k12.ca.us"), "US");
  assert.equal(countryFromDomain("harvard.edu"), "US");
  assert.equal(countryFromDomain("school.ie"), "IE");
  assert.equal(countryFromDomain("gmail.com"), undefined);
  assert.equal(countryFromDomain("localhost"), undefined);
});

test("spellDeep respells strings in plain copy objects and keeps functions", () => {
  const meta = (name: string) => `Welcome, ${name}`;
  const copy = { intro: "Your organisation", list: ["colour"], meta, n: 3 };
  const us = spellDeep(copy, "en-US");
  assert.deepEqual({ ...us, meta: undefined }, { intro: "Your organization", list: ["color"], meta: undefined, n: 3 });
  assert.equal(us.meta, meta);
  assert.equal(spellDeep(copy, "en-GB"), copy);
});

test("countryFromLocale reads the region from a locale tag", () => {
  assert.equal(countryFromLocale("en-US"), "US");
  assert.equal(countryFromLocale("en_au"), "AU");
  assert.equal(countryFromLocale("zh-Hant-TW"), "TW");
  assert.equal(countryFromLocale("en"), undefined);
  assert.equal(countryFromLocale(undefined), undefined);
});

# @gonurture/spelling

British or American spelling for Nurture product copy, from one shared word list.

Every Nurture app writes its copy once, in British spelling. People in the
United States and its territories read it in American spelling; everyone else
reads it as written. This repo holds the word list and the small helpers each
app uses, for TypeScript/React and for Ruby/Rails, so a word is spelled the
same way everywhere and there is one place to add a word.

It is for **our** copy only: labels, headings, messages and emails. It is never
run over what people wrote themselves (session titles, answers, comments), nor
over identifiers, URLs or stored values.

## Adding a word

1. Edit [`dictionary/source.json`](dictionary/source.json). Most words belong
   to a family (`-ise`, `-our`, doubled `l`), where you add just the stem and
   every ending is generated. Anything else goes in `words`.
2. Run `npm run build:dictionary`, then `npm test` and `npm run test:ruby`.
3. Commit `source.json` and the generated `dictionary.json` and
   `src/dictionary.generated.ts`. Run `npm run build` and commit `dist/` too. Apps pick it up when
   they bump the commit they pin.

Only add words whose British form is never correct American spelling. If a
generated form is also correct American spelling (`analyses`, `emphasis`), list
it under `keep`.

## Who reads which spelling

`resolveSpelling` is the one rule every app uses, in this order:

1. **The person's own choice**, from their preferences or the
   `nurture_spelling` cookie.
2. **The first known country**, most trusted first: the organisation's country,
   then the person's profile country, then the country the request comes from
   (`cf-ipcountry` / `x-vercel-ip-country`, via `countryFromHeaders`).
   `americanSpellingCountries` in `source.json` lists the American ones.
3. **A fallback**, such as the deployment's default. Otherwise British.

## Installing

Apps pin a commit of this repo by its tarball, which installs without git or
SSH (the built `dist/` is committed, so nothing runs at install time):

```json
"@gonurture/spelling": "https://github.com/goNurture/spelling/archive/<commit sha>.tar.gz"
```

That URL only downloads without credentials while the repo is public.

After changing anything in `src/`, run `npm run build` and commit `dist/`.
CI fails if `dist/` is out of date.

## TypeScript / React

```ts
import { resolveSpelling, speller, countryFromHeaders } from "@gonurture/spelling";

const spelling = resolveSpelling({
  choice: profile.spelling ?? cookies.get("nurture_spelling"),
  countries: [org.country, profile.country, countryFromHeaders(request.headers)],
});
const sp = speller(spelling);   // server code, emails, server components
sp("Organisation settings");    // "Organization settings" for en-US
```

```tsx
import { SpellingProvider, Sp, useSp } from "@gonurture/spelling/react";

<SpellingProvider spelling={spelling}>{children}</SpellingProvider>  // root layout, once

<h1><Sp>Organisation settings</Sp></h1>      // JSX text, server or client components
const sp = useSp();                          // client components
<input placeholder={sp("Organisation name")} />
```

`<Sp>` adds no DOM element.

## Lint rule

```js
// eslint.config.mjs
import spelling from "@gonurture/spelling/eslint";

export default [
  { plugins: { spelling }, rules: { "spelling/wrap-copy": "error" } },
];
```

It flags JSX text, readable JSX attributes (`title`, `placeholder`,
`aria-label` …) and strings rendered in JSX that contain a British spelling and
are not wrapped. Pass `{ strings: "all" }` for modules that hold copy (toasts,
emails, error messages).

## Codemod

The first pass in an existing app wraps every piece of JSX text with a British
spelling in `<Sp>` and adds the import:

```sh
node node_modules/@gonurture/spelling/scripts/codemod.mjs $(git ls-files 'src/**/*.tsx') --dry
```

Then run the lint rule and wrap what it lists by hand.

## Ruby / Rails

```ruby
# Gemfile
gem "nurture_spelling", git: "https://github.com/goNurture/spelling", ref: "<commit sha>"
```

```ruby
NurtureSpelling.americanize("Organisation settings")   # => "Organization settings"
NurtureSpelling.resolve(choice: user.spelling, countries: [org.country, NurtureSpelling.country_from_env(request.env)])
```

For Rails I18n, keep one British `en.yml` and let `:"en-US"` be derived from it:

```ruby
# config/initializers/spelling.rb
I18n.available_locales = [:en, :"en-GB", :"en-US"]
I18n.fallbacks = { "en-US": [:en], "en-GB": [:en] }
NurtureSpelling::I18nBackend.install!
```

Translations are respelled before interpolation, so a `%{name}` someone typed
is never changed.

## Development

```sh
npm install
npm run build:dictionary   # after editing source.json
npm test                   # TypeScript and lint rule
npm run test:ruby          # Ruby and Rails I18n
```

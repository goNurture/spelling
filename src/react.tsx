"use client";

// React bindings. Put <SpellingProvider spelling={…}> near the root, once the
// app has resolved the spelling (see resolveSpelling), then:
//
//   const sp = useSp();
//   <Button>{sp("Organisation settings")}</Button>
//
// or, for a bare piece of JSX text, <Sp>Organisation settings</Sp>.
//
// React Server Components cannot read context: there, call speller(spelling)
// with the spelling the server resolved for the request.

import { createContext, createElement, Fragment, useContext, useMemo } from "react";
import type { ReactNode } from "react";

import { DEFAULT_SPELLING, speller } from "./index.js";
import type { Speller, Spelling } from "./index.js";

const SpellingContext = createContext<Spelling>(DEFAULT_SPELLING);

export function SpellingProvider({
  spelling,
  children,
}: {
  spelling: Spelling;
  children?: ReactNode;
}) {
  return createElement(SpellingContext.Provider, { value: spelling }, children);
}

/** The spelling in force here. */
export function useSpelling(): Spelling {
  return useContext(SpellingContext);
}

/** A function that puts product copy into the spelling in force here. */
export function useSp(): Speller {
  const spelling = useSpelling();
  return useMemo(() => speller(spelling), [spelling]);
}

/** Product copy as JSX text: <Sp>Choose a colour</Sp>. Children must be text. */
export function Sp({ children }: { children: string | number | ReadonlyArray<string | number> }) {
  const sp = useSp();
  const text = Array.isArray(children) ? children.join("") : String(children);
  return createElement(Fragment, null, sp(text));
}

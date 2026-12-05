import type { ReactNode } from "react";
import type { Speller, Spelling } from "./index.js";
export declare function SpellingProvider({ spelling, children, }: {
    spelling: Spelling;
    children?: ReactNode;
}): import("react").FunctionComponentElement<import("react").ProviderProps<Spelling>>;
/** The spelling in force here. */
export declare function useSpelling(): Spelling;
/** A function that puts product copy into the spelling in force here. */
export declare function useSp(): Speller;
/** Product copy as JSX text: <Sp>Choose a colour</Sp>. Children must be text. */
export declare function Sp({ children }: {
    children: string | number | ReadonlyArray<string | number>;
}): import("react").FunctionComponentElement<import("react").FragmentProps>;

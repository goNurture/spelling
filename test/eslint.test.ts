import { test } from "node:test";
import { RuleTester } from "eslint";

import plugin from "../src/eslint.js";

const tester = new RuleTester({
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
});

test("wrap-copy", () => {
  tester.run("wrap-copy", plugin.rules["wrap-copy"] as never, {
    valid: [
      "<p>Pick a color</p>",
      "<p>{sp('Pick a colour')}</p>",
      "<Sp>Pick a colour</Sp>",
      "<input placeholder={sp('Organisation name')} />",
      "<div className='colour-swatch' />",
      "const kind = 'organisation';",
      "if (kind === 'organisation') {}",
      "import x from './colour';",
      { code: "toast(sp('Organisation saved'))", options: [{ strings: "all" }] },
      { code: "const o = { organisation: 1 }", options: [{ strings: "all" }] },
    ],
    invalid: [
      { code: "<p>Pick a colour</p>", errors: [{ messageId: "wrap" }] },
      { code: "<input placeholder='Organisation name' />", errors: [{ messageId: "wrap" }] },
      { code: "<p>{open ? 'Hide colours' : 'Show'}</p>", errors: [{ messageId: "wrap" }] },
      { code: "<Button title={`Cancelled ${n}`} />", errors: [{ messageId: "wrap" }] },
      { code: "toast('Organisation saved')", options: [{ strings: "all" }], errors: [{ messageId: "wrap" }] },
    ],
  });
});

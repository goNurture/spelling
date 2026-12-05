// ESLint rule: product copy with a British spelling must go through the
// speller, so American readers never see "organisation" by accident.
//
//   import spelling from "@gonurture/spelling/eslint";
//   export default [
//     { plugins: { spelling }, rules: { "spelling/wrap-copy": "error" } },
//   ];
//
// By default it checks JSX text and the JSX attributes people read (title,
// placeholder, aria-label …). Set { strings: "all" } to check every string
// literal too, for modules that hold copy (toasts, emails, error messages).
import { hasBritishSpelling } from "./index.js";
const DEFAULT_FUNCTIONS = ["sp", "spell", "americanize", "t"];
const DEFAULT_COMPONENTS = ["Sp"];
const DEFAULT_ATTRIBUTES = [
    "alt", "aria-description", "aria-label", "aria-placeholder", "aria-valuetext",
    "content", "description", "emptyText", "heading", "helperText", "hint", "label",
    "message", "placeholder", "subtitle", "summary", "title", "tooltip",
];
function calleeName(node) {
    const callee = node.callee;
    if (!callee)
        return undefined;
    if (callee.type === "Identifier")
        return callee.name;
    if (callee.type === "MemberExpression" && callee.property?.type === "Identifier") {
        return callee.property.name;
    }
    return undefined;
}
function tagName(node) {
    const tag = node.tag;
    if (tag?.type === "Identifier")
        return tag.name;
    if (tag?.type === "MemberExpression" && tag.property?.type === "Identifier")
        return tag.property.name;
    return undefined;
}
function elementName(node) {
    const name = node?.openingElement?.name;
    if (!name)
        return undefined;
    if (name.type === "JSXIdentifier")
        return name.name;
    if (name.type === "JSXMemberExpression")
        return name.property?.name;
    return undefined;
}
function isWrapped(node, functions, components) {
    for (let current = node.parent; current; current = current.parent) {
        if (current.type === "CallExpression" && functions.has(calleeName(current) ?? "")) {
            return true;
        }
        if (current.type === "TaggedTemplateExpression" && functions.has(tagName(current) ?? "")) {
            return true;
        }
        if (current.type === "JSXElement" && components.has(elementName(current) ?? "")) {
            return true;
        }
        // A wrapper further out does not cover a whole nested function or element.
        if (current.type.includes("Function") || current.type === "JSXElement")
            return false;
    }
    return false;
}
function isNonCopyPosition(node) {
    const parent = node.parent;
    if (!parent)
        return false;
    switch (parent.type) {
        case "ImportDeclaration":
        case "ExportAllDeclaration":
        case "ExportNamedDeclaration":
        case "ImportExpression":
        case "TSLiteralType":
        case "TSEnumMember":
            return true;
        case "Property":
            return parent.key === node && !parent.computed;
        case "MemberExpression":
            return parent.property === node;
        case "BinaryExpression":
            return ["===", "!==", "==", "!=", "in"].includes(parent.operator);
        case "SwitchCase":
            return parent.test === node;
        default:
            return false;
    }
}
/** Where a string sits in JSX: as a child ({cond ? "a" : "b"}), in an attribute, or not at all. */
function jsxPosition(node) {
    for (let current = node.parent; current; current = current.parent) {
        if (current.type === "JSXAttribute") {
            const name = current.name?.type === "JSXIdentifier" ? current.name.name : undefined;
            return { attribute: name ?? "" };
        }
        if (current.type === "JSXExpressionContainer") {
            if (current.parent?.type === "JSXAttribute")
                continue;
            return { child: true };
        }
        if (current.type === "JSXElement" || current.type.includes("Function"))
            return undefined;
        if (current.type === "CallExpression")
            return undefined;
    }
    return undefined;
}
const rule = {
    meta: {
        type: "problem",
        docs: { description: "Product copy with a British spelling must go through the speller." },
        messages: {
            wrap: "\"{{text}}\" has a British spelling. Wrap it: <Sp>…</Sp>, sp(\"…\"), or sp`…` for a template, so US users read American spelling.",
        },
        schema: [
            {
                type: "object",
                properties: {
                    functions: { type: "array", items: { type: "string" } },
                    components: { type: "array", items: { type: "string" } },
                    attributes: { type: "array", items: { type: "string" } },
                    strings: { enum: ["jsx", "all"] },
                },
                additionalProperties: false,
            },
        ],
    },
    create(context) {
        const options = context.options[0] ?? {};
        const functions = new Set(options.functions ?? DEFAULT_FUNCTIONS);
        const components = new Set(options.components ?? DEFAULT_COMPONENTS);
        const attributes = new Set(options.attributes ?? DEFAULT_ATTRIBUTES);
        const checkAll = options.strings === "all";
        function check(node, text) {
            if (!hasBritishSpelling(text))
                return;
            if (isWrapped(node, functions, components))
                return;
            context.report({
                node,
                messageId: "wrap",
                data: { text: text.trim().slice(0, 60) },
            });
        }
        function checkString(node, text) {
            if (isNonCopyPosition(node))
                return;
            const position = jsxPosition(node);
            if (position?.child)
                return check(node, text);
            if (position?.attribute !== undefined) {
                if (attributes.has(position.attribute))
                    check(node, text);
                return;
            }
            if (checkAll)
                check(node, text);
        }
        return {
            JSXText(node) {
                check(node, node.value);
            },
            Literal(node) {
                if (typeof node.value === "string")
                    checkString(node, node.value);
            },
            TemplateLiteral(node) {
                // Another tag (css`…`, sql`…`) is not copy; ours is checked as wrapped.
                if (node.parent?.type === "TaggedTemplateExpression" && !functions.has(tagName(node.parent) ?? ""))
                    return;
                const text = node.quasis.map((q) => q.value.cooked ?? "").join(" ");
                checkString(node, text);
            },
        };
    },
};
const plugin = {
    meta: { name: "@gonurture/spelling" },
    rules: { "wrap-copy": rule },
};
export default plugin;

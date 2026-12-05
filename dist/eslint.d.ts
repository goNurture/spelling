interface Options {
    functions?: string[];
    components?: string[];
    attributes?: string[];
    strings?: "jsx" | "all";
}
type Node = {
    type: string;
    parent?: Node;
    [key: string]: any;
};
interface Context {
    options: [Options?];
    report(descriptor: {
        node: Node;
        messageId: string;
        data?: Record<string, string>;
    }): void;
}
declare const plugin: {
    meta: {
        name: string;
    };
    rules: {
        "wrap-copy": {
            meta: {
                type: string;
                docs: {
                    description: string;
                };
                messages: {
                    wrap: string;
                };
                schema: {
                    type: string;
                    properties: {
                        functions: {
                            type: string;
                            items: {
                                type: string;
                            };
                        };
                        components: {
                            type: string;
                            items: {
                                type: string;
                            };
                        };
                        attributes: {
                            type: string;
                            items: {
                                type: string;
                            };
                        };
                        strings: {
                            enum: string[];
                        };
                    };
                    additionalProperties: boolean;
                }[];
            };
            create(context: Context): {
                JSXText(node: Node): void;
                Literal(node: Node): void;
                TemplateLiteral(node: Node): void;
            };
        };
    };
};
export default plugin;

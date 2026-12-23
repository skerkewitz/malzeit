// The colours of code (formatted-text spec, "Colours in a code block").
import { describe, expect, it } from "vitest";
import type { CodeInk } from "../src/engine/codeColors";
import { colouredCode } from "../src/engine/codeTokens";

/** The words of `code` with the colour `ink`, blanks at their ends left out. */
function words(language: string, code: string, ink: CodeInk): string[] {
  const lines = code.split("\n");
  const pieces = colouredCode(language, lines)!;
  // Nothing is lost or moved, whatever the colours.
  expect(pieces.map((line) => line.map((p) => p.text).join(""))).toEqual(lines);
  return pieces.flatMap((line) => line.filter((p) => p.ink === ink).map((p) => p.text.trim()));
}

describe("languages", () => {
  it("are known by their short names, in any case, and others have no colours", () => {
    for (const name of ["gosu", "gs", "java", "sql", "json", "js", "javascript", "jsx", "ts", "typescript", "tsx", "Java", "JSON"]) {
      expect(colouredCode(name, ["x"]), name).toEqual([[{ text: "x", ink: "plain" }]]);
    }
    for (const name of ["", "sh", "constructor", "__proto__", "javas"]) expect(colouredCode(name, ["if (x)"]), name).toBeNull();
  });
});

describe("Gosu", () => {
  const CODE = [
    "package demo.policy",
    "uses java.util.Date",
    "",
    "@Deprecated(\"old\")",
    "enhancement PolicyEnhancement : Policy {",
    "  property get Name() : String { return \"No ${this.Number} of ${map[\"a\"]}!\" }",
    "  construct(index : int) { _get = index + 0x1F }",
    "  function open() : boolean { return this typeis Policy and not Closed.length }",
    "}",
  ].join("\n");

  it("has its own words", () => {
    expect(words("gosu", CODE, "keyword")).toEqual([
      "package", "uses", "enhancement", "property get", "return", "construct", "int", "function", "boolean", "return this typeis", "and not",
    ]);
  });

  it("has annotations and numbers, and what a text holds in ${…} in the text's colour", () => {
    expect(words("gs", CODE, "annotation")).toEqual(["@Deprecated"]);
    expect(words("gs", CODE, "number")).toEqual(["0x1F"]);
    expect(words("gs", CODE, "text")).toEqual(['"old"', '"No ${this.Number} of ${map["a"]}!"']);
  });

  it("has comments in comments", () => {
    expect(words("gosu", "/* a /* b\n */ c */ var x // d", "comment")).toEqual(["/* a /* b", "*/ c */", "// d"]);
    expect(words("java", "/* a /* b\n */ c", "plain")).toEqual(["c"]);
  });
});

describe("Java", () => {
  it("has words, annotations, texts and numbers", () => {
    const code = '@Override\npublic final class A {\n  char c = \'"\'; long n = 1_000L + 1.5e-3f; // it\'s\n}';
    expect(words("java", code, "annotation")).toEqual(["@Override"]);
    expect(words("java", code, "keyword")).toEqual(["public final class", "char", "long"]);
    expect(words("java", code, "text")).toEqual(["'\"'"]);
    expect(words("java", code, "number")).toEqual(["1_000L", "1.5e-3f"]);
    expect(words("java", code, "comment")).toEqual(["// it's"]);
  });

  it("has texts over several lines, and record only as a word before a name", () => {
    expect(words("java", 'var a = """\n  if "x"\n  """; if', "text")).toEqual(['"""', 'if "x"', '"""']);
    expect(words("java", "record P(int x) {}\nrecord.close();", "keyword")).toEqual(["record", "int"]);
  });
});

describe("SQL", () => {
  it("has words in any case, doubled quotes and comments", () => {
    const code = "SELECT name, count(*) FROM \"Order\" o -- all\nwhere name = 'it''s' AND id > 10";
    expect(words("sql", code, "keyword")).toEqual(["SELECT", "FROM", "where", "AND"]);
    expect(words("sql", code, "text")).toEqual(["'it''s'"]);
    expect(words("sql", code, "name")).toEqual(['"Order"']);
    expect(words("sql", code, "comment")).toEqual(["-- all"]);
    expect(words("sql", code, "number")).toEqual(["10"]);
  });
});

describe("JSON", () => {
  it("tells names from texts", () => {
    const code = '{ "a\\"b" : "http://x", "n": [1, -2.5e3, true, null] }';
    expect(words("json", code, "name")).toEqual(['"a\\"b"', '"n"']);
    expect(words("json", code, "text")).toEqual(['"http://x"']);
    expect(words("json", code, "number")).toEqual(["1", "2.5e3"]);
    expect(words("json", code, "keyword")).toEqual(["true", "null"]);
  });
});

describe("JavaScript and TypeScript", () => {
  it("have words, also those that count only before another one", () => {
    const code = "import type { A } from \"a\";\nexport interface B { readonly type: string }\nconst from = a.default ?? [...new Set()];";
    expect(words("ts", code, "keyword")).toEqual(["import type", "from", "export interface", "readonly", "string", "const", "new"]);
  });

  it("have templates over several lines, with what is in their holes", () => {
    expect(words("js", "const a = `one ${f({ b: `x` })}\ntwo` + 1", "text")).toEqual(["`one ${f({ b: `x` })}", "two`"]);
  });

  it("tell a regular expression from a division", () => {
    expect(words("js", "s.replace(/[/'\"]\\//gu, '') + a / b / c", "text")).toEqual(["/[/'\"]\\//gu", "''"]);
    expect(words("js", "return /'/.test(x)", "text")).toEqual(["/'/"]);
  });
});

describe("odd code", () => {
  it("ends a text that is not closed with its line", () => {
    expect(words("java", 'a = "b\nif', "keyword")).toEqual(["if"]);
    expect(words("gosu", 'a = "${b\nif', "keyword")).toEqual(["if"]);
  });

  it("keeps characters of two halves together", () => {
    expect(colouredCode("js", ["🎉🎉 if"])).toEqual([[{ text: "🎉🎉 ", ink: "plain" }, { text: "if", ink: "keyword" }]]);
  });

  // Twice as much code may take twice as long and a little more. What grows with the square of the
  // length takes four times as long; at these sizes that would be minutes, and the test runs out of time.
  it("takes no longer than its length", () => {
    const N = 50_000;
    const odd = ["/", "=/[ ", "'", '"', "`${", "${{", "\\", "/*", "*/", "/*/", "@", "@a.", "0", "0x", "1e", "1.", " ", "get ", '" ', "🎉", "-", "a", "{", "."];
    for (const language of ["gosu", "java", "sql", "json", "ts"]) {
      for (const bit of odd) {
        const line = bit.repeat(Math.ceil(N / bit.length));
        expect(colouredCode(language, [line])![0].reduce((sum, p) => sum + p.text.length, 0)).toBe(line.length);
      }
    }
  }, 30_000);
});

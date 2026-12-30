import { describe, expect, it, vi } from "vitest";
import { allowedLink, formattedText, parseInline, parseMarkdown } from "../src/engine/markdown";

/** Random whole numbers below the one given, the same ones on every run. */
function randomFrom(state: number): (below: number) => number {
  return (below) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * below);
  };
}

describe("parseInline", () => {
  it("reads bold, italic, strikethrough and code", () => {
    expect(parseInline("a **b** *c* ~~d~~ `e`")).toEqual([
      { text: "a " },
      { text: "b", bold: true },
      { text: " " },
      { text: "c", italic: true },
      { text: " " },
      { text: "d", strike: true },
      { text: " " },
      { text: "e", code: true },
    ]);
  });

  it("reads underscores like stars", () => {
    expect(parseInline("__b__ _i_")).toEqual([{ text: "b", bold: true }, { text: " " }, { text: "i", italic: true }]);
  });

  it("leaves underscores inside words as typed", () => {
    expect(parseInline("snake_case_name")).toEqual([{ text: "snake_case_name" }]);
  });

  it("leaves unclosed marks as typed", () => {
    expect(parseInline("**open")).toEqual([{ text: "**open" }]);
    expect(parseInline("a * b")).toEqual([{ text: "a * b" }]);
    expect(parseInline("`code")).toEqual([{ text: "`code" }]);
    expect(parseInline("~~gone")).toEqual([{ text: "~~gone" }]);
    expect(parseInline("2 * 3 * 4")).toEqual([{ text: "2 * 3 * 4" }]);
  });

  it("closes a mark only after something other than a space", () => {
    expect(parseInline("*a *")).toEqual([{ text: "*a *" }]);
  });

  it("reads one star left over beside a closed pair", () => {
    expect(parseInline("**a*")).toEqual([{ text: "*" }, { text: "a", italic: true }]);
  });

  it("nests italic in bold and bold in italic", () => {
    expect(parseInline("**bold *both* bold**")).toEqual([
      { text: "bold ", bold: true },
      { text: "both", bold: true, italic: true },
      { text: " bold", bold: true },
    ]);
    expect(parseInline("*it **both** it*")).toEqual([
      { text: "it ", italic: true },
      { text: "both", bold: true, italic: true },
      { text: " it", italic: true },
    ]);
  });

  it("reads three stars as bold and italic", () => {
    expect(parseInline("***both***")).toEqual([{ text: "both", bold: true, italic: true }]);
    expect(parseInline("**bold *both***")).toEqual([
      { text: "bold ", bold: true },
      { text: "both", bold: true, italic: true },
    ]);
    expect(parseInline("***both** it*")).toEqual([
      { text: "both", bold: true, italic: true },
      { text: " it", italic: true },
    ]);
  });

  it("keeps marks inside inline code as typed", () => {
    expect(parseInline("`**not bold**`")).toEqual([{ text: "**not bold**", code: true }]);
    expect(parseInline("**a `b**` c**")).toEqual([
      { text: "a ", bold: true },
      { text: "b**", bold: true, code: true },
      { text: " c", bold: true },
    ]);
  });

  it("closes code with as many backticks as opened it", () => {
    expect(parseInline("``a ` b``")).toEqual([{ text: "a ` b", code: true }]);
    expect(parseInline("`` `x` ``")).toEqual([{ text: "`x`", code: true }]);
  });

  it("takes a mark after a backslash as typed", () => {
    expect(parseInline("\\*not\\*")).toEqual([{ text: "*not*" }]);
    expect(parseInline("a\\b")).toEqual([{ text: "a\\b" }]);
  });

  it("reads a long line of unclosed marks", () => {
    const text = "*a _b ~~c ".repeat(200) + "`d";
    expect(parseInline(text)).toEqual([{ text }]);
  }, 60_000);

  it("reads a link inside brackets that are no link themselves", () => {
    expect(parseInline("[a [b](http://x.y) c](d)")).toEqual([{ text: "[a " }, { text: "b", link: "http://x.y/" }, { text: " c](d)" }]);
  });

  // Eight times the length takes about 8 times as long; by the square it would be 64 times (issue #464).
  // The best of many short runs counts, each of both lengths right after each other: a few of them get
  // through without a pause also on a slow or busy machine.
  it.each(["*a ", "_a ", "~~a ", "***a ", "*a _b ~~c ", "``x *a ", "[a ", "[a](", "[a `` ", "*a _b ~~c [d ", ["**", "a "]])("reads %j over and over in a time that grows as the line does", (marks) => {
    const best = [Infinity, Infinity];
    for (let run = 0; run < 40; run++) {
      for (const [i, times] of [25, 200].entries()) {
        const text = [marks].flat().map((m) => m.repeat(times)).join("") + "`d";
        const started = performance.now();
        parseInline(text);
        best[i] = Math.min(best[i], performance.now() - started);
      }
    }
    expect(best[1] / best[0]).toBeLessThan(24);
  }, 60_000);
});

describe("parseMarkdown", () => {
  it("keeps each typed line as a line of its own", () => {
    expect(parseMarkdown("one\ntwo\n\nthree").blocks).toEqual([
      { kind: "paragraph", line: 0, spans: [{ text: "one" }] },
      { kind: "paragraph", line: 1, spans: [{ text: "two" }] },
      { kind: "paragraph", line: 2, spans: [] },
      { kind: "paragraph", line: 3, spans: [{ text: "three" }] },
    ]);
  });

  it("reads headings, with closing hashes dropped", () => {
    expect(parseMarkdown("# Title\n### Small ##\n#nospace").blocks).toEqual([
      { kind: "heading", line: 0, level: 1, spans: [{ text: "Title" }] },
      { kind: "heading", line: 1, level: 3, spans: [{ text: "Small" }] },
      { kind: "paragraph", line: 2, spans: [{ text: "#nospace" }] },
    ]);
  });

  it.each([
    ["#", ""],
    ["# \t ", ""],
    ["#  a \t b  ", "a \t b"],
    ["#\t\ta\t##\t ", "a"],
    ["# a  # #", "a  #"],
    ["# a #b", "a #b"],
    ["# a#", "a#"],
    ["#  ##", "##"],
    ["# # ##", "#"],
    ["# a\u00a0 #", "a\u00a0"],
  ])("reads the heading %j without the blanks and hashes that close it", (line, text) => {
    expect(parseMarkdown(line).blocks).toEqual([{ kind: "heading", line: 0, level: 1, spans: text ? [{ text }] : [] }]);
  });

  // Eight times the blanks take at most about 8 times as long; by the square it would be up to 64 times (issue #565). The
  // best of many runs counts, as for the marks above. U+2028 is a line's end to a pattern, but not to splitLines.
  it.each(["# a%x", "# a #%x", "a|b\n-|-\n# a%x", "#%\u2028", "# a%\u2028", "-%\u2028"])("reads %j with many blanks for the % in a time that grows as the line does", (line) => {
    for (const blank of [" ", "\t"]) {
      const best = [Infinity, Infinity];
      for (let run = 0; run < 40; run++) {
        for (const [i, times] of [100, 800].entries()) {
          const text = line.replace("%", blank.repeat(times));
          const started = performance.now();
          parseMarkdown(text);
          best[i] = Math.min(best[i], performance.now() - started);
        }
      }
      expect(best[1] / best[0]).toBeLessThan(24);
    }
  }, 60_000);

  it("reads bullets, numbers and checkboxes", () => {
    expect(parseMarkdown("- a\n* b\n3. c\n4) d\n- [ ] e\n- [x] f\n+ [X] g").blocks).toEqual([
      { kind: "item", line: 0, depth: 0, marker: { kind: "bullet" }, spans: [{ text: "a" }] },
      { kind: "item", line: 1, depth: 0, marker: { kind: "bullet" }, spans: [{ text: "b" }] },
      { kind: "item", line: 2, depth: 0, marker: { kind: "number", label: "3." }, spans: [{ text: "c" }] },
      { kind: "item", line: 3, depth: 0, marker: { kind: "number", label: "4)" }, spans: [{ text: "d" }] },
      { kind: "item", line: 4, depth: 0, marker: { kind: "check", checked: false }, spans: [{ text: "e" }] },
      { kind: "item", line: 5, depth: 0, marker: { kind: "check", checked: true }, spans: [{ text: "f" }] },
      { kind: "item", line: 6, depth: 0, marker: { kind: "check", checked: true }, spans: [{ text: "g" }] },
    ]);
  });

  it("does not take a dash without a space for a bullet", () => {
    expect(parseMarkdown("-5 degrees\n**bold**").blocks).toEqual([
      { kind: "paragraph", line: 0, spans: [{ text: "-5 degrees" }] },
      { kind: "paragraph", line: 1, spans: [{ text: "bold", bold: true }] },
    ]);
  });

  it("finds the depth of nested items from their indents", () => {
    const depths = (text: string) => parseMarkdown(text).blocks.map((b) => (b.kind === "item" ? b.depth : -1));
    expect(depths("- a\n  - b\n    - c\n  - d\n- e")).toEqual([0, 1, 2, 1, 0]);
    expect(depths("- a\n    - b\n    - c\n- d")).toEqual([0, 1, 1, 0]);
    expect(depths("- a\n\t- b")).toEqual([0, 1]);
    // An indent between two levels belongs to the deeper one it is not shallower than.
    expect(depths("- a\n    - b\n  - c")).toEqual([0, 1, 1]);
    // A line that is no item ends the list.
    expect(depths("- a\n  - b\ntext\n  - c")).toEqual([0, 1, -1, 0]);
  });

  it("reads marks inside list items and headings", () => {
    expect(parseMarkdown("- [ ] **ship** it\n## *soon*").blocks).toEqual([
      { kind: "item", line: 0, depth: 0, marker: { kind: "check", checked: false }, spans: [{ text: "ship", bold: true }, { text: " it" }] },
      { kind: "heading", line: 1, level: 2, spans: [{ text: "soon", italic: true }] },
    ]);
  });
});

describe("links (formatted-text spec, \"Links in formatted text\" and \"Allowed addresses\")", () => {
  const link = "https://example.com/plan";

  it("reads [text](address) as a link with its own formatting", () => {
    expect(parseInline(`see [the **plan**](${link}) now`)).toEqual([
      { text: "see " },
      { text: "the ", link },
      { text: "plan", bold: true, link },
      { text: " now" },
    ]);
  });

  it("keeps two neighbouring links apart", () => {
    expect(parseInline("[a](https://a.example)[b](https://b.example)")).toEqual([
      { text: "a", link: "https://a.example/" },
      { text: "b", link: "https://b.example/" },
    ]);
  });

  it("balances brackets in the text and parentheses in the address", () => {
    expect(parseInline("[a [b]](https://en.wikipedia.org/wiki/Foo_(bar))")).toEqual([{ text: "a [b]", link: "https://en.wikipedia.org/wiki/Foo_(bar)" }]);
  });

  it("links a mail address", () => {
    expect(parseInline("[mail](mailto:team@example.com)")).toEqual([{ text: "mail", link: "mailto:team@example.com" }]);
  });

  it("leaves a link to any other address as typed", () => {
    for (const address of ["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,x", "file:///etc/passwd", "vbscript:x", "ftp://example.com", "/relative", "https://", "mailto:"]) {
      expect(parseInline(`[x](${address})`).some((s) => s.link), address).toBe(false);
    }
    expect(parseInline("[x](javascript:alert(1))")).toEqual([{ text: "[x](javascript:alert(1))" }]);
  });

  it("leaves a link with a space in its address, an empty text or no address as typed", () => {
    // The address written out inside still counts as one.
    expect(parseInline("[x](https://a.example b)")).toEqual([{ text: "[x](" }, { text: "https://a.example", link: "https://a.example/" }, { text: " b)" }]);
    expect(parseInline("[](https://a.example)").some((s) => s.link && s.text !== "https://a.example")).toBe(false);
    expect(parseInline("[x] and (y)")).toEqual([{ text: "[x] and (y)" }]);
  });

  it("finds web addresses written out, without the punctuation after them", () => {
    expect(parseInline("see www.example.com.")).toEqual([{ text: "see " }, { text: "www.example.com", link: "https://www.example.com/" }, { text: "." }]);
    expect(parseInline(`(${link}), then`)).toEqual([{ text: "(" }, { text: link, link }, { text: "), then" }]);
    expect(parseInline("**https://example.com**")).toEqual([{ text: "https://example.com", bold: true, link: "https://example.com/" }]);
  });

  it("finds no address inside a word, in code or in a link's text", () => {
    expect(parseInline("xhttps://example.com")).toEqual([{ text: "xhttps://example.com" }]);
    expect(parseInline("`https://example.com`")).toEqual([{ text: "https://example.com", code: true }]);
    expect(parseInline(`[www.example.com](${link})`)).toEqual([{ text: "www.example.com", link }]);
    expect(parseInline("www. and https:// alone")).toEqual([{ text: "www. and https:// alone" }]);
  });

  it("finds the first allowed address after refused ones in the same word", () => {
    const links = (text: string) => parseInline(text).filter((s) => s.link).map((s) => s.text);
    const cases: [string, string[]][] = [
      ["(www.a^(www.b^(www.c(www.d", ["www.c(www.d"]],
      ["(www.a:b(www.c:80", ["www.c:80"]],
      ["(www.a(www.1", []],
      ["(www.a(www.1)", ["www.a(www.1)"]],
      ["(www.a(www.b:)", ["www.b"]],
      ["(www.a^/(www.b", ["www.b"]],
      ["(www.a^@www.b", ["www.a^@www.b"]],
      ["(http://a^(http://b/^", ["http://b/^"]],
      ["[a](http:x^[b](http:y))", ["b"]],
      ["[a](http:x[b](http:y@z))", ["a"]],
      ["[a](http:u@\\[::1]/^)", ["a"]],
      ["[a](\\ ht\\\ttp:\\\t//x)", ["a"]],
      ["[a](http:x\\\u2028^)", ["a"]],
      ["[a](mailto://x^[b](mailto:y))", ["b"]],
      ["[a](mailto://x\\\\y@z/)", ["a"]],
      ["[a](mailto://x\\\u2028@z/)", ["a"]],
      ["[a](mailto://x\\\\y/)", []],
    ];
    for (const [text, found] of cases) expect(links(text), text).toEqual(found);
  });

  it("takes an address in parentheses exactly when the browser takes the whole of it", () => {
    const starts = ["mailto://", "mailto://", "mailto:\\/\\/", "mailto:", "http://", "https:", "http:u@", "ftp://"];
    const pieces = ["\\\\", "\\\\", "\\\u2028", "\\\u2029", "\\\t", "\\/", "\\@", "\\[", "@", "@", "/", "/", "?", "#", ":", ":80", "[::1]", "x", "y.z", "1", "%41", "^", "é"];
    const random = randomFrom(566);
    let links = 0;
    for (let round = 0; round < 6000; round++) {
      const address = starts[random(starts.length)] + Array.from({ length: 1 + random(7) }, () => pieces[random(pieces.length)]).join("");
      const taken = allowedLink(address.replace(/\\(.)/g, "$1")) !== null;
      links += Number(taken);
      expect(parseInline(`[a](${address})`)[0].link !== undefined, JSON.stringify(address)).toBe(taken);
    }
    expect(links).toBeGreaterThan(1500);
  });

  it("finds the same written-out addresses as trying each one by itself", () => {
    // The end of the address as the spec says it, and the browser asked about every single one.
    const oneByOne = (text: string) => {
      const found: string[] = [];
      for (let i = 0; i < text.length; i++) {
        const [word, start] = /^(https?:\/\/|www\.)[^\s<>]+/i.exec(text.slice(i)) ?? [];
        if (!word || !start || (i > 0 && !/[\s([{<"'*_~]/.test(text[i - 1]))) continue;
        let address = word;
        for (;;) {
          const unopened = address.split(")").length > address.split("(").length;
          if (!/[.,:;!?'"*_~]$/.test(address) && !(unopened && address.endsWith(")"))) break;
          address = address.slice(0, -1);
        }
        if (address.length <= start.length || !allowedLink(/^www/i.test(address) ? `https://${address}` : address)) continue;
        found.push(address);
        i += address.length - 1;
      }
      return found;
    };
    const pieces = ["(www.", "(www.", "\"www.", "WWW.", "(http://", "'https://", "(", ")", ")", ".", ":", ":80", ":99999", "?", "/", "#", "@", ",", "a", "b", "1", "256", "0x1", "%", "%41", "%zz", "%C3%A9", "%C3", "%2E", "é", "ß", "א", "ا1", "\u200d", "\u00ad", "\u0301", "。", "\ufffd", "xn--", "xn--a", "-", "^", "|", "\u0001", " ", "a".repeat(64), "b.".repeat(130)];
    const random = randomFrom(560);
    let links = 0;
    for (let round = 0; round < 6000; round++) {
      // Few different pieces in a text, so that the same ones meet often.
      const some = ["(www.", ...Array.from({ length: 2 + random(6) }, () => pieces[random(pieces.length)])];
      const text = Array.from({ length: 1 + random(16) }, () => some[random(some.length)]).join("");
      const found = oneByOne(text);
      links += found.length;
      expect(parseInline(text).filter((s) => s.link).map((s) => s.text), JSON.stringify(text)).toEqual(found);
    }
    expect(links).toBeGreaterThan(1500);
  });

  it("gives the browser about as much to read as the line is long, however many addresses it refuses", () => {
    let read = 0;
    const Browser = URL;
    vi.stubGlobal(
      "URL",
      class extends Browser {
        constructor(address: string) {
          read += address.length;
          super(address);
        }
      },
    );
    const nested = (link: string) => (n: number) => link.repeat(n) + ")".repeat(n);
    const again = (piece: string) => (n: number) => piece.repeat(n);
    const lines = {
      "(www.a^": again("(www.a^"),
      "(www.a:b": again("(www.a:b"),
      "(www.a%zz": again("(www.a%zz"),
      "www.a^/(": again("www.a^/("),
      "(http://a^": again("(http://a^"),
      "(www.a … ^)))": (n: number) => `${"(www.a".repeat(n)}^${")".repeat(n)}`,
      "(www.a … ):):)": (n: number) => `${"(www.a".repeat(n)})${":)".repeat(n)}`,
      "(www.a … .1": (n: number) => `${"(www.a".repeat(n)}.1`,
      "[a](http://x^": nested("[a](http://x^"),
      "[a](http:x^": nested("[a](http:x^"),
      "[a](x": nested("[a](x"),
      "[a](mailto:\\/\\/x^": nested("[a](mailto:\\/\\/x^"),
      "[a](mailto://x\\\\^": nested("[a](mailto://x\\\\^"),
      "[a](ftp:x": nested("[a](ftp:x"),
    };
    try {
      for (const [name, line] of Object.entries(lines)) {
        const [short, long] = [250, 2000].map((n) => {
          read = 0;
          parseInline(line(n));
          return read;
        });
        // Eight times the length: 64 times as much when each address is read up to the end of the line.
        expect(long, name).toBeLessThanOrEqual(16 * short);
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("lets through only web addresses with a host and mail addresses", () => {
    expect(allowedLink("HTTPS://Example.com/a b")).toBe("https://example.com/a%20b");
    expect(allowedLink("http://example.com")).toBe("http://example.com/");
    expect(allowedLink("mailto:a@example.com")).toBe("mailto:a@example.com");
    expect(allowedLink("java\tscript:alert(1)")).toBeNull();
    expect(allowedLink("http:example.com")).toBe("http://example.com/");
    expect(allowedLink("blob:https://example.com/x")).toBeNull();
  });
});

describe("code blocks (formatted-text spec, \"Code blocks\")", () => {
  const code = (text: string) => parseMarkdown(text).blocks.filter((b) => b.kind === "code");

  it("hold the lines between two fences as typed, with the language", () => {
    expect(parseMarkdown("Run\n```sh\n# **all**\n\n  - npm ci\n```\n*now*").blocks).toEqual([
      { kind: "paragraph", line: 0, spans: [{ text: "Run" }] },
      { kind: "code", line: 1, language: "sh", lines: ["# **all**", "", "  - npm ci"] },
      { kind: "paragraph", line: 6, spans: [{ text: "now", italic: true }] },
    ]);
  });

  it("take the first word after the fence as the language, whatever the spaces", () => {
    expect(code("```   java  title  \nx\n```  ")).toEqual([{ kind: "code", line: 0, language: "java", lines: ["x"] }]);
    expect(code("```\nx\n```")).toMatchObject([{ language: "" }]);
  });

  it("go to the end of the text without a closing fence", () => {
    expect(code("```\na\n- b")).toMatchObject([{ lines: ["a", "- b"] }]);
    expect(code("```")).toMatchObject([{ lines: [] }]);
  });

  it("close only with as many backticks, and nothing after them", () => {
    expect(code("````\n```\n```` x\n`````\n")).toMatchObject([{ lines: ["```", "```` x"] }]);
    expect(code("```\n    ```\n```")).toMatchObject([{ lines: ["    ```"] }]);
  });

  it("are none when a backtick follows the fence, or fewer than three start it", () => {
    expect(code("```a```\n``\nb\n``")).toEqual([]);
    expect(parseMarkdown("```a```").blocks).toEqual([{ kind: "paragraph", line: 0, spans: [{ text: "a", code: true }] }]);
  });

  it("lose the indent of the opening fence, and hold tabs as spaces", () => {
    expect(code("- a\n  ```\n  if x\n    y\n z\n  ```")).toMatchObject([{ line: 1, lines: ["if x", "  y", "z"] }]);
    expect(code("```\n\ta\nab\tc\n```")).toMatchObject([{ lines: ["    a", "ab  c"] }]);
  });

  it("make a text formatted also when nothing else in it is", () => {
    expect(formattedText("```\na\n```")).not.toBeNull();
    expect(formattedText("a\nb")).toBeNull();
  });
});

describe("tables", () => {
  const table = (text: string) => parseMarkdown(text).blocks.filter((b) => b.kind === "table");
  const words = (text: string) => table(text).map((t) => t.rows.map((row) => row.map((spans) => spans.map((s) => s.text).join(""))));

  it("reads a header, the alignments and the rows, and goes on after them", () => {
    expect(parseMarkdown("Who\n| a | **b** | c |\n|:--|:-:|--:|\n| 1 | 2 | 3 |\n\nend").blocks).toEqual([
      { kind: "paragraph", line: 0, spans: [{ text: "Who" }] },
      {
        kind: "table",
        line: 1,
        aligns: ["left", "center", "right"],
        rows: [
          [[{ text: "a" }], [{ text: "b", bold: true }], [{ text: "c" }]],
          [[{ text: "1" }], [{ text: "2" }], [{ text: "3" }]],
        ],
        typed: ["| a | **b** | c |", "|:--|:-:|--:|", "| 1 | 2 | 3 |"],
      },
      { kind: "paragraph", line: 4, spans: [] },
      { kind: "paragraph", line: 5, spans: [{ text: "end" }] },
    ]);
  });

  it("needs no pipes at the ends of a line, and no rows", () => {
    expect(words("a | b\n--|--\n1 | 2")).toEqual([[["a", "b"], ["1", "2"]]]);
    expect(words("| a |\n| - |")).toEqual([[["a"]]]);
    expect(words("| a | |\n|-|-|")).toEqual([[["a", ""]]]);
  });

  it("leaves out cells too many, and takes a row with fewer, down to a line without a pipe", () => {
    expect(words("|a|b|\n|-|-|\n|1|\n|1|2|3|\nword")).toEqual([[["a", "b"], ["1"], ["1", "2"], ["word"]]]);
  });

  it("shows as typed without a line of hyphens that has as many cells as the header", () => {
    for (const text of ["|a|b|\n|1|2|", "|a|b|\n|-|", "|a|\n|-|-|", "a\n---", "|a|b|\n|-|x|", "|a|b|", "|a|b|\n|::|-|", "\n|-|"]) expect(formattedText(text), text).toBeNull();
    expect(table("- a | b\n--|--")).toEqual([]);
    expect(table("a | b\n- | -")).toEqual([]);
    expect(table("# a | b\n--|--")).toEqual([]);
  });

  it("splits at pipes in inline code as well, unless a backslash is before them", () => {
    expect(parseMarkdown("a | `b \\| c` | d \\| e\n-|-|-").blocks[0]).toMatchObject({ rows: [[[{ text: "a" }], [{ text: "b | c", code: true }], [{ text: "d | e" }]]] });
    expect(words("`a | b`\n-|-")).toEqual([[["`a", "b`"]]]);
  });

  it("ends where another block starts", () => {
    for (const next of ["", "# h", "- a", "1. a", "> q", "---", "```"]) {
      const text = `|a|b|\n|-|-|\n|1|2|\n${next}\n|3|4|`;
      expect(words(text), next).toEqual([[["a", "b"], ["1", "2"]]]);
    }
  });

  it("is none inside a code block, also when its header is above the fence", () => {
    expect(table("```\n|a|\n|-|\n```")).toEqual([]);
    expect(table("|a|\n```\n|-|\n```")).toEqual([]);
    expect(words("```\nx\n```\n|a|\n|-|")).toEqual([[["a"]]]);
  });
});

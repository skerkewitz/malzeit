# ADR-6HR8ZMTT: The browser enforces a Content Security Policy that allows only the app's own origin

**Context.** malzeit makes no requests to external services at run time (ADR-6HK9Y204). Until
now only the browser tests checked that, by failing on any request to another host, and only
for what they exercise. Boards and Mermaid sources come from files and the clipboard, so a
mistake in the app or in a bundled library that let such content run a script or load
something would go unnoticed until someone looked. Before choosing a policy, the app was run
under the strictest one that could work and the whole browser test suite was watched for
violations. The build puts no inline script into `index.html`, Svelte sets styles through
the style object rather than style attributes, Mermaid's drawing in the page needs neither
inline styles nor `eval`, nothing loads a font, a worker or a frame, and every picture the app
shows is a `data:` URL. Only the test helpers broke the policy.

**Decision.** The server sends this header with every response:

    Content-Security-Policy: default-src 'self'; img-src 'self' data:; object-src 'none';
        base-uri 'none'; form-action 'none'

Scripts, styles, fetches, the event stream, fonts and workers may come only from the origin
the page was loaded from; images may also be `data:` URLs. There is no `'unsafe-inline'` and
no `'unsafe-eval'`, for scripts or for styles. The policy is a header and not a `<meta>` tag,
so the build stays as Vite makes it and the policy also covers the server's error pages. The
browser test fixture fails a test on any `securitypolicyviolation`, so the whole suite runs
under the policy.

**Alternatives.** Allowing `'unsafe-inline'` for styles, as many apps do for libraries that set
style attributes: nothing in malzeit needs it today, and a policy that allows it is easy to
keep and hard to take back. A `<meta>` tag in `index.html`: it would also hold for
`npm run dev`, whose Vite client injects styles inline, and it cannot carry `frame-ancestors`
should that be wanted later. `frame-ancestors 'none'` against clickjacking: it would forbid
putting malzeit into a frame of another tool, a product question this record does not
decide.

**Consequences.** A new library, or new code, has to fit the policy: no `eval` or
`new Function`, no inline `<script>`, no inline `<style>` element and no `style="…"` attribute
in markup (a Svelte `style:` directive and `element.style` are fine), no fonts, scripts or
data from another host, and no `blob:` image URLs (a `data:` URL works). If one cannot, the
policy changes in a new record, never quietly in the server. `npm run dev` runs without the
policy, because the Vite dev server sends no such header; the browser tests on the build are
where it is checked. A test helper that runs code in the page passes it as a function or as a
string to `page.evaluate`, never through `eval` inside the page.

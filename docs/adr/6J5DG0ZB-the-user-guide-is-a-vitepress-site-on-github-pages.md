# ADR-6J5DG0ZB: The user guide is a VitePress site on GitHub Pages, published with each release and apart from the app

**Context.** Colleagues get a room link in a call and have never seen malzeit. The only text on how to use it was the README: more
than 400 lines, mixed with how to start a server, and on GitHub, where somebody with only a link does not look. They need a few
short pages with pictures.

**Decision.**

- The guide is a VitePress project in `guide/`, written in Markdown, in English. It has a `package.json` and a lock file of its
  own. Nothing of it is in the built app or in the release zip, and malzeit's server does not serve it.
- It is published on GitHub Pages, at `https://skerkewitz.github.io/malzeit/`, and only there.
- It is published with a release and describes the newest one, never the state of `develop`. `.github/workflows/guide.yml` runs
  after the workflow that makes the release, and builds the tag of the newest release. The guide names the version it describes.
- The item User guide in the main menu links to it. The link tells the site nothing about the page it was clicked on, whose
  address may be a room's link.
- Its pictures are screenshots that one command makes again (`npm run guide-pictures` in `web/`).
- It explains the way to work. Details stay in the tooltips and in the dialog Keyboard shortcuts, and what malzeit does exactly
  stays in the specs. Each page names the specs it describes, and the build fails when one of them does not exist, as it does
  on a dead link.

**Alternatives.** Serving the guide from malzeit's server would always match the version that runs and work without the internet,
but every release would carry the guide and its pictures, and the guide could not be read before somebody starts a server.
Plain Markdown on GitHub needs no build, but it looks like a repository to people who only want to draw. Starting the publishing
by the release's tag would need a rule for tags in the settings of the environment `github-pages`, which by default takes
deployments from the default branch alone.

**Consequences.** Node.js is needed to build the guide, never to run malzeit (ADR-6HK9Y1XX), and malzeit still asks no other host
for anything by itself (ADR-6J5CE00M). Somebody on a network without the internet cannot read the guide. Somebody whose server runs
an older malzeit reads about the newest one. A mistake in the guide is corrected with the next release. VitePress and its packages
have to be kept up to date; they are build tools, and only the static pages they make reach a reader.

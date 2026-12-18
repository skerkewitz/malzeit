# ADR-6HK9Y68F: The browser app is TypeScript built with Vite, with Svelte for the UI and plain TypeScript for the canvas

**Context.** The owner wants the app in TypeScript, built with Vite. It has two parts with
different needs: the canvas (drawing, hit testing, rendering), where speed matters and a
framework gets in the way, and the controls around it (toolbar, colour picker, the dialog for
the screen name, the list of participants, the Mermaid editor).

**Decision.** Vite builds the app. The controls are Svelte components. The canvas engine is
plain TypeScript without a framework and offers an API that the Svelte components call;
nothing from Svelte goes into the engine.

**Consequences.** Node is needed to develop and build malzeit, not to run it: the release zip
holds the built files (ADR-6HK9Y1XX). During development, Vite's dev server forwards API calls
to the Python server.

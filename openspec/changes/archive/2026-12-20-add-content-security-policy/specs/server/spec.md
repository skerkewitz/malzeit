# Spec Delta

## ADDED Requirements

### Requirement: The browser keeps the page to its own origin
The server SHALL send a Content Security Policy with every answer that lets the page load
scripts, styles, fonts and workers and connect only to its own origin, show pictures from
there and from `data:` URLs, and run no inline script, no inline style and no `eval`
(ADR-6HK9Y204, ADR-6HR8ZMTT). Everything the app does SHALL work without breaching it.

#### Scenario: Open the app
- **WHEN** a browser opens the app's page or a room link
- **THEN** the answer carries the header `Content-Security-Policy: default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'`

#### Scenario: Work in a room
- **WHEN** two people in a room write notes, draw Mermaid diagrams, paste a picture and export the board as PNG and SVG
- **THEN** the browser reports no breach of the policy

#### Scenario: Content that tries to reach another host
- **WHEN** code in the page asks for a picture or data from another host, adds an inline script or calls `eval`
- **THEN** the browser blocks it and makes no request to the other host

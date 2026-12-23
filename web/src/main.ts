import { mount } from "svelte";
import { FONTS_WAIT, loadFonts, whenFontsReady } from "./engine";
import App from "./ui/App.svelte";
import "./ui/global.css";

// The board is laid out in its fonts from the start (ADR-6J02RJ9Y). Where they take too long it is shown without,
// and measured again once they are there.
loadFonts();
void whenFontsReady(FONTS_WAIT).then(() => mount(App, { target: document.getElementById("app")! }));

# Buffer agent rules

## Typography

- Use the app's existing typeface everywhere. Never put `font-sans` (or any other font stack) on a page or component: the root layout already loads Inter and `globals.css` applies it.
- Never add letter-spacing (`tracking-*`) to text unless the design explicitly asks for it.
- Never use a monospace font.
- No numbered eyebrow kickers above headings (e.g. `02 / From positions to perspective`); headings stand on their own.
- Dark mode must never flash light: apply the stored theme before first paint (inline head script on `document.documentElement`) and key the theme styles on `[data-theme="dark"]` from `html`, not only on a hydrated component.

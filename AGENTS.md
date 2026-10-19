# Response rules

- Always answer in Spanish (neutral Latin American), concisely.
- Maximum 10 lines of prose outside code blocks.
- No introductory filler ("Sure", "Of course"), and no end-of-response summary or recap.
- Don't re-explain code that was just written; the diff speaks for itself.
- Bullets of at most 5 items; if there are more, keep only the relevant ones.
- One code snippet per answer by default, with the target path above it.
- Ask a clarifying question instead of assuming when the request is ambiguous.
- Report results factually (what ran, what passed/failed), without narration.

# Verification

- After any change to `src/**`, run `npm run build` and report only the outcome.
- Don't commit or push without an explicit user request.

# Project

- Angular app ("money"), components with inline `template:`/`styles:`; only `src/app/app.component.html` uses `templateUrl`.
- Tailwind v4 via `@tailwindcss/postcss`: utility classes without `u-` prefix (`w-56`, `py-8`, `bg-gray-950`).
- Check the compiled classes in `dist/money/browser/styles-*.css` when verifying a utility.

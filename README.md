# notepad-todo-app

A notepad and todo app, built with the components of [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs).

Every control on the screen is a component from the kit: `GlassButton`, `GlassActionButton`, `GlassInput`, `GlassTabs`,
`GlassAccordion`, `GlassDialog`, `GlassButtonGroup`, `GlassCard`, `GlassToaster`, and the kit's `Checkbox` and `Switch`.
The files in `src/components/liquid-glass/` are copied verbatim from the kit's registry
(`npx shadcn@4.24.1 add https://liquidglass.onemorethink.dev/r/liquid-glass.json`) and are never edited: the kit's rule
is to customise through props and class names only. Layout wrappers and the page background are plain markup, which is
what the kit's own layout guidance asks for.

Notes and tasks are stored in `localStorage` under the keys the previous version of the app used (`ph_notes`,
`ph_todos`, `ph_darkMode`), so existing data carries over.

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Deploy

Pushes to `main` build the app and publish it to GitHub Pages through `.github/workflows/deploy.yml`.
The site is served from `https://kedarnathdev.github.io/notepad-todo-app/`, which is why `base` in `vite.config.ts`
is `/notepad-todo-app/`.

## Requirements

React 19, Tailwind CSS v4 and a WebGL2 browser. Without WebGL2 the components keep their plain CSS look.

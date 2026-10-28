# secure-jsonata-studio

This template should help get you started developing with Vue 3 in Vite.

## Features

- Searchable JSONata expression examples are available beside the expression editor.
- Use **Options → Save Workspace** to save the current input, expression, and theme in this browser on this device. Saving is explicit; nothing is sent to a workspace API. Use **Load Saved Workspace** or **Delete Saved Workspace** to manage it.
- Recent query history is also kept in this browser's local storage.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```

### Deploy to Netlify

- This project is preconfigured with `netlify.toml`.
- Build command: `npm run build`
- Publish directory: `dist`
- Node version: `22.12.0`

If you connect this repo in Netlify, it should auto-detect the config and deploy without extra settings.

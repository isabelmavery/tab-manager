# Code Suggestions

## Styling

- **Warm off-white background** instead of pure white (e.g. `#f5f4f0`) — easier on the eyes and gives cards/elements somewhere to "sit"
- **Subtle borders + shadow on hover** instead of always-on shadows — keeps UI quiet until you interact with it
- **Micro lift on hover** — `transform: translateY(-1px)` makes cards feel physical and responsive
- **Sparse accent color** — pick one accent (e.g. indigo `#6366f1`) and use it only for key moments: focus rings, active states, highlights
- **Hide actions until hover** — buttons like delete/pin revealed on `:hover` reduce visual noise and keep the resting state calm

## UX patterns

**Inline status over alerts**
Instead of popping an alert when something is skipped or blocked, surface the information inline and quietly. For example, when importing tabs that are already saved, show "5 new · 3 already saved" next to the import button rather than interrupting the user. This is especially important for actions that will happen frequently — alerts train users to dismiss without reading.

**Disable actions that would be no-ops**
If the user's input would result in nothing happening (e.g. all pasted URLs already exist), keep the submit button disabled. It signals the situation without needing any explanation.

**Normalize before comparing**
When checking for duplicates, normalize both sides of the comparison first. `notion.so` and `https://notion.so` are the same URL to a user but different strings — comparing raw input against stored values will miss matches. Run both through the same normalization function (`normUrl` here) before checking equality. This applies broadly: email addresses, slugs, file paths — always normalize before comparing.

## Modules & package.json

**What are ES modules?**
A way to split JavaScript across multiple files using `import`/`export`. Instead of one giant `<script>` block, you pull logic into separate files (e.g. `store.js`) and import only what you need. This makes code testable, reusable, and easier to reason about.

```js
// store.js
export function addTab() { ... }

// index.html or another file
import { addTab } from './store.js';
```

To use modules in a `<script>` tag, add `type="module"`:
```html
<script type="module">
  import { addTab } from './store.js';
</script>
```

**The `file://` gotcha**
Chrome (and Safari) block ES module imports when you open an HTML file directly from your filesystem (`file://`). It's a CORS restriction — the browser treats each local file as a different origin. Firefox allows it. The fix: run a local dev server so the browser loads files over `http://localhost` instead.

```bash
npx serve .         # simplest option, no install needed
python3 -m http.server  # built into macOS/Linux
```

**What is `package.json`?**
The config file for a Node.js project. You need it when you want to:
- Use npm packages (e.g. Vitest for testing, a local server)
- Define scripts you can run with `npm run <name>`
- Declare what packages the project depends on

You don't need `package.json` for a plain HTML file. It becomes relevant the moment you add tooling — a test runner, a bundler, a dev server, etc.

```json
{
  "scripts": {
    "dev": "npx serve .",      // npm run dev → starts local server
    "test": "vitest run"       // npm test → runs tests
  },
  "devDependencies": {
    "vitest": "^3.0.0"         // only needed for development, not production
  }
}
```

**`dependencies` vs `devDependencies`**
- `dependencies` — things your app needs to run (e.g. a UI library)
- `devDependencies` — things only needed during development (test runners, bundlers, linters). Users/servers don't need these installed.

**Testing a simple HTML file**
The cleanest approach: pull state logic into a pure JS module (`store.js`) with no DOM or browser API calls. Test that module with Vitest (runs in Node, no browser needed). The HTML imports the module for actual use. This separates concerns — logic is tested, UI is just display.

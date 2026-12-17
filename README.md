# Angular Release Lab

Can a team update one part of a dashboard while people keep working in the other two? This small Angular 22 app lets you try it with three independently built micro-frontends and a Webpack Module Federation host.

[Open the live demo](https://omarturky.github.io/angular-release-lab/) · [Inspect the host](src/host.ts) · [Read the browser tests](test/browser.test.cjs)

[![Dispatch v2 shows three urgent orders while Intake keeps eight requests and Reports stays on the monthly view.](demo.png)](https://omarturky.github.io/angular-release-lab/)

## Try the switch

1. Click **Add request** in Intake and **Show month** in Reports. You should see **8 open** and **88% on time**.
2. Click **Load Dispatch v2** and then **Filter urgent**. The middle panel now shows **3 urgent**.
3. Click **Roll back to v1**. The original queue returns. Your request count and reporting period stay where you left them.

This is a browser simulation with fictional data. It switches between two prebuilt versions of Dispatch. It doesn't deploy software to a server. Refreshing resets the sample data.

## Run locally

Use Node.js 24.15 or a compatible release and npm.

```sh
npm ci
npm start
```

Open [localhost on port 4173](http://127.0.0.1:4173). To experiment with an independent build, change the wording in [Dispatch v2](src/dispatch-v2.ts), run `npm run build:dispatch` in a second terminal, then refresh and load v2. Only `dist/dispatch2` is rebuilt.

## Where the boundaries are

- [Build configuration](build.cjs) gives each remote its own entry and output directory. The shell supplies a compatible Angular runtime. Each remote exports a standalone component named `Panel`.
- [The host](src/host.ts) tracks three named slots. It changes the component in the Dispatch slot only after the replacement loads. The other components retain their local signal state.
- [The upgrade loader](src/load-upgrade.ts) fetches the v2 entry on demand. If it fails, v1 remains visible. In the browser's Network panel, filter by `remoteEntry.js` to see the fourth entry arrive when you switch.

**Trade-off.** Separate builds make a targeted release possible, but all three components still share a browser and Angular runtime. The host handles a missing bundle. A runtime exception inside a mounted component needs separate handling. Dispatch's own filter resets when it is remounted.

## Run the checks

```sh
npx playwright install chromium
npm test
```

The [browser tests](test/browser.test.cjs) cover network requests, upgrade and rollback, a missing update, an unavailable initial remote and a narrow viewport. Set `BROWSER_CHANNEL=chrome` to use an installed Chrome browser instead of Playwright's Chromium.

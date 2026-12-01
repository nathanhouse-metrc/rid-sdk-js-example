# rid-sdk-js-example

An example JS app showcasing the rid-sdk functionality.

**Retail ID SDK Explorer** is a local web app for trying the Metrc Retail ID
JavaScript SDK (`@metrc/retailid`, from
[rid-sdk/javascript](https://github.com/nathanhouse-metrc/rid-sdk/tree/main/javascript))
without writing code. It has the same tabs and features as the Python example
([rid-sdk-python-example](https://github.com/nathanhouse-metrc/rid-sdk-python-example)).
Each SDK feature has inputs, action buttons and a results panel.

| Tab | SDK feature |
| --- | --- |
| **Settings** | Enter and save `vendor_api_key`, `user_api_key`, `state_code` and `base_url`; *Test connection* calls `getFacilities()` |
| **Encode** | `getShortUrl(batchId, index, { domain, base64 })`: batch ID + index → Retail ID URL (base36 or base64, custom domain) |
| **Decode** | `new RetailIdPair(url, strict)` and `shortCodeFromUrl()`: URL or short code → batch ID + index, re-encoded both ways |
| **Access** | `getFacilities()` |
| **Label printing** | `getAllotment()`, `getAvailableTags()`, `getPackage()`, `getPackagesInfo()`, `generate()` |
| **Receiving** | `receive()`, `receiveByQr()`, `associatePackage()`, `merge()` |
| **Point of sale** | `postSales()` to any of the sales endpoints (`receipts`, `deliveries`, …) |
| **Catalog** | `getGlobalProducts()`, `getGlobalProduct()` |

Encode and Decode run entirely in your browser, on the SDK itself, with no
server round trip and no keys. The API tabs use a `RetailIdClient` built from
the saved settings (with `loadConfig()` from `@metrc/retailid/node`), and share
one facility license number field. Calls that change data in Metrc (generate,
associate, merge, sales) have a red *Send (changes data)* button and ask for
confirmation first.

## Screenshots

![Encode tab: batch ID and index encoded to HTTPS://1A4.COM/10NOIEYKAJDG6CF0EXGJL](docs/screenshots/encode.png)

<details>
<summary>More screenshots</summary>

**Settings**: saved keys stay on the server and are shown masked.

![Settings tab](docs/screenshots/settings.png)

**Decode**: a scanned URL broken back into batch ID and index.

![Decode tab](docs/screenshots/decode.png)

**Access**: checking the saved keys by listing facilities.

![Access tab](docs/screenshots/access.png)

**Label printing**: Retail ID info for a package.

![Label printing tab](docs/screenshots/label-printing.png)

**Receiving**: QR URLs and status for a package.

![Receiving tab](docs/screenshots/receiving.png)

**Point of sale**: reporting a sale with Retail IDs in `QrCodes`.

![Point of sale tab](docs/screenshots/point-of-sale.png)

**Catalog**: one Global Product.

![Catalog tab](docs/screenshots/catalog.png)

</details>

The API results in these screenshots come from the local fake API used by the
tests, not from Metrc. To regenerate them after changing the UI (needs Chrome
or Edge installed; set `CHROME_PATH` if it is not found):

```bash
node tools/take-screenshots.mjs
```

## How it works

The SDK's QR encoding and decoding is browser-safe, but its API client is
**server-side only**: it carries your API keys and refuses to run in a browser.
So the app is two parts:

- `public/`, the page in your browser: inputs, buttons and results. Encode and
  Decode run here (`public/codec.js`), importing the SDK's own ES module bundles
  through an import map in `index.html` (`@metrc/retailid` for
  `getShortUrl()`/`RetailIdPair`, and `@metrc/retailid/api` for
  `shortCodeFromUrl()` only). The page never sees the saved API keys, only a
  masked form (`••••••••1234`). To change a key, type a new one; leaving a key
  field blank keeps the saved key.
- `src/server.js`, a small Node server (no dependencies besides the SDK) that
  serves the page and the SDK bundles from the installed package, and runs
  every Retail ID API call. It listens on `127.0.0.1` only, answers only
  requests addressed to it, and only accepts JSON POSTs from its own page.

## Requirements

- [Node.js](https://nodejs.org/) 22 or newer (the SDK's API client uses the
  built-in `fetch`).
- A local checkout of [rid-sdk](https://github.com/nathanhouse-metrc/rid-sdk)
  **next to this repository**, with the JavaScript SDK built:

  ```
  git/
  ├── rid-sdk/                ← SDK checkout
  │   └── javascript/         ← the @metrc/retailid package
  └── rid-sdk-js-example/     ← this repo
  ```

  The API tabs need the SDK's Retail ID API client (`@metrc/retailid/api`). If
  your rid-sdk checkout does not have `javascript/src/api/` yet, check out a
  branch that does (for example `main`). Use a recent `main`: older builds
  fail to decode Base64 codes that contain `-` or `_` (fixed in [rid-sdk#6](https://github.com/nathanhouse-metrc/rid-sdk/pull/6)),
  and the QR vector tests need `test-vectors/qr-vectors.json`.

## Install

The app depends on the SDK through the local checkout
(`"@metrc/retailid": "file:../rid-sdk/javascript"` in `package.json`), so SDK
changes are picked up after rebuilding the SDK, without reinstalling. If your
rid-sdk checkout lives elsewhere, edit that path.

Build the SDK once (and again after changing it):

```bash
cd ../rid-sdk/javascript
npm ci
npm run build
```

Then install this app:

```bash
cd rid-sdk-js-example
npm install
```

## Run

```bash
npm start
```

This starts the server at <http://127.0.0.1:8640/> and opens it in your default
browser. Use `npm start -- --no-open` to skip opening a browser, and set `PORT`
to use another port.

On first launch the app opens on **Settings**. Fill in your keys and either a
`state_code` (e.g. `md` → `https://api-md.metrc.com`) or a `base_url` (which
overrides the state code; use it for the Sandbox), then **Save** and **Test
connection**.

## Where settings are stored

Settings are saved to `settings.json` in the repository root, using the same
keys as the SDK's `config.json`, so the file also works with
`createClientFromConfigFile("settings.json")`, and with the Python example
app. Extra keys in the file (`timeout`, `max_retries`, `backoff_base`) are kept
and used. The app also remembers the last facility license number there.

`settings.json` holds your API keys and is listed in `.gitignore`; never commit
it. To keep it somewhere else, set `RID_EXAMPLE_SETTINGS` to a file path before
starting the app.

## Look and feel

Colours and fonts follow the Metrc design used in Metrc's shared prototypes and
the Python example (forest-green brand bar, warm off-white surfaces, Inter and
IBM Plex Mono); all of them are tokens at the top of `public/styles.css`. Inter
and IBM Plex Mono are used when installed (free from Google Fonts); otherwise
the app falls back to Segoe UI / Helvetica and Cascadia Mono / Consolas / Menlo.

## Differences from the Python example

- It is a local web app rather than a desktop window, because the JavaScript
  API client must not run in a browser.
- Saved API keys are write-only in the UI (see *How it works*); *Forget saved
  keys* removes them.
- Results show the JavaScript SDK's models, so fields are camelCase
  (`qrCount`, `issuanceId`) and `getAllotment()` returns a list.
- The JavaScript SDK encodes indexes from 0 to 4294967295. The shared QR test
  vectors only cover indexes below 2147483648 (2^31), so labels above that may
  not decode in the other SDKs.

## Tests

The tests drive every API tab's server endpoint against the real SDK, with a
local fake of the Retail ID API, and call the page's Encode and Decode code
directly, so they need no keys and change nothing in Metrc:

```bash
npm test
```

They also check Encode and Decode against the SDK's canonical QR test vectors,
read from `../rid-sdk/test-vectors/qr-vectors.json` (set `RID_SDK_VECTORS` to
use another file). If your rid-sdk checkout predates that file, those tests are
skipped.

## Project layout

```
src/
├── server.js     local HTTP server: page, SDK bundles, settings, API calls
├── actions.js    API tabs; one action per RetailIdClient method
└── settings.js   load/save settings.json
public/
├── index.html    page shell
├── app.js        tabs, cards and the results panel
├── codec.js      Encode and Decode (runs in the page; also imported by tests)
└── styles.css    colours, fonts and layout
test/
├── app.test.js   end-to-end tests of the server and API tabs
├── codec.test.js Encode and Decode
├── qr-vectors.test.js   Encode/Decode against rid-sdk's canonical QR vectors
└── fake-api.js   fake Retail ID API server, shared with the screenshot tool
tools/take-screenshots.mjs   regenerates docs/screenshots/
```

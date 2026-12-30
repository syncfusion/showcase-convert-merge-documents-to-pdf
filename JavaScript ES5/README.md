# Convert and Merge Documents to PDF for JavaScript ES5

Select or drop files, remove any you don't want, and select **Create PDF**. The files are converted in the order shown and download as one `MergedDocument.pdf`.

This page uses Syncfusion JavaScript controls and plain ES5 scripts. It has no framework, and it runs without a build step. The conversion itself runs in a separate API.

## Prerequisites

- Node.js 24 and npm, for the local web server. The page was tested with Node.js 24.16.0.
- A current browser. The scripts use ES5 syntax but need browser features such as `fetch`, so Internet Explorer is not supported.
- A running copy of the document conversion API, which needs the .NET 10 SDK. It is in the [`API`](../API) folder of this repository.

## Run the page

1. Start the API. In its `ConvertAndMergeDocumentsToPdf` project folder, run

   ```sh
   dotnet run --launch-profile http
   ```

2. In a second terminal, open this `JavaScript ES5` folder and run

   ```sh
   npm ci
   npm start
   ```

3. Open <http://localhost:5200/>. Use `localhost`, not `127.0.0.1`, because the API accepts only the addresses it lists.

To try it, choose two small PDFs, select **Create PDF** and check that the pages follow the order shown. The list clears after each attempt.

After you edit a file, refresh the browser. Any other static web server works too, but opening `index.html` straight from disk does not, because the API refuses it.

## Settings

Edit `js/config.js` and refresh the page.

| Setting | Default | Purpose |
| --- | --- | --- |
| `apiBaseUrl` | `http://localhost:5183` | Address of the conversion API. |
| `licenseKey` | empty | Syncfusion license key. Visitors can see it. |

To run the page at another address, add that address to `Cors:AllowedOrigins` in the API's settings. If the page reports a network error while the API is running, check this first.

Without a license key, the page shows a trial banner. The API reads its own `SYNCFUSION_LICENSE_KEY`. Without one, converted pages carry a trial watermark. Don't commit a real key.

## Host the page

You can copy the page's files to any web server as they are. To set the options without editing files, run `npm run build` with these environment variables and host the `dist` folder.

| Variable | Default | Purpose |
| --- | --- | --- |
| `BASE_PATH` | `/` | Public path of the page, such as `/tools/pdf/`. |
| `API_BASE_URL` | the page's own host | Address of the conversion API. |
| `SYNCFUSION_LICENSE_KEY` | empty | Syncfusion license key. Visitors can see it. |

## How it works

- `index.html` holds the page and loads the scripts in order.
- `js/app.js` starts the AppBar, Uploader, Button, Message, Spinner and Toast controls, decides which files are accepted, sends them in one request, checks the answer and starts the download. Card uses its CSS classes.
- `js/theme.js` switches between light and dark and remembers the choice.
- `css/site.css` holds the page styles for both themes.
- `lib/syncfusion` holds the Syncfusion scripts and a stylesheet with only the Material 3 styles in use. `VERSIONS.txt` lists the versions. `npm audit` does not check these files. Replace them together when you update.

Message inserts its `content` as HTML. Escape file names and other user text first, as `showError` in `js/app.js` does, so that text can't run as code.

## Limits

- The whole upload can be up to 30,000,000 bytes, including a small amount of form data. A proxy or web server can set a lower limit.
- The page accepts 16 file types. On macOS, 14 of them converted. HTM and HTML need the API's Blink files, which were missing there. The older `.ppt` format is not accepted, so save those files as `.pptx`.
- Tested on macOS with Chromium. Not tested on Windows or in other browsers.

# Convert and Merge Documents to PDF for JavaScript

Select or drop files, remove any you don't want, and select **Create PDF**. The files are converted in the order shown and download as one `MergedDocument.pdf`.

This app uses Syncfusion JavaScript controls without a framework. It is written in TypeScript. The conversion itself runs in a separate API.

## Prerequisites

- Node.js 24 and npm. The app was tested with Node.js 24.16.0.
- A modern browser.
- A running copy of the document conversion API, which needs the .NET 10 SDK. It is in the [`API`](../API) folder of this repository.

## Run the app

1. Start the API. In its `ConvertAndMergeDocumentsToPdf` project folder, run

   ```sh
   dotnet run --launch-profile http
   ```

2. In a second terminal, open this `JavaScript` folder and run

   ```sh
   npm ci
   npm run dev
   ```

3. Open <http://localhost:5175/>.

To try it, choose two small PDFs, select **Create PDF** and check that the pages follow the order shown. The list clears after each attempt.

To check a production build, run `npm run build` and `npm run preview`, then open <http://localhost:4175/>.

## Settings

Copy `.env.example` to `.env` and change what you need. Restart or rebuild afterwards.

| Setting | Default | Purpose |
| --- | --- | --- |
| `VITE_PROXY_TARGET` | `http://localhost:5183` | Where the development and preview servers send conversion requests. |
| `VITE_BASE_PATH` | `/` | Public path of a built app, such as `/tools/pdf/`. |
| `VITE_API_BASE_URL` | empty | Address of the API for a built app. Leave it empty when the API shares the app's host. |
| `VITE_SYNCFUSION_LICENSE_KEY` | empty | Syncfusion license key. It is built into the app, so visitors can see it. |

When `VITE_API_BASE_URL` names another host, add the app's address to `Cors:AllowedOrigins` in the API's settings.

Without a license key, the page shows a trial banner. The API reads its own `SYNCFUSION_LICENSE_KEY`. Without one, converted pages carry a trial watermark. Keep `.env` out of source control.

## How it works

- `index.html` holds the page. `src/main.ts` starts the AppBar, Uploader, Button and Message controls, uses Syncfusion's Spinner and Toast functions, and keeps the page in step with the file list. Card uses its CSS classes.
- `src/fileRules.ts` decides which files are accepted.
- `src/apiClient.ts` sends the files in one request, checks the answer and starts the download.
- `src/theme.scss` includes only the Material 3 styles in use. `src/styles.css` holds the page styles for both themes.

Message inserts its `content` as HTML. Escape file names and other user text first, as `showError` in `src/main.ts` does, so that text can't run as code.

## Limits

- The whole upload can be up to 30,000,000 bytes, including a small amount of form data. A proxy or web server can set a lower limit.
- The page accepts 16 file types. On macOS, 14 of them converted. HTM and HTML need the API's Blink files, which were missing there. The older `.ppt` format is not accepted, so save those files as `.pptx`.
- Tested on macOS with Chromium. Not tested on Windows or in other browsers.

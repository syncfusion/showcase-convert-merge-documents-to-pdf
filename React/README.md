# Convert and Merge Documents to PDF for React

Select or drop files, remove any you don't want, and select **Create PDF**. The files are converted in the order shown and download as one `MergedDocument.pdf`.

This is a React 19 and TypeScript app that uses Syncfusion React controls. The conversion itself runs in a separate API.

## Prerequisites

- Node.js 24 and npm.
- A modern browser.
- A running copy of the document conversion API, which needs the .NET 10 SDK. It is in the [`API`](../API) folder of this repository.

## Run the app

1. Start the API. In its `ConvertAndMergeDocumentsToPdf` project folder, run

   ```sh
   dotnet run --launch-profile http
   ```

2. In a second terminal, open this `React` folder and run

   ```sh
   npm ci
   npm run dev
   ```

3. Open <http://localhost:5173/convert-and-merge-documents-to-pdf/react/>.

## Settings

Copy `.env.example` to `.env` and change what you need. Restart or rebuild afterwards.

| Setting | Default | Purpose |
| --- | --- | --- |
| `VITE_PROXY_TARGET` | `http://localhost:5183` | Where the development server sends conversion requests. |
| `VITE_API_BASE_URL` | empty | Address of the conversion API for a production build. Leave empty when the API is on the same host. |
| `VITE_SYNCFUSION_LICENSE_KEY` | empty | Syncfusion license key. It is built into the app, so visitors can see it. |

To host the app under another path, change `base` in `vite.config.ts` and the path in `src/basePath.ts`.

Without a license key, the page shows a trial banner. The API reads its own `SYNCFUSION_LICENSE_KEY`. Without one, converted pages carry a trial watermark. Keep `.env` out of source control.

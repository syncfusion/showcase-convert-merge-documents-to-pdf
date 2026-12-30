# Convert and Merge Documents to PDF for ASP.NET Core

Select or drop files, remove any you don't want, and select **Create PDF**. The files are converted in the order shown and download as one `MergedDocument.pdf`.

This is a .NET 10 Razor Pages app that uses Syncfusion ASP.NET Core controls. The conversion itself runs in a separate API.

## Prerequisites

- .NET 10 SDK and access to NuGet packages. The app uses Syncfusion.EJ2.AspNet.Core 35.1.43.
- A modern browser.
- A running copy of the document conversion API. It is in the [`API`](../API) folder of this repository.

## Run the app

1. Start the API. In its `ConvertAndMergeDocumentsToPdf` project folder, run

   ```sh
   dotnet run --launch-profile http
   ```

2. In a second terminal, open the `ConvertAndMergeDocumentsToPdf.Web` folder and run

   ```sh
   dotnet run
   ```

3. Open <http://localhost:5200/>.

To try it, choose two small PDFs, select **Create PDF** and check that the pages follow the order shown. The list clears after each attempt.

## Settings

Set these in `appsettings.json` or as environment variables.

| Setting | Default | Purpose |
| --- | --- | --- |
| `ApiBaseUrl` | `http://localhost:5183` | Base address of the conversion API, without the operation path. Use HTTPS for a remote service. |
| `ApiTimeoutSeconds` | `180` | How long to wait for a conversion. |
| `PUBLIC_BASE_PATH` | none | Public path of the app, such as `/tools/pdf`, when it is not at the root of its host. |
| `SYNCFUSION_LICENSE_KEY` (environment) or `Syncfusion:LicenseKey` | none | Syncfusion license key for this app. |

The API reads its own `SYNCFUSION_LICENSE_KEY`. Without one, converted pages carry a trial watermark. Keep keys out of source control.

## How it works

- `Pages/Index.cshtml` and `Pages/Shared/_Layout.cshtml` declare the AppBar, Uploader, Button and Message controls with tag helpers. Card uses its CSS classes.
- `wwwroot/js/merge.js` keeps the chosen files in the browser, sends them in one request, shows the Spinner and Toast, and starts the download.
- `MergeEndpoint.cs` passes that request to the conversion API and returns its answer. It stores nothing and sends no cookies or credentials.
- Syncfusion scripts and the Material 3 stylesheet are served by the app, not from a CDN. `wwwroot/lib/syncfusion/VERSIONS.txt` lists them. Update them together with the NuGet package.

## Limits

- The whole upload can be up to 30,000,000 bytes, including a small amount of form data. A single file just under that size works. A proxy or web server can set a lower limit.
- The page accepts 16 file types. On macOS, 14 of them converted. HTM and HTML need the API's Blink files, which were missing there. The older `.ppt` format is not accepted, so save those files as `.pptx`.
- Tested on macOS with Chromium. Not tested on Windows, IIS or other browsers.
- The app has no sign-in. Add access control and rate limiting before you host it publicly.

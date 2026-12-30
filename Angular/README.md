# Convert and Merge Documents to PDF for Angular

Choose or drop documents, review their order, remove unwanted entries and select **Create PDF**. The result downloads as `MergedDocument.pdf`.

This folder contains the Angular 19.2.25 client. **Conversion requires a separate instance of the shared .NET 10 document processing API.** Use only files you are authorized to send to that service. Start with synthetic test documents.

## Run locally

Install Node.js 22 and npm. From the directory containing `package.json`, run

```sh
npm ci
npm start
```

Open [the development app](http://localhost:4200/). The interface can run before the API is available. To convert documents, configure one of the following options.

- **Local service.** Leave `apiBaseUrl` empty in `src/environments/environment.ts`. The Angular development server uses `proxy.conf.json` to forward `/Merge` requests to `http://localhost:5183`. For the [shared API](../API), install the .NET 10 SDK and run the command below in a separate terminal from its `ConvertAndMergeDocumentsToPdf` project directory. For another local port, change the proxy target and restart Angular.
- **Hosted service.** Set `apiBaseUrl` in `src/environments/environment.ts` to the service base URL supplied by your API administrator. Exclude the operation path. Configure the API to allow the client origin for cross-origin requests. Restart Angular or rebuild.

```sh
dotnet run --launch-profile http
```

The client sends one multipart `POST /Merge/MergeDocuments` with repeated `files` fields in queue order. It checks the response type and PDF signature before downloading.

## Syncfusion controls and licensing

The app uses Syncfusion 35.1 AppBar, Card, Uploader, Button, Spinner and Toast, with local Material 3 styles and icons. The lockfile records exact dependency versions.

For a licensed build, supply the appropriate Syncfusion JavaScript license through your organization's build process using `syncfusionLicenseKey` in `src/environments/environment.ts`. The client reads this file for both development and production builds. Without a key, a trial notice may cover the header on small screens. Client configuration is visible to browsers. Keep server credentials out of it and keep license values out of source control. Configure the shared service's `SYNCFUSION_LICENSE_KEY` separately on the server.

## Build and verify

Run `npm run build`. Serve `dist/convert-merge-pdf/browser` at the site root. For another path, or to set the API address and license key without editing files, set the `BASE_PATH`, `API_BASE_URL` and `SYNCFUSION_LICENSE_KEY` environment variables for the build. Start and end `BASE_PATH` with a slash. The Angular development proxy is inactive when serving the production build. Configure a server-side `/Merge` proxy or supply the hosted API base before building.

1. Select two one-page PDFs with different headings. Check the file count, remove one, then add it again.
2. Select **Create PDF** and verify the two pages appear in the displayed order.
3. Try an empty file. Check that it is rejected and that a valid file can still be selected.

## Limits and compatibility

- Files must be nonempty and at most 30,000,000 bytes each. The service or proxy may impose a lower limit on the entire request.
- The queue resets after each conversion attempt. Only the theme preference persists in the browser.
- The picker recognizes 16 extensions. Fourteen converted successfully on the tested service. **HTM and HTML** failed on macOS because the server lacked the required Blink runtime files. The older `.ppt` format is not accepted, so save those files as `.pptx`. PPTX converted successfully. Verify these formats on your target server before relying on them.

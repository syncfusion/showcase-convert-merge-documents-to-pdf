# Convert and Merge Documents to PDF for Blazor

Select or drop files, review their order, remove unwanted items and select **Create PDF**. The result downloads as `MergedDocument.pdf`.

This solution is **one .NET 10 Blazor Web App**. Run the `ConvertMerge` host. It serves the `ConvertMerge.Client` companion project automatically. The converter uses Interactive Auto, so a first visit can run interactively on the server and a later visit can use WebAssembly after the client assets have downloaded.

## Prerequisites

- .NET 10 SDK and access to NuGet packages. The projects reference Microsoft ASP.NET Core WebAssembly 10.0.16 and Syncfusion Blazor 35.1.43.
- A modern browser with JavaScript and WebAssembly enabled.
- A separate instance of the shared document processing API for conversion. This folder contains the Blazor app and its forwarding endpoint. The conversion engine is in the [`API`](../API) folder.

## Connect the shared API

For a hosted service, set `ApiBaseUrl` in `ConvertMerge/appsettings.json` or supply the `ApiBaseUrl` environment variable to the host. Use the absolute service base URL without the merge operation path. Use HTTPS for a remote service.

For a local service, the default base is `http://localhost:5183`. To run the [shared API](../API), open a separate terminal in its `ConvertAndMergeDocumentsToPdf` project directory and run

```sh
dotnet run --launch-profile http
```

The browser posts one ordered multipart request to `/Merge/MergeDocuments` on the Blazor host. The host streams it to the same operation on the configured service. Only submit documents you are authorized to send there. File contents stay out of the interactive Blazor circuit. Only the theme preference is saved by the client between visits.

## Run the app

Open a terminal in the `Blazor` directory, next to `ConvertMerge.sln`.

```sh
dotnet restore ConvertMerge.sln
dotnet build ConvertMerge.sln --no-restore
dotnet run --project ConvertMerge --no-build
```

Open [the local app](http://localhost:5197/). The host's HTTP launch profile selects this address. If you change the port, use the address printed by the host.

1. Choose two small synthetic PDFs with different headings. Remove the second, add it back and confirm the file count.
2. Select **Create PDF**. Verify the downloaded pages follow the displayed order. The queue clears after each attempt.
3. Try a PDF and PNG together. If conversion fails, confirm the API is running and the host has the correct base URL.

To serve the app under a path such as `/tools/pdf`, set the `PUBLIC_BASE_PATH` environment variable to that path.

## Syncfusion components and licensing

The app uses SfAppBar, SfCard, SfUploader, SfButton, SfSpinner and SfToast with Material 3 styling. Both startup projects register Syncfusion services and use the same license key. Use a valid key for the installed version and follow your organization's Syncfusion license policy.

- Set `SYNCFUSION_LICENSE_KEY` or `Syncfusion__LicenseKey` in the host environment. The WebAssembly client reads the key from the host at `/client-license`, so visitors can see it.
- Configure the separate API with its own `SYNCFUSION_LICENSE_KEY` environment variable. Keep license values out of source control. Trial notices may appear without registration.

## Limits and known issues

- The picker accepts nonempty files up to 30,000,000 bytes **per file**. The host limits the **entire multipart request**, including headers and boundaries, to 30,000,000 bytes. A single file exactly at the picker limit exceeds the request limit. For HTTP 413, use fewer or smaller files. A service or proxy can impose additional limits.
- The picker recognizes 16 extensions. Fourteen converted successfully on the tested service. HTM and HTML failed on macOS because the server lacked the required Blink runtime files. The older `.ppt` format is not accepted, so save those files as `.pptx`.
- One rapid WebAssembly test received HTTP 200 for a DOCX request without a detected download. Two repeat sequences passed. Check the browser's download list before retrying rapid successive conversions.
- **Cancel** stops the pending browser transfer. The conversion service may still finish work it has already received.

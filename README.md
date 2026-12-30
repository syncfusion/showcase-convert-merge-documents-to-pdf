# Convert and Merge Documents to PDF

Upload Word, Excel, PowerPoint, HTML, Markdown, XPS, images, or PDF files and convert and merge them into a single consolidated PDF document. Built with Syncfusion Document Processing libraries and Syncfusion UI controls.

Each platform has its own folder with its own README. Every app sends the files to the same conversion API, so start the API first.

| Folder | What it contains |
| --- | --- |
| [`API`](API) | ASP.NET Core conversion API used by every app |
| [`React`](React) | React |
| [`Angular`](Angular) | Angular |
| [`Vue`](Vue) | Vue 3 |
| [`Blazor`](Blazor) | Blazor Web App |
| [`ASP.NET Core`](ASP.NET%20Core) | ASP.NET Core Razor Pages |
| [`JavaScript`](JavaScript) | JavaScript controls with TypeScript, without a framework |
| [`JavaScript ES5`](JavaScript%20ES5) | JavaScript controls with plain ES5 scripts |

## Start the API

With the .NET 10 SDK installed, open `API/ConvertAndMergeDocumentsToPdf` and run

```sh
dotnet run --launch-profile http
```

Then follow the README in the folder of the platform you want.

## Supported files

PDF, DOC, DOCX, DOT, DOTX, RTF, XLS, XLSX, PPTX, HTML, HTM, MD, XPS, JPG, JPEG and PNG. The older PowerPoint format, PPT, is not supported. Save those files as PPTX first.

## Syncfusion license

These apps use Syncfusion packages, which need a [Syncfusion license](https://www.syncfusion.com/sales/licensing). Set the key as each README describes, and keep it out of source control. Without a key, the apps show a trial notice and converted pages carry a watermark.

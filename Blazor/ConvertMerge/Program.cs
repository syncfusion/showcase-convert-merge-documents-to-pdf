using ConvertMerge;
using Syncfusion.Blazor;
using ConvertMerge.Components;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSyncfusionBlazor();
builder.AddMergeApi();
var licenseKey = builder.Configuration["Syncfusion:LicenseKey"] ?? builder.Configuration["SYNCFUSION_LICENSE_KEY"];
if (!string.IsNullOrWhiteSpace(licenseKey))
    Syncfusion.Licensing.SyncfusionLicenseProvider.RegisterLicense(licenseKey);


// Add services to the container.
builder.Services.AddRazorComponents()
    .AddInteractiveServerComponents()
    .AddInteractiveWebAssemblyComponents();

var app = builder.Build();

// The public path of the app, such as /tools/pdf, when it is not at the root of its host.
app.UsePathBase(builder.Configuration["PUBLIC_BASE_PATH"]?.TrimEnd('/'));

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseWebAssemblyDebugging();
}
else
{
    app.UseExceptionHandler("/Error", createScopeForErrors: true);
}
// Error pages are for navigations. Preserve API status codes even on empty responses.
app.UseWhen(context => HttpMethods.IsGet(context.Request.Method), pages =>
    pages.UseStatusCodePagesWithReExecute("/not-found", createScopeForStatusCodePages: true));
app.UseRouting();
app.UseAntiforgery();

// Keep the vendor icons and controls local without importing a remote web font.
using var theme = new StreamReader(typeof(App).Assembly.GetManifestResourceStream("Material3.css")!);
var css = string.Join("\n", theme.ReadToEnd().Split('\n').Where(line => !line.StartsWith("@import url(")));
app.MapGet("/material3.css", () => Results.Text(css, "text/css"));
// The WebAssembly client registers the same key. A Syncfusion key is visible to visitors by design.
app.MapGet("/client-license", () => Results.Text(licenseKey ?? ""));
app.MapPost(MergeEndpoint.Path, MergeEndpoint.Forward);
app.MapStaticAssets();
app.MapRazorComponents<App>()
    .AddInteractiveServerRenderMode()
    .AddInteractiveWebAssemblyRenderMode()
    .AddAdditionalAssemblies(typeof(ConvertMerge.Client._Imports).Assembly);

app.Run();

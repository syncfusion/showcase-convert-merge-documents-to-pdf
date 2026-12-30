using ConvertAndMergeDocumentsToPdf.Web;
using Syncfusion.Licensing;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddRazorPages();
builder.AddMergeApi();

var licenseKey =
    Environment.GetEnvironmentVariable("SYNCFUSION_LICENSE_KEY")
    ?? builder.Configuration["Syncfusion:LicenseKey"];
if (!string.IsNullOrWhiteSpace(licenseKey))
{
    SyncfusionLicenseProvider.RegisterLicense(licenseKey);
}

var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error");
    app.UseHsts();
}

// The public path of the app, such as /tools/pdf, when it is not at the root of its host.
app.UsePathBase(app.Configuration["PUBLIC_BASE_PATH"]?.TrimEnd('/'));
app.UseRouting();
app.UseAuthorization();
app.MapPost(MergeEndpoint.Path, MergeEndpoint.Forward);
app.MapStaticAssets();
app.MapRazorPages()
   .WithStaticAssets();

app.Run();

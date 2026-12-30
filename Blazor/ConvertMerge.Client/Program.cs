using Syncfusion.Blazor;
using Microsoft.AspNetCore.Components.WebAssembly.Hosting;

var builder = WebAssemblyHostBuilder.CreateDefault(args);
builder.Services.AddSyncfusionBlazor();
using (var host = new HttpClient { BaseAddress = new Uri(builder.HostEnvironment.BaseAddress) })
{
    try
    {
        if (await host.GetStringAsync("client-license") is { Length: > 0 } key)
            Syncfusion.Licensing.SyncfusionLicenseProvider.RegisterLicense(key);
    }
    catch (HttpRequestException) { /* The app still works, with a trial notice. */ }
}


await builder.Build().RunAsync();

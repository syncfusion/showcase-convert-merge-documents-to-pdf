using System.Net.Http.Headers;

namespace ConvertAndMergeDocumentsToPdf.Web;

// Only forward the converter operation. Never forward browser cookies, credentials or arbitrary URLs.
internal static class MergeEndpoint
{
    public const string Path = "/Merge/MergeDocuments";

    // Kestrel applies the same limit to the complete multipart body, headers and boundaries included.
    private const long MaxBodyBytes = 30_000_000;

    public static void AddMergeApi(this WebApplicationBuilder builder)
    {
        var address = builder.Configuration["ApiBaseUrl"]?.TrimEnd('/');
        if (!Uri.TryCreate(address, UriKind.Absolute, out var uri) ||
            uri.Scheme is not ("http" or "https") || uri.UserInfo.Length != 0 ||
            uri.Query.Length != 0 || uri.Fragment.Length != 0)
            throw new InvalidOperationException("Configure ApiBaseUrl with the HTTP(S) service base URL.");

        var timeout = builder.Configuration.GetValue("ApiTimeoutSeconds", 180);

        builder.Services.AddHttpClient("MergeApi", client =>
        {
            client.BaseAddress = new Uri(address + "/");
            client.Timeout = TimeSpan.FromSeconds(timeout);
        }).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler
        {
            UseCookies = false,
            AllowAutoRedirect = false
        });
    }

    public static async Task Forward(HttpContext context, IHttpClientFactory factory, CancellationToken aborted)
    {
        var request = context.Request;
        var response = context.Response;
        response.Headers.CacheControl = "no-store";
        if (request.Headers["Sec-Fetch-Site"] == "cross-site")
        {
            response.StatusCode = StatusCodes.Status403Forbidden;
            return;
        }
        if (!MediaTypeHeaderValue.TryParse(request.ContentType, out var media) ||
            !string.Equals(media.MediaType, "multipart/form-data", StringComparison.OrdinalIgnoreCase) ||
            !media.Parameters.Any(p => p.Name.Equals("boundary", StringComparison.OrdinalIgnoreCase)
                                       && !string.IsNullOrWhiteSpace(p.Value)))
        {
            response.StatusCode = StatusCodes.Status415UnsupportedMediaType;
            return;
        }

        if (request.ContentLength > MaxBodyBytes)
        {
            response.StatusCode = StatusCodes.Status413PayloadTooLarge;
            return;
        }
        using var client = factory.CreateClient("MergeApi");
        using var message = new HttpRequestMessage(HttpMethod.Post, Path.TrimStart('/'))
        {
            Content = new StreamContent(request.Body)
        };
        message.Content.Headers.ContentType = media;
        message.Content.Headers.ContentLength = request.ContentLength;
        try
        {
            using var result = await client.SendAsync(message, HttpCompletionOption.ResponseHeadersRead, aborted);
            response.StatusCode = (int)result.StatusCode;
            response.ContentType = result.Content.Headers.ContentType?.ToString();
            response.Headers.XContentTypeOptions = "nosniff";
            if (result.Content.Headers.ContentDisposition is { } disposition)
                response.Headers.ContentDisposition = disposition.ToString();
            await result.Content.CopyToAsync(response.Body, aborted);
        }
        catch (OperationCanceledException) when (aborted.IsCancellationRequested) { }
        catch (OperationCanceledException) when (!response.HasStarted)
        {
            response.StatusCode = StatusCodes.Status504GatewayTimeout;
        }
        // A body sent without a length is only found to be too large while it is being read.
        catch (HttpRequestException error) when (!response.HasStarted &&
            error.InnerException is BadHttpRequestException { StatusCode: StatusCodes.Status413PayloadTooLarge })
        {
            response.StatusCode = StatusCodes.Status413PayloadTooLarge;
        }
        catch (HttpRequestException) when (!response.HasStarted)
        {
            response.StatusCode = StatusCodes.Status502BadGateway;
        }
    }
}

using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ConvertAndMergeDocumentsToPdf.Web.Pages;

public class IndexModel : PageModel
{
    public const int MaxFileBytes = 30_000_000;

    /// <summary>Formats the conversion API accepts.</summary>
    public static readonly string[] Extensions =
    [
        ".pdf", ".doc", ".docx", ".dot", ".dotx", ".rtf", ".xlsx", ".xls", ".pptx",
        ".jpg", ".jpeg", ".png", ".html", ".htm", ".xps", ".md"
    ];

    public static readonly string[] Groups = ["Word", "Excel", "PowerPoint", "PDF", "Images", "More"];
}

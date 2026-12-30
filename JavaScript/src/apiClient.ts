// Empty means the app's own host. The development server forwards /Merge to the conversion API.
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const FILE_NAME = 'MergedDocument.pdf';

// The API accepts 30,000,000 bytes for the whole request. Leave room for the form data around each file.
const MAX_UPLOAD_BYTES = 30_000_000;
const FORM_BYTES_PER_FILE = 1024;
const TOO_LARGE = 'The combined upload is too large. Choose fewer or smaller files.';

/** Plain guidance only. Server responses can contain details that visitors should not see. */
function describeFailure(status: number): string {
  if (status === 413) return TOO_LARGE;
  if (status === 502 || status === 503) return 'The conversion service is unavailable. Please try again later.';
  if (status === 504) return 'The conversion took too long. Try fewer or smaller files.';
  return `The documents could not be converted (HTTP ${status}). Check the files and try again.`;
}

/** Send the files in one request, in the order shown, and return the merged PDF. */
export async function mergeFiles(files: File[]): Promise<Blob> {
  // Check here because the API can drop an oversized request without a clear status.
  const size = files.reduce((total, file) => total + file.size + FORM_BYTES_PER_FILE, 0);
  if (size > MAX_UPLOAD_BYTES) throw new Error(TOO_LARGE);

  const body = new FormData();
  files.forEach(file => body.append('files', file));

  let response: Response;
  try {
    // The browser sets the multipart content type itself.
    response = await fetch(`${API_BASE_URL}/Merge/MergeDocuments`, { method: 'POST', body });
  } catch {
    throw new Error('Network error. Check your connection and try again.');
  }
  if (!response.ok) throw new Error(describeFailure(response.status));

  let pdf: Blob;
  try {
    pdf = await response.blob();
  } catch {
    throw new Error('Network error. The download was interrupted. Please try again.');
  }
  if (!pdf.size) throw new Error('Empty response from the server. Please try again.');
  if (pdf.type.split(';')[0] !== 'application/pdf' || await pdf.slice(0, 5).text() !== '%PDF-') {
    throw new Error('The server did not return a PDF. Please try again.');
  }
  return pdf;
}

export function downloadPdf(pdf: Blob): string {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(pdf);
  link.download = FILE_NAME;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  return FILE_NAME;
}

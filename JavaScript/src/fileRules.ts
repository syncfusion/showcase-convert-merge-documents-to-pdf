export const EXTENSIONS = [
  '.pdf', '.doc', '.docx', '.dot', '.dotx', '.rtf', '.xlsx', '.xls', '.pptx',
  '.jpg', '.jpeg', '.png', '.html', '.htm', '.xps', '.md',
];
export const MAX_FILE_BYTES = 30_000_000;

const key = (file: File) => JSON.stringify([file.name, file.size]);

/** Keep the valid files of a mixed selection, and explain each one that is left out. */
export function checkFiles(incoming: File[], current: File[]) {
  const seen = new Set(current.map(key));
  const accepted: File[] = [];
  const rejected: string[] = [];

  for (const file of incoming) {
    const dot = file.name.lastIndexOf('.');
    const extension = dot < 0 ? '' : file.name.slice(dot).toLowerCase();

    if (!EXTENSIONS.includes(extension)) rejected.push(`Unsupported file type: ${file.name}`);
    else if (!file.size) rejected.push(`Empty file: ${file.name}`);
    else if (file.size > MAX_FILE_BYTES) rejected.push(`File exceeds 30 MB: ${file.name}`);
    else if (!seen.has(key(file))) {
      seen.add(key(file));
      accepted.push(file);
    }
  }
  return { accepted, rejected };
}

export function describeFiles(files: File[]): string {
  if (!files.length) return 'Add at least one file to get started.';
  const kilobytes = files.reduce((total, file) => total + file.size, 0) / 1024;
  return `${files.length} ${files.length === 1 ? 'file' : 'files'} · ${kilobytes.toFixed(1)} KB selected. Try Create PDF.`;
}

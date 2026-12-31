import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { ButtonComponent } from '@syncfusion/ej2-react-buttons';
import {
  UploaderComponent,
  type FileInfo,
  type SelectedEventArgs,
  type RemovingEventArgs,
} from '@syncfusion/ej2-react-inputs';
import { ToastUtility } from '@syncfusion/ej2-react-notifications';
import { AppBarComponent } from '@syncfusion/ej2-react-navigations';
import { createSpinner, hideSpinner, showSpinner } from '@syncfusion/ej2-popups';
import {
  ACCEPTED_EXTENSIONS,
  downloadBlob,
  formatKB,
  mergeFiles,
  MergeError,
} from './services/apiClient';

interface SelectedFile {
  id: string;
  file: File;
}

const DOWNLOAD_FILENAME = 'MergedDocument.pdf';
/** Shared by every platform of this app, so the choice follows the visitor. */
const THEME_KEY = 'convert-and-merge-documents-to-pdf-theme';
const ACCEPTED_SET = new Set(ACCEPTED_EXTENSIONS.map((e) => e.toLowerCase()));
const ACCEPT_ATTR = ACCEPTED_EXTENSIONS.join(',');

/** Format strip groups shown under the dropzone (mock copy). */
const FORMAT_GROUPS = ['Word', 'Excel', 'PowerPoint', 'PDF', 'Images', 'More'];

function App() {
  const [files, setFiles] = useState<SelectedFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  // EJ2 `dropArea` must be passed after the element mounts (skill gotcha).
  const [dropAreaEl, setDropAreaEl] = useState<HTMLElement | null>(null);
  const uploaderRef = useRef<UploaderComponent | null>(null);
  const spinnerHostRef = useRef<HTMLDivElement | null>(null);
  const dropAreaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = spinnerHostRef.current;
    if (!loading || !host) {
      return;
    }
    createSpinner({ target: host, type: 'Material3' });
    showSpinner(host);
    return () => hideSpinner(host);
  }, [loading]);

  const onToggleTheme = useCallback(() => {
    const next = document.documentElement.classList.toggle('dark');
    setDark(next);
    try {
      localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
    } catch {
      // Storage may be blocked. The theme still changes for this visit.
    }
  }, []);

  // Hand the custom dashed dropzone to the Uploader as its drop target.
  useEffect(() => {
    setDropAreaEl(dropAreaRef.current);
  }, []);

  // Mirror of `files` for synchronous reads inside EJ2 event handlers —
  // React state updaters can be deferred, but `selected` args must be
  // mutated synchronously (EJ2 reads them right after the handler returns).
  const filesRef = useRef<SelectedFile[]>([]);

  const onSelected = useCallback((e: SelectedEventArgs) => {
    const incoming = e.filesData || [];
    const keep: FileInfo[] = [];
    const rejected: string[] = [];

    // `selected` fires before EJ2 base64-encodes the file, so `rawFile` is the
    // actual `File` and we can validate the extension synchronously for both
    // browse and drag-and-drop.
    for (const info of incoming) {
      const raw = info.rawFile as File | undefined;
      const ext = info.name.slice(info.name.lastIndexOf('.')).toLowerCase();
      if (raw instanceof File && ACCEPTED_SET.has(ext)) {
        keep.push(info);
      } else if (raw instanceof File) {
        rejected.push(info.name);
      }
    }

    // Dedupe against the current list, then hand EJ2 the filtered batch via
    // `isModified` + `modifiedFilesData` (v34 contract): EJ2 renders only the
    // listed entries. A fully-duplicate/rejected batch is blocked with
    // `cancel = true` so no phantom rows appear.
    const seen = new Set(
      filesRef.current.map((f) => `${f.file.name}-${f.file.size}`),
    );
    const additions = keep.filter(
      (info) => !seen.has(`${info.name}-${(info.rawFile as File).size}`),
    );

    if (rejected.length > 0) {
      setError(`Unsupported file type(s): ${rejected.join(', ')}`);
    } else if (additions.length > 0) {
      setError(null);
    }

    if (additions.length === 0) {
      e.cancel = true;
      return;
    }

    e.cancel = false;
    e.isModified = true;
    e.modifiedFilesData = additions;

    // Update the ref immediately (synchronous), then trigger the render.
    filesRef.current = [
      ...filesRef.current,
      ...additions.map((info) => ({
        id: `${info.id ?? info.name}-${info.size}`,
        file: info.rawFile as File,
      })),
    ];
    setFiles(filesRef.current);
  }, []);

  const onRemoving = useCallback((e: RemovingEventArgs) => {
    const removedNames = new Set((e.filesData || []).map((f) => f.name));
    setError(null);
    filesRef.current = filesRef.current.filter((f) => !removedNames.has(f.file.name));
    setFiles(filesRef.current);
  }, []);

  // Clicks EJ2's Browse button. The host input must stay type="file".
  const onChooseFiles = useCallback(() => {
    if (loading) {
      return;
    }
    const browseBtn = document.querySelector<HTMLElement>(
      '.e-file-select-wrap button',
    );
    browseBtn?.click();
  }, [loading]);

  const onGenerate = useCallback(async () => {
    if (files.length === 0) {
      setError('Please add at least one file before generating a PDF.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const blob = await mergeFiles(files.map((f) => f.file));
      downloadBlob(blob, DOWNLOAD_FILENAME);
      ToastUtility.show({
        content: `${DOWNLOAD_FILENAME} downloaded.`,
        cssClass: 'app-toast',
        position: { X: 'Right', Y: 'Top' },
        timeOut: 4000,
        showCloseButton: true,
      });
    } catch (err) {
      if (err instanceof MergeError) {
        setError(err.message);
      } else {
        setError(`Unexpected error: ${(err as Error).message}`);
      }
    } finally {
      setLoading(false);
      // Reset the uploader's internal file list + local state after completion.
      filesRef.current = [];
      setFiles([]);
      uploaderRef.current?.clearAll();
    }
  }, [files]);

  return (
    <>
    <AppBarComponent colorMode="Light" isSticky={true}>
      <a href="/" aria-label="Syncfusion">
        <div className="syncfusion-logo" />
      </a>
      <span className="appbar-title">PDF Converter & Merger</span>
      <ButtonComponent
        type="button"
        cssClass="e-flat theme-switch"
        content={dark ? 'Light' : 'Dark'}
        aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
        onClick={onToggleTheme}
      />
    </AppBarComponent>
    <div className="app-root">
      <header className="hero">
        <h1 className="hero__title">One PDF. Everything together.</h1>
        <p className="hero__tagline">
          Convert your documents and images, then combine them into a single PDF.
        </p>

        <ol className="stepper" aria-label="Steps to create your PDF">
          <li
            className="stepper__step"
            data-state={files.length > 0 || loading ? 'done' : 'active'}
          >
            <span className="stepper__marker"><span className="stepper__digit">1</span></span>
            <span className="stepper__label">Add files</span>
          </li>
          <li
            className="stepper__step"
            data-state={loading ? 'done' : files.length > 0 ? 'active' : 'pending'}
          >
            <span className="stepper__marker"><span className="stepper__digit">2</span></span>
            <span className="stepper__label">Create PDF</span>
          </li>
        </ol>
      </header>

      <main className="card">
        {loading ? (
          <div className="loading" aria-live="polite" aria-busy="true">
            <div className="spinner-host" ref={spinnerHostRef} />
            <p className="loading__text">Generating merged PDF…</p>
          </div>
        ) : (
          <>
            <div className="dropzone" ref={dropAreaRef}>
              <span className="dropzone__icon" aria-hidden="true" />
              <p className="dropzone__title">Drop your files here</p>
              <p className="dropzone__subtitle">
                Mix documents, spreadsheets, slides, images, and PDFs.
              </p>
              <button
                type="button"
                className="e-btn e-primary dropzone__cta"
                onClick={onChooseFiles}
              >
                Choose files
              </button>
            </div>

            {/* Uploader engine: default file list renders beneath the custom
                dropzone; its default chrome is hidden via CSS. */}
            <div className="uploader-host">
              <UploaderComponent
                ref={uploaderRef}
                type="file"
                autoUpload={false}
                multiple
                allowedExtensions={ACCEPT_ATTR}
                dropArea={dropAreaEl ?? undefined}
                selected={onSelected}
                removing={onRemoving}
              />
            </div>

            <p className="formats-row">
              {FORMAT_GROUPS.map((label, i) => (
                <Fragment key={label}>
                  {i > 0 && <span className="formats-row__dot">·</span>}
                  <span>{label}</span>
                </Fragment>
              ))}
            </p>

            <details className="formats-details">
              <summary>View supported file formats</summary>
              <p>{ACCEPTED_EXTENSIONS.join(' · ')}</p>
            </details>

            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}

            <div className="card-footer">
              <p className="card-footer__hint">
                {files.length === 0
                  ? 'Add at least one file to get started.'
                  : `${files.length} file${files.length === 1 ? '' : 's'} · ${formatKB(
                      files.reduce((total, f) => total + f.file.size, 0),
                    )} selected. Try Create PDF.`}
              </p>
              <ButtonComponent
                cssClass="e-primary create-pdf-btn"
                disabled={files.length === 0}
                onClick={onGenerate}
                aria-label="Create PDF"
              >
                Create PDF →
              </ButtonComponent>
            </div>
          </>
        )}
      </main>
    </div>
    </>
  );
}

export default App;

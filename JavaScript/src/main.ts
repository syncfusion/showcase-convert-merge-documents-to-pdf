import { registerLicense } from '@syncfusion/ej2-base';
import { Button } from '@syncfusion/ej2-buttons';
import { Uploader, type RemovingEventArgs, type SelectedEventArgs } from '@syncfusion/ej2-inputs';
import { AppBar } from '@syncfusion/ej2-navigations';
import { Message, ToastUtility } from '@syncfusion/ej2-notifications';
import { createSpinner, hideSpinner, showSpinner } from '@syncfusion/ej2-popups';
import { downloadPdf, mergeFiles } from './apiClient';
import { EXTENSIONS, MAX_FILE_BYTES, checkFiles, describeFiles } from './fileRules';
import './theme.scss';
import './styles.css';

const THEME_KEY = 'convert-and-merge-documents-to-pdf-theme';

const licenseKey = import.meta.env.VITE_SYNCFUSION_LICENSE_KEY;
if (licenseKey) registerLicense(licenseKey);

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

let files: File[] = [];
let busy = false;

// Syncfusion controls
new AppBar({ colorMode: 'Light', isSticky: true }, element('appbar'));
const themeButton = new Button({ cssClass: 'e-flat theme-switch' }, element<HTMLButtonElement>('themeSwitch'));
new Button({ cssClass: 'e-primary dropzone__cta' }, element<HTMLButtonElement>('chooseFiles'));
const createButton = new Button({ cssClass: 'e-primary create-pdf-btn', disabled: true }, element<HTMLButtonElement>('createPdf'));
const message = new Message({ cssClass: 'error', severity: 'Error', visible: false }, element('error'));
const uploader = new Uploader({
  autoUpload: false,
  multiple: true,
  minFileSize: 1,
  maxFileSize: MAX_FILE_BYTES,
  allowedExtensions: EXTENSIONS.join(','),
  dropArea: element('dropArea'),
  selected: onSelected,
  removing: onRemoving,
}, element<HTMLInputElement>('uploader'));
createSpinner({ target: element('spinner'), type: 'Material3' });

// Message inserts its content as HTML. Escape the text, because it can contain file names.
function showError(text: string) {
  const plain = document.createElement('span');
  plain.textContent = text;
  message.content = plain.innerHTML;
  message.visible = text !== '';
  message.dataBind();
}

/** Bring the steps, count and action in line with the selected files. */
function render() {
  const ready = files.length > 0;
  element('stepAdd').dataset.state = ready ? 'done' : 'active';
  element('stepCreate').dataset.state = busy ? 'done' : ready ? 'active' : 'pending';
  element('hint').textContent = describeFiles(files);
  createButton.disabled = !ready;
  createButton.dataBind();
}

// The Uploader reads its arguments as soon as this returns, so it must not be async.
function onSelected(args: SelectedEventArgs) {
  if (busy) {
    args.cancel = true;
    return;
  }
  const incoming = args.filesData.map(info => info.rawFile).filter(file => file instanceof File);
  const { accepted, rejected } = checkFiles(incoming, files);
  showError(rejected.join(' · '));

  if (!accepted.length) {
    args.cancel = true;
    return;
  }
  args.isModified = true;
  args.modifiedFilesData = args.filesData.filter(info => accepted.includes(info.rawFile as File));
  files = [...files, ...accepted];
  render();
}

// Compare the File itself: two files can share a name.
function onRemoving(args: RemovingEventArgs) {
  const removed = args.filesData.map(info => info.rawFile);
  files = files.filter(file => !removed.includes(file));
  showError('');
  render();
}

function labelTheme() {
  const dark = document.documentElement.classList.contains('dark');
  themeButton.content = dark ? 'Light' : 'Dark';
  themeButton.dataBind();
  themeButton.element.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
}

function toggleTheme() {
  const dark = document.documentElement.classList.toggle('dark');
  try {
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  } catch { /* Storage may be blocked. */ }
  labelTheme();
}

function setBusy(value: boolean) {
  busy = value;
  element('loading').hidden = !value;
  element('selection').hidden = value;
  if (value) showSpinner(element('spinner'));
  else hideSpinner(element('spinner'));
  render();
}

async function createPdf() {
  if (busy || !files.length) return;
  showError('');
  setBusy(true);

  let failure = '';
  try {
    const name = downloadPdf(await mergeFiles(files));
    ToastUtility.show({
      content: `${name} downloaded.`,
      cssClass: 'app-toast',
      position: { X: 'Right', Y: 'Top' },
      timeOut: 4000,
      showCloseButton: true,
    });
  } catch (e) {
    failure = (e as Error).message;
  }

  // Start the next PDF from an empty list, after a failure too.
  uploader.clearAll();
  files = [];
  setBusy(false);
  showError(failure);
  element('chooseFiles').focus();
}

element('themeSwitch').addEventListener('click', toggleTheme);
element('chooseFiles').addEventListener('click', () => element('uploader').click());
element('createPdf').addEventListener('click', createPdf);
element('formats').textContent = EXTENSIONS.join(' · ');
labelTheme();
render();

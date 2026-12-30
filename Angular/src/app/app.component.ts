import { AfterViewInit, effect, Component, ElementRef, ViewChild, computed, inject, signal } from '@angular/core';
import { ButtonModule } from '@syncfusion/ej2-angular-buttons';
import { AppBarModule } from '@syncfusion/ej2-angular-navigations';
import { UploaderModule, UploaderComponent, RemovingEventArgs, SelectedEventArgs } from '@syncfusion/ej2-angular-inputs';
import { ToastUtility } from '@syncfusion/ej2-notifications';
import { createSpinner, hideSpinner, showSpinner } from '@syncfusion/ej2-popups';
import { firstValueFrom } from 'rxjs';
import { ACCEPTED_EXTENSIONS, DOWNLOAD_FILENAME, MergeService, downloadBlob, formatKB } from './services/merge.service';

const themeKey = 'convert-and-merge-documents-to-pdf-theme';

function prefersDark(): boolean {
  try { return localStorage.getItem(themeKey) === 'dark'; }
  catch { return false; }
}

const fileKey = (file: File) => JSON.stringify([file.name, file.size]);

@Component({
  selector: 'app-root',
  imports: [ButtonModule, AppBarModule, UploaderModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent implements AfterViewInit {
  private readonly mergeService = inject(MergeService);
  @ViewChild(UploaderComponent) private uploader!: UploaderComponent;
  @ViewChild('spinnerHost') private spinner!: ElementRef<HTMLDivElement>;

  protected readonly dark = signal(prefersDark());
  protected readonly maxFileBytes = 30_000_000;

  constructor() {
    effect(() => {
      const dark = this.dark();
      document.documentElement.classList.toggle('dark', dark);
      try { localStorage.setItem(themeKey, dark ? 'dark' : 'light'); }
      catch { /* Keep the in-memory preference when storage is unavailable. */ }
    });
  }

  protected readonly acceptAttr = ACCEPTED_EXTENSIONS.join(',');
  protected readonly formats = ACCEPTED_EXTENSIONS.join(' · ');
  protected readonly groups = ['Word', 'Excel', 'PowerPoint', 'PDF', 'Images', 'More'];
  protected readonly files = signal<File[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly hint = computed(() => {
    const files = this.files();
    if (!files.length) return 'Add at least one file to get started.';
    const total = files.reduce((sum, file) => sum + file.size, 0);
    return `${files.length} file${files.length === 1 ? '' : 's'} · ${formatKB(total)} selected. Try Create PDF.`;
  });

  ngAfterViewInit(): void {
    createSpinner({ target: this.spinner.nativeElement, type: 'Material3' });
    // The visible Choose files button replaces the default browse row.
    this.uploader.element.parentElement?.querySelector('button')?.setAttribute('tabindex', '-1');
  }

  protected chooseFiles(): void {
    if (!this.loading()) this.uploader.element.click();
  }

  protected onSelected(event: SelectedEventArgs): void {
    if (this.loading()) { event.cancel = true; return; }
    const seen = new Set(this.files().map(fileKey));
    const additions: File[] = [];
    const rejected: string[] = [];
    const keep = event.filesData.filter(info => {
      const file = info.rawFile;
      if (!(file instanceof File)) return false;
      if (!ACCEPTED_EXTENSIONS.includes(file.name.slice(file.name.lastIndexOf('.')).toLowerCase())) {
        rejected.push('Unsupported file type: ' + file.name);
        return false;
      }
      if (!file.size || file.size > this.maxFileBytes) {
        rejected.push((file.size ? 'File exceeds 30 MB: ' : 'Empty file: ') + file.name);
        return false;
      }
      if (seen.has(fileKey(file))) return false;
      seen.add(fileKey(file));
      additions.push(file);
      return true;
    });
    this.error.set(rejected.join(' · '));
    event.cancel = !keep.length;
    if (event.cancel) return;
    event.isModified = true;
    event.modifiedFilesData = keep;
    this.files.update(files => [...files, ...additions]);
  }

  protected onRemoving(event: RemovingEventArgs): void {
    const removed = new Set(event.filesData.map(info => info.rawFile));
    this.files.update(files => files.filter(file => !removed.has(file)));
    this.error.set('');
  }

  protected async onGenerate(): Promise<void> {
    if (this.loading() || !this.files().length) return;
    this.loading.set(true);
    this.error.set('');
    showSpinner(this.spinner.nativeElement);
    try {
      const pdf = await firstValueFrom(this.mergeService.merge(this.files()));
      downloadBlob(pdf, DOWNLOAD_FILENAME);
      ToastUtility.show({
        content: DOWNLOAD_FILENAME + ' downloaded.', cssClass: 'app-toast',
        position: { X: 'Right', Y: 'Top' }, timeOut: 4000, showCloseButton: true,
      });
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Unable to create PDF. Please try again.');
    } finally {
      hideSpinner(this.spinner.nativeElement);
      this.uploader.clearAll();
      this.files.set([]);
      this.loading.set(false);
    }
  }
}

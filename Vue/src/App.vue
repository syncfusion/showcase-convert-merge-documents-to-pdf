<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef } from 'vue';
import { createSpinner, hideSpinner, showSpinner } from '@syncfusion/ej2-popups';
import { AppBarComponent as EjsAppbar } from '@syncfusion/ej2-vue-navigations';
import { ButtonComponent as EjsButton } from '@syncfusion/ej2-vue-buttons';
import { UploaderComponent as EjsUploader, type RemovingEventArgs, type SelectedEventArgs } from '@syncfusion/ej2-vue-inputs';
import { MessageComponent as EjsMessage, ToastUtility } from '@syncfusion/ej2-vue-notifications';
import { downloadPdf, mergeFiles } from './apiClient';
import { EXTENSIONS, MAX_FILE_BYTES, checkFiles, describeFiles } from './fileRules';

const THEME_KEY = 'convert-and-merge-documents-to-pdf-theme';
const FORMAT_GROUPS = ['Word', 'Excel', 'PowerPoint', 'PDF', 'Images', 'More'];
const home = import.meta.env.BASE_URL;

// File objects must stay as they are, so only the array itself is reactive.
const files = shallowRef<File[]>([]);
const error = ref('');
const busy = ref(false);
const hint = computed(() => describeFiles(files.value));

// The Uploader needs the real drop area element, so it renders once that exists.
const dropArea = ref<HTMLElement>();
const uploader = ref<InstanceType<typeof EjsUploader>>();
const chooseButton = ref<InstanceType<typeof EjsButton>>();

const spinner = ref<HTMLElement>();
onMounted(() => createSpinner({ target: spinner.value!, type: 'Material3' }));

const dark = ref(document.documentElement.classList.contains('dark'));
function toggleTheme() {
  dark.value = document.documentElement.classList.toggle('dark');
  try {
    localStorage.setItem(THEME_KEY, dark.value ? 'dark' : 'light');
  } catch { /* Storage may be blocked. */ }
}

function chooseFiles() {
  uploader.value?.$el.click();
}

// The Uploader reads its arguments as soon as this returns, so it must not be async.
function onSelected(args: SelectedEventArgs) {
  if (busy.value) {
    args.cancel = true;
    return;
  }
  const incoming = args.filesData.map(info => info.rawFile).filter(file => file instanceof File);
  const { accepted, rejected } = checkFiles(incoming, files.value);
  error.value = rejected.join(' · ');

  if (!accepted.length) {
    args.cancel = true;
    return;
  }
  args.isModified = true;
  args.modifiedFilesData = args.filesData.filter(info => accepted.includes(info.rawFile as File));
  files.value = [...files.value, ...accepted];
}

// Compare the File itself: two files can share a name.
function onRemoving(args: RemovingEventArgs) {
  const removed = args.filesData.map(info => info.rawFile);
  files.value = files.value.filter(file => !removed.includes(file));
  error.value = '';
}

async function createPdf() {
  if (busy.value || !files.value.length) return;
  error.value = '';
  busy.value = true;
  showSpinner(spinner.value!);

  let failure = '';
  try {
    const name = downloadPdf(await mergeFiles(files.value));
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
  uploader.value?.clearAll();
  files.value = [];
  hideSpinner(spinner.value!);
  busy.value = false;
  error.value = failure;
  await nextTick();
  chooseButton.value?.$el.focus();
}
</script>

<template>
  <ejs-appbar id="appbar" color-mode="Light" :is-sticky="true">
    <a :href="home" aria-label="Syncfusion"><div class="syncfusion-logo"></div></a>
    <span class="appbar-title">PDF Converter &amp; Merger</span>
    <ejs-button id="themeSwitch" type="button" css-class="e-flat theme-switch" :content="dark ? 'Light' : 'Dark'"
      :aria-label="dark ? 'Switch to light theme' : 'Switch to dark theme'" @click="toggleTheme" />
  </ejs-appbar>

  <main class="app-root">
    <header class="hero">
      <h1 class="hero__title">One PDF. Everything together.</h1>
      <p class="hero__tagline">Convert your documents and images, then combine them into a single PDF.</p>
      <ol class="stepper" aria-label="Steps to create your PDF">
        <li class="stepper__step" :data-state="files.length ? 'done' : 'active'">
          <span class="stepper__marker"><span class="stepper__digit">1</span></span>
          <span class="stepper__label">Add files</span>
        </li>
        <li class="stepper__step" :data-state="busy ? 'done' : files.length ? 'active' : 'pending'">
          <span class="stepper__marker"><span class="stepper__digit">2</span></span>
          <span class="stepper__label">Create PDF</span>
        </li>
      </ol>
    </header>

    <section class="e-card" aria-label="Document selection">
      <div class="e-card-content">
        <div class="card" role="status" :hidden="!busy">
          <div class="loading">
            <div ref="spinner" class="spinner-host"></div>
            <p class="loading__text">Generating merged PDF…</p>
          </div>
        </div>
        <div class="card" :hidden="busy">
          <div ref="dropArea" class="dropzone">
            <span class="dropzone__icon" aria-hidden="true"></span>
            <p class="dropzone__title">Drop your files here</p>
            <p class="dropzone__subtitle">Mix documents, spreadsheets, slides, images, and PDFs.</p>
            <ejs-button id="chooseFiles" ref="chooseButton" type="button" css-class="e-primary dropzone__cta" content="Choose files" @click="chooseFiles" />
          </div>
          <div class="uploader-host">
            <ejs-uploader v-if="dropArea" id="uploader" ref="uploader" type="file" :auto-upload="false" :multiple="true"
              :min-file-size="1" :max-file-size="MAX_FILE_BYTES" :allowed-extensions="EXTENSIONS.join(',')"
              :drop-area="dropArea" :selected="onSelected" :removing="onRemoving" />
          </div>
          <p class="formats-row">
            <template v-for="(group, index) in FORMAT_GROUPS" :key="group">
              <span v-if="index" class="formats-row__dot">·</span>
              <span>{{ group }}</span>
            </template>
          </p>
          <details class="formats-details">
            <summary>View supported file formats</summary>
            <p>{{ EXTENSIONS.join(' · ') }}</p>
          </details>
          <!-- Never pass file names to the content property: Message compiles it as a template, so a name could run code.
               The slot is plain Vue text. The key gives every new error a fresh alert for screen readers. -->
          <ejs-message v-if="error" id="error" :key="error" css-class="error" severity="Error" content="errorText">
            <template #errorText>{{ error }}</template>
          </ejs-message>
          <div class="card-footer e-card-actions">
            <p class="card-footer__hint" aria-live="polite">{{ hint }}</p>
            <ejs-button id="createPdf" type="button" css-class="e-primary create-pdf-btn" content="Create PDF →"
              :disabled="!files.length" aria-label="Create PDF" @click="createPdf" />
          </div>
        </div>
      </div>
    </section>
  </main>
</template>

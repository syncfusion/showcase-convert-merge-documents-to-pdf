// Keep file bytes local in both Interactive Server and WebAssembly.
export function bind(root, component, extensions, maxBytes) {
    const area = root.querySelector('.dropzone');
    const controller = new AbortController();
    const options = {capture:true, signal:controller.signal};
    const files = new Map();
    const allowed = new Set(extensions.split(','));
    let id = 0;
    let transfer;
    const key = 'convert-and-merge-documents-to-pdf-theme';
    const notify = (message = '') => component.invokeMethodAsync('UpdateQueue',
        Array.from(files, ([id, file]) => ({id, name:file.name, size:file.size})), message);
    const add = selected => {
        if (transfer) return;
        const rejected = [];
        const seen = new Set(Array.from(files.values(), file => JSON.stringify([file.name, file.size])));
        for (const file of selected) {
            const suffix = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
            const identity = JSON.stringify([file.name, file.size]);
            if (!allowed.has(suffix)) rejected.push('Unsupported file type: ' + file.name);
            else if (!file.size) rejected.push('Empty file: ' + file.name);
            else if (file.size > maxBytes) rejected.push('File exceeds 30 MB: ' + file.name);
            else if (!seen.has(identity)) {
                files.set(++id, file);
                seen.add(identity);
            }
        }
        return notify(rejected.join(' · '));
    };
    // Trigger the actual SfUploader input synchronously within the user's gesture.
    area.addEventListener('click', event => {
        if (event.target.closest('.dropzone__cta')) area.querySelector('input[type=file]').click();
    }, options);
    area.addEventListener('change', event => {
        if (event.target.type === 'file') add(event.target.files);
    }, options);
    area.addEventListener('dragover', event => event.preventDefault(), options);
    area.addEventListener('drop', event => {
        event.preventDefault();
        add(event.dataTransfer.files);
    }, options);
    return {
        theme(dark) {
            let active = dark ?? false;
            try {
                if (dark === undefined) active = localStorage.getItem(key) === 'dark';
                else localStorage.setItem(key, dark ? 'dark' : 'light');
            } catch { /* Private storage may be unavailable. */ }
            document.documentElement.classList.toggle('dark', active);
            return active;
        },
        remove(id) {
            if (transfer) return;
            files.delete(id);
            return notify();
        },
        async merge() {
            if (transfer || files.size === 0) return 'Select at least one file.';
            transfer = new AbortController();
            const {signal} = transfer;
            try {
                const body = new FormData();
                for (const file of files.values()) body.append('files', file);
                const response = await fetch(new URL('Merge/MergeDocuments', document.baseURI), {
                    method: 'POST', body, signal, redirect: 'error'
                });
                if (response.status === 413) return 'The combined upload is too large. Select fewer or smaller files.';
                if (!response.ok) return 'Unable to create the PDF (HTTP ' + response.status + '). Check your files and try again.';
                const pdf = await response.blob();
                if (!pdf.size) return 'Empty response from server. Please try again.';
                if (pdf.type.split(';')[0] !== 'application/pdf' || await pdf.slice(0, 5).text() !== '%PDF-')
                    return 'The server did not return a PDF. Please try again.';
                signal.throwIfAborted();
                const anchor = document.createElement('a');
                const url = URL.createObjectURL(pdf);
                try {
                    anchor.href = url;
                    anchor.download = 'MergedDocument.pdf';
                    document.body.appendChild(anchor);
                    anchor.click();
                } finally {
                    anchor.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 0);
                }
                return '';
            } catch {
                return signal.aborted ? 'Conversion cancelled.' : 'Network error. Select files and try again.';
            } finally {
                transfer = undefined;
                files.clear();
                const input = area.querySelector('input[type=file]');
                if (input) input.value = '';
            }
        },
        cancel() { transfer?.abort(); },
        dispose() { transfer?.abort(); controller.abort(); files.clear(); }
    };
}

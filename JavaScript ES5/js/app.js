// Plain ES5 script. The file list lives in this page only.
(function () {
  "use strict";

  var EXTENSIONS = [
    ".pdf", ".doc", ".docx", ".dot", ".dotx", ".rtf", ".xlsx", ".xls", ".pptx",
    ".jpg", ".jpeg", ".png", ".html", ".htm", ".xps", ".md"
  ];
  var MAX_FILE_BYTES = 30000000;
  var FILE_NAME = "MergedDocument.pdf";

  // The API accepts 30,000,000 bytes for the whole request. Leave room for the form data around each file.
  var MAX_UPLOAD_BYTES = 30000000;
  var FORM_BYTES_PER_FILE = 1024;
  var TOO_LARGE = "The combined upload is too large. Choose fewer or smaller files.";

  var files = [];
  var busy = false;

  function byId(id) { return document.getElementById(id); }

  // Syncfusion controls
  if (window.appConfig.licenseKey) ej.base.registerLicense(window.appConfig.licenseKey);

  new ej.navigations.AppBar({ colorMode: "Light", isSticky: true }, byId("appbar"));
  new ej.buttons.Button({ cssClass: "e-flat theme-switch" }, byId("themeSwitch"));
  new ej.buttons.Button({ cssClass: "e-primary dropzone__cta" }, byId("chooseFiles"));
  var createButton = new ej.buttons.Button({ cssClass: "e-primary create-pdf-btn", disabled: true }, byId("createPdf"));
  var message = new ej.notifications.Message({ cssClass: "error", severity: "Error", visible: false }, byId("error"));
  var uploader = new ej.inputs.Uploader({
    autoUpload: false,
    multiple: true,
    minFileSize: 1,
    maxFileSize: MAX_FILE_BYTES,
    allowedExtensions: EXTENSIONS.join(","),
    dropArea: byId("dropArea"),
    selected: onSelected,
    removing: onRemoving
  }, byId("uploader"));
  ej.popups.createSpinner({ target: byId("spinner"), type: "Material3" });

  // Message inserts its content as HTML. Escape the text, because it can contain file names.
  function showError(text) {
    var plain = document.createElement("span");
    plain.textContent = text;
    message.content = plain.innerHTML;
    message.visible = text !== "";
    message.dataBind();
  }

  function describeFiles() {
    if (!files.length) return "Add at least one file to get started.";
    var bytes = files.reduce(function (total, file) { return total + file.size; }, 0);
    return files.length + (files.length === 1 ? " file" : " files") + " · " + (bytes / 1024).toFixed(1) + " KB selected. Try Create PDF.";
  }

  // Bring the steps, count and action in line with the selected files.
  function render() {
    var ready = files.length > 0;
    byId("stepAdd").setAttribute("data-state", ready ? "done" : "active");
    byId("stepCreate").setAttribute("data-state", busy ? "done" : ready ? "active" : "pending");
    byId("hint").textContent = describeFiles();
    createButton.disabled = !ready;
    createButton.dataBind();
  }

  function isSelected(file, list) {
    return list.some(function (other) { return other.name === file.name && other.size === file.size; });
  }

  // Say why a file cannot be used, or return an empty string.
  function rejection(file) {
    var dot = file.name.lastIndexOf(".");
    var extension = dot < 0 ? "" : file.name.slice(dot).toLowerCase();
    if (EXTENSIONS.indexOf(extension) < 0) return "Unsupported file type: " + file.name;
    if (!file.size) return "Empty file: " + file.name;
    if (file.size > MAX_FILE_BYTES) return "File exceeds 30 MB: " + file.name;
    return "";
  }

  // Keep the valid files of a mixed selection, and explain each one that is left out.
  function onSelected(args) {
    if (busy) {
      args.cancel = true;
      return;
    }
    var accepted = [];
    var rejected = [];
    var keep = args.filesData.filter(function (info) {
      var file = info.rawFile;
      if (!(file instanceof File)) return false;
      var reason = rejection(file);
      if (reason) rejected.push(reason);
      if (reason || isSelected(file, files.concat(accepted))) return false;
      accepted.push(file);
      return true;
    });
    showError(rejected.join(" · "));

    if (!keep.length) {
      args.cancel = true;
      return;
    }
    args.isModified = true;
    args.modifiedFilesData = keep;
    files = files.concat(accepted);
    render();
  }

  // Compare the File itself: two files can share a name.
  function onRemoving(args) {
    var removed = args.filesData.map(function (info) { return info.rawFile; });
    files = files.filter(function (file) { return removed.indexOf(file) < 0; });
    showError("");
    render();
  }

  function setBusy(value) {
    busy = value;
    byId("loading").hidden = !value;
    byId("selection").hidden = value;
    if (value) ej.popups.showSpinner(byId("spinner"));
    else ej.popups.hideSpinner(byId("spinner"));
    render();
  }

  // Plain guidance only. Server responses can contain details that visitors should not see.
  function describeFailure(status) {
    if (status === 413) return TOO_LARGE;
    if (status === 502 || status === 503) return "The conversion service is unavailable. Please try again later.";
    if (status === 504) return "The conversion took too long. Try fewer or smaller files.";
    return "The documents could not be converted (HTTP " + status + "). Check the files and try again.";
  }

  function fail(text) {
    return function () { throw new Error(text); };
  }

  // Send the files in one request, in the order shown. The promise gives the merged PDF.
  function mergeFiles() {
    // Check here because the API can drop an oversized request without a clear status.
    var size = files.reduce(function (total, file) { return total + file.size + FORM_BYTES_PER_FILE; }, 0);
    if (size > MAX_UPLOAD_BYTES) return Promise.reject(new Error(TOO_LARGE));

    var body = new FormData();
    files.forEach(function (file) { body.append("files", file); });
    var url = window.appConfig.apiBaseUrl.replace(/\/$/, "") + "/Merge/MergeDocuments";

    // The browser sets the multipart content type itself.
    return fetch(url, { method: "POST", body: body })
      .catch(fail("Network error. Check your connection and try again."))
      .then(function (response) {
        if (!response.ok) throw new Error(describeFailure(response.status));
        return response.blob().catch(fail("Network error. The download was interrupted. Please try again."));
      })
      .then(function (pdf) {
        if (!pdf.size) throw new Error("Empty response from the server. Please try again.");
        return pdf.slice(0, 5).text().then(function (start) {
          if (pdf.type.split(";")[0] !== "application/pdf" || start !== "%PDF-") {
            throw new Error("The server did not return a PDF. Please try again.");
          }
          return pdf;
        });
      });
  }

  function downloadPdf(pdf) {
    var link = document.createElement("a");
    link.href = URL.createObjectURL(pdf);
    link.download = FILE_NAME;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
  }

  // Start the next PDF from an empty list, after a failure too.
  function finish(failure) {
    uploader.clearAll();
    files = [];
    setBusy(false);
    showError(failure);
    byId("chooseFiles").focus();
  }

  function createPdf() {
    if (busy || !files.length) return;
    showError("");
    setBusy(true);

    mergeFiles().then(function (pdf) {
      downloadPdf(pdf);
      ej.notifications.ToastUtility.show({
        content: FILE_NAME + " downloaded.",
        cssClass: "app-toast",
        position: { X: "Right", Y: "Top" },
        timeOut: 4000,
        showCloseButton: true
      });
      return "";
    }).catch(function (error) {
      return error.message;
    }).then(finish);
  }

  byId("chooseFiles").addEventListener("click", function () { byId("uploader").click(); });
  byId("createPdf").addEventListener("click", createPdf);
  byId("formats").textContent = EXTENSIONS.join(" · ");
  render();
}());

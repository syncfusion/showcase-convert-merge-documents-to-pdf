// The file queue lives in this page only. Nothing is sent to the server until Create PDF.
(function () {
  "use strict";

  function control(id) { return document.getElementById(id).ej2_instances[0]; }

  var settings = document.getElementById("converter").dataset;
  var allowed = settings.extensions.split(",");
  var maxBytes = Number(settings.maxBytes);
  var uploader = control("uploader");
  var createPdf = control("createPdf");
  var error = control("error");
  var files = [];
  var busy = false;

  function key(file) { return JSON.stringify([file.name, file.size]); }

  function extension(name) {
    var dot = name.lastIndexOf(".");
    return dot < 0 ? "" : name.slice(dot).toLowerCase();
  }

  // Message renders its content as HTML, and file names are user input.
  function escapeHtml(text) {
    var span = document.createElement("span");
    span.textContent = text;
    return span.innerHTML;
  }

  function showError(text) {
    error.content = escapeHtml(text);
    error.visible = Boolean(text);
    error.dataBind();
  }

  function render() {
    var total = files.reduce(function (sum, file) { return sum + file.size; }, 0);
    document.getElementById("hint").textContent = files.length
      ? files.length + (files.length === 1 ? " file" : " files") + " · " + (total / 1024).toFixed(1) + " KB selected. Try Create PDF."
      : "Add at least one file to get started.";
    document.getElementById("stepAdd").dataset.state = files.length ? "done" : "active";
    document.getElementById("stepCreate").dataset.state = files.length ? "active" : "pending";
    createPdf.disabled = !files.length;
    createPdf.dataBind();
  }

  // Keep the valid files of a mixed selection and name the ones that were left out.
  uploader.selected = function (args) {
    if (busy) {
      args.cancel = true;
      return;
    }
    var seen = new Set(files.map(key));
    var rejected = [];
    var keep = args.filesData.filter(function (info) {
      var file = info.rawFile;
      if (!(file instanceof File)) return false;
      if (allowed.indexOf(extension(file.name)) < 0) {
        rejected.push("Unsupported file type: " + file.name);
        return false;
      }
      if (!file.size || file.size > maxBytes) {
        rejected.push((file.size ? "File exceeds 30 MB: " : "Empty file: ") + file.name);
        return false;
      }
      if (seen.has(key(file))) return false;
      seen.add(key(file));
      return true;
    });

    showError(rejected.join(" · "));
    if (!keep.length) {
      args.cancel = true;
      return;
    }
    args.isModified = true;
    args.modifiedFilesData = keep;
    files = files.concat(keep.map(function (info) { return info.rawFile; }));
    render();
  };

  // Compare the File itself: two files can share a name.
  uploader.removing = function (args) {
    var removed = args.filesData.map(function (info) { return info.rawFile; });
    files = files.filter(function (file) { return removed.indexOf(file) < 0; });
    showError("");
    render();
  };

  // The visible Choose files button replaces the Uploader's own browse button.
  var browse = document.querySelector(".uploader-host .e-file-select-wrap button");
  if (browse) browse.tabIndex = -1;
  document.getElementById("chooseFiles").addEventListener("click", function () {
    uploader.element.click();
  });

  var form = document.getElementById("converter");
  var loading = document.getElementById("loading");
  var spinner = document.getElementById("spinner");
  ej.popups.createSpinner({ target: spinner, type: "Material3" });

  function setBusy(value) {
    busy = value;
    form.hidden = value;
    loading.hidden = !value;
    document.getElementById("stepCreate").dataset.state = value ? "done" : files.length ? "active" : "pending";
    if (value) ej.popups.showSpinner(spinner);
    else ej.popups.hideSpinner(spinner);
  }

  // Plain guidance only. Server responses can contain details that visitors should not see.
  function failure(status) {
    if (status === 413) return "The combined upload is too large. Choose fewer or smaller files.";
    if (status === 502) return "The conversion service is unavailable. Please try again later.";
    if (status === 504) return "The conversion took too long. Try fewer or smaller files.";
    return "The documents could not be converted (HTTP " + status + "). Check the files and try again.";
  }

  async function merge() {
    var body = new FormData();
    files.forEach(function (file) { body.append("files", file); });

    var response;
    try {
      response = await fetch(settings.mergeUrl, { method: "POST", body: body });
    } catch (e) {
      throw new Error("Network error. Check your connection and try again.");
    }
    if (!response.ok) throw new Error(failure(response.status));

    var pdf;
    try {
      pdf = await response.blob();
    } catch (e) {
      throw new Error("Network error. The download was interrupted. Please try again.");
    }
    if (!pdf.size) throw new Error("Empty response from the server. Please try again.");
    if (pdf.type.split(";")[0] !== "application/pdf" || await pdf.slice(0, 5).text() !== "%PDF-") {
      throw new Error("The server did not return a PDF. Please try again.");
    }
    return pdf;
  }

  function download(pdf) {
    var link = document.createElement("a");
    link.href = URL.createObjectURL(pdf);
    link.download = "MergedDocument.pdf";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
  }

  document.getElementById("createPdf").addEventListener("click", async function () {
    if (busy || !files.length) return;
    showError("");
    setBusy(true);
    var message = "";
    try {
      download(await merge());
      ej.notifications.ToastUtility.show({
        content: "MergedDocument.pdf downloaded.", cssClass: "app-toast",
        position: { X: "Right", Y: "Top" }, timeOut: 4000, showCloseButton: true
      });
    } catch (e) {
      message = e.message;
    }
    // Start the next PDF from an empty list, after a failure too.
    uploader.clearAll();
    files = [];
    setBusy(false);
    render();
    showError(message);
    document.getElementById("chooseFiles").focus();
  });

  render();
})();

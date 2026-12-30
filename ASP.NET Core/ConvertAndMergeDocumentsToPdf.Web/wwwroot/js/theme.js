// Runs in <head>, before the page is painted, so a saved dark theme does not flash light.
(function () {
  var key = "convert-and-merge-documents-to-pdf-theme";
  var root = document.documentElement;

  function save(value) {
    try { localStorage.setItem(key, value); } catch (e) { /* Storage may be blocked. */ }
  }

  try { root.classList.toggle("dark", localStorage.getItem(key) === "dark"); } catch (e) { /* Use light. */ }

  document.addEventListener("DOMContentLoaded", function () {
    var button = document.getElementById("themeSwitch");
    if (!button) return;

    function label() {
      var dark = root.classList.contains("dark");
      button.ej2_instances[0].content = dark ? "Light" : "Dark";
      button.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    }

    button.addEventListener("click", function () {
      save(root.classList.toggle("dark") ? "dark" : "light");
      label();
    });
    label();
  });
})();

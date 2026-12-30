// Copies the page to dist/ for hosting. Running it locally needs no build: use "npm start".
//   BASE_PATH                public path of the page, such as /tools/pdf/ (default /)
//   API_BASE_URL             address of the conversion API (default: the page's own host)
//   SYNCFUSION_LICENSE_KEY   Syncfusion license key. Visitors can see it.
var fs = require("fs");
var path = require("path");

var root = __dirname;
var dist = path.join(root, "dist");
var base = ("/" + (process.env.BASE_PATH || "") + "/").replace(/\/+/g, "/");

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist);
["css", "images", "js", "lib", "favicon.svg"].forEach(function (name) {
  fs.cpSync(path.join(root, name), path.join(dist, name), { recursive: true });
});

var html = fs.readFileSync(path.join(root, "index.html"), "utf8");
fs.writeFileSync(path.join(dist, "index.html"), html.replace(/ (src|href)="(?:\.\/)?(?![/#]|[a-z]+:)/g, ' $1="' + base));

fs.writeFileSync(path.join(dist, "js", "config.js"), "window.appConfig = " + JSON.stringify({
  apiBaseUrl: process.env.API_BASE_URL || "",
  licenseKey: process.env.SYNCFUSION_LICENSE_KEY || ""
}, null, 2) + ";\n");

console.log("Built dist/ for " + base);

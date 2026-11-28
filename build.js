// Builds public/index.html from src/app.html.
// src/app.html is written as a Claude Artifact page (no <html>/<head>; the artifact host adds them).
// For a normal web host we add the same minimal document skeleton the artifact host uses.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "src", "app.html"), "utf8");
const reset = ":root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px/1.45 system-ui,-apple-system,sans-serif}img{max-width:100%}[hidden]{display:none!important}";
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>${reset}</style></head><body>\n${app}\n</body></html>\n`;
fs.mkdirSync(path.join(root, "public"), { recursive: true });
fs.writeFileSync(path.join(root, "public", "index.html"), html);
console.log("Built public/index.html (" + html.length + " bytes)");

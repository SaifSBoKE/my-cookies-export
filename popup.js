// My Cookies Export — popup logic.
// Uses the official chrome.cookies API. The browser grants this only because
// YOU installed the extension and approved the "cookies" permission. Nothing
// is bypassed: this is the sanctioned door that regular web pages don't have.

function toNetscape(cookies) {
  const lines = ["# Netscape HTTP Cookie File", "# Exported by My Cookies Export", ""];
  for (const c of cookies) {
    let dom = c.domain || "";
    if (!c.hostOnly && !dom.startsWith(".")) dom = "." + dom;
    const incl = c.hostOnly ? "FALSE" : "TRUE";
    const secure = c.secure ? "TRUE" : "FALSE";
    const expiry = (c.session || !c.expirationDate) ? 0 : Math.floor(c.expirationDate);
    lines.push([dom, incl, c.path || "/", secure, expiry, c.name, c.value].join("\t"));
  }
  return lines.join("\n") + "\n";
}

function save(text, filename) {
  const blob = new Blob([text], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function msg(t) { document.getElementById("msg").textContent = t; }

function report(cookies) {
  const ho = cookies.filter(c => c.httpOnly).length;
  msg(`Saved ${cookies.length} cookies — ${ho} of them HttpOnly (the ones document.cookie can't see).`);
}

let currentUrl = "";

chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  currentUrl = (tabs[0] && tabs[0].url) || "";
  try {
    document.getElementById("site").textContent = new URL(currentUrl).hostname;
  } catch {
    document.getElementById("site").textContent = "(no normal site in this tab)";
  }
});

// Cookies that apply to the current page — includes parent-domain and HttpOnly cookies.
document.getElementById("btnSite").addEventListener("click", () => {
  if (!currentUrl) { msg("This tab has no site to read."); return; }
  chrome.cookies.getAll({ url: currentUrl }, (cookies) => {
    if (!cookies || !cookies.length) { msg("No cookies for this site."); return; }
    const host = new URL(currentUrl).hostname;
    save(toNetscape(cookies), host + "_cookies.txt");
    report(cookies);
  });
});

// Every cookie in this browser profile.
document.getElementById("btnAll").addEventListener("click", () => {
  chrome.cookies.getAll({}, (cookies) => {
    if (!cookies || !cookies.length) { msg("No cookies found."); return; }
    save(toNetscape(cookies), "cookies.txt");
    report(cookies);
  });
});

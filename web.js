// Phone/tablet mode: answers the page's /run requests with the in-app Python worker instead of a server.
const LIMIT = 20000;   // ms per answer; phones are slower than the Mac's 5 seconds per run
let worker, broken;   // broken: Python did not download, so the next request starts a new worker
const fresh = () => {
  if (worker) worker.terminate();
  broken = false;
  worker = new Worker("worker.js?99ddeda236");
  worker.onerror = () => { broken = true; };
  worker.onmessage = e => { broken = !!e.data.down; };
};
fresh();

// One request at a time: the editor's syntax checks and Run/Submit share this worker.
let chain = Promise.resolve();
window.pyfiveRun = body => (chain = chain.then(() => send(body), () => send(body)));

const send = body => new Promise(resolve => {
  if (broken) fresh();
  // The clock starts when the program does, so a slow first download of Python is not taken for an endless loop.
  let timer;
  const down = () => {
    clearTimeout(timer);
    broken = true;
    resolve({output: "Python, or a library this question needs, could not be downloaded. Check your connection.", stdin: ""});
  };
  worker.onerror = down;
  const begin = () => timer = setTimeout(() => {   // an endless loop: throw this Python away and start a new one
    fresh();
    resolve(body.submit   // a slow answer to a question about given code is not the learner's fault
      ? {passed: false, output: "Stopped after 20 seconds. Is there a loop that never ends?", expected: "", test: "", stdin: ""}
      : {output: "Stopped after 20 seconds. Is there a loop that never ends?", stdin: ""});
  }, LIMIT);
  worker.onmessage = e => {
    if (e.data.down) return down();
    if (e.data.started) return begin();
    clearTimeout(timer);
    if (e.data.error && /fatal/i.test(e.data.error)) fresh();   // a crashed Python stays dead: start a new one
    resolve(e.data.ok || {output: "PyFive's Python hit a problem: " + e.data.error, stdin: ""}); };
  worker.postMessage(body);
});

// Safari may delete a site's stored progress after 7 days of use without a visit; Home Screen apps are exempt.
if (navigator.standalone === false && !localStorage.getItem("pyfive-tip")) addEventListener("DOMContentLoaded", () => {
  document.querySelector("header").insertAdjacentHTML("afterend", `<p id="tip" style="margin: 12px 16px; white-space: normal">
    Safari may delete your progress after 7 days without a visit. To keep it, tap Share, then Add to Home Screen.
    That app starts with its own empty progress, so switch early. <button>OK</button></p>`);
  document.querySelector("#tip button").onclick = () => { localStorage.setItem("pyfive-tip", "seen"); document.querySelector("#tip").remove(); };
});

// Offline cache where the host allows it (refused inside a Claude artifact, which still works online).
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

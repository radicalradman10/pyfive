// Phone/tablet mode: answers the page's /run requests with the in-app Python worker instead of a server.
const LIMIT = 20000;   // ms per answer; phones are slower than the Mac's 5 seconds per run
let worker = null;
const fresh = () => (worker = new Worker("worker.js?e72e654d2d"));
fresh();

// One request at a time: the editor's syntax checks and Run/Submit share this worker.
let chain = Promise.resolve();
window.pyfiveRun = body => (chain = chain.then(() => send(body), () => send(body)));

const send = body => new Promise(resolve => {
  // The clock starts when the program does, so a slow first download of Python is not taken for an endless loop.
  let timer;
  const begin = () => timer = setTimeout(() => {   // an endless loop: throw this Python away and start a new one
    worker.terminate(); fresh();
    resolve(body.submit || body.answer !== undefined
      ? {passed: false, output: "Stopped after 20 seconds. Is there a loop that never ends?", expected: "", test: "", stdin: ""}
      : {output: "Stopped after 20 seconds. Is there a loop that never ends?", stdin: ""});
  }, LIMIT);
  worker.onmessage = e => {
    if (e.data.started) return begin();
    clearTimeout(timer);
    if (e.data.error && /fatal/i.test(e.data.error)) { worker.terminate(); fresh(); }   // a crashed Python stays dead: start a new one
    resolve(e.data.ok || {output: "PyFive's Python hit a problem: " + e.data.error, stdin: ""}); };
  worker.postMessage(body);
});

// Offline cache where the host allows it (refused inside a Claude artifact, which still works online).
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

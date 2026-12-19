// Phone/tablet mode: answers the page's /run requests with the in-app Python worker instead of a server.
const LIMIT = 20000;   // ms per answer; phones are slower than the Mac's 5 seconds per run
let worker = null;
const fresh = () => (worker = new Worker("worker.js?04ae14dec1"));
fresh();

window.pyfiveRun = body => new Promise(resolve => {
  const timer = setTimeout(() => {   // an endless loop: throw this Python away and start a new one
    worker.terminate(); fresh();
    resolve(body.submit || body.answer !== undefined
      ? {passed: false, output: "Stopped after 20 seconds. Is there a loop that never ends?", expected: "", test: "", stdin: ""}
      : {output: "Stopped after 20 seconds. Is there a loop that never ends?", stdin: ""});
  }, LIMIT);
  worker.onmessage = e => { clearTimeout(timer); resolve(e.data.ok || {output: "PyFive's Python hit a problem: " + e.data.error, stdin: ""}); };
  worker.postMessage(body);
});

// Offline cache where the host allows it (refused inside a Claude artifact, which still works online).
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

// Runs PyFive's grader (app.py + engine.py) inside Pyodide, off the page's main thread, so a slow or
// endless program never freezes the screen: the page simply replaces this worker when it takes too long.
importScripts("https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js");

const ready = (async () => {
  const py = await loadPyodide();
  const files = await (await fetch("files.json")).json();
  py.FS.mkdirTree("/pyfive");
  for (const [name, text] of Object.entries(files)) py.FS.writeFile("/pyfive/" + name, text);
  py.runPython("import sys; sys.path.insert(0, '/pyfive'); import engine");
  return py;
})();

onmessage = async e => {
  try {
    const py = await ready;
    const req = e.data;
    if (req.check) { py.globals.set("REQ", JSON.stringify(req)); return postMessage({ok: JSON.parse(py.runPython("engine.answer(REQ)"))}); }
    // Fetch only the libraries this question imports (NumPy, pandas, matplotlib...) the first time they are needed.
    const part = JSON.parse(py.runPython(`import app, json; json.dumps(app.BY_ID[${JSON.stringify(req.id)}])`));
    // Each piece separately: one that does not parse (a learner's half-typed code) must not hide the others' imports.
    for (const src of [req.code, part.code, part.solution, ...(part.tests || [])])
      if (src) await py.loadPackagesFromImports(src, {messageCallback: () => {}});
    py.globals.set("REQ", JSON.stringify(req));
    postMessage({started: true});
    postMessage({ok: JSON.parse(py.runPython("engine.answer(REQ)"))});
  } catch (err) {
    postMessage({error: String(err).slice(-500)});
  }
};

// Runs the level check off the main thread so the editor never stalls.
// The ?v= the editor stamps on this worker's URL is handed on to the scripts it
// imports: importScripts goes through the HTTP cache, and without this an edited
// check.js keeps being served from it long after the page has been reloaded.
const V = location.search || '';
importScripts('../games/racer/core.js' + V, 'check.js' + V);

onmessage = (e) => {
  const t0 = Date.now();
  let res;
  try { res = RacerCheck.analyse(e.data.level); }
  catch (err) { res = { error: String((err && err.stack) || err) }; }
  res.id = e.data.id;
  res.ms = Date.now() - t0;
  const transfer = [];
  if (res.grid) transfer.push(res.grid.st.buffer, res.grid.reach.buffer);
  if (res.line) transfer.push(res.line.buffer);
  postMessage(res, transfer);
};

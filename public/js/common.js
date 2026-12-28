// Small helper used by all pages. It calls the REST API and returns the JSON.
async function api(url, method = 'GET', body) {
  const options = { method, headers: {} };
  if (body) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

function showMsg(text, ok = true) {
  const box = document.getElementById('msg');
  box.textContent = text;
  box.className = 'flash ' + (ok ? 'ok' : 'err');
}

function esc(text) {
  const d = document.createElement('div');
  d.textContent = text == null ? '' : text;
  return d.innerHTML;
}

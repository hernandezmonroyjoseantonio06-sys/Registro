// ── Configuración ──────────────────────────────────────────────
const FILE_PATH = 'registros.json'; // archivo dentro del repo

function getConfig() {
  return {
    token: localStorage.getItem('gh_token') || '',
    owner: localStorage.getItem('gh_owner') || '',
    repo:  localStorage.getItem('gh_repo')  || '',
  };
}

function saveConfig() {
  const token = document.getElementById('gh-token').value.trim();
  const owner = document.getElementById('gh-owner').value.trim();
  const repo  = document.getElementById('gh-repo').value.trim();

  if (!token || !owner || !repo) {
    setStatus('config-status', 'Completa todos los campos de configuración.', 'err');
    return;
  }

  localStorage.setItem('gh_token', token);
  localStorage.setItem('gh_owner', owner);
  localStorage.setItem('gh_repo',  repo);
  setStatus('config-status', 'Configuración guardada.', 'ok');
  loadRegistros();
}

// ── GitHub API helpers ──────────────────────────────────────────
async function ghGet(path) {
  const { token, owner, repo } = getConfig();
  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
    },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub GET error: ${res.status}`);
  return res.json();
}

async function ghPut(path, content, sha) {
  const { token, owner, repo } = getConfig();
  const body = {
    message: `Registro actualizado - ${new Date().toISOString()}`,
    content: btoa(unescape(encodeURIComponent(content))), // UTF-8 safe base64
  };
  if (sha) body.sha = sha;

  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${path}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || `GitHub PUT error: ${res.status}`);
  }
  return res.json();
}

// ── Cargar registros desde GitHub ──────────────────────────────
async function loadRegistros() {
  const listEl  = document.getElementById('registros-list');
  const countEl = document.getElementById('registros-count');
  listEl.innerHTML = '<p style="color:#888;font-size:.85rem">Cargando...</p>';

  try {
    const file = await ghGet(FILE_PATH);
    if (!file) {
      listEl.innerHTML = '<p style="color:#aaa;font-size:.85rem">Sin registros aún.</p>';
      countEl.textContent = '';
      return;
    }
    const data = JSON.parse(decodeURIComponent(escape(atob(file.content.replace(/\n/g, '')))));
    renderRegistros(data);
  } catch (e) {
    listEl.innerHTML = `<p class="status-err">Error al cargar: ${e.message}</p>`;
  }
}

function renderRegistros(data) {
  const listEl  = document.getElementById('registros-list');
  const countEl = document.getElementById('registros-count');

  if (!data.length) {
    listEl.innerHTML = '<p style="color:#aaa;font-size:.85rem">Sin registros aún.</p>';
    countEl.textContent = '';
    return;
  }

  countEl.textContent = `(${data.length})`;
  listEl.innerHTML = [...data].reverse().map(r => `
    <div class="registro-item">
      <strong>${escHtml(r.nombre)}</strong>
      <div class="meta">
        ${r.edad ? `${r.edad} años` : ''}
        ${r.genero ? ` · ${r.genero}` : ''}
        ${r.correo ? ` · ${escHtml(r.correo)}` : ''}
        ${r.telefono ? ` · ${escHtml(r.telefono)}` : ''}
        ${r.ciudad ? ` · ${escHtml(r.ciudad)}` : ''}
        ${r.ocupacion ? ` · ${escHtml(r.ocupacion)}` : ''}
      </div>
      ${r.mensaje ? `<div class="meta" style="margin-top:6px;font-style:italic">"${escHtml(r.mensaje)}"</div>` : ''}
      <div class="fecha">${r.fecha || ''}</div>
    </div>
  `).join('');
}

// ── Enviar formulario ───────────────────────────────────────────
document.getElementById('registro-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const { token, owner, repo } = getConfig();
  if (!token || !owner || !repo) {
    setStatus('form-status', 'Primero configura tu token y repositorio de GitHub.', 'err');
    return;
  }

  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  setStatus('form-status', 'Guardando...', 'loading');

  const nuevo = {
    nombre:    document.getElementById('nombre').value.trim(),
    edad:      document.getElementById('edad').value,
    genero:    document.getElementById('genero').value,
    correo:    document.getElementById('correo').value.trim(),
    telefono:  document.getElementById('telefono').value.trim(),
    ciudad:    document.getElementById('ciudad').value.trim(),
    ocupacion: document.getElementById('ocupacion').value.trim(),
    mensaje:   document.getElementById('mensaje').value.trim(),
    fecha:     new Date().toLocaleString('es-MX'),
  };

  try {
    // Leer archivo actual (para obtener SHA y datos existentes)
    const file = await ghGet(FILE_PATH);
    let registros = [];
    let sha = undefined;

    if (file) {
      registros = JSON.parse(decodeURIComponent(escape(atob(file.content.replace(/\n/g, '')))));
      sha = file.sha;
    }

    registros.push(nuevo);
    await ghPut(FILE_PATH, JSON.stringify(registros, null, 2), sha);

    setStatus('form-status', '¡Registro guardado en GitHub!', 'ok');
    e.target.reset();
    loadRegistros();
  } catch (err) {
    setStatus('form-status', `Error: ${err.message}`, 'err');
  } finally {
    btn.disabled = false;
  }
});

// ── Utilidades ──────────────────────────────────────────────────
function setStatus(id, msg, type) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.className = `status-${type}`;
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Init ────────────────────────────────────────────────────────
(function init() {
  const cfg = getConfig();
  if (cfg.token) document.getElementById('gh-token').value = cfg.token;
  if (cfg.owner) document.getElementById('gh-owner').value = cfg.owner;
  if (cfg.repo)  document.getElementById('gh-repo').value  = cfg.repo;
  if (cfg.token && cfg.owner && cfg.repo) loadRegistros();
})();

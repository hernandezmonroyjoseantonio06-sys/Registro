document.getElementById('login-form').addEventListener('submit', function(e) {
  e.preventDefault();
  const usuario = document.getElementById('usuario').value.trim();
  const contrasena = document.getElementById('contrasena').value;

  if (!usuario || !contrasena) {
    setStatus('Completa todos los campos.', 'err');
    return;
  }

  // Aquí puedes conectar con tu backend o lógica de autenticación
  setStatus(`Bienvenido, ${usuario}!`, 'ok');
});

function setStatus(msg, type) {
  const el = document.getElementById('form-status');
  el.textContent = msg;
  el.className = type === 'ok' ? 'status-ok' : 'status-err';
}

// Simulador de Decisiones SST - Nexo Digital S.A.S.
const TIEMPO_NIVEL = 75, VIDAS_INICIALES = 3, PUNTOS_ACIERTO = 100;
let retos = [], nivel = 0, vidas, puntos, tiempo, reloj, aciertos, historial, sonido = true, bloqueado = false;
const $ = id => document.getElementById(id);

function mostrar(id) {
  document.querySelectorAll('.pantalla').forEach(p => p.classList.remove('activa'));
  $(id).classList.add('activa');
}

function beep(ok) {
  if (!sonido) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = ok ? 880 : 200;
    g.gain.value = 0.15; o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + (ok ? 0.15 : 0.35));
  } catch (e) { /* sin audio */ }
}

function mezclar(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function actualizarHUD() {
  $('hVidas').textContent = vidas;
  $('hPuntos').textContent = puntos;
  $('hTiempo').textContent = tiempo;
  $('hNivel').textContent = nivel + 1;
  $('barraTiempo').style.width = (tiempo / TIEMPO_NIVEL * 100) + '%';
}

function iniciarPartida() {
  vidas = VIDAS_INICIALES; puntos = 0; nivel = 0; aciertos = 0; historial = [];
  retos = mezclar(retos);
  mostrar('juego');
  cargarNivel();
}

function cargarNivel() {
  const r = retos[nivel];
  bloqueado = false;
  tiempo = TIEMPO_NIVEL;
  $('icono').textContent = r.icono;
  $('escenario').textContent = r.escenario;
  $('clasif').textContent = r.clasificacion_gtc45;
  $('situacion').textContent = r.situacion;
  const cont = $('opciones');
  cont.innerHTML = '';
  mezclar(r.opciones).forEach(op => {
    const b = document.createElement('button');
    b.textContent = op.texto;
    b.onclick = () => responder(op);
    cont.appendChild(b);
  });
  actualizarHUD();
  clearInterval(reloj);
  reloj = setInterval(() => {
    tiempo = Math.max(0, tiempo - 1);
    actualizarHUD();
    if (tiempo === 0) { clearInterval(reloj); responder(null); }
  }, 1000);
}

function responder(op) {
  if (bloqueado) return;
  bloqueado = true;
  clearInterval(reloj);
  const r = retos[nivel];
  const buena = r.opciones.find(o => o.correcta);
  const acierto = !!(op && op.correcta);
  if (acierto) { puntos += PUNTOS_ACIERTO; aciertos++; } else { vidas = Math.max(0, vidas - 1); }
  historial.push({ peligro: r.peligro, feedback: buena.feedback, acierto });
  actualizarHUD();
  beep(acierto);
  const caja = document.querySelector('.caja');
  caja.className = 'caja ' + (acierto ? 'ok' : 'error');
  $('mIcono').textContent = acierto ? '✅' : (op ? '❌' : '⏰');
  $('mTitulo').textContent = acierto ? '¡Decisión segura! +100' : (op ? 'Medida ineficaz: -1 vida' : 'Se acabó el tiempo: -1 vida');
  $('mTexto').textContent = op ? op.feedback : 'Omitiste un riesgo crítico.';
  $('mCorrecta').textContent = acierto ? '' : 'Mejor opción: ' + buena.texto;
  $('mCorrecta').style.display = acierto ? 'none' : 'block';
  const ultimo = vidas === 0 || nivel === retos.length - 1;
  $('btnSiguiente').textContent = ultimo ? 'Ver resultado' : 'Continuar';
  $('modal').classList.add('abierto');
  $('btnSiguiente').focus();
}

function siguiente() {
  $('modal').classList.remove('abierto');
  if (vidas === 0 || nivel === retos.length - 1) return terminar();
  nivel++;
  cargarNivel();
}

function terminar() {
  const pct = Math.round(aciertos / retos.length * 100);
  const clase = pct >= 80 ? 'Líder SST' : pct >= 50 ? 'Vigía Preventivo' : 'Observador Inicial';
  $('cTitulo').textContent = (vidas === 0 ? 'Sin vidas · ' : '¡Terminaste! · ') + clase;
  $('cPct').textContent = pct;
  $('cPuntos').textContent = puntos;
  $('cResumen').innerHTML = '';
  historial.forEach(h => {
    const li = document.createElement('li');
    li.className = h.acierto ? '' : 'fallo';
    li.textContent = (h.acierto ? '✅ ' : '❌ ') + h.peligro + ' — ' + h.feedback;
    $('cResumen').appendChild(li);
  });
  mostrar('cierre');
}

$('btnSiguiente').onclick = siguiente;
$('btnOtra').onclick = iniciarPartida;
$('btnJugar').onclick = iniciarPartida;
$('btnSonido').onclick = () => { sonido = !sonido; $('btnSonido').textContent = sonido ? '🔊' : '🔇'; };

fetch('data/retos_sst.json')
  .then(r => r.json())
  .then(d => { retos = d; })
  .catch(() => {
    $('btnJugar').disabled = true;
    $('btnJugar').insertAdjacentHTML('afterend',
      '<p>No se pudieron cargar los retos. Abre el juego desde la URL publicada en GitHub Pages (no con doble clic).</p>');
  });

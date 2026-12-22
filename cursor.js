// Cursor "mini enredo": un hilo de largo fijo sigue al mouse.
// Al moverlo se estira y al detenerse se enreda sobre sí mismo.
(() => {
  const conMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!conMouse || menosMovimiento) return; // en celular o con menos movimiento queda el cursor normal

  const LARGO = 300;        // largo del hilo, en px
  const RADIO = 14;         // tamaño del enredo
  const RADIO_ENLACE = 21;  // tamaño del enredo sobre un enlace
  const VELOCIDAD = 12;     // qué tan rápido se enreda
  const PASO = 1 / 120;     // segundos entre un punto y otro
  const REPOSO = 2500;      // ms sin moverse antes de quedarse quieto

  const raiz = document.documentElement;
  const lienzo = document.createElement('canvas');
  lienzo.className = 'hilo-cursor';
  lienzo.setAttribute('aria-hidden', 'true');
  const ctx = lienzo.getContext('2d');
  if (!ctx) return;

  const mouse = { x: 0, y: 0 };
  const mano = { x: 0, y: 0 };
  let puntos = [];
  let angulo = 0;
  let radio = RADIO;
  let enEnlace = false;
  let activo = false;
  let cuadro = 0;
  let antes = 0;
  let ultimoMovimiento = 0;

  function medir() {
    const dpr = window.devicePixelRatio || 1;
    lienzo.width = Math.round(window.innerWidth * dpr);
    lienzo.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    dibujar();
  }

  function avanzar(segundos) {
    const pasos = Math.max(1, Math.round(segundos / PASO));
    const desde = { x: mano.x, y: mano.y };
    for (let i = 1; i <= pasos; i++) {
      mano.x = desde.x + (mouse.x - desde.x) * (i / pasos);
      mano.y = desde.y + (mouse.y - desde.y) * (i / pasos);
      radio += ((enEnlace ? RADIO_ENLACE : RADIO) - radio) * 0.05;
      angulo += VELOCIDAD * PASO;
      puntos.push({
        x: mano.x + radio * (Math.cos(angulo) + 0.45 * Math.cos(angulo * 0.43 + 1)),
        y: mano.y + radio * (0.8 * Math.sin(angulo * 0.87) + 0.45 * Math.sin(angulo * 0.61)),
      });
    }
    // Corta la cola para que el hilo mantenga su largo
    const maximo = LARGO * (radio / RADIO);
    let largo = 0;
    for (let i = puntos.length - 1; i > 0; i--) {
      largo += Math.hypot(puntos[i].x - puntos[i - 1].x, puntos[i].y - puntos[i - 1].y);
      if (largo > maximo) { puntos = puntos.slice(i - 1); break; }
    }
  }

  function dibujar() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (!activo || puntos.length < 3) return;
    const hilo = new Path2D();
    hilo.moveTo(puntos[0].x, puntos[0].y);
    for (let i = 1; i < puntos.length - 1; i++) {
      const a = puntos[i], b = puntos[i + 1];
      hilo.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
    const punta = new Path2D();
    punta.arc(mouse.x, mouse.y, enEnlace ? 3.5 : 2.2, 0, Math.PI * 2);

    // Borde crema para que también se vea sobre las fotos oscuras
    ctx.strokeStyle = 'rgba(255, 245, 234, 0.8)';
    ctx.lineWidth = 3.6;
    ctx.stroke(hilo);
    ctx.stroke(punta);
    ctx.strokeStyle = ctx.fillStyle = '#000';
    ctx.lineWidth = 1.1;
    ctx.stroke(hilo);
    ctx.fill(punta);  // el punto marca el lugar exacto del clic
  }

  function animar(ahora) {
    avanzar(Math.min((ahora - antes) / 1000, 0.05));
    antes = ahora;
    dibujar();
    cuadro = activo && ahora - ultimoMovimiento < REPOSO ? requestAnimationFrame(animar) : 0;
  }

  function despertar() {
    ultimoMovimiento = performance.now();
    if (!cuadro) {
      antes = ultimoMovimiento;
      cuadro = requestAnimationFrame(animar);
    }
  }

  function esconder() {
    activo = false;
    puntos = [];
    raiz.classList.remove('cursor-enredo');
    dibujar();
  }

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') { esconder(); return; }
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    if (!activo) {
      activo = true;
      mano.x = mouse.x;
      mano.y = mouse.y;
      raiz.classList.add('cursor-enredo');
    }
    enEnlace = e.target instanceof Element && !!e.target.closest('a, button');
    despertar();
  }, { passive: true });

  raiz.addEventListener('pointerleave', esconder);
  window.addEventListener('blur', esconder);
  window.addEventListener('resize', medir);

  document.body.appendChild(lienzo);
  medir();
})();

/* main.js — interacciones generales: especialidades, buscador, modales, citas simuladas, FAQ y notificaciones. */
(function () {
  'use strict';

  const D = window.SantaIsabelData;
  if (!D) { console.error('Faltan los datos de la clínica (assistant-service.js).'); return; }
  const { CATEGORIES, catById, norm } = D;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const icon = (n) => '<svg class="ic" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MODALITY = D.CLINIC.modality;

  /* ---------- Notificaciones ---------- */
  function toast(message, type) {
    const box = $('#toasts');
    const t = document.createElement('div');
    t.className = 'toast ' + (type || 'info');
    t.textContent = message;
    box.appendChild(t);
    setTimeout(() => t.remove(), 4500);
  }

  /* ---------- Modales (<dialog>) ---------- */
  function openDialog(id) {
    const d = document.getElementById(id);
    if (!d) return null;
    if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else { d.setAttribute('open', ''); }
    return d;
  }
  function closeDialog(d) { if (d.close) d.close(); else d.removeAttribute('open'); }
  $$('dialog.dlg').forEach((d) => {
    d.addEventListener('click', (e) => { if (e.target === d) closeDialog(d); }); // clic en el fondo
  });
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-close]');
    if (c) closeDialog(c.closest('dialog'));
  });
  function closeAllDialogs() { $$('dialog[open]').forEach(closeDialog); }

  /* ---------- Especialidades y buscador ---------- */
  const grid = $('#category-grid');
  const input = $('#search-input');

  function matches(cat, q) {
    if (!q) return [];
    const hits = [];
    const inCat = norm(cat.name + ' ' + cat.summary).includes(q);
    cat.services.forEach((s) => { if (norm(s.name + ' ' + s.desc).includes(q)) hits.push(s.name); });
    return inCat || hits.length ? hits : null;
  }

  function renderCategories() {
    const q = norm(input.value.trim());
    grid.textContent = '';
    let shown = 0;
    CATEGORIES.forEach((cat) => {
      const hits = matches(cat, q);
      if (hits === null) return;
      shown++;
      const card = document.createElement('article');
      card.className = 'cat-card';
      card.innerHTML = '<img src="' + cat.image + '" alt="Ilustración de ' + esc(cat.name.toLowerCase()) + '" width="800" height="600" loading="lazy">' +
        '<div class="cat-body"><h3>' + esc(cat.name) + '</h3><p>' + esc(cat.summary) + '</p>' +
        (hits.length ? '<p class="cat-match">Coincide con: ' + hits.map(esc).join(', ') + '</p>' : '') +
        '<button class="btn btn-primary" type="button" data-action="category" data-value="' + cat.id + '">Ver servicios</button></div>';
      grid.appendChild(card);
    });
    $('#empty-state').hidden = shown !== 0;
    $('#search-count').textContent = q ? shown + (shown === 1 ? ' especialidad' : ' especialidades') : '';
  }
  input.addEventListener('input', renderCategories);
  $('#clear-search').addEventListener('click', () => { input.value = ''; renderCategories(); input.focus(); });

  function showCategory(id) {
    const cat = catById(id);
    if (!cat) return;
    const d = $('#dlg-category');
    d.innerHTML = '<div class="dlg-head"><h2 id="dlg-category-title">' + esc(cat.name) + '</h2><button class="icon-btn" type="button" data-close aria-label="Cerrar">' + icon('x') + '</button></div>' +
      '<div class="dlg-body"><img class="modal-img" src="' + cat.image + '" alt="" width="800" height="600"><p>' + esc(cat.summary) + '</p><p class="notice">' + esc(MODALITY) + '</p>' +
      cat.services.map((s) => '<article class="svc"><h3>' + esc(s.name) + '</h3><p>' + esc(s.desc) + '</p><ul>' + s.features.map((f) => '<li>' + esc(f) + '</li>').join('') + '</ul><p class="benefit-line">' + esc(s.benefit) + '</p>' +
        '<button class="btn btn-outline" type="button" data-action="book" data-value="' + cat.id + '" data-service="' + esc(s.name) + '">Solicitar evaluación</button></article>').join('') + '</div>';
    openDialog('dlg-category');
  }

  /* ---------- Cita simulada ---------- */
  const form = $('#book-form');
  const f = { name: $('#f-name'), phone: $('#f-phone'), email: $('#f-email'), cat: $('#f-cat'), service: $('#f-service'), date: $('#f-date'), time: $('#f-time'), reason: $('#f-reason'), consent: $('#f-consent') };
  const STORE_KEY = 'si_demo_appointments';
  const CONSENT_KEY = 'si_cookie_consent';
  const getConsent = () => { try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; } };
  const appointments = {};
  if (getConsent() === 'accepted') { try { Object.assign(appointments, JSON.parse(localStorage.getItem(STORE_KEY) || '{}')); } catch (e) { /* almacenamiento no disponible */ } }
  appointments['SI-10001'] = { code: 'SI-10001', name: 'Paciente de ejemplo', catName: 'Odontología preventiva', service: 'Limpieza dental profesional', date: 'fecha de ejemplo', time: '10:00', demo: true };
  function persist() { if (getConsent() !== 'accepted') return; try { localStorage.setItem(STORE_KEY, JSON.stringify(appointments)); } catch (e) { /* ignorar */ } }

  f.cat.innerHTML = '<option value="">Selecciona una especialidad</option>' + CATEGORIES.map((c) => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('');
  function fillServices(selected) {
    const cat = catById(f.cat.value);
    f.service.innerHTML = '<option value="">Aún no lo sé / que me orienten</option>' + (cat ? cat.services.map((s) => '<option>' + esc(s.name) + '</option>').join('') : '');
    if (selected) f.service.value = selected;
  }
  f.cat.addEventListener('change', () => fillServices());

  const pad = (n) => String(n).padStart(2, '0');
  const isoDate = (dt) => dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
  function parseLocal(v) { const p = v.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  f.date.min = isoDate(new Date());
  function slotsFor(dateStr) {
    const dow = parseLocal(dateStr).getDay();
    if (dow === 0) return [];
    const range = dow === 6 ? [9, 13] : [8, 19];
    const out = [];
    for (let h = range[0]; h <= range[1]; h++) out.push(pad(h) + ':00');
    return out;
  }
  f.date.addEventListener('change', () => {
    f.time.innerHTML = '';
    const v = f.date.value;
    if (!v) { f.time.disabled = true; f.time.innerHTML = '<option value="">Elige primero una fecha</option>'; return; }
    const slots = slotsFor(v);
    if (!slots.length) { f.time.disabled = true; f.time.innerHTML = '<option value="">Domingo: sin atención</option>'; return; }
    f.time.disabled = false;
    f.time.innerHTML = '<option value="">Selecciona un horario</option>' + slots.map((s) => '<option>' + s + '</option>').join('');
  });

  function setError(field, errId, msg) {
    const p = document.getElementById(errId);
    if (p) p.textContent = msg || '';
    if (field) { if (msg) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid'); }
    return !msg;
  }
  function validateBooking() {
    const name = f.name.value.trim();
    const phone = f.phone.value.replace(/[\s-]/g, '');
    const email = f.email.value.trim();
    const results = [
      setError(f.name, 'e-name', /^[\p{L}][\p{L}\s.'-]{2,59}$/u.test(name) ? '' : 'Escribe tu nombre (solo letras, mínimo 3 caracteres).'),
      setError(f.phone, 'e-phone', /^9\d{8}$/.test(phone) ? '' : 'Ingresa un celular peruano de 9 dígitos que empiece con 9.'),
      setError(f.email, 'e-email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? '' : 'Ingresa un correo válido, por ejemplo nombre@correo.com.'),
      setError(f.cat, 'e-cat', f.cat.value ? '' : 'Elige una especialidad.')
    ];
    let dateMsg = '';
    if (!f.date.value) dateMsg = 'Elige una fecha.';
    else if (f.date.value < f.date.min) dateMsg = 'La fecha no puede ser anterior a hoy.';
    else if (parseLocal(f.date.value).getDay() === 0) dateMsg = 'Los domingos no atendemos. Elige otro día.';
    results.push(setError(f.date, 'e-date', dateMsg));
    results.push(setError(f.time, 'e-time', f.time.value ? '' : 'Elige un horario.'));
    results.push(setError(f.consent, 'e-consent', f.consent.checked ? '' : 'Debes aceptar para continuar con la simulación.'));
    return results.every(Boolean);
  }

  function openBooking(catId, serviceName) {
    $('#book-result').hidden = true;
    form.hidden = false;
    if (catId && catById(catId)) { f.cat.value = catId; fillServices(serviceName); }
    openDialog('dlg-book');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateBooking()) { toast('Revisa los campos marcados en rojo.', 'error'); const bad = $('[aria-invalid="true"]', form); if (bad) bad.focus(); return; }
    const btn = $('#book-submit');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Enviando…';
    setTimeout(() => {
      try {
        const code = 'SI-' + String(Math.floor(10002 + Math.random() * 89990));
        const cat = catById(f.cat.value);
        const rec = { code, name: f.name.value.trim(), catName: cat.name, service: f.service.value || 'Evaluación general', date: f.date.value, time: f.time.value, createdAt: Date.now() };
        appointments[code] = rec;
        persist();
        const res = $('#book-result');
        res.innerHTML = '<div class="result-card"><p class="badge ok">Solicitud simulada recibida</p><p>Tu código de seguimiento es:</p><p class="code"></p>' +
          '<dl><dt>Paciente</dt><dd data-f="name"></dd><dt>Especialidad</dt><dd data-f="cat"></dd><dt>Servicio</dt><dd data-f="service"></dd><dt>Fecha y hora</dt><dd data-f="when"></dd></dl></div>' +
          '<p class="notice" style="margin-top:1rem">Demostración: no se agendó ninguna cita real ni se envió información a ningún servidor.</p>' +
          '<div class="row"><button class="btn btn-primary" type="button" data-action="status" data-value="' + code + '">Consultar estado</button><button class="btn btn-outline" type="button" id="book-again">Agendar otra</button></div>';
        $('.code', res).textContent = code;
        $('[data-f="name"]', res).textContent = rec.name;
        $('[data-f="cat"]', res).textContent = rec.catName;
        $('[data-f="service"]', res).textContent = rec.service;
        $('[data-f="when"]', res).textContent = parseLocal(rec.date).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + rec.time + ' h';
        form.hidden = true; res.hidden = false;
        $('#book-again').addEventListener('click', () => { form.reset(); f.time.disabled = true; f.time.innerHTML = '<option value="">Elige primero una fecha</option>'; fillServices(); res.hidden = true; form.hidden = false; });
        toast('Solicitud simulada registrada: ' + code, 'success');
      } catch (err) {
        console.error(err);
        toast('No pudimos completar la simulación. Inténtalo de nuevo.', 'error');
      } finally {
        btn.disabled = false; btn.textContent = 'Solicitar cita';
      }
    }, 900);
  });
  ['name', 'phone', 'email', 'cat', 'date', 'time', 'consent'].forEach((k) => {
    f[k].addEventListener('input', () => { if (f[k].getAttribute('aria-invalid')) f[k].removeAttribute('aria-invalid'); const p = document.getElementById('e-' + k); if (p) p.textContent = ''; });
  });

  /* ---------- Consulta de estado ---------- */
  const statusForm = $('#status-form');
  function lookup(code) {
    const out = $('#status-result');
    out.textContent = '';
    const rec = appointments[code];
    if (!rec) { setError($('#s-code'), 'e-code', 'No encontramos ese código. Revisa que tenga el formato SI-12345.'); toast('Código no encontrado.', 'error'); return; }
    const confirmed = rec.demo || Date.now() - (rec.createdAt || 0) > 60000;
    const card = document.createElement('div');
    card.className = 'result-card';
    card.innerHTML = '<span class="badge ' + (confirmed ? 'ok' : '') + '"></span><dl><dt>Código</dt><dd data-f="code"></dd><dt>Especialidad</dt><dd data-f="cat"></dd><dt>Servicio</dt><dd data-f="service"></dd></dl><p class="hint"></p>';
    $('.badge', card).textContent = confirmed ? 'Confirmada (simulado)' : 'Recibida: en revisión (simulado)';
    $('[data-f="code"]', card).textContent = rec.code;
    $('[data-f="cat"]', card).textContent = rec.catName;
    $('[data-f="service"]', card).textContent = rec.service;
    $('.hint', card).textContent = 'Demostración: el estado cambia solo con el paso del tiempo y no corresponde a una cita real.';
    out.appendChild(card);
  }
  function openStatus(code) {
    $('#status-result').textContent = '';
    setError($('#s-code'), 'e-code', '');
    $('#s-code').value = code || '';
    openDialog('dlg-status');
    if (code) lookup(String(code).toUpperCase());
  }
  statusForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = $('#s-code').value.trim().toUpperCase();
    $('#status-result').textContent = '';
    if (!/^SI-\d{5}$/.test(code)) { setError($('#s-code'), 'e-code', 'Usa el formato SI-12345.'); return; }
    setError($('#s-code'), 'e-code', '');
    lookup(code);
  });

  /* ---------- Orientación por síntomas ---------- */
  const SYMPTOMS = [
    { label: 'Selecciona una opción', text: '' },
    { label: 'Sensibilidad al frío o al calor', cat: 'preventiva', text: 'Puede deberse a desgaste del esmalte o encías retraídas. Una evaluación preventiva permite descubrir la causa y proteger el diente.' },
    { label: 'Dolor fuerte o punzante, sobre todo de noche', cat: 'endodoncia', text: 'Un dolor intenso y persistente suele requerir revisión pronta. Si hay inflamación en la cara o fiebre, acude a emergencias.' },
    { label: 'Dientes chuecos, separados o mordida cruzada', cat: 'ortodoncia', text: 'La ortodoncia evalúa tu mordida y propone brackets o alineadores según tu caso.' },
    { label: 'Dientes manchados, amarillos o con bordes irregulares', cat: 'estetica', text: 'Estética dental ofrece opciones como blanqueamiento, resinas o carillas tras revisar el estado de tus dientes.' },
    { label: 'Me falta un diente o tengo prótesis floja', cat: 'implantologia', text: 'Implantología evalúa si un implante es adecuado y qué preparación necesitas.' },
    { label: 'Mi hijo o hija necesita su primer control', cat: 'odontopediatria', text: 'Odontopediatría acompaña a los niños desde la primera visita, con explicaciones sencillas.' },
    { label: 'Encías que sangran o quiero una limpieza', cat: 'preventiva', text: 'Una limpieza y un control periódico ayudan a cuidar las encías y prevenir problemas mayores.' }
  ];
  const sym = $('#sym-select');
  sym.innerHTML = SYMPTOMS.map((s, i) => '<option value="' + i + '">' + esc(s.label) + '</option>').join('');
  sym.addEventListener('change', () => {
    const s = SYMPTOMS[Number(sym.value)];
    const out = $('#sym-result');
    out.textContent = '';
    if (!s || !s.cat) return;
    const cat = catById(s.cat);
    const card = document.createElement('div');
    card.className = 'result-card';
    card.innerHTML = '<h3></h3><p></p><div class="row"><button class="btn btn-outline" type="button" data-action="category"></button><button class="btn btn-primary" type="button" data-action="book">Pedir evaluación</button></div>';
    $('h3', card).textContent = 'Te sugerimos: ' + cat.name;
    $('p', card).textContent = s.text;
    const b1 = $('[data-action="category"]', card); b1.textContent = 'Ver servicios'; b1.dataset.value = cat.id;
    $('[data-action="book"]', card).dataset.value = cat.id;
    out.appendChild(card);
  });

  /* ---------- Campañas ---------- */
  const CAMPAIGNS = [
    { title: 'Mes de la sonrisa infantil', text: 'Control odontológico y aplicación de flúor para niños, con una primera visita explicada paso a paso.', cat: 'odontopediatria' },
    { title: 'Semana de la limpieza preventiva', text: 'Limpieza profesional y revisión de encías con recomendaciones personalizadas de higiene.', cat: 'preventiva' },
    { title: 'Evaluación inicial de ortodoncia', text: 'Estudio de tu mordida y plan de tratamiento inicial, sin compromiso de iniciar el tratamiento.', cat: 'ortodoncia' }
  ];
  $('#campaigns-body').innerHTML = '<p class="notice">Campañas ficticias de demostración; las condiciones se confirman en la evaluación.</p>' +
    CAMPAIGNS.map((c) => '<article class="camp"><h3>' + esc(c.title) + '</h3><p>' + esc(c.text) + '</p><button class="btn btn-outline" type="button" data-action="book" data-value="' + c.cat + '">Quiero esta campaña</button></article>').join('');

  /* ---------- Políticas ---------- */
  const POLICIES = {
    privacidad: ['Política de privacidad', '<p>Este sitio es un prototipo educativo. Los formularios no envían información a ningún servidor: los datos que escribes se procesan solo en tu navegador.</p><h3>Qué te pedimos</h3><p>Solo datos ficticios necesarios para la simulación (nombre, contacto y horario). No ingreses datos personales reales ni información financiera.</p><h3>Versión final</h3><p>Cuando exista un sistema real, solicitaremos tu consentimiento expreso y tratarás tus datos conforme a la normativa peruana de protección de datos personales.</p>'],
    cookies: ['Política de cookies', '<p>Este prototipo no usa cookies de seguimiento ni de publicidad.</p><h3>Necesarias</h3><p>Guardamos tu elección sobre cookies en el almacenamiento local del navegador.</p><h3>Con tu aceptación</h3><p>Si aceptas, también guardamos los códigos de las citas simuladas que creas para que puedas consultarlos después. Si eliges «Solo necesarias», no se guardan.</p><p>Puedes cambiar tu decisión en cualquier momento desde «Configurar cookies» en el pie de página, o borrando los datos del sitio en tu navegador.</p>'],
    terminos: ['Términos y condiciones', '<p>El contenido, las citas, los precios omitidos y las respuestas de Giorgio son una demostración y no constituyen consejo médico ni una oferta real. Ningún tratamiento se define sin evaluación odontológica presencial.</p><p>Las marcas y datos de contacto mostrados son ficticios.</p>']
  };
  function showPolicy(key) {
    const p = POLICIES[key];
    if (!p) return;
    $('#dlg-policy-title').textContent = p[0];
    $('#policy-body').className = 'dlg-body policy-body';
    $('#policy-body').innerHTML = p[1];
    openDialog('dlg-policy');
  }

  /* ---------- Preguntas frecuentes ---------- */
  const FAQ = [
    ['¿Necesito cita previa?', 'Recomendamos agendar para reservar tu horario. En caso de dolor intenso, intentamos darte un cupo prioritario el mismo día, según disponibilidad.'],
    ['¿Cuánto cuesta un tratamiento?', 'Cada caso es distinto, por eso no mostramos precios en el catálogo. Después de la evaluación recibes un plan con su costo y alternativas.'],
    ['¿Qué debo llevar a mi primera evaluación?', 'Tu documento de identidad y, si los tienes, radiografías o informes previos. Llega 10 minutos antes y avísanos de tus medicinas y alergias.'],
    ['¿Atienden a niños?', 'Sí. Odontopediatría tiene una primera visita pensada para que los niños conozcan el consultorio sin miedo.'],
    ['¿Los tratamientos duelen?', 'Trabajamos para que no sientas dolor: usamos anestesia cuando corresponde y te explicamos cada paso antes de empezar.'],
    ['¿Cómo protegen mis datos?', 'En esta demostración nada sale de tu navegador. En la versión final pediremos tu consentimiento y protegeremos tu información.']
  ];
  $('#faq-list').innerHTML = FAQ.map((q, i) => '<div class="acc-item"><h3 style="margin:0"><button class="acc-btn" type="button" aria-expanded="false" aria-controls="faq-' + i + '" id="faq-btn-' + i + '"><span>' + esc(q[0]) + '</span>' + icon('chevron') + '</button></h3><div class="acc-panel" id="faq-' + i + '" role="region" aria-labelledby="faq-btn-' + i + '" hidden><p style="margin:0">' + esc(q[1]) + '</p></div></div>').join('');
  $('#faq-list').addEventListener('click', (e) => {
    const b = e.target.closest('.acc-btn');
    if (!b) return;
    const open = b.getAttribute('aria-expanded') === 'true';
    b.setAttribute('aria-expanded', String(!open));
    document.getElementById(b.getAttribute('aria-controls')).hidden = open;
  });

  /* ---------- Acciones (botones y chat) ---------- */
  function goto(id) {
    closeAllDialogs();
    const t = document.getElementById(id);
    if (t) t.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function run(type, value, extra) {
    switch (type) {
      case 'book': closeAllDialogs(); openBooking(value, extra); break;
      case 'status': closeAllDialogs(); openStatus(value); break;
      case 'symptoms': closeAllDialogs(); $('#sym-result').textContent = ''; sym.value = '0'; openDialog('dlg-symptoms'); break;
      case 'campaigns': closeAllDialogs(); openDialog('dlg-campaigns'); break;
      case 'category': closeAllDialogs(); showCategory(value); break;
      case 'policy': showPolicy(value); break;
      case 'cookies': showCookieBanner(); break;
      case 'goto': goto(value); break;
      case 'search': goto('especialidades'); setTimeout(() => input.focus(), 400); break;
      case 'chat': closeAllDialogs(); window.dispatchEvent(new CustomEvent('clinic:open-chat')); break;
      default: console.warn('Acción desconocida:', type);
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    run(b.dataset.action, b.dataset.value, b.dataset.service);
    closeMenu();
  });
  window.addEventListener('clinic:action', (e) => { const d = e.detail || {}; run(d.type, d.value); });

  /* ---------- Banner de cookies ---------- */
  const banner = $('#cookie-banner');
  function showCookieBanner() { banner.hidden = false; }
  function setConsent(value) {
    try { localStorage.setItem(CONSENT_KEY, value); } catch (e) { /* ignorar */ }
    if (value !== 'accepted') { try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignorar */ } }
    banner.hidden = true;
    toast(value === 'accepted' ? 'Cookies aceptadas. Guardaremos tus citas de demostración en este navegador.' : 'Solo usaremos lo necesario. No se guardarán tus citas al recargar.', 'success');
    if (value === 'accepted') persist();
  }
  $('#cookie-accept').addEventListener('click', () => setConsent('accepted'));
  $('#cookie-reject').addEventListener('click', () => setConsent('necessary'));
  if (!getConsent()) showCookieBanner();
  window.addEventListener('clinic:toast', (e) => { const d = e.detail || {}; toast(d.message || '', d.type); });

  /* ---------- Menú móvil ---------- */
  const nav = $('#site-nav');
  const toggle = $('#nav-toggle');
  function closeMenu() { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Abrir menú'); }
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  });
  $$('#site-nav > a').forEach((a) => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  /* ---------- Inicio ---------- */
  $('#year').textContent = new Date().getFullYear();
  renderCategories();
  window.addEventListener('error', (e) => console.error('Error controlado:', e.message));
})();

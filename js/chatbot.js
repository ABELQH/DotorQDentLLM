/* chatbot.js
 * Interfaz del chat e historial de conversación.
 * No contiene lógica de respuestas: la obtiene de AssistantService.getAssistantResponse().
 * Las acciones (abrir cita, ir a una sección…) se emiten como evento "clinic:action" para que main.js las atienda.
 */
(function () {
  'use strict';

  const service = window.AssistantService;
  const $ = (id) => document.getElementById(id);
  const el = {
    fab: $('giorgio-fab'), bubble: $('giorgio-bubble'), bubbleClose: $('giorgio-bubble-close'),
    chat: $('chat'), log: $('chat-log'), form: $('chat-form'), input: $('chat-input'),
    send: $('chat-send'), min: $('chat-min'), reset: $('chat-new'),
    consent: $('chat-consent'), yes: $('consent-yes'), no: $('consent-no')
  };
  if (!service || !el.fab || !el.chat) { console.error('Chat: faltan elementos o assistant-service.js'); return; }

  // Historial con formato compatible con APIs de LLM: [{ role: 'user' | 'assistant', content: '...' }]
  const CONSENT_KEY = 'si_chat_consent';
  let saved = false;
  try { saved = sessionStorage.getItem(CONSENT_KEY) === '1'; } catch (e) { /* sin almacenamiento */ }
  const state = { history: [], busy: false, started: false, consented: saved };
  const ASSISTANT_IMG = './assets/images/giorgio-static.svg'; // sin animación para no recargar los mensajes

  function scrollDown() { el.log.scrollTop = el.log.scrollHeight; }
  function clearChips() { el.log.querySelectorAll('.chat-chips').forEach((n) => n.remove()); }

  function renderMessage(role, content, extras) {
    const row = document.createElement('div');
    row.className = 'msg msg--' + role;
    if (role === 'assistant') {
      const img = document.createElement('img');
      img.src = ASSISTANT_IMG; img.alt = ''; img.width = 28; img.height = 28;
      row.appendChild(img);
    }
    const col = document.createElement('div');
    col.className = 'msg-col';
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.textContent = content; // textContent: nunca se interpreta como HTML
    col.appendChild(bubble);

    if (extras && extras.actions && extras.actions.length) {
      const box = document.createElement('div');
      box.className = 'chat-actions';
      extras.actions.forEach((a) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = a.label;
        b.addEventListener('click', () => {
          window.dispatchEvent(new CustomEvent('clinic:action', { detail: { type: a.type, value: a.value } }));
        });
        box.appendChild(b);
      });
      col.appendChild(box);
    }
    row.appendChild(col);
    el.log.appendChild(row);

    if (extras && extras.suggestions && extras.suggestions.length) renderChips(extras.suggestions);
    scrollDown();
  }

  function renderChips(list) {
    clearChips();
    const box = document.createElement('div');
    box.className = 'chat-chips';
    list.forEach((text) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.addEventListener('click', () => sendMessage(text));
      box.appendChild(b);
    });
    el.log.appendChild(box);
  }

  function showTyping() {
    const row = document.createElement('div');
    row.className = 'msg msg--assistant';
    row.id = 'typing-row';
    row.innerHTML = '<img src="' + ASSISTANT_IMG + '" alt="" width="28" height="28"><div class="typing" role="status" aria-label="Giorgio está escribiendo"><i></i><i></i><i></i></div>';
    el.log.appendChild(row);
    scrollDown();
  }
  function hideTyping() { const t = $('typing-row'); if (t) t.remove(); }

  function setBusy(flag) {
    state.busy = flag;
    el.send.disabled = flag;
    el.input.disabled = flag;
    el.log.querySelectorAll('.chat-chips button').forEach((b) => { b.disabled = flag; });
  }

  function welcome() {
    state.started = true;
    renderMessage('assistant', '¡Hola! Soy Giorgio, el asistente virtual de la Clínica Dental Santa Isabel. Te oriento sobre especialidades, horarios y cómo pedir una evaluación. Esta es una demostración: no se registran citas reales. ¿En qué te ayudo?',
      { suggestions: service.SUGGESTIONS });
  }

  async function sendMessage(raw) {
    const text = String(raw == null ? '' : raw).trim();
    if (!text || state.busy) return; // sin mensajes vacíos ni envíos duplicados
    clearChips();
    const prior = state.history.slice();
    state.history.push({ role: 'user', content: text });
    renderMessage('user', text);
    el.input.value = '';
    setBusy(true);
    showTyping();
    try {
      const res = await service.getAssistantResponse(text, prior);
      hideTyping();
      state.history.push({ role: 'assistant', content: res.content });
      renderMessage('assistant', res.content, res);
    } catch (err) {
      console.error('Chat error:', err);
      hideTyping();
      renderMessage('assistant', 'Tuve un problema para responder. Inténtalo de nuevo en unos segundos.', { suggestions: [text.slice(0, 60)] });
    } finally {
      setBusy(false);
      if (!el.chat.hidden) el.input.focus();
    }
  }

  function openChat() {
    el.chat.hidden = false;
    el.fab.setAttribute('aria-expanded', 'true');
    el.fab.setAttribute('aria-label', 'Cerrar chat con Giorgio');
    el.bubble.hidden = true;
    if (!state.consented) {
      el.chat.classList.add('needs-consent');
      el.yes.focus();
      return;
    }
    el.chat.classList.remove('needs-consent');
    if (!state.started) welcome();
    scrollDown();
    el.input.focus();
  }
  function closeChat() {
    el.chat.hidden = true; // el historial se conserva en memoria
    el.fab.setAttribute('aria-expanded', 'false');
    el.fab.setAttribute('aria-label', 'Abrir chat con Giorgio');
  }
  function resetChat() {
    if (state.busy) return;
    state.history = [];
    state.started = false;
    el.log.textContent = '';
    welcome();
    el.input.focus();
  }

  el.fab.addEventListener('click', () => (el.chat.hidden ? openChat() : closeChat()));
  el.min.addEventListener('click', () => { closeChat(); el.fab.focus(); });
  el.reset.addEventListener('click', resetChat);
  el.yes.addEventListener('click', () => {
    state.consented = true;
    try { sessionStorage.setItem(CONSENT_KEY, '1'); } catch (e) { /* ignorar */ }
    openChat();
  });
  el.no.addEventListener('click', () => {
    closeChat();
    el.fab.focus();
    window.dispatchEvent(new CustomEvent('clinic:toast', { detail: { message: 'Sin tu aceptación no podemos abrir el chat. Puedes llamarnos o agendar desde la web.', type: 'info' } }));
  });
  el.bubbleClose.addEventListener('click', () => { el.bubble.hidden = true; });
  el.form.addEventListener('submit', (e) => { e.preventDefault(); sendMessage(el.input.value); }); // Enter envía
  el.chat.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeChat(); el.fab.focus(); } });

  window.addEventListener('clinic:open-chat', openChat);
  setTimeout(() => { if (el.chat.hidden && el.fab.getAttribute('aria-expanded') === 'false') el.bubble.hidden = false; }, 2500);

  window.GiorgioChat = { open: openChat, close: closeChat, getHistory: () => state.history.slice() };
})();

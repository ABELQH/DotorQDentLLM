/* assistant-service.js
 * Datos de la clínica + motor de respuestas simuladas + punto único de integración con un LLM.
 * Todo es ficticio y de demostración. No contiene claves ni llamadas a proveedores de IA.
 */
(function (global) {
  'use strict';

  /* ---------- Configuración del asistente ---------- */
  const CONFIG = {
    name: 'Giorgio',
    mode: 'mock',          // 'mock' (demo) | 'api' (futuro backend)
    apiUrl: null,          // Futuro: 'https://tu-backend.example.com/api/chat' (el backend guarda las claves del LLM)
    minDelay: 800,
    maxDelay: 1500,
    maxMessageLength: 500
  };

  /* ---------- Datos ficticios de la clínica ---------- */
  const CLINIC = {
    name: 'Clínica Dental Santa Isabel',
    phone: '(01) 555-0123',
    whatsapp: '+51 999 000 111',
    email: 'contacto@santaisabel.example',
    address: 'Av. Ejemplo 123, Lima, Perú (dirección ficticia)',
    hours: 'Lunes a viernes de 8:00 a 20:00 h y sábados de 9:00 a 14:00 h',
    modality: 'Requiere evaluación odontológica previa; el plan y su costo se indican después del diagnóstico.'
  };

  const CATEGORIES = [
    { id: 'preventiva', name: 'Odontología preventiva', image: './assets/images/preventiva.svg',
      summary: 'Controles, limpieza y protección para evitar caries y problemas de encías antes de que duelan.',
      keywords: ['preventiv', 'limpieza', 'profilaxis', 'fluor', 'sellador', 'caries', 'chequeo', 'revision', 'sarro', 'encia'],
      services: [
        { name: 'Limpieza dental profesional', desc: 'Retiro de sarro y placa con ultrasonido y pulido de la superficie dental.', features: ['Ultrasonido sin dolor', 'Pulido final'], benefit: 'Encías más sanas y aliento fresco.' },
        { name: 'Aplicación de flúor', desc: 'Barniz de flúor que refuerza el esmalte y reduce la sensibilidad.', features: ['Rápida y sin molestias', 'Para niños y adultos'], benefit: 'Dientes más resistentes a las caries.' },
        { name: 'Control y diagnóstico periódico', desc: 'Revisión completa con radiografías cuando se necesiten y plan de cuidado personal.', features: ['Evaluación integral', 'Plan de cuidado'], benefit: 'Detectas problemas a tiempo y evitas tratamientos mayores.' }
      ] },
    { id: 'ortodoncia', name: 'Ortodoncia', image: './assets/images/ortodoncia.svg',
      summary: 'Alineación de dientes y mordida con brackets o alineadores, adaptada a tu edad y estilo de vida.',
      keywords: ['ortodon', 'bracket', 'alineador', 'invisalign', 'chueco', 'apin', 'frenillo', 'mordida', 'separados'],
      services: [
        { name: 'Brackets metálicos', desc: 'Tratamiento clásico y eficaz para corregir casos simples y complejos.', features: ['Controles periódicos', 'Ligas de colores opcionales'], benefit: 'Resultados predecibles en distintos tipos de casos.' },
        { name: 'Brackets estéticos', desc: 'Brackets del color del diente, más discretos durante el tratamiento.', features: ['Apariencia discreta', 'Mismo seguimiento clínico'], benefit: 'Alineas tu sonrisa sin llamar la atención.' },
        { name: 'Alineadores transparentes', desc: 'Férulas removibles y casi invisibles, planificadas con un estudio digital.', features: ['Removibles', 'Plan digital previo'], benefit: 'Comodidad para comer y cepillarte con normalidad.' }
      ] },
    { id: 'estetica', name: 'Estética dental', image: './assets/images/estetica.svg',
      summary: 'Tratamientos para mejorar el color, la forma y la armonía de tu sonrisa de manera natural.',
      keywords: ['estetic', 'blanque', 'carilla', 'sonrisa', 'mancha', 'amarill', 'resina', 'color'],
      services: [
        { name: 'Blanqueamiento dental', desc: 'Aclarado supervisado por el odontólogo, previa limpieza y evaluación.', features: ['En consultorio', 'Control de sensibilidad'], benefit: 'Un tono más claro con cuidado del esmalte.' },
        { name: 'Carillas de porcelana', desc: 'Láminas finas que corrigen forma, tamaño y color de los dientes visibles.', features: ['Diseño personalizado', 'Aspecto natural'], benefit: 'Una sonrisa armónica y duradera.' },
        { name: 'Resinas estéticas', desc: 'Restauraciones del color del diente para reparar fracturas o caries pequeñas.', features: ['Una sola visita en muchos casos', 'Mínimo desgaste'], benefit: 'Recuperas la forma del diente sin que se note.' }
      ] },
    { id: 'implantologia', name: 'Implantología', image: './assets/images/implantologia.svg',
      summary: 'Reemplazo de dientes perdidos con implantes que devuelven la función masticatoria y la confianza.',
      keywords: ['implant', 'faltante', 'perdi', 'protesis', 'sin diente', 'muela perdida', 'hueso'],
      services: [
        { name: 'Implante dental unitario', desc: 'Reposición de una pieza con implante de titanio y corona.', features: ['Planificación con estudio de imágenes', 'Corona a medida'], benefit: 'Reemplazas el diente sin limar los vecinos.' },
        { name: 'Rehabilitación sobre implantes', desc: 'Soluciones fijas para varias piezas o para toda la arcada.', features: ['Plan integral', 'Seguimiento posterior'], benefit: 'Masticas con firmeza y recuperas tu sonrisa.' },
        { name: 'Injerto óseo y elevación de seno', desc: 'Procedimientos para preparar el hueso cuando no hay volumen suficiente.', features: ['Evaluación del hueso', 'Cirugía programada'], benefit: 'Hace posible el implante en más casos.' }
      ] },
    { id: 'endodoncia', name: 'Endodoncia', image: './assets/images/endodoncia.svg',
      summary: 'Tratamiento de conductos para salvar dientes con dolor profundo o infección del nervio.',
      keywords: ['endodon', 'conducto', 'nervio', 'pulpa', 'absceso'],
      services: [
        { name: 'Tratamiento de conductos', desc: 'Limpieza del interior del diente con anestesia local para aliviar el dolor.', features: ['Con anestesia', 'Radiografía de control'], benefit: 'Conservas tu diente natural y eliminas el dolor.' },
        { name: 'Retratamiento endodóntico', desc: 'Nuevo tratamiento cuando un conducto previo vuelve a molestar o se infecta.', features: ['Evaluación detallada', 'Microscopía según el caso'], benefit: 'Una segunda oportunidad para salvar la pieza.' },
        { name: 'Atención de dolor dental agudo', desc: 'Evaluación prioritaria para aliviar dolor intenso o inflamación, según disponibilidad del día.', features: ['Cupo prioritario', 'Plan de alivio'], benefit: 'Atención orientada a calmar el dolor rápidamente.' }
      ] },
    { id: 'odontopediatria', name: 'Odontopediatría', image: './assets/images/odontopediatria.svg',
      summary: 'Cuidado dental para bebés, niños y adolescentes en un ambiente amable, paso a paso.',
      keywords: ['nino', 'nina', 'hijo', 'hija', 'pediatr', 'infantil', 'bebe', 'menor', 'chiquito'],
      services: [
        { name: 'Primera visita infantil', desc: 'Visita de reconocimiento para que el niño conozca el consultorio y se sienta seguro.', features: ['Explicaciones simples', 'Orientación a los padres'], benefit: 'Construye una buena relación con el dentista desde pequeño.' },
        { name: 'Flúor y selladores infantiles', desc: 'Protección preventiva para molares recién salidos.', features: ['Rápido e indoloro', 'Prevención de caries'], benefit: 'Menos caries y menos tratamientos futuros.' },
        { name: 'Atención sin miedo', desc: 'Manejo de conducta con técnicas de juego y comunicación para niños ansiosos.', features: ['Ritmo adaptado', 'Padres acompañan'], benefit: 'Consultas tranquilas para toda la familia.' }
      ] }
  ];

  /* ---------- Utilidades ---------- */
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ñ/g, 'n');
  const catById = (id) => CATEGORIES.find((c) => c.id === id);
  const DEMO_NOTE = 'Recuerda: es una demostración, no se registra ninguna cita real.';

  const SUGGESTIONS = [
    '¿Qué especialidades dentales ofrecen?',
    '¿Cómo puedo agendar una cita de evaluación?',
    '¿Atienden urgencias dentales el mismo día?',
    '¿Cuáles son sus horarios y ubicación?',
    'Tengo sensibilidad o dolor, ¿qué recomiendan?'
  ];

  /* ---------- Intenciones (palabras clave → respuesta) ---------- */
  const INTENTS = [
    { id: 'saludo', keywords: ['hola', 'buenas', 'buen dia', 'buenos dias', 'hey', 'saludos'],
      reply: () => ({ content: '¡Hola! Soy Giorgio, el asistente virtual de ' + CLINIC.name + '. Puedo orientarte sobre especialidades, horarios y cómo pedir una evaluación. ¿Por dónde empezamos?', suggestions: SUGGESTIONS.slice(0, 3) }) },
    { id: 'gracias', keywords: ['gracias', 'genial', 'perfecto', 'excelente'],
      reply: () => ({ content: '¡Con gusto! Si necesitas algo más, aquí estoy.' }) },
    { id: 'despedida', keywords: ['adios', 'chau', 'hasta luego', 'nos vemos'],
      reply: () => ({ content: 'Hasta pronto. Cuida tu sonrisa y recuerda que un control cada seis meses ayuda mucho.' }) },
    { id: 'quien', keywords: ['quien eres', 'que eres', 'eres un robot', 'eres ia', 'inteligencia artificial', 'giorgio', 'como te llamas'],
      reply: () => ({ content: 'Soy Giorgio, el diente asistente de la clínica. En esta versión de demostración respondo con mensajes predefinidos; todavía no soy un sistema de inteligencia artificial. Puedo orientarte, pero no reemplazo la evaluación de un odontólogo.' }) },
    { id: 'especialidades', keywords: ['especialidad', 'servicio', 'tratamiento', 'ofrecen', 'categoria', 'que hacen', 'que ofrecen'],
      reply: () => ({ content: 'Estas son nuestras especialidades:\n' + CATEGORIES.map((c) => '• ' + c.name + ': ' + c.summary.split('.')[0] + '.').join('\n') + '\n\nCuéntame qué necesitas y te oriento.',
        actions: [{ label: 'Ver especialidades', type: 'goto', value: 'especialidades' }] }) },
    { id: 'cita', keywords: ['cita', 'agendar', 'reservar', 'reserva', 'turno', 'evaluacion', 'programar', 'sacar cita'],
      reply: () => ({ content: 'Agendar es sencillo: elige la especialidad, un día y un horario, y déjanos tu nombre y teléfono. Primero hacemos una evaluación, porque cada tratamiento se define después del diagnóstico. ' + DEMO_NOTE,
        actions: [{ label: 'Agendar cita (demo)', type: 'book' }, { label: 'Consultar estado', type: 'status' }] }) },
    { id: 'estado', keywords: ['estado', 'seguimiento', 'mi cita', 'consultar cita', 'codigo', 'confirmada'],
      reply: () => ({ content: 'Para consultar una solicitud necesito su código (tiene el formato SI-12345). Puedes escribirlo aquí o abrir la consulta. Para probar la demo usa SI-10001.',
        actions: [{ label: 'Consultar estado', type: 'status' }] }) },
    { id: 'urgencia', keywords: ['urgencia', 'urgente', 'dolor', 'duele', 'sensibilidad', 'sensible', 'inflam', 'hinchad', 'sangr', 'fractur', 'golpe', 'se rompio', 'muela'],
      reply: () => ({ content: 'Lamento que estés molesto. Para orientarte: si hay dolor intenso, ofrecemos atención prioritaria el mismo día según disponibilidad. Mientras tanto, evita alimentos muy fríos o calientes y no apliques calor en la mejilla.\n\nSi tienes fiebre, inflamación en la cara o dificultad para tragar o respirar, acude a un servicio de emergencias de inmediato. Esta orientación no es un diagnóstico. ' + DEMO_NOTE,
        actions: [{ label: 'Pedir evaluación', type: 'book', value: 'endodoncia' }, { label: 'Orientación por síntomas', type: 'symptoms' }] }) },
    { id: 'horarios', keywords: ['horario', 'hora de atencion', 'abren', 'cierran', 'ubicacion', 'direccion', 'donde estan', 'como llegar', 'telefono', 'contacto', 'whatsapp', 'atienden', 'sabado', 'domingo'],
      reply: () => ({ content: 'Horarios: ' + CLINIC.hours + '.\nUbicación: ' + CLINIC.address + '.\nTeléfono: ' + CLINIC.phone + ' · WhatsApp: ' + CLINIC.whatsapp + '.\n(Datos ficticios de demostración.)',
        actions: [{ label: 'Ir a contacto', type: 'goto', value: 'contacto' }] }) },
    { id: 'precio', keywords: ['precio', 'costo', 'cuanto cuesta', 'cuanto sale', 'tarifa', 'cotiz', 'presupuesto', 'pago', 'seguro', 'financi'],
      reply: () => ({ content: 'No mostramos precios en el catálogo porque cada tratamiento depende de tu evaluación clínica. Después del diagnóstico recibes un plan con su costo y opciones. ' + DEMO_NOTE,
        actions: [{ label: 'Pedir evaluación', type: 'book' }] }) },
    { id: 'preparacion', keywords: ['preparar', 'antes de mi cita', 'primera cita', 'que llevo', 'que debo llevar', 'ayuno', 'comer antes', 'que necesito'],
      reply: () => ({ content: 'Para tu primera evaluación:\n• Llega 10 minutos antes.\n• Trae tu documento de identidad y, si tienes, radiografías o informes previos.\n• Cepíllate los dientes antes de venir.\n• Cuéntanos tus medicinas y alergias.\nNo necesitas ir en ayunas.' }) },
    { id: 'cookies', keywords: ['cookie', 'cookies'],
      reply: () => ({ content: 'Solo usamos almacenamiento local para recordar tu elección y, si aceptas, tus citas de demostración. No usamos cookies de publicidad ni de seguimiento.',
        actions: [{ label: 'Ver política de cookies', type: 'policy', value: 'cookies' }] }) },
    { id: 'privacidad', keywords: ['privacidad', 'confidencial', 'consentimiento', 'mis datos', 'proteccion de datos'],
      reply: () => ({ content: 'Esta demostración no guarda datos en ningún servidor: todo ocurre en tu navegador. Evita escribir información personal real. En la versión final se pedirá tu consentimiento antes de registrar tus datos.',
        actions: [{ label: 'Ver política de privacidad', type: 'policy', value: 'privacidad' }] }) }
  ];

  CATEGORIES.forEach((c) => {
    INTENTS.push({ id: 'cat-' + c.id, keywords: c.keywords, categoryId: c.id,
      reply: () => ({ content: c.name + ': ' + c.summary + '\n\nIncluye ' + c.services.map((s) => s.name.toLowerCase()).join(', ') + '. ' + CLINIC.modality,
        actions: [{ label: 'Ver servicios', type: 'category', value: c.id }, { label: 'Pedir evaluación', type: 'book', value: c.id }] }) });
  });

  /* ---------- Motor simulado ---------- */
  function mockEngine(text) {
    const codeMatch = text.match(/\bSI-?(\d{5})\b/i);
    if (codeMatch) {
      const code = 'SI-' + codeMatch[1];
      return { content: 'Encontré un código con formato válido (' + code + '). Ábrelo en la consulta para ver el estado de tu solicitud simulada.',
        actions: [{ label: 'Consultar ' + code, type: 'status', value: code }] };
    }
    const n = norm(text);
    let best = null; let bestScore = 0;
    INTENTS.forEach((intent) => {
      let score = 0;
      intent.keywords.forEach((kw) => {
        const re = new RegExp('(^|[^a-z0-9])' + norm(kw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        if (re.test(n)) score += kw.length > 6 ? 2 : 1;
      });
      if (score > bestScore) { best = intent; bestScore = score; }
    });
    if (best) return best.reply();
    return { content: 'No estoy seguro de haber entendido. Puedo ayudarte con especialidades, citas, horarios, urgencias o preparación para tu visita. ¿Cuál te interesa?', suggestions: SUGGESTIONS.slice(0, 4) };
  }

  /* ---------- Punto único de integración con un LLM ---------- */
  async function fetchFromBackend(userMessage, history) {
    // Futuro: Interfaz web → API Backend → LLM → API Backend → Interfaz web.
    // La clave del proveedor vive SOLO en el backend. Aquí no va ningún secreto.
    const res = await fetch(CONFIG.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: userMessage, history })
    });
    if (!res.ok) throw new Error('HTTP_' + res.status);
    const data = await res.json();
    return { content: String(data.reply || ''), actions: data.actions || [], suggestions: data.suggestions || [] };
  }

  /**
   * Obtiene la respuesta del asistente.
   * @param {string} userMessage Mensaje actual del usuario.
   * @param {{role:'user'|'assistant', content:string}[]} history Mensajes previos (sin el actual).
   * @returns {Promise<{content:string, actions?:object[], suggestions?:string[]}>}
   */
  async function getAssistantResponse(userMessage, history) {
    const text = String(userMessage == null ? '' : userMessage).trim();
    if (!text) throw new Error('EMPTY_MESSAGE');
    const past = Array.isArray(history) ? history : [];
    if (CONFIG.mode === 'api' && CONFIG.apiUrl) return fetchFromBackend(text, past);
    await sleep(rand(CONFIG.minDelay, CONFIG.maxDelay));
    return mockEngine(text);
  }

  global.SantaIsabelData = { CLINIC, CATEGORIES, catById, norm };
  global.AssistantService = { CONFIG, SUGGESTIONS, getAssistantResponse };
  global.getAssistantResponse = getAssistantResponse;
})(typeof window !== 'undefined' ? window : globalThis);

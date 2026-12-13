# Clínica Dental Santa Isabel — Prototipo web con asistente virtual

Prototipo **estático** (HTML5, CSS3 y JavaScript vanilla) de la web de una clínica odontológica, con un asistente virtual llamado **Giorgio** cuyas respuestas son **simuladas**. Todos los datos (teléfonos, direcciones, citas, campañas) son ficticios.

## Contexto, público y objetivo

- **Negocio:** clínica dental con atención preventiva, estética y especializada.
- **Público:** adultos, jóvenes y familias que buscan atención profesional y facilidad para consultar tratamientos y pedir citas en línea.
- **Objetivo:** transmitir confianza, permitir explorar especialidades y servicios (sin precios, porque cada tratamiento requiere evaluación previa), facilitar la solicitud de citas y resolver dudas con Giorgio.

## Funcionalidades

- Navegación por secciones con menú móvil, hero con llamadas a la acción.
- Seis especialidades (preventiva, ortodoncia, estética, implantología, endodoncia, odontopediatría) con ventana de servicios.
- Buscador de tratamientos con estado vacío.
- Cita **simulada**: formulario con validación, horarios por día, código de seguimiento y confirmación.
- Consulta de estado de solicitud (código de prueba: `SI-10001`).
- Orientación por síntomas, campañas preventivas, políticas (privacidad, cookies, términos) y preguntas frecuentes en acordeón.
- Notificaciones tipo *toast*, estados de carga y estados `hover`, `focus`, `active` y `disabled`.
- Banner de cookies (aceptar o «solo necesarias», reconfigurable desde el pie) y aviso de consentimiento con enlace a la política de privacidad al abrir el chat por primera vez en la sesión.
- Giorgio es un diente sonriente animado en SVG (respeta «reducir movimiento»).
- Chat flotante (abajo a la derecha) con historial, sugerencias rápidas, indicador de escritura, nueva conversación y minimizar.

## Tecnologías

HTML5, CSS3 (variables CSS), JavaScript vanilla y Google Fonts (Fraunces y Manrope). Los iconos son SVG en línea y las ilustraciones son SVG locales; no hay Node.js, npm ni compilación.

## Arquitectura

```
Hoy:     Usuario → Interfaz web → assistant-service.js (respuestas simuladas)
Después: Usuario → Interfaz web → API Backend → LLM / agente de IA → API Backend → Interfaz web
```

```
proyecto/
├── index.html
├── css/
│   ├── styles.css        # estilos generales, componentes y responsive
│   └── chatbot.css       # estilos del asistente
├── js/
│   ├── assistant-service.js  # datos, motor simulado, getAssistantResponse() y futura llamada al backend
│   ├── chatbot.js            # interfaz del chat e historial
│   └── main.js               # interacciones generales
├── assets/
│   ├── images/           # ilustraciones SVG locales
│   └── icons/            # favicon
└── README.md
```

Orden de carga: `assistant-service.js` → `chatbot.js` → `main.js`. Los datos de la clínica (`SantaIsabelData`) viven en `assistant-service.js` para que la interfaz y el asistente compartan una única fuente; en el backend real saldrán de la base de datos.

## Imagen de portada

La portada usa `assets/images/portada.jpg`. Para cambiarla, reemplaza ese archivo por otra foto horizontal (mismo nombre) o cambia el `src` en `index.html`, dentro de `.hero-arch`.

## Ejecutar en local

Abre `index.html` con doble clic, o sirve la carpeta con cualquier servidor estático, por ejemplo `python3 -m http.server 8000` y entra a `http://localhost:8000`.

## Publicar en GitHub y Vercel

1. Crea un repositorio vacío en GitHub (por ejemplo `clinica-santa-isabel`).
2. Descomprime el ZIP y sube **el contenido** de la carpeta (con `index.html` en la raíz del repositorio):
   ```bash
   git init
   git add .
   git commit -m "Prototipo inicial"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/clinica-santa-isabel.git
   git push -u origin main
   ```
3. En [vercel.com](https://vercel.com) elige **Add New → Project** e importa el repositorio.
4. Configura: **Framework Preset:** Other · **Root Directory:** `./` · **Build Command:** vacío · **Output Directory:** vacío o `.` (la raíz) · **Install Command:** vacío · **Environment Variables:** ninguna.
5. Pulsa **Deploy**. Cada `git push` a `main` publicará automáticamente una nueva versión.

**Actualizar después de publicar:** edita los archivos, haz `git add . && git commit -m "Cambios" && git push`.

> El plan gratuito **Vercel Hobby** está orientado a proyectos personales y no comerciales. Es adecuado para este prototipo educativo dentro de sus límites; un uso comercial real requiere un plan de pago.

## Cómo funciona el chatbot simulado

`getAssistantResponse(userMessage, history)` (en `assistant-service.js`) es la **única** función que obtiene respuestas. En modo `mock`:

1. Normaliza el texto (minúsculas, sin tildes).
2. Puntúa palabras clave por intención (especialidades, citas, horarios, urgencias, precios, preparación, privacidad…) y detecta códigos `SI-12345`.
3. Espera entre 800 y 1500 ms mientras la interfaz muestra el indicador de escritura.
4. Devuelve `{ content, actions?, suggestions? }`. Las acciones (por ejemplo «Agendar cita») se emiten como el evento `clinic:action` y las atiende `main.js`.

La interfaz impide mensajes vacíos y envíos duplicados mientras se procesa una respuesta, y muestra el texto con `textContent` (nunca como HTML). Las operaciones simuladas indican siempre que son una demostración.

El historial usa el formato habitual de las APIs de LLM:

```json
[
  { "role": "user", "content": "¿Qué servicios ofrecen?" },
  { "role": "assistant", "content": "Estas son nuestras especialidades…" }
]
```

## Cambiar las respuestas simuladas por un LLM

1. Crea un backend (por ejemplo Django) con un endpoint `POST /api/chat` que reciba `{ message, history }`, aplique el *prompt* del sistema de Giorgio, consulte tu base de datos (PostgreSQL) y llame al LLM.
2. Devuelve `{ "reply": "...", "actions": [], "suggestions": [] }`.
3. En `assistant-service.js` ajusta `CONFIG.mode = 'api'` y `CONFIG.apiUrl` con la URL **absoluta HTTPS** de tu backend. La función `fetchFromBackend` ya está escrita; no hay que tocar `chatbot.js` ni los estilos.
4. Habilita CORS en el backend solo para tu dominio de Vercel.

## Seguridad para la futura integración

- Las claves del proveedor de IA viven **solo en el backend** (variables de entorno del servidor), nunca en JavaScript del navegador.
- Valida y limita en el backend el tamaño del mensaje y del historial; aplica límites de uso por IP o sesión.
- Trata la salida del modelo como texto no confiable: la interfaz ya usa `textContent`.
- No envíes datos personales o de salud al LLM sin consentimiento y sin base legal; informa al usuario cuándo habla con una IA.
- Mantén el aviso de que Giorgio orienta pero no diagnostica.

## Pruebas realizadas

Revisión sintáctica de los scripts, verificación de que todas las rutas internas son relativas y existen, y una prueba automatizada en un DOM simulado (jsdom) de búsqueda, modales, validación y creación de citas, consulta de estado, acordeón, y del chat (abrir, minimizar con historial, indicador de escritura, mensajes vacíos y duplicados, nueva conversación y escape de HTML). **Pendiente de revisión manual en un navegador real:** aspecto visual en móvil y tablet, carga de Google Fonts y accesibilidad con lector de pantalla.

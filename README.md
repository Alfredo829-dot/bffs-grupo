# Grupo bffa🔥
Chat de grupo con **Nieve** (cabello blanco, tierna y mimosa, 26) y **Rosa** (lentes y cabello rosa, atrevida, coqueta y cariñosa, 29). Siempre adultas 25+.

- Cada una tiene su propio prompt, su propia memoria resumida (se actualiza cada 6 mensajes) y UNA llamada separada por mensaje.
- Modelos: Nieve → Gemini (flash-lite / 3.6 / 3.8) con respaldo Groq; Rosa → Groq (qwen3.8-27b / gpt-oss) con respaldo Gemini; último respaldo Pollinations sin llave.
- Quién contesta: si nombras a una, esa primero; si no, orden aleatorio. Pueden contestarse entre ellas (máx. 2 mensajes extra). Si no escribes, platican solas (2–4 mensajes, tope por sesión), configurable en `js/config.js`.
- Modo +18 (solo texto): mismo gate que Mi BFF AI (⚙, confirmación de mayoría de edad, apagado por defecto, se apaga solo con señal de menor, `guard()`).
- Llaves: nunca van en el repo. Se guardan solo en tu dispositivo (⚙ → APIs) o se reutilizan las de Mi BFF AI (mismo navegador y dominio).
- Nombres, edades, estilos y modelos: `js/config.js`.
- Teclado: personajes en capa de alto fijo, barra `position:fixed; bottom:0` + `visualViewport`, `interactive-widget=resizes-content`.
- Pruebas: `node tests/group.test.mjs` (lógica), `tests/chat.mjs` y `tests/ui.mjs` (Playwright, llaves por variables de entorno).

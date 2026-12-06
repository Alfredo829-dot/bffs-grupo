# Grupo bffa🔥
Chat de grupo con **Nieve** (cabello blanco, tierna y mimosa, 26) y **Rosa** (lentes y cabello rosa, atrevida, coqueta y cariñosa, 29). Siempre adultas 25+.

- Cada una tiene su propio prompt, su propia memoria resumida (se actualiza cada 6 mensajes) y UNA llamada separada por mensaje.
- Modelos: las dos usan Groq primero (Nieve: gpt-oss-120b; Rosa: qwen3.8-27b), Gemini de respaldo y Pollinations al final. Hasta 5 llaves de Groq (rotación y enfriamiento 60 s si 429/401) y 4 de Gemini. El grupo puede leer llaves de Mi BFF AI / Rosa (mismo dominio) sin pisarlas.
- Quién contesta: si nombras a una, esa primero; si no, orden aleatorio. Pueden contestarse entre ellas (máx. 2 mensajes extra). Si no escribes ~3 s, platican solas (mensajes cada ~3 s, ráfagas de 8–12, tope 200/sesión, pausa 20–60 s si hay límite), configurable en `js/config.js`.
- Modo +18 (solo texto): mismo gate que Mi BFF AI (⚙, confirmación de mayoría de edad, apagado por defecto, se apaga solo con señal de menor, `guard()`).
- Llaves: nunca van en el repo. Se guardan solo en tu dispositivo (⚙ → APIs) o se reutilizan las de Mi BFF AI (mismo navegador y dominio).
- Nombres, edades, estilos y modelos: `js/config.js`.
- Teclado: personajes en capa de alto fijo, barra `position:fixed; bottom:0` + `visualViewport`, `interactive-widget=resizes-content`.
- Pruebas: `node tests/group.test.mjs` (lógica), `tests/keys.mjs` (guardar llaves falsas, recargar, enmascaradas; no imprime valores), `tests/chat.mjs` y `tests/ui.mjs`.

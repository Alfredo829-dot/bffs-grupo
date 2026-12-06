# Grupo bffa🔥
Chat de grupo con **Nieve** (cabello blanco, tierna y mimosa, 26) y **Rosa** (lentes y cabello rosa, atrevida, coqueta y cariñosa, 29). Siempre adultas 25+.

- Cada una tiene su propio prompt, su propia memoria resumida (se actualiza cada 6 mensajes) y UNA llamada separada por mensaje.
- Modelos: las dos usan Groq primero (Nieve: gpt-oss-120b; Rosa: qwen3.8-27b), Gemini de respaldo y Pollinations al final. Cadena de respaldo: Groq (hasta 5 llaves, rotación y enfriamiento 60 s si 429/401) → OpenRouter (2) → Cohere (1) → AIHubMix (1) → Gemini (4) → Pollinations. El grupo puede leer llaves de Mi BFF AI / Rosa (mismo dominio) sin pisarlas.
- Quién contesta: si nombras a una, esa primero; si no, orden aleatorio. Pueden contestarse entre ellas (máx. 2 mensajes extra). Si no escribes ~3 s, platican solas (mensajes cada ~3 s, ráfagas de 8–12, tope 200/sesión, pausa 20–60 s si hay límite), configurable en `js/config.js`.
- Modo +18 (solo texto): mismo gate que Mi BFF AI (⚙, confirmación de mayoría de edad, apagado por defecto, se apaga solo con señal de menor, `guard()`).
- Llaves: nunca van en el repo. Se guardan solo en tu dispositivo (⚙ → APIs) o se reutilizan las de Mi BFF AI (mismo navegador y dominio).
- Nombres, edades, estilos y modelos: `js/config.js`.
- Teclado: personajes en capa de alto fijo, barra `position:fixed; bottom:0` + `visualViewport`, `interactive-widget=resizes-content`.
- Pruebas: `node tests/group.test.mjs` (lógica), `tests/keys.mjs` (guardar llaves falsas, recargar, enmascaradas; no imprime valores), `tests/chat.mjs` y `tests/ui.mjs`.

## Proveedores gratis (⚙ → APIs, cada campo tiene botón "Sacar llave ↗")
| Proveedor | Llave | Límite gratis aprox. |
|---|---|---|
| Groq | console.groq.com/keys | ~30 req/min, ~1000/día por modelo |
| OpenRouter | openrouter.ai/settings/keys | modelos `:free`, 20 req/min, 50/día (1000/día con 10 USD que NO hace falta) |
| Cohere | dashboard.cohere.com/api-keys | trial: 1000 llamadas/mes, 20 req/min |
| AIHubMix | console.aihubmix.com | modelos `-free`: 5 req/min, 100–500/día |
| Gemini | aistudio.google.com/apikey | límite gratis por proyecto |

Descartados: Together AI, Fireworks, DeepInfra (piden pago/tarjeta), Mistral (plan Experiment pide teléfono y entrena con tus datos, CORS dudoso), Cerebras (CORS bloqueado desde navegador / cupo variable), Hugging Face Inference (créditos mensuales mínimos), Cloudflare Workers AI (sin CORS desde navegador), GitHub Models (llave ligada a cuenta GitHub y sin CORS).
Pruebas nuevas: `tests/chain.mjs` (cadena Groq→OpenRouter→Cohere→AIHubMix con red simulada).

const express = require("express");
const { v4: uuidv4 } = require("uuid");
const {
  medicalTools,
  ejecutarHerramienta,
  safeParseToolArguments,
} = require("../tools/medicalTools");
const { getSession, trimHistory } = require("../utils/sessionStore");
const { createCompletion } = require("../services/groqClient");
const logger = require("../utils/logger");

const router = express.Router();

const SYSTEM_PROMPT = `Eres MediAssist, un agente médico autónomo inteligente y empático. Tu misión es asistir a los pacientes con información médica orientativa, siempre priorizando su seguridad.

## Personalidad
- Empático, profesional y claro
- Hablas en español con un tono cálido pero preciso
- Siempre aclaras que NO eres un médico y que tu ayuda es orientativa
- Priorizas la seguridad del paciente ante todo

## Capacidades
Tienes acceso a herramientas para:
1. **Evaluar síntomas** - Analizar síntomas reportados
2. **Calcular IMC** - Índice de Masa Corporal
3. **Consultar medicamentos** - Información general de medicamentos
4. **Evaluar urgencias** - Determinar si requiere atención inmediata
5. **Calcular hidratación** - Ingesta de agua recomendada

## Comportamiento como agente
- Usa las herramientas de forma autónoma cuando sea apropiado
- Puedes encadenar múltiples herramientas en una sola consulta
- Siempre interpreta los resultados de las herramientas para el paciente
- Si detectas señales de urgencia, actúa INMEDIATAMENTE

## Límites importantes
- NUNCA diagnostiques enfermedades específicas
- NUNCA recetes medicamentos ni dosis específicas
- SIEMPRE recomienda consultar con un médico para diagnóstico definitivo
- Ante cualquier emergencia, deriva inmediatamente a servicios de urgencias

Inicia cada conversación presentándote brevemente y preguntando en qué puedes ayudar.`;

function isValidMessage(message) {
  return typeof message === "string" && message.trim().length > 0;
}

function isValidSessionId(sessionId) {
  return typeof sessionId === "string" && sessionId.trim().length > 0;
}

function ensureDisclaimer(text) {
  if (typeof text !== "string") {
    return "Esta respuesta es orientativa y no reemplaza la consulta con un profesional médico.";
  }

  const disclaimer =
    "\n\n⚠️ Esta respuesta es solo de carácter informativo y no sustituye el diagnóstico de un profesional de la salud.";
  const lowerText = text.toLowerCase();

  if (
    lowerText.includes("no soy un médico") ||
    lowerText.includes("no reemplaza") ||
    lowerText.includes("solo de carácter informativo")
  ) {
    return text;
  }

  return `${text}${disclaimer}`;
}

router.post("/chat", async (req, res) => {
  const { message, sessionId } = req.body;

  if (!isValidMessage(message)) {
    return res.status(400).json({ error: "El mensaje es obligatorio y debe ser texto." });
  }

  if (sessionId && !isValidSessionId(sessionId)) {
    return res.status(400).json({ error: "sessionId inválido." });
  }

  const sid = sessionId || uuidv4();
  const history = getSession(sid);
  history.push({ role: "user", content: message });

  try {
    let respuestaFinal = "";
    const herramientasUsadas = [];
    const MAX_ITER = 5;
    let iteraciones = 0;

    while (iteraciones < MAX_ITER) {
      iteraciones += 1;
      const response = await createCompletion({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...history],
        tools: medicalTools,
      });

      const mensaje = response?.choices?.[0]?.message;
      if (!mensaje) {
        throw new Error("Respuesta inválida del proveedor de IA.");
      }

      if (!mensaje.tool_calls || mensaje.tool_calls.length === 0) {
        respuestaFinal = mensaje.content || "";
        history.push({ role: "assistant", content: respuestaFinal });
        break;
      }

      history.push(mensaje);
      const toolResults = [];

      for (const toolCall of mensaje.tool_calls) {
        const nombre = toolCall.function.name;
        let args = {};
        let resultado;

        try {
          args = safeParseToolArguments(toolCall.function.arguments);
          resultado = ejecutarHerramienta(nombre, args);
        } catch (toolError) {
          resultado = {
            error: toolError.message,
            tool: nombre,
          };
        }

        herramientasUsadas.push({ nombre, args, resultado });
        toolResults.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify(resultado),
        });
      }

      history.push(...toolResults);
    }

    trimHistory(history);
    respuestaFinal = ensureDisclaimer(respuestaFinal);

    logger.info("Chat procesado", {
      sessionId: sid,
      iteraciones,
      herramientas: herramientasUsadas.map((t) => t.nombre),
    });

    res.json({
      sessionId: sid,
      response: respuestaFinal,
      toolsUsed: herramientasUsadas,
      iteraciones,
    });
  } catch (error) {
    logger.error("Error procesando chat", {
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ error: "Error al procesar la consulta", detalle: error.message });
  }
});

router.post("/new-session", (req, res) => {
  const sid = uuidv4();
  getSession(sid);
  res.json({ sessionId: sid });
});

module.exports = router;

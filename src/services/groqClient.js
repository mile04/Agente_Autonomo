const Groq = require("groq-sdk");
const logger = require("../utils/logger");

const apiKey = process.env.GROQ_API_KEY;
if (!apiKey) {
  throw new Error("GROQ_API_KEY debe estar definido en el archivo .env o en las variables de entorno.");
}

const groq = new Groq({ apiKey });

async function createCompletion({ model, messages, tools, max_tokens = 1024, temperature = 0.7 }) {
  try {
    return await groq.chat.completions.create({
      model,
      messages,
      tools,
      tool_choice: "auto",
      max_tokens,
      temperature,
    });
  } catch (error) {
    logger.error("Error creando completion en Groq", { message: error.message });
    throw error;
  }
}

module.exports = {
  createCompletion,
};

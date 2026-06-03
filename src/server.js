require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const path = require("path");
const chatRoutes = require("./routes/chat");
const logger = require("./utils/logger");

const app = express();
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",").map((origin) => origin.trim())
  : [];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("CORS no permitido"));
    }
  },
  optionsSuccessStatus: 200,
};

app.use(helmet());
app.use(express.json({ limit: "12kb" }));
app.use(cors(corsOptions));
app.use((req, res, next) => {
  logger.info("Solicitud entrante", { method: req.method, url: req.originalUrl });
  next();
});
app.use(express.static(path.join(__dirname, "../public")));
app.use("/api", chatRoutes);

app.use((err, req, res, next) => {
  if (err?.message?.includes("CORS")) {
    logger.warn("Solicitud bloqueada por CORS", { origin: req.headers.origin });
    return res.status(403).json({ error: "Origen no permitido" });
  }

  logger.error("Error de middleware", { message: err.message, stack: err.stack });
  res.status(500).json({ error: "Error interno del servidor" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.info(`🏥 MediAssist Agent corriendo en http://localhost:${PORT}`);
  logger.info(`📋 Modelo: llama-3.3-70b-versatile (Groq)`);
  logger.info("🔧 Herramientas disponibles: 5");
});

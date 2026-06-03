const medicalTools = [
  {
    type: "function",
    function: {
      name: "evaluar_sintomas",
      description:
        "Evalúa una lista de síntomas del paciente y sugiere posibles condiciones médicas. NO reemplaza diagnóstico médico profesional.",
      parameters: {
        type: "object",
        properties: {
          sintomas: {
            type: "array",
            items: { type: "string" },
            description: "Lista de síntomas que reporta el paciente",
          },
          duracion: {
            type: "string",
            description: "Duración de los síntomas (ej: '2 días', '1 semana')",
          },
          intensidad: {
            type: "string",
            enum: ["leve", "moderada", "severa"],
            description: "Intensidad general de los síntomas",
          },
        },
        required: ["sintomas"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calcular_imc",
      description: "Calcula el Índice de Masa Corporal (IMC) del paciente",
      parameters: {
        type: "object",
        properties: {
          peso_kg: {
            type: "number",
            description: "Peso del paciente en kilogramos",
          },
          altura_cm: {
            type: "number",
            description: "Altura del paciente en centímetros",
          },
        },
        required: ["peso_kg", "altura_cm"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "consultar_medicamento",
      description:
        "Proporciona información general sobre un medicamento (usos, precauciones). No sustituye consejo médico.",
      parameters: {
        type: "object",
        properties: {
          nombre_medicamento: {
            type: "string",
            description: "Nombre del medicamento a consultar",
          },
        },
        required: ["nombre_medicamento"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "urgencia_medica",
      description:
        "Determina si los síntomas descritos requieren atención médica de urgencia inmediata",
      parameters: {
        type: "object",
        properties: {
          descripcion: {
            type: "string",
            description: "Descripción de los síntomas o situación actual",
          },
        },
        required: ["descripcion"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calcular_dosis_agua",
      description:
        "Calcula la ingesta diaria de agua recomendada según peso y actividad física",
      parameters: {
        type: "object",
        properties: {
          peso_kg: {
            type: "number",
            description: "Peso en kilogramos",
          },
          nivel_actividad: {
            type: "string",
            enum: ["sedentario", "moderado", "activo", "muy_activo"],
            description: "Nivel de actividad física diaria",
          },
        },
        required: ["peso_kg", "nivel_actividad"],
      },
    },
  },
];

function safeParseToolArguments(argumentsString) {
  if (typeof argumentsString !== "string") {
    return {};
  }

  try {
    return JSON.parse(argumentsString);
  } catch (error) {
    throw new Error(`Argumentos inválidos para la herramienta: ${error.message}`);
  }
}

function ejecutarHerramienta(nombre, args = {}) {
  switch (nombre) {
    case "evaluar_sintomas": {
      const { sintomas, duracion, intensidad } = args;
      const sintomasStr = Array.isArray(sintomas) ? sintomas.join(", ") : "";

      return {
        sintomas_evaluados: Array.isArray(sintomas) ? sintomas : [],
        duracion: duracion || "No especificada",
        intensidad: intensidad || "No especificada",
        nota:
          "Evaluación preliminar basada en síntomas reportados. Esta información es orientativa.",
        recomendacion:
          Array.isArray(sintomas) && sintomas.length >= 3
            ? "Se recomienda consultar con un médico dado el número de síntomas"
            : "Monitorear evolución de síntomas",
        recordatorio:
          "⚠️ Esta evaluación NO reemplaza el diagnóstico de un profesional médico.",
        resumen: `Síntomas: ${sintomasStr}`,
      };
    }

    case "calcular_imc": {
      const { peso_kg, altura_cm } = args;
      const altura_m = altura_cm / 100;
      const imc = peso_kg / (altura_m * altura_m);
      const imcRedondeado = Math.round(imc * 10) / 10;
      let categoria = "";
      let color = "";
      if (imc < 18.5) {
        categoria = "Bajo peso";
        color = "🔵";
      } else if (imc < 25) {
        categoria = "Peso normal";
        color = "🟢";
      } else if (imc < 30) {
        categoria = "Sobrepeso";
        color = "🟡";
      } else if (imc < 35) {
        categoria = "Obesidad grado I";
        color = "🟠";
      } else if (imc < 40) {
        categoria = "Obesidad grado II";
        color = "🔴";
      } else {
        categoria = "Obesidad grado III";
        color = "🔴";
      }

      return {
        imc: imcRedondeado,
        categoria: `${color} ${categoria}`,
        peso_kg,
        altura_cm,
        interpretacion: `Tu IMC es ${imcRedondeado}, lo que corresponde a: ${categoria}`,
      };
    }

    case "consultar_medicamento": {
      const { nombre_medicamento } = args;
      return {
        medicamento: nombre_medicamento,
        nota: `Información consultada para: ${nombre_medicamento}`,
        advertencia:
          "⚠️ Siempre consulta con tu médico o farmacéutico antes de tomar cualquier medicamento. La automedicación puede ser peligrosa.",
        recomendacion:
          "Para información precisa sobre dosis, interacciones y contraindicaciones, consulta a un profesional de salud.",
      };
    }

    case "urgencia_medica": {
      const { descripcion } = args;
      const keywords_urgencia = [
        "dolor pecho",
        "falta de aire",
        "dificultad respirar",
        "desmayo",
        "pérdida conciencia",
        "sangrado",
        "convulsión",
        "parálisis",
        "confusión severa",
        "fiebre alta",
        "dolor abdominal intenso",
      ];
      const desc_lower = String(descripcion || "").toLowerCase();
      const esUrgencia = keywords_urgencia.some((kw) => desc_lower.includes(kw));

      return {
        nivel_urgencia: esUrgencia ? "🚨 URGENTE" : "⚠️ CONSULTA PRONTO",
        descripcion_analizada: descripcion,
        accion_recomendada: esUrgencia
          ? "Busca atención médica de emergencia INMEDIATAMENTE. Llama al 117 (SAMU) o ve a urgencias."
          : "Agenda una cita médica lo antes posible. Si los síntomas empeoran, busca atención urgente.",
        numeros_emergencia: {
          peru_emergencias: "105",
          samu_peru: "117",
          bomberos: "116",
        },
      };
    }

    case "calcular_dosis_agua": {
      const { peso_kg, nivel_actividad } = args;
      const base = peso_kg * 35; // ml base
      const extras = {
        sedentario: 0,
        moderado: 300,
        activo: 600,
        muy_activo: 1000,
      };
      const totalMl = base + (extras[nivel_actividad] || 0);
      const totalLitros = (totalMl / 1000).toFixed(1);
      const vasos = Math.round(totalMl / 250);

      return {
        ingesta_diaria_ml: totalMl,
        ingesta_diaria_litros: `${totalLitros} litros`,
        equivalente_vasos: `${vasos} vasos de 250ml`,
        nivel_actividad,
        consejo:
          "Aumenta la ingesta en días calurosos, durante ejercicio o si tienes fiebre.",
      };
    }

    default:
      return { error: "Herramienta no reconocida" };
  }
}

module.exports = {
  medicalTools,
  ejecutarHerramienta,
  safeParseToolArguments,
};

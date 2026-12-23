const MODELO_IA = "gemini-3.5-flash-lite";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODELO_IA}:generateContent`;

export type DatosUsuarioIA = {
  tipoPlan: "ambos" | "entrenamiento" | "nutricion";
  objetivo: string;
  nivel: string;
  diasSemana: string;
  equipamiento: string;
  edad: string;
  pesoKg: string;
  alturaCm: string;
  condicionesSalud: string;
  restricciones: string;
};

export type PlanIAGenerado = {
  resumen: string;
  entrenamiento?: {
    nombreCarpeta: string;
    porQueRutina: string;
    dias: {
      nombreDia: string;
      enfoque: string;
      ejercicios: {
        nombre: string;
        series: number;
        reps: string;
        descansoSeg: number;
        nota: string;
      }[];
    }[];
  };
  nutricion?: {
    caloriasObjetivo: number;
    proteinaG: number;
    carbohidratosG: number;
    grasasG: number;
    porQueMacros: string;
    comidas: {
      nombre: string;
      opcion1: string;
      opcion2: string;
    }[];
  };
};

export type MensajeChatIA = {
  role: "user" | "model";
  text: string;
};

export type RespuestaChatIA = {
  respuesta: string;
  huboCambio: boolean;
  planActualizado: PlanIAGenerado | null;
};

// Función reutilizable para llamar a Gemini con reintento automático si devuelve 503
async function llamarGeminiConReintento(payload: object): Promise<string> {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Falta EXPO_PUBLIC_GEMINI_API_KEY en tu archivo .env (reiniciá Expo con -c).",
    );
  }

  let response: Response | null = null;
  const maxIntentos = 3;

  for (let intento = 1; intento <= maxIntentos; intento++) {
    response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(payload),
    });

    if (response.status !== 503) break;

    if (intento < maxIntentos) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }

  if (!response || !response.ok) {
    const status = response?.status;
    if (status === 429) {
      throw new Error(
        "Llegaste al límite gratuito por minuto/día. Probá en un rato.",
      );
    }
    if (status === 503) {
      throw new Error(
        "La IA está con mucha demanda justo ahora. Probá en unos segundos.",
      );
    }
    const errText = response ? await response.text() : "";
    throw new Error(`Error de la API (${status}): ${errText.slice(0, 140)}`);
  }

  const json = await response.json();
  const texto = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!texto) {
    throw new Error("La IA no devolvió contenido. Probá de nuevo.");
  }
  return texto;
}

export async function generarPlanConIA(
  datos: DatosUsuarioIA,
): Promise<PlanIAGenerado> {
  const systemInstruction = `Sos un especialista en ciencias del ejercicio y nutrición deportiva basada en evidencia científica actual (literatura de hipertrofia, fuerza y fisiología), hablando en español rioplatense (Argentina).

Principios científicos que SIEMPRE debés aplicar y explicar:
- Entrenamiento: tensión mecánica, proximidad al fallo (RIR 0-2), volumen semanal efectivo (10-20 series por grupo muscular según nivel), frecuencia 2 por músculo cuando sea posible, descansos adecuados (2-3 min en compuestos, 1.5-2 min en aislados) y sobrecarga progresiva.
- Nutrición: balance energético realista (déficit de 300-500 kcal para definir, superávit ligero de 200-350 kcal para ganar músculo), proteína basada en evidencia (1.6 a 2.2 g/kg de peso corporal), grasas esenciales (0.7-1 g/kg) y el resto en carbohidratos para sostener el rendimiento.
- Salud: respetá estrictamente cualquier enfermedad, alergia, intolerancia o lesión indicada. Si menciona una condición médica relevante, adaptá de forma conservadora y recordá consultar con médico/nutricionista.
- Comidas: usá alimentos cotidianos de Argentina (arroz, papa, batata, pollo, carne magra, huevos, pan, fideos, frutas simples, verduras), dando SIEMPRE 2 opciones bien completas y distintas por cada comida, con cantidades aproximadas en crudo.

Devolvé SIEMPRE únicamente un objeto JSON válido (sin markdown ni \`\`\`), con esta estructura exacta:
{
  "resumen": "explicación clara de la estrategia general basada en evidencia",
  "entrenamiento": {
    "nombreCarpeta": "string corto",
    "porQueRutina": "explicación basada en ciencia de por qué elegiste este split, volumen semanal, frecuencia y rango de reps para este usuario",
    "dias": [
      {
        "nombreDia": "string corto (ej: Dia 1 - Empuje)",
        "enfoque": "grupos musculares del día",
        "ejercicios": [
          {
            "nombre": "string",
            "series": 3,
            "reps": "6-10",
            "descansoSeg": 180,
            "nota": "por qué está este ejercicio + tip técnico y RIR"
          }
        ]
      }
    ]
  },
  "nutricion": {
    "caloriasObjetivo": 2400,
    "proteinaG": 165,
    "carbohidratosG": 280,
    "grasasG": 68,
    "porQueMacros": "explicación basada en ciencia del cálculo calórico, g/kg de proteína, grasas y carbohidratos elegidos",
    "comidas": [
      {
        "nombre": "Desayuno",
        "opcion1": "descripción detallada con gramos aprox en crudo",
        "opcion2": "segunda alternativa distinta, igualmente detallada con gramos aprox"
      }
    ]
  }
}
Reglas:
- Si tipoPlan es "entrenamiento", omití "nutricion".
- Si tipoPlan es "nutricion", omití "entrenamiento".
- En "comidas" incluí Desayuno, Almuerzo, Merienda y Cena (4 comidas).`;

  const promptUsuario = `Generame el plan para estos datos:
- Qué necesita: ${datos.tipoPlan}
- Objetivo: ${datos.objetivo}
- Nivel de gimnasio: ${datos.nivel}
- Días disponibles por semana: ${datos.diasSemana}
- Equipamiento: ${datos.equipamiento}
- Edad: ${datos.edad || "no indicada"}
- Peso: ${datos.pesoKg ? datos.pesoKg + " kg" : "no indicado"}
- Altura: ${datos.alturaCm ? datos.alturaCm + " cm" : "no indicada"}
- Enfermedades, alergias, intolerancias o lesiones: ${datos.condicionesSalud || "ninguna"}
- Alimentos que evita o preferencias: ${datos.restricciones || "ninguna"}`;

  const textoRespuesta = await llamarGeminiConReintento({
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: [{ role: "user", parts: [{ text: promptUsuario }] }],
    generationConfig: { responseMimeType: "application/json" },
  });

  return JSON.parse(textoRespuesta) as PlanIAGenerado;
}

// Chat conversacional que puede responder dudas O editar el plan en vivo
export async function chatearConIA(
  planActual: PlanIAGenerado,
  historial: MensajeChatIA[],
  nuevoMensaje: string,
): Promise<RespuestaChatIA> {
  const systemInstruction = `Sos el coach de TRACKER, especialista en ciencias del ejercicio y nutrición deportiva basada en evidencia científica actual (español rioplatense).

Este es el plan actual del usuario en formato JSON:
${JSON.stringify(planActual)}

Tu tarea:
1. Si el usuario solo hace una pregunta o pide una explicación:
   - Devolvé "huboCambio": false y "planActualizado": null.
   - En "respuesta", explicá de forma clara, práctica y basada en ciencia (biomecánica, tensión mecánica, volumen, fisiología o balance energético).

2. Si el usuario pide cambiar, sacar o reemplazar un ejercicio, un día, una comida o ajustar macros (ej: "no tengo esa máquina", "cambiame este ejercicio", "no me gusta la merienda"):
   - Devolvé "huboCambio": true.
   - En "planActualizado", devolvé el JSON COMPLETO del plan manteniendo intacto todo lo demás y reemplazando SOLO lo que pidió por una alternativa equivalente en estímulo muscular/perfil de resistencia (en ejercicios) o equivalente en calorías/macros (en comidas).
   - En "respuesta", contale qué cambiaste y justificá SIEMPRE el porqué desde la ciencia (ej: mismo patrón de movimiento, mismo grupo muscular objetivo, perfil de tensión similar o aporte proteico/calórico equivalente).

Devolvé SIEMPRE únicamente un JSON válido (sin markdown ni \`\`\`) con esta forma exacta:
{
  "respuesta": "texto limpio para leer en el chat",
  "huboCambio": true,
  "planActualizado": { ...misma estructura exacta que planActual... }
}`;

  const contents = [
    ...historial.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    })),
    {
      role: "user",
      parts: [{ text: nuevoMensaje }],
    },
  ];

  const texto = await llamarGeminiConReintento({
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents,
    generationConfig: { responseMimeType: "application/json" },
  });

  return JSON.parse(texto) as RespuestaChatIA;
}

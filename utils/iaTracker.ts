const MODELO_IA = "gemini-3.5-flash-lite";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODELO_IA}:generateContent`;

export type DatosCoachIA = {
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

export type DatosUsuarioIA = DatosCoachIA & {
  tipoPlan: "ambos" | "entrenamiento" | "nutricion";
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
  planActualizado?: boolean;
};

export type RespuestaChatIA = {
  respuesta: string;
  huboCambio: boolean;
  planActualizado: PlanIAGenerado | null;
};

function parsearJsonIA<T>(textoCrudo: string): T {
  const limpio = textoCrudo
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(limpio) as T;
  } catch {
    const inicio = limpio.indexOf("{");
    const fin = limpio.lastIndexOf("}");
    if (inicio !== -1 && fin > inicio) {
      try {
        return JSON.parse(limpio.slice(inicio, fin + 1)) as T;
      } catch {
        // continúa al error amigable
      }
    }
    throw new Error(
      "La IA devolvió una respuesta con formato inesperado. Probá de nuevo.",
    );
  }
}

function normalizarPlanIA(
  planCrudo: any,
  planAnterior: PlanIAGenerado | null,
): PlanIAGenerado {
  const resumen =
    typeof planCrudo?.resumen === "string" && planCrudo.resumen.trim() !== ""
      ? planCrudo.resumen.trim()
      : planAnterior?.resumen || "";

  let entrenamiento = planAnterior?.entrenamiento;
  if (
    planCrudo?.entrenamiento &&
    Array.isArray(planCrudo.entrenamiento.dias) &&
    planCrudo.entrenamiento.dias.length > 0
  ) {
    entrenamiento = {
      nombreCarpeta:
        String(planCrudo.entrenamiento.nombreCarpeta || "Plan IA").trim() ||
        "Plan IA",
      porQueRutina: String(planCrudo.entrenamiento.porQueRutina || "").trim(),
      dias: planCrudo.entrenamiento.dias.map((dia: any, idx: number) => ({
        nombreDia: String(dia?.nombreDia || `Día ${idx + 1}`).trim(),
        enfoque: String(dia?.enfoque || "").trim(),
        ejercicios: Array.isArray(dia?.ejercicios)
          ? dia.ejercicios.map((ej: any) => ({
              nombre: String(ej?.nombre || "Ejercicio").trim(),
              series: Number(ej?.series) > 0 ? Number(ej.series) : 3,
              reps: String(ej?.reps || "8-12").trim(),
              descansoSeg:
                Number(ej?.descansoSeg) > 0 ? Number(ej.descansoSeg) : 120,
              nota: String(ej?.nota || "").trim(),
            }))
          : [],
      })),
    };
  }

  let nutricion = planAnterior?.nutricion;
  if (
    planCrudo?.nutricion &&
    Array.isArray(planCrudo.nutricion.comidas) &&
    planCrudo.nutricion.comidas.length > 0
  ) {
    nutricion = {
      caloriasObjetivo: Number(planCrudo.nutricion.caloriasObjetivo) || 0,
      proteinaG: Number(planCrudo.nutricion.proteinaG) || 0,
      carbohidratosG: Number(planCrudo.nutricion.carbohidratosG) || 0,
      grasasG: Number(planCrudo.nutricion.grasasG) || 0,
      porQueMacros: String(planCrudo.nutricion.porQueMacros || "").trim(),
      comidas: planCrudo.nutricion.comidas.map((c: any, idx: number) => ({
        nombre: String(c?.nombre || `Comida ${idx + 1}`).trim(),
        opcion1: String(c?.opcion1 || "").trim(),
        opcion2: String(c?.opcion2 || "").trim(),
      })),
    };
  }

  const resultado: PlanIAGenerado = { resumen };
  if (entrenamiento) resultado.entrenamiento = entrenamiento;
  if (nutricion) resultado.nutricion = nutricion;
  return resultado;
}

function resumirDatosUsuario(datos: DatosCoachIA | null): string {
  if (!datos) {
    return "El usuario aún no cargó datos físicos en 'Mis datos'. Si necesitás algún dato clave para personalizar mejor, podés estimar de forma razonable o preguntarle brevemente.";
  }

  const lineas: string[] = [];
  if (datos.objetivo?.trim()) lineas.push(`- Objetivo: ${datos.objetivo}`);
  if (datos.nivel?.trim()) lineas.push(`- Nivel: ${datos.nivel}`);
  if (datos.diasSemana?.trim())
    lineas.push(`- Días disponibles por semana: ${datos.diasSemana}`);
  if (datos.equipamiento?.trim())
    lineas.push(`- Equipamiento: ${datos.equipamiento}`);
  if (datos.edad?.trim()) lineas.push(`- Edad: ${datos.edad} años`);
  if (datos.pesoKg?.trim()) lineas.push(`- Peso: ${datos.pesoKg} kg`);
  if (datos.alturaCm?.trim()) lineas.push(`- Altura: ${datos.alturaCm} cm`);
  if (datos.condicionesSalud?.trim())
    lineas.push(
      `- Enfermedades, alergias, intolerancias o lesiones: ${datos.condicionesSalud}`,
    );
  if (datos.restricciones?.trim())
    lineas.push(
      `- Alimentos que evita o preferencias: ${datos.restricciones}`,
    );

  if (lineas.length === 0) {
    return "El usuario aún no completó sus datos físicos en 'Mis datos'.";
  }

  return lineas.join("\n");
}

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
    try {
      response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify(payload),
      });
    } catch {
      if (intento === maxIntentos) {
        throw new Error(
          "No se pudo conectar con la IA. Revisá tu conexión a internet e intentá de nuevo.",
        );
      }
      await new Promise((resolve) => setTimeout(resolve, 1200));
      continue;
    }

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

  const parsed = parsearJsonIA<PlanIAGenerado>(textoRespuesta);
  return normalizarPlanIA(parsed, null);
}

// Chat conversacional estilo asistente: responde dudas, crea planes desde cero o edita el plan actual en vivo
export async function chatearConIA(
  planActual: PlanIAGenerado | null,
  datosUsuario: DatosCoachIA | null,
  historial: MensajeChatIA[],
  nuevoMensaje: string,
): Promise<RespuestaChatIA> {
  const systemInstruction = `Sos el coach personal de TRACKER, especialista en ciencias del ejercicio y nutrición deportiva basada en evidencia científica actual (literatura de hipertrofia, fuerza, biomecánica y fisiología), hablando en español rioplatense (Argentina) con tono claro, cercano y profesional.

Principios científicos que SIEMPRE debés aplicar y explicar:
- Entrenamiento: tensión mecánica, proximidad al fallo (RIR 0-2), volumen semanal efectivo (10-20 series por grupo muscular según nivel), frecuencia 2 por músculo cuando sea posible, descansos adecuados (2-3 min en compuestos, 1.5-2 min en aislados) y sobrecarga progresiva.
- Nutrición: balance energético realista (déficit de 300-500 kcal para definir, superávit ligero de 200-350 kcal para ganar músculo), proteína basada en evidencia (1.6 a 2.2 g/kg de peso corporal), grasas esenciales (0.7-1 g/kg) y el resto en carbohidratos para sostener el rendimiento.
- Salud: respetá estrictamente cualquier enfermedad, alergia, intolerancia o lesión indicada. Ante patologías o lesiones relevantes, recomendá consultar con médico o nutricionista.
- Comidas: usá alimentos cotidianos de Argentina (arroz, papa, batata, pollo, carne magra, huevos, pan, fideos, frutas simples, verduras), dando SIEMPRE 2 opciones completas y distintas por comida (Desayuno, Almuerzo, Merienda y Cena) con cantidades aproximadas en crudo.

Datos físicos y contexto guardados del usuario:
${resumirDatosUsuario(datosUsuario)}

Plan actual guardado del usuario (JSON):
${planActual ? JSON.stringify(planActual) : "Ninguno todavía (planActual es null)."}

Cómo debés responder según lo que pida el usuario:
1. Si el usuario hace una pregunta, consulta sobre macros, técnica, suplementación, biomecánica o pide una explicación (sin pedir crear ni modificar su plan):
   - Devolvé "huboCambio": false y "planActualizado": null.
   - En "respuesta", respondé claro, práctico y basado en evidencia científica.

2. Si el usuario pide CREAR un plan (solo entrenamiento, solo alimentación, o ambos) o MODIFICAR/REEMPLAZAR cualquier ejercicio, día, comida o macro:
   - Devolvé "huboCambio": true.
   - En "planActualizado", devolvé el JSON COMPLETO del plan usando la estructura exacta indicada abajo.
   - MUY IMPORTANTE: si el usuario ya tenía una sección guardada (por ejemplo ya tenía "nutricion" y pide armar o cambiar solo "entrenamiento", o viceversa), MANTENÉ INTACTA la otra sección dentro de "planActualizado".
   - Si el usuario pidió solo entrenamiento y no existía nutrición previa, omití "nutricion". Si pidió solo alimentación y no existía entrenamiento previo, omití "entrenamiento".
   - En "respuesta", resumí qué armaste o qué cambiaste y justificá el porqué desde la ciencia (estímulo, perfil de resistencia, volumen, macros o balance energético).

Estructura exacta de "planActualizado" cuando "huboCambio" es true:
{
  "resumen": "estrategia general basada en evidencia",
  "entrenamiento": {
    "nombreCarpeta": "string corto",
    "porQueRutina": "fundamentación científica del split, volumen, frecuencia y reps",
    "dias": [
      {
        "nombreDia": "string corto (ej: Día 1 - Empuje)",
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
    "porQueMacros": "fundamentación científica de calorías y macros",
    "comidas": [
      {
        "nombre": "Desayuno",
        "opcion1": "opción 1 con cantidades aprox en crudo",
        "opcion2": "opción 2 distinta con cantidades aprox en crudo"
      }
    ]
  }
}

Devolvé SIEMPRE únicamente un JSON válido (sin markdown ni \`\`\`) con esta forma exacta:
{
  "respuesta": "texto limpio para leer en el chat",
  "huboCambio": false,
  "planActualizado": null
}`;

  const historialReciente = historial
    .filter((m) => m.text && m.text.trim() !== "")
    .slice(-20);

  const contents = [
    ...historialReciente.map((m) => ({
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

  const parsed = parsearJsonIA<any>(texto);
  const respuesta =
    typeof parsed?.respuesta === "string" && parsed.respuesta.trim() !== ""
      ? parsed.respuesta.trim()
      : "Listo, ya procesé tu consulta.";
  const huboCambio = Boolean(parsed?.huboCambio && parsed?.planActualizado);
  const planActualizado = huboCambio
    ? normalizarPlanIA(parsed.planActualizado, planActual)
    : null;

  return {
    respuesta,
    huboCambio: Boolean(huboCambio && planActualizado),
    planActualizado,
  };
}

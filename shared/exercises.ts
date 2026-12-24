import type { Equipment, ExerciseRecord, Level, MovementPattern } from "./rutinapro";

type Group = {
  muscle: string;
  secondary: string[];
  pattern: MovementPattern;
  equipment: Equipment[];
  region: string[];
  names: string[];
};

const groups: Group[] = [
  { muscle: "Pecho", secondary: ["tríceps", "hombro"], pattern: "empuje", equipment: ["mancuernas", "barra", "máquinas"], region: ["hombro"], names: ["Press banca con barra", "Press inclinado con mancuernas", "Press pecho en máquina", "Flexiones", "Press declinado con barra", "Aperturas con mancuernas", "Cruce de poleas alto a bajo", "Cruce de poleas bajo a alto", "Press unilateral en polea", "Flexiones inclinadas"] },
  { muscle: "Espalda", secondary: ["bíceps", "core"], pattern: "tirón", equipment: ["poleas", "barra", "mancuernas", "máquinas"], region: ["hombro", "espalda baja"], names: ["Jalón al pecho", "Remo sentado en polea", "Remo con barra", "Remo con mancuerna a una mano", "Dominadas asistidas", "Dominadas pronas", "Remo en máquina con pecho apoyado", "Pullover en polea", "Face pull", "Remo invertido"] },
  { muscle: "Hombros", secondary: ["tríceps", "espalda alta"], pattern: "empuje", equipment: ["mancuernas", "barra", "poleas", "máquinas"], region: ["hombro"], names: ["Press militar con mancuernas", "Press de hombro en máquina", "Elevación lateral con mancuernas", "Elevación lateral en polea", "Pájaros con mancuernas", "Pájaros en máquina", "Y-raise en banco inclinado", "Elevación frontal con disco", "Press landmine unilateral", "Rotación externa en polea"] },
  { muscle: "Bíceps", secondary: ["antebrazo"], pattern: "aislamiento", equipment: ["mancuernas", "barra", "poleas"], region: ["codo", "muñeca"], names: ["Curl con barra", "Curl alterno con mancuernas", "Curl martillo", "Curl en banco inclinado", "Curl predicador", "Curl en polea baja", "Curl bayesiano", "Curl inverso con barra Z", "Curl concentración", "Curl araña"] },
  { muscle: "Tríceps", secondary: ["hombro"], pattern: "aislamiento", equipment: ["poleas", "mancuernas", "barra"], region: ["codo", "hombro"], names: ["Extensión de tríceps en polea", "Extensión por encima de la cabeza en polea", "Press francés con barra Z", "Extensión a una mano en polea", "Patada de tríceps con mancuerna", "Press cerrado en máquina", "Fondos asistidos", "Extensión tumbada con mancuernas", "Flexión diamante", "Extensión cruzada en polea"] },
  { muscle: "Cuádriceps", secondary: ["glúteos", "core"], pattern: "sentadilla", equipment: ["barra", "mancuernas", "máquinas", "peso corporal"], region: ["rodilla", "espalda baja"], names: ["Sentadilla goblet", "Sentadilla trasera", "Sentadilla frontal", "Prensa de piernas", "Extensión de rodilla en máquina", "Sentadilla hack", "Zancada hacia delante", "Zancada atrás", "Step-up bajo", "Sentadilla a cajón", "Sentadilla búlgara asistida", "Wall sit"] },
  { muscle: "Isquiosurales", secondary: ["glúteos", "espalda baja"], pattern: "bisagra", equipment: ["barra", "mancuernas", "máquinas", "kettlebells"], region: ["espalda baja", "rodilla"], names: ["Peso muerto rumano con mancuernas", "Peso muerto rumano con barra", "Curl femoral tumbado", "Curl femoral sentado", "Buenos días con barra ligera", "Pull-through en polea", "Curl femoral unilateral", "Bisagra con kettlebell", "Peso muerto con trap bar", "Nordic curl asistido"] },
  { muscle: "Glúteos", secondary: ["isquiosurales", "core"], pattern: "bisagra", equipment: ["barra", "mancuernas", "máquinas", "kettlebells"], region: ["espalda baja", "rodilla"], names: ["Hip thrust con barra", "Puente de glúteo", "Patada de glúteo en polea", "Abducción de cadera en máquina", "Pull-through con cuerda", "Puente unilateral", "Hip thrust en máquina", "Peso muerto sumo", "Step-up al banco", "Caminata lateral con banda"] },
  { muscle: "Pantorrillas", secondary: ["sóleo"], pattern: "aislamiento", equipment: ["máquinas", "mancuernas", "peso corporal"], region: ["tobillo"], names: ["Elevación de talones de pie", "Elevación de talones sentado", "Gemelo en prensa", "Elevación unilateral de talón", "Gemelo en máquina", "Isométrico de pantorrilla", "Elevación de talones en escalón", "Tibial anterior en pared"] },
  { muscle: "Core", secondary: ["oblicuos", "lumbar"], pattern: "core", equipment: ["peso corporal", "poleas", "kettlebells"], region: ["espalda baja"], names: ["Dead bug", "Bird dog", "Pallof press", "Plancha frontal", "Plancha lateral", "Crunch en polea", "Press antirotación medio arrodillado", "Marcha de granjero", "Hollow hold", "Elevación de rodillas colgado", "Ab wheel desde rodillas", "Respiración 90/90 con brace"] },
  { muscle: "Espalda alta", secondary: ["deltoide posterior", "trapecio"], pattern: "tirón", equipment: ["poleas", "mancuernas", "máquinas"], region: ["hombro", "cuello"], names: ["Remo alto con cuerda", "Encogimientos con mancuernas", "Remo en polea a la cara", "Reverse fly en polea", "Remo alto con pecho apoyado", "Trap-3 raise", "Band pull-apart", "Prone Y-T-W"] },
  { muscle: "Aductores", secondary: ["core", "glúteos"], pattern: "aislamiento", equipment: ["máquinas", "peso corporal", "poleas"], region: ["cadera", "ingle"], names: ["Aducción de cadera en máquina", "Aducción de cadera de pie en polea", "Copenhagen plank asistida", "Aducción lateral tumbado", "Sentadilla sumo a caja", "Desplazamiento lateral controlado", "Aducción isométrica con balón", "Zancada lateral corta"] },
  { muscle: "Abductores", secondary: ["glúteo medio"], pattern: "aislamiento", equipment: ["máquinas", "peso corporal", "poleas"], region: ["cadera", "rodilla"], names: ["Abducción de cadera en polea", "Abducción tumbado de lado", "Clamshell", "Abducción en máquina", "Monster walk", "Step-down lateral bajo", "Marcha con banda", "Equilibrio unilateral con alcance"] },
  { muscle: "Antebrazo", secondary: ["bíceps", "agarre"], pattern: "aislamiento", equipment: ["mancuernas", "barra", "kettlebells"], region: ["muñeca", "codo"], names: ["Flexión de muñeca con mancuerna", "Extensión de muñeca con mancuerna", "Paseo del granjero", "Agarre de disco", "Pronación con martillo", "Supinación con martillo", "Curl de muñeca con barra", "Colgado activo de barra"] },
  { muscle: "Pectoral superior", secondary: ["hombro", "tríceps"], pattern: "empuje", equipment: ["mancuernas", "barra", "máquinas"], region: ["hombro"], names: ["Press inclinado en máquina", "Press inclinado con barra", "Flexión con pies elevados", "Apertura inclinada con mancuernas", "Cruce de polea bajo a alto", "Press unilateral inclinado", "Press inclinado convergente", "Flexión inclinada con pausa"] },
  { muscle: "Cadena posterior", secondary: ["glúteos", "isquiosurales", "core"], pattern: "bisagra", equipment: ["kettlebells", "barra", "mancuernas"], region: ["espalda baja", "rodilla"], names: ["Peso muerto desde bloques", "Kettlebell deadlift", "Swing ruso con kettlebell", "Hip hinge con pica", "Buenos días en polea", "Extensión de cadera en banco", "Peso muerto rumano en polea", "Marcha de bisagra con banda"] },
  { muscle: "Cardio", secondary: ["sistema cardiovascular"], pattern: "cardio", equipment: ["cardio", "peso corporal"], region: ["rodilla", "tobillo"], names: ["Bicicleta estática suave", "Caminata en cinta inclinada", "Elíptica a ritmo conversacional", "Remo ergómetro por intervalos suaves", "Marcha rápida en cinta", "Bicicleta reclinada", "Subida de escalón baja y continua", "Intervalos de remo ergómetro", "Shadow boxing técnico suave", "Paseo exterior a ritmo vivo"] },
  { muscle: "Movilidad y activación", secondary: ["core", "cadera"], pattern: "core", equipment: ["peso corporal", "kettlebells"], region: ["espalda baja", "hombro", "cadera"], names: ["Cat-camel controlado", "Rotación torácica en cuadrupedia", "Movilidad de tobillo en pared", "Bisagra de cadera con apoyo", "Alcance de hombro en pared", "90/90 de cadera asistido", "Sentadilla asistida a rango cómodo", "Respiración diafragmática de pie"] },
];

const levels: Level[] = ["principiante", "intermedio", "avanzado"];
const equipmentFor = (name: string, fallback: Equipment[]): Equipment[] => {
  const lower = name.toLowerCase();
  if (lower.includes("polea")) return ["poleas"];
  if (lower.includes("barra") || lower.includes("dominada") || lower.includes("press banca")) return ["barra"];
  if (lower.includes("mancuerna")) return ["mancuernas"];
  if (lower.includes("kettlebell")) return ["kettlebells"];
  if (lower.includes("máquina") || lower.includes("maquina") || lower.includes("prensa")) return ["máquinas"];
  if (lower.includes("cinta") || lower.includes("bicicleta") || lower.includes("elíptica") || lower.includes("remo ergómetro")) return ["cardio"];
  if (lower.includes("flexión") || lower.includes("plancha") || lower.includes("bird dog") || lower.includes("dead bug") || lower.includes("wall sit") || lower.includes("banda") || lower.includes("peso corporal")) return ["peso corporal"];
  return [fallback[0] ?? "peso corporal"];
};

export const EXERCISE_CATALOG: ExerciseRecord[] = groups.flatMap((group) => group.names.map((name, index) => ({
  slug: name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
  name,
  primaryMuscle: group.muscle,
  secondaryMuscles: group.secondary,
  movementPattern: group.pattern,
  equipment: equipmentFor(name, group.equipment),
  level: levels[Math.min(2, index > 7 ? 2 : index > 4 ? 1 : 0)],
  contraindications: group.region,
  description: `Realizar ${name.toLowerCase()} con control, rango cómodo y técnica estable. Ajustar la carga al nivel y detenerse ante dolor; revisión del entrenador requerida.`,
  active: true,
})));

export const MOVEMENT_PATTERNS: MovementPattern[] = ["empuje", "tirón", "bisagra", "sentadilla", "core", "aislamiento", "cardio", "carga"];

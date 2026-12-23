import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Equipment, Goal, Level } from "@shared/rutinapro";

export type SoloProfileInput = {
  goal: Goal;
  level: Level;
  daysPerWeek: number;
  equipment: Equipment[];
  limitations: string[];
  avoidExercises: string[];
};

const GOALS: Goal[] = ["pérdida de grasa", "hipertrofia", "fuerza", "resistencia", "salud general", "rehabilitación suave"];
const LEVELS: Level[] = ["principiante", "intermedio", "avanzado"];
const EQUIPMENT: Equipment[] = ["peso corporal", "mancuernas", "barra", "máquinas", "poleas", "kettlebells", "cardio"];
const LIMITATIONS = ["rodilla", "hombro", "espalda baja", "espalda", "cadera", "tobillo", "muñeca", "codo", "cuello"];

type SoloProfileFormProps = { onGenerate: (profile: SoloProfileInput) => void };

export default function SoloProfileForm({ onGenerate }: SoloProfileFormProps) {
  const [goal, setGoal] = useState<Goal>("salud general");
  const [level, setLevel] = useState<Level>("principiante");
  const [daysPerWeek, setDaysPerWeek] = useState(3);
  const [equipment, setEquipment] = useState<Equipment[]>(["peso corporal"]);
  const [limitations, setLimitations] = useState<string[]>([]);
  const [customLimitations, setCustomLimitations] = useState("");
  const [avoidText, setAvoidText] = useState("");
  const toggle = <T extends string>(values: T[], value: T, update: (next: T[]) => void) =>
    update(values.includes(value) ? values.filter(item => item !== value) : [...values, value]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    onGenerate({
      goal,
      level,
      daysPerWeek,
      equipment,
      limitations: [...limitations, ...customLimitations.split(",").map(item => item.trim()).filter(Boolean)],
      avoidExercises: avoidText.split(",").map(item => item.trim()).filter(Boolean),
    });
  };

  return (
    <form className="solo-form panel" onSubmit={submit}>
      <div className="solo-form-heading">
        <span className="eyebrow">TU PERFIL</span>
        <h2>Cuéntanos cómo entrenas</h2>
        <p>Usaremos tus preferencias para elegir ejercicios compatibles.</p>
      </div>
      <div className="solo-form-grid">
        <label>Objetivo<select value={goal} onChange={event => setGoal(event.target.value as Goal)}>{GOALS.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
        <label>Nivel<select value={level} onChange={event => setLevel(event.target.value as Level)}>{LEVELS.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
        <label>Días por semana<select value={daysPerWeek} onChange={event => setDaysPerWeek(Number(event.target.value))}>{[2, 3, 4, 5, 6].map(day => <option key={day} value={day}>{day} días</option>)}</select></label>
      </div>
      <fieldset className="solo-fieldset">
        <legend>Material disponible</legend>
        <div className="solo-choice-grid">{EQUIPMENT.map(item => <label className="check-pill" key={item}><input type="checkbox" checked={equipment.includes(item)} onChange={() => toggle(equipment, item, setEquipment)} /><span>{item}</span></label>)}</div>
      </fieldset>
      <fieldset className="solo-fieldset">
        <legend>Limitaciones físicas</legend>
        <div className="solo-choice-grid">{LIMITATIONS.map(item => <label className="check-pill caution" key={item}><input type="checkbox" checked={limitations.includes(item)} onChange={() => toggle(limitations, item, setLimitations)} /><span>{item}</span></label>)}</div>
        <label className="solo-free-entry">Otra limitación · opcional<input value={customLimitations} onChange={event => setCustomLimitations(event.target.value)} placeholder="Separadas por coma" /></label>
        <small>La selección ayuda a excluir movimientos asociados; no sustituye el consejo de un profesional.</small>
      </fieldset>
      <label className="solo-fieldset solo-avoid">Ejercicios que deseas evitar · opcional<input value={avoidText} onChange={event => setAvoidText(event.target.value)} placeholder="Ej. Sentadilla trasera, fondos asistidos" /><small>Escribe el nombre o los nombres separados por coma.</small></label>
      <Button type="submit" className="button-lime solo-generate"><Sparkles size={17} /> Generar una rutina</Button>
    </form>
  );
}

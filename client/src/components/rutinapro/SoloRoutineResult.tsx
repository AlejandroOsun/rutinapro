import { ArrowLeft, CheckCircle2, Clock3, Download, Printer, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { ClientProfile, ExerciseRecord } from "@shared/rutinapro";
import { getCompatibleAlternatives } from "@shared/routine-engine";
import type { CompletedSoloSession, SavedSoloRoutine } from "@shared/solo-routine-storage";

type SoloRoutineResultProps = {
  routine: SavedSoloRoutine;
  isSaved: boolean;
  profile?: ClientProfile;
  library: ExerciseRecord[];
  onEditProfile: () => void;
  onSave: () => void;
  onUpdate: (routine: SavedSoloRoutine) => void;
  onCompleteSession: (session: Omit<CompletedSoloSession, "id" | "completedAt">) => void;
};

export default function SoloRoutineResult({
  routine, isSaved, profile, library, onEditProfile, onSave, onUpdate, onCompleteSession,
}: SoloRoutineResultProps) {
  const [numberDrafts, setNumberDrafts] = useState<Record<string, string>>({});
  const updateExercise = (dayIndex: number, exerciseIndex: number, patch: Partial<SavedSoloRoutine["days"][number]["exercises"][number]>) => {
    const days = routine.days.map((day, index) => index === dayIndex
      ? { ...day, exercises: day.exercises.map((exercise, itemIndex) => itemIndex === exerciseIndex ? { ...exercise, ...patch } : exercise) }
      : day);
    onUpdate({ ...routine, days });
  };
  const commitNumber = (key: string, dayIndex: number, exerciseIndex: number, field: "sets" | "restSeconds", minimum: number, maximum: number, step: number) => {
    const draft = numberDrafts[key];
    if (draft === undefined) return;
    const value = Number(draft);
    if (Number.isInteger(value) && value >= minimum && value <= maximum && value % step === 0) {
      updateExercise(dayIndex, exerciseIndex, field === "sets" ? { sets: value } : { restSeconds: value });
    } else {
      toast.error(`Introduce un valor entre ${minimum} y ${maximum} en incrementos de ${step}.`);
    }
    setNumberDrafts(current => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const exportText = () => {
    const text = [
      `Rutina personal · ${routine.split}`,
      `${routine.days.length} días por semana · ${new Intl.DateTimeFormat("es-ES", { dateStyle: "long" }).format(new Date(routine.generatedAt))}`,
      "",
      ...routine.days.flatMap(day => [
        `${day.name} — ${day.focus}`,
        `Calentamiento: ${day.warmup}`,
        ...day.exercises.map(exercise => `- ${exercise.name}: ${exercise.sets} × ${exercise.reps} · descanso ${exercise.restSeconds}s`),
        `Vuelta a la calma: ${day.cooldown}`,
        "",
      ]),
      "Progresión sugerida:",
      ...routine.progression.map(week => `Semana ${week.week} · ${week.focus}: ${week.guidance}`),
      "",
      "Rutina orientativa. Ajusta cada ejercicio a tus sensaciones y consulta con un profesional ante dolor o dudas.",
    ].join("\n");
    try {
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `rutina-personal-${new Date(routine.generatedAt).toISOString().slice(0, 10)}.txt`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Rutina exportada en formato de texto.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo exportar la rutina.");
    }
  };

  return (
    <section className="solo-result">
      <div className="solo-result-heading">
        <div><span className="eyebrow">{isSaved ? "RUTINA GUARDADA" : "VISTA PREVIA"}</span><h2>Rutina personal · {routine.split}</h2><p>{routine.days.length} días por semana</p></div>
        <button className="solo-back-link" onClick={onEditProfile}><ArrowLeft size={15} /> Editar perfil</button>
      </div>
      <div className="solo-routine-actions">
        <button onClick={onSave} disabled={isSaved}>{isSaved ? "Rutina guardada" : "Guardar"}</button>
        <button onClick={exportText}><Download size={15} /> Descargar texto</button>
        <button onClick={() => window.print()}><Printer size={15} /> Imprimir / PDF</button>
      </div>
      <div className="solo-days">{routine.days.map((day, index) => (
        <article className="solo-day panel" key={`${day.name}-${index}`}>
          <div className="solo-day-heading"><span className="solo-day-number">0{index + 1}</span><div><h3>{day.name}</h3><p>{day.focus}</p></div><button className="solo-complete-button" disabled={!isSaved} title={!isSaved ? "Guarda la rutina antes de registrar una sesión" : undefined} onClick={() => onCompleteSession({ routineId: routine.id, dayId: day.id, dayName: day.name })}><CheckCircle2 size={15} /> Registrar sesión</button></div>
          <div className="solo-day-tip"><strong>Calentamiento</strong><span>{day.warmup}</span></div>
          {day.exercises.length ? <div className="solo-exercises">{day.exercises.map((exercise, exerciseIndex) => {
            const alternatives = profile ? getCompatibleAlternatives(exercise, profile, library) : [];
            const setsKey = `${routine.id}-${index}-${exerciseIndex}-sets`;
            const restKey = `${routine.id}-${index}-${exerciseIndex}-rest`;
            return <div className="solo-exercise" key={exercise.exerciseSlug}>
              <span className={`pattern-mark pattern-${exercise.movementPattern}`} />
              <div className="solo-exercise-main">
                <strong>{exercise.name}</strong><small>{exercise.primaryMuscle}</small>
                <label className="solo-replacement">Sustituir<select aria-label={`Sustituir ${exercise.name}`} value={exercise.exerciseSlug} disabled={!profile || alternatives.length < 2} onChange={event => {
                  const replacement = alternatives.find(item => item.slug === event.target.value);
                  if (replacement) updateExercise(index, exerciseIndex, { exerciseSlug: replacement.slug, name: replacement.name, primaryMuscle: replacement.primaryMuscle, movementPattern: replacement.movementPattern });
                }}>{alternatives.length ? alternatives.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>) : <option value={exercise.exerciseSlug}>{exercise.name}</option>}</select></label>
              </div>
              <label className="solo-edit-field">Series<input aria-label={`Series de ${exercise.name}`} type="number" min="1" max="10" step="1" value={numberDrafts[setsKey] ?? exercise.sets} onChange={event => setNumberDrafts(current => ({ ...current, [setsKey]: event.target.value }))} onBlur={() => commitNumber(setsKey, index, exerciseIndex, "sets", 1, 10, 1)} /></label>
              <label className="solo-edit-field">Repeticiones<input aria-label={`Repeticiones de ${exercise.name}`} value={exercise.reps} maxLength={24} onChange={event => updateExercise(index, exerciseIndex, { reps: event.target.value })} /></label>
              <label className="solo-edit-field">Descanso (s)<input aria-label={`Descanso de ${exercise.name}`} type="number" min="15" max="600" step="15" value={numberDrafts[restKey] ?? exercise.restSeconds} onChange={event => setNumberDrafts(current => ({ ...current, [restKey]: event.target.value }))} onBlur={() => commitNumber(restKey, index, exerciseIndex, "restSeconds", 15, 600, 15)} /></label>
            </div>;
          })}</div> : <p className="solo-empty">No encontramos ejercicios compatibles con este perfil. Prueba a revisar el material o las limitaciones.</p>}
          {!profile && <p className="solo-compatibility-note">El perfil original no se almacena; genera una nueva rutina para validar sustituciones según tu material y limitaciones.</p>}
          <div className="solo-day-tip solo-cooldown"><strong>Vuelta a la calma</strong><span>{day.cooldown}</span></div>
        </article>
      ))}</div>
      <p className="solo-edit-note">{isSaved ? "Los cambios de la rutina se guardan automáticamente en este dispositivo." : "Vista previa sin guardar. Las ediciones se conservarán cuando pulses «Guardar»."}</p>
      <div className="solo-progression panel"><span className="eyebrow">PROGRESIÓN SUGERIDA · 4 SEMANAS</span><div>{routine.progression.map(week => <article key={week.week}><strong>Semana {week.week} · {week.focus}</strong><p>{week.guidance}</p></article>)}</div></div>
      <p className="solo-disclaimer"><ShieldCheck size={16} /> Rutina orientativa. Ajusta cada ejercicio a tus sensaciones y consulta con un profesional ante dolor o dudas.</p>
    </section>
  );
}

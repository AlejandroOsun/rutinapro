import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Dumbbell } from "lucide-react";
import { toast } from "sonner";
import { EXERCISE_CATALOG } from "@shared/exercises";
import { generateRoutine } from "@shared/routine-engine";
import type { ClientProfile, RoutineRecord } from "@shared/rutinapro";
import {
  deleteSoloRoutine,
  loadCompletedSoloSessions,
  loadSavedSoloRoutines,
  recordCompletedSoloSession,
  saveSoloRoutine,
  saveRoutineEditIfAlreadyStored,
  toSavedSoloRoutine,
} from "@shared/solo-routine-storage";
import type { CompletedSoloSession, SavedSoloRoutine } from "@shared/solo-routine-storage";
import SoloProfileForm, { type SoloProfileInput } from "@/components/rutinapro/SoloProfileForm";
import SoloRoutineResult from "@/components/rutinapro/SoloRoutineResult";
import SoloRoutineLibrary from "@/components/rutinapro/SoloRoutineLibrary";
import SoloTrainingHistory from "@/components/rutinapro/SoloTrainingHistory";

type SoloTrainingProps = { onBackToChoices: () => void };

export default function SoloTraining({ onBackToChoices }: SoloTrainingProps) {
  const [routine, setRoutine] = useState<SavedSoloRoutine>();
  const routineResultRef = useRef<HTMLDivElement>(null);
  const [openRequest, setOpenRequest] = useState(0);
  const [savedRoutines, setSavedRoutines] = useState<SavedSoloRoutine[]>([]);
  const [completedSessions, setCompletedSessions] = useState<CompletedSoloSession[]>([]);
  const [activeProfile, setActiveProfile] = useState<{ routineId: string; profile: ClientProfile }>();

  useEffect(() => {
    try {
      setSavedRoutines(loadSavedSoloRoutines(window.localStorage));
    } catch (error) {
      toast.error(error instanceof Error ? `No se pudieron leer las rutinas guardadas: ${error.message}` : "No se pudieron leer las rutinas guardadas.");
    }
    try {
      setCompletedSessions(loadCompletedSoloSessions(window.localStorage));
    } catch (error) {
      toast.error(error instanceof Error ? `No se pudo leer el historial: ${error.message}` : "No se pudo leer el historial.");
    }
  }, []);

  useEffect(() => {
    if (!openRequest) return;
    routineResultRef.current?.focus({ preventScroll: true });
    routineResultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [openRequest]);

  const openRoutine = (selected: SavedSoloRoutine) => {
    setRoutine(selected);
    setOpenRequest(value => value + 1);
  };

  const generate = (input: SoloProfileInput) => {
    const now = new Date().toISOString();
    const profile: ClientProfile = {
      id: "entrenamiento-personal",
      trainerId: 0,
      name: "Entrenamiento personal",
      goal: input.goal,
      level: input.level,
      daysPerWeek: input.daysPerWeek,
      sessionMinutes: 45,
      equipment: input.equipment,
      limitations: input.limitations,
      avoidExercises: input.avoidExercises,
      notes: "",
      createdAt: now,
      updatedAt: now,
    };
    const generated: RoutineRecord = generateRoutine(profile, EXERCISE_CATALOG);
    const savedShape = toSavedSoloRoutine(generated);
    setActiveProfile({ routineId: savedShape.id, profile });
    setRoutine(savedShape);
  };

  const persistRoutine = (updated: SavedSoloRoutine) => {
    setRoutine(updated);
    try {
      const saved = saveRoutineEditIfAlreadyStored(window.localStorage, updated);
      if (saved) setSavedRoutines(saved);
    } catch (error) {
      toast.error(error instanceof Error ? `No se pudieron guardar los cambios: ${error.message}` : "No se pudieron guardar los cambios.");
    }
  };

  const saveCurrentRoutine = () => {
    if (!routine) return;
    try {
      setSavedRoutines(saveSoloRoutine(window.localStorage, routine));
      toast.success("Rutina guardada en este dispositivo.");
    } catch (error) {
      toast.error(error instanceof Error ? `No se pudo guardar la rutina: ${error.message}` : "No se pudo guardar la rutina.");
    }
  };

  const removeRoutine = (target: SavedSoloRoutine) => {
    if (!window.confirm(`¿Eliminar la rutina personal «${target.split}» de este dispositivo?`)) return;
    try {
      setSavedRoutines(deleteSoloRoutine(window.localStorage, target.id));
      if (routine?.id === target.id) setRoutine(undefined);
      toast.success("Rutina eliminada de este dispositivo.");
    } catch (error) {
      toast.error(error instanceof Error ? `No se pudo eliminar la rutina: ${error.message}` : "No se pudo eliminar la rutina.");
    }
  };

  const markSessionComplete = (session: Omit<CompletedSoloSession, "id" | "completedAt">) => {
    if (!routine) return;
    try {
      setCompletedSessions(recordCompletedSoloSession(window.localStorage, {
        ...session,
        id: crypto.randomUUID(),
        completedAt: new Date().toISOString(),
      }));
      toast.success(`${session.dayName} registrado en tu historial.`);
    } catch (error) {
      toast.error(error instanceof Error ? `No se pudo registrar la sesión: ${error.message}` : "No se pudo registrar la sesión.");
    }
  };

  const profileForRoutine = activeProfile && activeProfile.routineId === routine?.id ? activeProfile.profile : undefined;

  return (
    <main className="solo-page">
      <header className="solo-header">
        <button className="solo-back-link" onClick={onBackToChoices}><ArrowLeft size={15} /> Cambiar experiencia</button>
        <span className="solo-wordmark"><Dumbbell size={17} /> rutina<strong>pro</strong></span>
      </header>
      <div className="solo-content">
        <div className="solo-page-title"><span className="eyebrow">ENTRENA A TU MANERA</span><h1>{routine ? "Tu plan de entrenamiento" : "Una rutina hecha para ti."}</h1><p>{routine ? "Una propuesta personal basada en tu perfil y el catálogo de ejercicios." : "Completa tu perfil y crea una propuesta en unos segundos."}</p></div>
        <div hidden={!!routine}><SoloProfileForm onGenerate={generate} /></div>
        {routine && <div ref={routineResultRef} tabIndex={-1}><SoloRoutineResult
          routine={routine}
          isSaved={savedRoutines.some(item => item.id === routine.id)}
          profile={profileForRoutine}
          library={EXERCISE_CATALOG}
          onEditProfile={() => setRoutine(undefined)}
          onSave={saveCurrentRoutine}
          onUpdate={persistRoutine}
          onCompleteSession={markSessionComplete}
        /></div>}
        <SoloRoutineLibrary routines={savedRoutines} onOpen={openRoutine} onDelete={removeRoutine} />
        <SoloTrainingHistory sessions={completedSessions} routines={savedRoutines} onOpenRoutine={openRoutine} />
      </div>
      <footer className="solo-footer"><button onClick={onBackToChoices}><ArrowLeft size={14} /> Volver al inicio</button><span>RUTINAPRO · PROPUESTA DE DEMOSTRACIÓN</span></footer>
    </main>
  );
}

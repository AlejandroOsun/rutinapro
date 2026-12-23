import { CalendarCheck2, ChevronRight } from "lucide-react";
import type { CompletedSoloSession, SavedSoloRoutine } from "@shared/solo-routine-storage";

type SoloTrainingHistoryProps = {
  sessions: CompletedSoloSession[];
  routines: SavedSoloRoutine[];
  onOpenRoutine: (routine: SavedSoloRoutine) => void;
};

export default function SoloTrainingHistory({ sessions, routines, onOpenRoutine }: SoloTrainingHistoryProps) {
  const recentSessions = [...sessions].sort((a, b) => b.completedAt.localeCompare(a.completedAt));

  return (
    <section className="solo-training-history panel">
      <div className="solo-library-heading">
        <div><span className="eyebrow">SEGUIMIENTO PERSONAL</span><h2>Sesiones completadas</h2></div>
        <CalendarCheck2 size={18} />
      </div>
      {recentSessions.length ? <div className="solo-history-list">{recentSessions.map(session => {
        const routine = routines.find(item => item.id === session.routineId);
        return (
          <article className="solo-history-row" key={session.id}>
            <div className="solo-history-date">{new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(session.completedAt))}</div>
            <div className="solo-library-info"><strong>{session.dayName}{routine ? ` · ${routine.split}` : ""}</strong><small>Sesión registrada como completada</small></div>
            {routine && <button className="solo-history-open" onClick={() => onOpenRoutine(routine)} aria-label={`Consultar rutina ${routine.split}`}><ChevronRight size={16} /></button>}
          </article>
        );
      })}</div> : <p className="solo-library-empty">Cuando registres una sesión, aparecerá aquí.</p>}
    </section>
  );
}

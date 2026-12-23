import { BookOpen, CalendarDays, Trash2 } from "lucide-react";
import type { SavedSoloRoutine } from "@shared/solo-routine-storage";

type SoloRoutineLibraryProps = {
  routines: SavedSoloRoutine[];
  onOpen: (routine: SavedSoloRoutine) => void;
  onDelete: (routine: SavedSoloRoutine) => void;
};

export default function SoloRoutineLibrary({ routines, onOpen, onDelete }: SoloRoutineLibraryProps) {
  return (
    <section className="solo-routine-library panel">
      <div className="solo-library-heading">
        <div><span className="eyebrow">EN ESTE DISPOSITIVO</span><h2>Mis rutinas guardadas</h2></div>
        <BookOpen size={18} />
      </div>
      <p className="solo-storage-note">Solo se guardan las sesiones y sus ejercicios. El perfil, el material, el objetivo, las limitaciones físicas y los ejercicios que evitas no se guardan aquí.</p>
      {routines.length ? <div className="solo-library-list">{routines.map(routine => (
        <article className="solo-library-row" key={routine.id}>
          <div className="solo-library-icon"><CalendarDays size={16} /></div>
          <div className="solo-library-info"><strong>Rutina personal · {routine.split}</strong><small>{routine.days.length} días · {new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" }).format(new Date(routine.generatedAt))}</small></div>
          <button className="solo-library-open" onClick={() => onOpen(routine)}>Consultar</button>
          <button className="solo-library-delete" onClick={() => onDelete(routine)} aria-label={`Eliminar rutina ${routine.split}`}><Trash2 size={15} /></button>
        </article>
      ))}</div> : <p className="solo-library-empty">Las rutinas que guardes aparecerán aquí.</p>}
    </section>
  );
}

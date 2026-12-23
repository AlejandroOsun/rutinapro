import { ArrowRight, Dumbbell, Users } from "lucide-react";

type EntryChoiceProps = {
  onChooseTrainer: () => void;
  onChooseSolo: () => void;
};

export default function EntryChoice({ onChooseTrainer, onChooseSolo }: EntryChoiceProps) {
  return (
    <main className="entry-page">
      <header className="entry-brand">
        <span className="entry-mark" aria-hidden="true"><i /><i /><b /></span>
        <span>rutina<strong>pro</strong></span>
      </header>
      <section className="entry-content">
        <span className="eyebrow">ENTRENAMIENTO CON PROPÓSITO</span>
        <h1>Tu próximo paso<br /><span>empieza aquí.</span></h1>
        <p>Elige cómo quieres entrenar hoy.</p>
        <div className="entry-options">
          <button className="entry-option" onClick={onChooseTrainer}>
            <span className="entry-option-icon"><Users size={21} /></span>
            <span className="entry-option-copy"><strong>Soy entrenador</strong><small>Accede a tu espacio de trabajo privado.</small></span>
            <ArrowRight size={18} />
          </button>
          <button className="entry-option entry-option-solo" onClick={onChooseSolo}>
            <span className="entry-option-icon"><Dumbbell size={21} /></span>
            <span className="entry-option-copy"><strong>Entreno por mi cuenta</strong><small>Crea una rutina adaptada a ti.</small></span>
            <ArrowRight size={18} />
          </button>
        </div>
      </section>
      <footer className="entry-footer">RUTINAPRO <span>·</span> ENTRENA A TU MANERA</footer>
    </main>
  );
}

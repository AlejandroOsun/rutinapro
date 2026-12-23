import { useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Equipment, ExerciseRecord, Level, MovementPattern } from "@shared/rutinapro";

const materials: Equipment[] = ["máquinas", "mancuernas", "barra", "poleas", "kettlebells", "peso corporal", "cardio"];
const patterns: MovementPattern[] = ["empuje", "tirón", "bisagra", "sentadilla", "core", "aislamiento", "cardio", "carga"];
const levels: Level[] = ["principiante", "intermedio", "avanzado"];
const zones = ["rodilla", "hombro", "espalda baja", "espalda", "cadera", "tobillo", "muñeca", "codo", "cuello"];
const slugify = (value: string) => value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export default function ExerciseForm({ exercise, onClose, onSave }: { exercise?: ExerciseRecord; onClose: () => void; onSave: (data: ExerciseRecord) => void }) {
  const [name, setName] = useState(exercise?.name ?? "");
  const [muscle, setMuscle] = useState(exercise?.primaryMuscle ?? "Pecho");
  const [secondary, setSecondary] = useState(exercise?.secondaryMuscles.join(", ") ?? "");
  const [pattern, setPattern] = useState<MovementPattern>(exercise?.movementPattern ?? "empuje");
  const [equipment, setEquipment] = useState<Equipment[]>(exercise?.equipment ?? ["mancuernas"]);
  const [level, setLevel] = useState<Level>(exercise?.level ?? "principiante");
  const [contraindications, setContraindications] = useState<string[]>(exercise?.contraindications ?? []);
  const [description, setDescription] = useState(exercise?.description ?? "");
  const [videoUrl, setVideoUrl] = useState(exercise?.videoUrl ?? "");
  const toggle = (items: string[], item: string, set: (value: string[]) => void) => set(items.includes(item) ? items.filter(x => x !== item) : [...items, item]);
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    onSave({ id: exercise?.id, slug: exercise?.slug ?? slugify(name), name: name.trim(), primaryMuscle: muscle.trim(), secondaryMuscles: secondary.split(",").map(x=>x.trim()).filter(Boolean), movementPattern: pattern, equipment, level, contraindications, description: description.trim(), videoUrl: videoUrl.trim() || null, active: true });
  };
  return <div className="modal-backdrop"><form className="modal client-modal exercise-form" onSubmit={submit}><div className="modal-head"><div><span className="eyebrow">BIBLIOTECA · ADMINISTRACIÓN</span><h2>{exercise ? "Editar ejercicio" : "Añadir ejercicio"}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Cerrar"><X size={18}/></button></div><div className="form-grid"><label className="span-2">Nombre<input value={name} onChange={e=>setName(e.target.value)} required minLength={2}/></label><label>Grupo muscular principal<input value={muscle} onChange={e=>setMuscle(e.target.value)} required/></label><label>Grupos secundarios · separados por coma<input value={secondary} onChange={e=>setSecondary(e.target.value)}/></label><label>Patrón<select value={pattern} onChange={e=>setPattern(e.target.value as MovementPattern)}>{patterns.map(item=><option key={item}>{item}</option>)}</select></label><label>Nivel<select value={level} onChange={e=>setLevel(e.target.value as Level)}>{levels.map(item=><option key={item}>{item}</option>)}</select></label></div><div className="form-section"><span className="field-title">Material necesario</span><div className="check-grid">{materials.map(item=><label className="check-pill" key={item}><input type="checkbox" checked={equipment.includes(item)} onChange={()=>toggle(equipment,item,setEquipment as (value:string[])=>void)}/><span>{item}</span></label>)}</div></div><div className="form-section"><span className="field-title">Contraindicaciones por zona</span><div className="check-grid">{zones.map(item=><label className="check-pill caution" key={item}><input type="checkbox" checked={contraindications.includes(item)} onChange={()=>toggle(contraindications,item,setContraindications)}/><span>{item}</span></label>)}</div></div><div className="form-grid"><label className="span-2">Descripción técnica<textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3} required minLength={5}/></label><label className="span-2">Enlace a vídeo · opcional<input type="url" value={videoUrl} onChange={e=>setVideoUrl(e.target.value)} placeholder="https://…"/></label></div><div className="modal-actions"><Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button className="button-dark" type="submit">Guardar ejercicio <Check size={16}/></Button></div></form></div>;
}

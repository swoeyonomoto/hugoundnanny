import { useState } from "react";
import { FILM_FORMATS, FILM_TYPE_PRESETS, FilmKind, FilmType, filmTypeChoice } from "@/lib/gallery-films";

type Props = { value: FilmType; onChange: (value: { kind: FilmKind; label: string }) => void };

export default function FilmTypeField({ value, onChange }: Props) {
  const stored = filmTypeChoice(value);
  const [custom, setCustom] = useState(stored === "custom");
  const choice = custom ? "custom" : stored;

  const choose = (id: string) => {
    if (id === "custom") { setCustom(true); onChange({ kind: value.kind, label: "" }); return; }
    const preset = FILM_TYPE_PRESETS.find((item) => item.id === id);
    if (!preset) return;
    setCustom(false);
    onChange({ kind: preset.kind, label: preset.label });
  };

  return <>
    <label>Typ<select value={choice} onChange={(e) => choose(e.target.value)}>
      {choice === "legacy" && <option value="legacy">Film</option>}
      {FILM_TYPE_PRESETS.map((preset) => <option key={preset.id} value={preset.id}>{preset.option}</option>)}
      <option value="custom">Eigener Typ …</option>
    </select></label>
    {choice === "custom" && <>
      <label>Eigener Typ<input value={value.label ?? ""} placeholder="z. B. Drohnenfilm" onChange={(e) => onChange({ kind: value.kind, label: e.target.value })} /></label>
      <label>Format<select value={value.kind} onChange={(e) => onChange({ kind: e.target.value as FilmKind, label: value.label ?? "" })}>
        {FILM_FORMATS.map((format) => <option key={format.kind} value={format.kind}>{format.option}</option>)}
      </select></label>
    </>}
  </>;
}

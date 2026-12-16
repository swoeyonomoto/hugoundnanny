import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import FilmTypeField from "./FilmTypeField";
import { FilmType } from "@/lib/gallery-films";

const Harness = ({ initial, spy }: { initial: FilmType; spy: (v: FilmType) => void }) => {
  const [value, setValue] = useState(initial);
  return <FilmTypeField value={value} onChange={(v) => { spy(v); setValue(v); }} />;
};

describe("film type field", () => {
  it("fills label and layout from a preset", () => {
    const spy = vi.fn();
    render(<Harness initial={{ kind: "highlight" }} spy={spy} />);
    expect(screen.getByLabelText("Typ")).toHaveValue("highlight");
    fireEvent.change(screen.getByLabelText("Typ"), { target: { value: "slideshow" } });
    expect(spy).toHaveBeenLastCalledWith({ kind: "film", label: "Foto-Slideshow" });
    expect(screen.queryByLabelText("Eigener Typ")).toBeNull();
  });

  it("shows a neutral Film option for plain films without a type", () => {
    render(<Harness initial={{ kind: "film" }} spy={vi.fn()} />);
    expect(screen.getByLabelText("Typ")).toHaveValue("legacy");
    expect(screen.getByRole("option", { name: "Film" })).toBeInTheDocument();
  });

  it("lets a custom type be typed freely with its own format", () => {
    const spy = vi.fn();
    render(<Harness initial={{ kind: "film", label: "Dokumentarversion" }} spy={spy} />);
    fireEvent.change(screen.getByLabelText("Typ"), { target: { value: "custom" } });
    fireEvent.change(screen.getByLabelText("Eigener Typ"), { target: { value: "Reel" } });
    fireEvent.change(screen.getByLabelText("Format"), { target: { value: "reel" } });
    expect(spy).toHaveBeenLastCalledWith({ kind: "reel", label: "Reel" });
    expect(screen.getByLabelText("Typ")).toHaveValue("custom");
  });
});

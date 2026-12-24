import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import FilmView, { Film } from "./FilmView";

const films: Film[] = [
  { id: "h", kind: "highlight", label: "Highlightfilm", title: "The best of us", url: "abc" },
  { id: "d", kind: "film", label: "Dokumentarversion", title: "Our story in 30 minutes", url: "def" },
  { id: "c", kind: "film", label: "Highlight-Clip", title: "A little magic", url: "ghi" },
  { id: "r", kind: "reel", label: "Highlight-Reel", title: "Made for sharing", url: "jkl" },
];

describe("gallery film headlines", () => {
  it("keeps each custom headline with its player across film types", () => {
    render(<FilmView films={films} images={[]} t={(_, en) => en} />);
    for (const film of films) {
      const title = screen.getByRole("heading", { name: film.title, level: 3 });
      expect(title.parentElement?.querySelector("iframe")).toHaveAttribute("title", film.title);
    }
    expect(screen.getByText("Highlight reel")).toBeInTheDocument();
    expect(screen.getByText("Highlight clip")).toBeInTheDocument();
    expect(screen.getByText("Documentary edit")).toBeInTheDocument();
  });
});

import { fireEvent, render, screen } from "@testing-library/react";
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

  it("shows a still before a Dropbox film starts: its own preview, else the gallery's title image", () => {
    const url = "https://www.dropbox.com/scl/fi/abc/film.mp4?rlkey=k&dl=0";
    const { container } = render(<FilmView films={[
      { id: "a", kind: "highlight", title: "A", url, poster: "https://example.test/own.jpg" },
      { id: "b", kind: "film", title: "B", url },
    ]} images={[]} fallbackPoster="https://example.test/cover.jpg" t={(_, en) => en} />);
    const posters = [...container.querySelectorAll(".gf-poster img")].map((image) => image.getAttribute("src"));
    expect(posters).toEqual(["https://example.test/own.jpg", "https://example.test/cover.jpg"]);
    expect(container.querySelector("video")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "A - play" }));
    expect(container.querySelectorAll("video")).toHaveLength(1);
    expect(container.querySelector("video")).toHaveAttribute("poster", "https://example.test/own.jpg");
  });

  it("uses the gallery photo behind the play button for Wistia too and removes it on play", () => {
    const { container } = render(<FilmView films={[films[0]]} images={[]} fallbackPoster="https://example.test/cover.jpg" t={(de) => de} />);
    expect(container.querySelector(".gf-poster img")).toHaveAttribute("src", "https://example.test/cover.jpg");
    expect(container.querySelector("iframe")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "The best of us - abspielen" }));
    expect(container.querySelector(".gf-poster")).toBeNull();
    expect(container.querySelector("iframe")).toHaveAttribute("src", expect.stringContaining("autoPlay=true"));
  });

  it("uses photos only as thumbnails, not as decorative images between films", () => {
    const { container } = render(<FilmView films={[films[0]]} images={["https://example.test/photo.jpg"]} t={(_, en) => en} />);
    expect(container.querySelector(".gf-poster img")).toHaveAttribute("src", "https://example.test/photo.jpg");
    expect(container.querySelector(".gf-still")).toBeNull();
  });
});

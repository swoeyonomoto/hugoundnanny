import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ draw: vi.fn(), upload: vi.fn() }));
vi.mock("@/lib/gallery-posters", () => ({ filmPosterUrl: () => null, drawPoster: mocks.draw, uploadFilmPoster: mocks.upload }));
import FilmPosterField from "./FilmPosterField";

describe("film-frame preview saving", () => {
  it("explains a denied upload without claiming the frame could not be captured", async () => {
    mocks.draw.mockResolvedValue(new Blob(["frame"], { type: "image/jpeg" }));
    mocks.upload.mockRejectedValue(new Error("new row violates row-level security policy"));
    const onChange = vi.fn(), onMessage = vi.fn();
    render(<FilmPosterField film={{ id: "f1", kind: "film", title: "Our film", url: "https://www.dropbox.com/scl/fi/sample/film.mp4?rlkey=public" }} galleryId="g1" photos={[]} onChange={onChange} onMessage={onMessage} onUseAsCover={vi.fn()} isCover={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Moment aus dem Film" }));
    fireEvent.click(screen.getByRole("button", { name: "Diesen Moment verwenden" }));
    await waitFor(() => expect(onMessage).toHaveBeenCalledWith(expect.stringContaining("Upload-Berechtigung")));
    expect(mocks.draw).toHaveBeenCalled();
    expect(mocks.upload).toHaveBeenCalledWith("g1", "f1", expect.any(Blob));
    expect(onChange).not.toHaveBeenCalled();
  });
  it("uses a saved film frame as the gallery title and sharing image", () => {
    const poster = "https://storage.test/gallery-posters/g1/f1-frame.jpg";
    const onUseAsCover = vi.fn();
    render(<FilmPosterField film={{ id: "f1", kind: "film", title: "Our film", url: "https://www.dropbox.com/scl/fi/sample/film.mp4?rlkey=public", poster }} galleryId="g1" photos={[]} onChange={vi.fn()} onMessage={vi.fn()} onUseAsCover={onUseAsCover} isCover={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Als Titel- & Vorschaubild" }));
    expect(onUseAsCover).toHaveBeenCalledWith(poster);
  });
});

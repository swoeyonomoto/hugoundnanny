import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import GalleryTeaser from "./GalleryTeaser";

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it("starts a muted inline teaser and returns to the selected segment start", () => {
  render(<GalleryTeaser src="film.mp4" start={20} end={32} t={(_, en) => en} />);
  const video = screen.getByLabelText("Muted film teaser") as HTMLVideoElement;
  Object.defineProperty(video, "duration", { configurable: true, value: 90 });
  fireEvent.loadedMetadata(video);
  expect(video.muted).toBe(true);
  expect(video.autoplay).toBe(true);
  expect(video.playsInline).toBe(true);
  expect(video.currentTime).toBe(20);
  video.currentTime = 33;
  fireEvent.timeUpdate(video);
  expect(video.currentTime).toBe(20);
});

it("does not interrupt a seek already in progress", () => {
  render(<GalleryTeaser src="film.mp4" start={20} end={32} t={(_, en) => en} />);
  const video = screen.getByLabelText("Muted film teaser") as HTMLVideoElement;
  Object.defineProperty(video, "seeking", { configurable: true, value: true });
  video.currentTime = 0;
  fireEvent.timeUpdate(video);
  expect(video.currentTime).toBe(0);
});
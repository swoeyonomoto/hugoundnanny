import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import FilmGuidePlayer from './FilmGuidePlayer';
import { renderHook, waitFor } from '@testing-library/react';
import { useLookFilms } from '@/hooks/use-look-films';

const play = vi.fn(() => Promise.resolve()), pause = vi.fn();
beforeEach(() => { vi.clearAllMocks(); Object.defineProperty(HTMLMediaElement.prototype, 'play', { configurable: true, value: play }); Object.defineProperty(HTMLMediaElement.prototype, 'pause', { configurable: true, value: pause }); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const base = { active: true, start: 0, end: 6, holdLabel: 'Choose one to watch it', caption: '', whole: true, lang: 'en' as const, page: 'style', still: '/look-start.jpg', silent: true };
const film = (id: string) => `https://dl.dropboxusercontent.com/scl/fi/x/${id}.mp4`;
const video = () => screen.getByTestId('fg-video') as HTMLVideoElement;

it('nothing loads or plays before a choice: only the still with its label', () => {
  render(<FilmGuidePlayer {...base} src="" hold />);
  expect(video().getAttribute('src')).toBeNull();
  expect(play).not.toHaveBeenCalled();
  expect(screen.getByText('Choose one to watch it')).toBeInTheDocument();
  expect(screen.getByTestId('fg-still').style.backgroundImage).toContain('/look-start.jpg');
  expect(screen.queryByRole('button', { name: /sound/i })).toBeNull();
});
it('the still stays until the chosen film really plays, and only the last chosen film is loaded', () => {
  const view = render(<FilmGuidePlayer {...base} src="" hold />);
  view.rerender(<FilmGuidePlayer {...base} src={film('natural')} hold={false} />);
  view.rerender(<FilmGuidePlayer {...base} src={film('composed')} hold={false} />);
  view.rerender(<FilmGuidePlayer {...base} src={film('mix')} hold={false} />);
  expect(video().getAttribute('src')).toBe(film('mix'));
  expect(screen.getByTestId('fg-still').className).toBe('still');
  expect(screen.queryByText('Choose one to watch it')).toBeNull();
  fireEvent.playing(video());
  expect(screen.getByTestId('fg-still').className).toBe('still gone');
});
it('uses the film prepared in the background, then the film itself, then its own reel segment', () => {
  const fallback = { src: 'https://example.com/reel.mp4', start: 41.5, end: 44 };
  render(<FilmGuidePlayer {...base} src={film('composed')} preloaded="blob:ready-composed" fallback={fallback} hold={false} />);
  expect(video().getAttribute('src')).toBe('blob:ready-composed');
  fireEvent.error(video());
  expect(video().getAttribute('src')).toBe(film('composed'));
  fireEvent.error(video());
  expect(video().getAttribute('src')).toBe('https://example.com/reel.mp4');
  fireEvent.loadedMetadata(video());
  expect(video().currentTime).toBe(41.5);
  fireEvent.error(video());
  expect(video().getAttribute('src')).toBe('https://example.com/reel.mp4');
});
it('other pages keep their sound button', () => {
  render(<FilmGuidePlayer {...base} page="moments" still={undefined} silent={false} src="https://example.com/reel.mp4" hold={false} />);
  expect(screen.getByRole('button', { name: 'Sound on' })).toBeInTheDocument();
});
it('look films are prepared only on the look page and never when the browser saves data', async () => {
  const fetcher = vi.fn(async () => new Response(new Blob(['x']), { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  const made = vi.fn((_: Blob) => `blob:${made.mock.calls.length}`);
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: made }); Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
  const urls = [film('natural'), film('composed'), film('mix')];
  const hook = renderHook(({ on }) => useLookFilms(on, urls), { initialProps: { on: false } });
  expect(fetcher).not.toHaveBeenCalled();
  hook.rerender({ on: true });
  await waitFor(() => expect(Object.keys(hook.result.current)).toHaveLength(3));
  expect(fetcher).toHaveBeenCalledTimes(3);
  hook.rerender({ on: false }); hook.rerender({ on: true });
  await act(async () => {});
  expect(fetcher).toHaveBeenCalledTimes(3);
  hook.unmount();
  Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } });
  const saver = renderHook(() => useLookFilms(true, urls));
  await act(async () => {});
  expect(fetcher).toHaveBeenCalledTimes(3);
  expect(saver.result.current).toEqual({});
  Object.defineProperty(navigator, 'connection', { configurable: true, value: undefined });
});

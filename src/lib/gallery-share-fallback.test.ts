import { describe, expect, it, vi } from 'vitest';
import { pickGalleryImage } from '../../supabase/functions/gallery-share/pick-image';

const photo = (name: string, path = `/gallery/photos/${name}`) => ({ '.tag': 'file', name, path_lower: path });
const dependencies = (entries = [photo('IMG_10.jpg'), photo('IMG_2.jpg')]) => ({
  mediaUrl: (path: string) => path.startsWith('https://') ? path : `https://media.test/?path=${encodeURIComponent(path)}`,
  available: vi.fn(async (_url: string) => true),
  list: vi.fn(async (_path: string, _body: unknown) => ({ entries, has_more: false, cursor: '' })),
});

describe('gallery sharing image fallback', () => {
  it('uses the selected title image without listing the gallery', async () => {
    const deps = dependencies();
    expect(await pickGalleryImage({ cover_path: '/selected.jpg', dropbox_path: '/gallery' }, deps)).toBe(deps.mediaUrl('/selected.jpg'));
    expect(deps.list).not.toHaveBeenCalled();
  });
  it('automatically uses a naturally ordered photo from subfolders before film images', async () => {
    const deps = dependencies();
    expect(await pickGalleryImage({ dropbox_path: '/gallery', film_image_paths: ['/film.jpg'] }, deps)).toBe(deps.mediaUrl('/gallery/photos/IMG_2.jpg'));
    expect(deps.list).toHaveBeenCalledWith('/files/list_folder', { path: '/gallery', recursive: true, limit: 2000 });
  });
  it('finds photos beyond the initial page of folders', async () => {
    const deps = dependencies();
    deps.list.mockResolvedValueOnce({ entries: [], has_more: true, cursor: 'next' });
    expect(await pickGalleryImage({ dropbox_path: '/gallery' }, deps)).toBe(deps.mediaUrl('/gallery/photos/IMG_2.jpg'));
    expect(deps.list).toHaveBeenLastCalledWith('/files/list_folder/continue', { cursor: 'next' });
  });
  it('recovers from a moved cover and an unavailable first photo', async () => {
    const deps = dependencies();
    deps.available.mockResolvedValueOnce(false).mockResolvedValueOnce(false);
    expect(await pickGalleryImage({ cover_path: '/moved.jpg', dropbox_path: '/gallery' }, deps)).toBe(deps.mediaUrl('/gallery/photos/IMG_10.jpg'));
  });
  it('uses a film photo if the gallery has no photos or cannot be listed', async () => {
    const deps = dependencies([]);
    deps.list.mockRejectedValueOnce(new Error('unavailable'));
    expect(await pickGalleryImage({ dropbox_path: '/gallery', film_image_paths: ['/film.jpg'] }, deps)).toBe(deps.mediaUrl('/film.jpg'));
  });
  it('returns no gallery image only when no usable photo exists', async () => {
    const deps = dependencies([]);
    expect(await pickGalleryImage({ dropbox_path: '/gallery', film_image_paths: ['/film.mp4'] }, deps)).toBeNull();
  });
  it('uses an uploaded film frame chosen as the gallery title image', async () => {
    const deps = dependencies();
    const cover = 'https://storage.test/gallery-posters/g1/f1-frame.jpg';
    expect(await pickGalleryImage({ cover_path: cover, dropbox_path: '/gallery' }, deps)).toBe(cover);
    expect(deps.list).not.toHaveBeenCalled();
  });
  it('uses a film thumbnail when a film-only gallery has no title image', async () => {
    const deps = dependencies([]);
    const poster = 'https://storage.test/gallery-posters/g1/f1-frame.jpg';
    expect(await pickGalleryImage({ dropbox_path: '', films: [{ id: 'f1', poster }] }, deps)).toBe(poster);
  });
});

import { getDropboxToken } from '../_shared/dropbox-token.ts'
import { pickGalleryImage } from './pick-image.ts'
import { galleryShareSlug } from './share-slug.ts'
import { galleryShareTarget } from './share-target.ts'

// Serves a tiny HTML page for link previews (WhatsApp, iMessage, ...).
// It carries the couple's names + header photo as og tags, then opens the
// real gallery on https://hugo-nanny.de/gallery/<slug>.
// The browser never receives the Dropbox token; the preview image is served
// through the existing dropbox-media endpoint, which streams thumbnails.

const SITE = 'https://hugo-nanny.de'
const FALLBACK_IMAGE = 'https://trfmpmwkkzdemcbutbuk.supabase.co/storage/v1/object/public/hugoundnanny/Logo/Hugo_Nanny_Square.jpg'
const DBX_API = 'https://api.dropboxapi.com/2'

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => {
    switch (c) {
      case '&': return '&' + 'amp;'
      case '<': return '&' + 'lt;'
      case '>': return '&' + 'gt;'
      case '"': return '&' + 'quot;'
      default: return '&' + '#39;'
    }
  })
}

function mediaUrl(path: string): string {
  if (/^https:\/\//i.test(path)) return path
  const base = Deno.env.get('SUPABASE_URL') ?? 'https://trfmpmwkkzdemcbutbuk.supabase.co'
  return `${base}/functions/v1/dropbox-media?mode=thumb&size=w2048h1536&path=${encodeURIComponent(path)}`
}

async function dbxJson(path: string, body: unknown): Promise<any> {
  const res = await fetch(`${DBX_API}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await getDropboxToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) throw new Error(`Dropbox ${path} failed: ${res.status}`)
  return res.json()
}

async function pickImage(config: Record<string, unknown>): Promise<string | null> {
  return pickGalleryImage(config, {
    mediaUrl,
    list: dbxJson,
    available: async (url) => {
      const response = await fetch(url, { signal: AbortSignal.timeout(10000) })
      const ok = response.ok && Boolean(response.headers.get('content-type')?.startsWith('image/'))
      await response.body?.cancel()
      return ok
    },
  })
}

async function loadGallery(slug: string): Promise<Record<string, unknown> | null> {
  const url = Deno.env.get('SUPABASE_URL')
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !key) return null
  const res = await fetch(
    `${url}/rest/v1/gallery_configs?slug=eq.${encodeURIComponent(slug)}&select=*`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } },
  )
  if (!res.ok) return null
  const rows = await res.json()
  const row = Array.isArray(rows) ? rows[0] : null
  return row && row.active ? row : null
}

function html(slug: string, title: string, description: string, image: string, view: string | null): string {
  const target = galleryShareTarget(slug, view)
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image)}">
<meta http-equiv="refresh" content="0;url=${esc(target)}">
<link rel="canonical" href="${esc(target)}">
</head>
<body>
<p>Opening gallery … <a href="${esc(target)}">${esc(target)}</a></p>
<script>location.replace(${JSON.stringify(target)})</script>
</body>
</html>`
}

Deno.serve(async (req) => {
  const params = new URL(req.url).searchParams
  const slug = galleryShareSlug(req.url)
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return new Response(null, { status: 302, headers: { Location: SITE } })
  }
  const config = await loadGallery(slug)
  if (!config) {
    return new Response(null, { status: 302, headers: { Location: SITE } })
  }
  const names = String(config.couple_name ?? '').trim()
  const date = typeof config.wedding_date === 'string' ? config.wedding_date : ''
  const location = String(config.location ?? '').trim()
  const title = `${names} - Hochzeitsfotos & Film`
  const parts = [location, date ? new Date(date + 'T00:00:00Z').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }) : '']
    .filter(Boolean)
    .join(' · ')
  const description = parts || 'Die Galerie von Hugo + Nanny'
  const image = (await pickImage(config)) ?? FALLBACK_IMAGE
  return new Response(html(slug, title, description, image, params.get('view')), {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=120' },
  })
})

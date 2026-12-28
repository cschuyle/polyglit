import {fixturesEnabled} from './featureFlags';

// Where trove JSON lives (REACT_APP_TROVE_BASE_URL, set in frontend/.env): <base>/<trove id>.json.
const TROVE_BASE_URL = (import.meta.env.REACT_APP_TROVE_BASE_URL ?? '').trim().replace(/\/+$/, '');
// Trove JSON is always busted on every page load so data changes show up immediately.
const S3_CACHE_BUSTER = Date.now();
// Images are busted only when this is set manually; bump it when publishing new S3 images.
const IMAGE_CACHE_BUSTER = (import.meta.env.REACT_APP_IMAGE_CACHE_BUSTER ?? '').trim();

/** Appends the manual image cache-buster (REACT_APP_IMAGE_CACHE_BUSTER) to an image URL when set. */
export function bustImageUrl(url: string | undefined | null): string {
  if (!url) {
    return url ?? '';
  }
  if (!IMAGE_CACHE_BUSTER) {
    return url;
  }
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}v=${encodeURIComponent(IMAGE_CACHE_BUSTER)}`;
}

/** Trove JSON URL: S3 in production, `/fixtures/public/...` when REACT_APP_USE_FIXTURES_FLAG is used with `npm start`. */
export function trovePublicJson(filename: string): string {
  if (!fixturesEnabled()) {
    if (!TROVE_BASE_URL) {
      console.error('[polyglit] REACT_APP_TROVE_BASE_URL is not set. No troves will load.');
    }
    const s3Url = `${TROVE_BASE_URL}/${filename}?${S3_CACHE_BUSTER}`;
    console.log('Using S3 URL: %s', s3Url);
    return s3Url;
  }
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const prefix = base.endsWith('/') ? base.slice(0, -1) : base;
  const localFile = `${prefix}/fixtures/public/${filename}`;
  console.log('Using local fixture: %s', localFile);
  return localFile;
}

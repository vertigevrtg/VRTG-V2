// Native app opening is delegated to each platform's verified HTTPS link.
// Browsers and in-app browsers may keep these links on the web; no timer or
// custom-scheme fallback can reliably detect installation from a web page.
export const streamingPlatforms = Object.freeze({
  spotify: { host: 'open.spotify.com', path: /^\/track\/[A-Za-z0-9]{22}$/ },
  apple_music: { host: 'music.apple.com', path: /^\/[a-z]{2}\/album\/[^/]+\/\d+$/ },
  deezer: { host: 'www.deezer.com', path: /^\/track\/\d+$/ },
  youtube_music: { host: 'music.youtube.com', path: /^\/watch$/ }
});

export function streamingDestination(link) {
  const platform = link.dataset.platform;
  const rule = streamingPlatforms[platform];
  if (!rule) return null;
  let url;
  try { url = new URL(link.href); } catch { return null; }
  if (url.protocol !== 'https:' || url.host !== rule.host || !rule.path.test(url.pathname)) return null;
  if (platform === 'apple_music' && !/^\d+$/.test(url.searchParams.get('i') || '')) return null;
  if (platform === 'youtube_music' && !/^[A-Za-z0-9_-]{11}$/.test(url.searchParams.get('v') || '')) return null;
  return { platform, url: url.href };
}

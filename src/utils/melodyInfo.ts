import { MelodyInfo, MelodyLink } from '../api/melodies';

export const MAX_ABOUT_LENGTH = 5000;
export const MAX_LYRICS_LENGTH = 10000;
export const MAX_TRANSCRIBED_BY_LENGTH = 200;
export const MAX_LINKS = 10;
export const MAX_LINK_NAME_LENGTH = 200;
const MAX_URL_LENGTH = 1000;

// The same rule the server applies: an absolute http(s) link to a public site,
// without a login in it. "youtube.com/..." typed without https:// is accepted.
// Returns the normalized URL, or null when the link can't be used.
export const cleanUrl = (value: string): string | null => {
  let text = value.trim();
  if (!text || text.length > MAX_URL_LENGTH || /\s/.test(text)) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(text)) text = `https://${text}`;
  let url: URL;
  try {
    url = new URL(text);
  } catch (error) {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (!host.includes('.') || /^[\d.]+$/.test(host) || host.startsWith('[') || host.endsWith('.local')) return null;
  return url.toString();
};

// A form row the user left empty
export const isEmptyLink = (link: MelodyLink) => !link.url.trim() && !link.name.trim();

// What is sent to the server: trimmed text, no empty rows, links normalized.
// Returns the index of the first bad link instead when there is one.
export const prepareInfo = (info: MelodyInfo): MelodyInfo | { badLink: number } => {
  const links: MelodyLink[] = [];
  const rows = info.links ?? [];
  for (let index = 0; index < rows.length; index++) {
    const link = rows[index];
    if (isEmptyLink(link)) continue;
    const url = cleanUrl(link.url);
    if (!url) return { badLink: index };
    links.push({ type: link.type, name: link.name.trim(), url });
  }
  const text = (value?: string) => value?.trim() || undefined;
  return {
    about: text(info.about),
    lyrics: text(info.lyrics),
    type: info.type || undefined,
    transcribedBy: text(info.transcribedBy),
    links,
  };
};

export const hasInfo = (info?: MelodyInfo) =>
  !!info && !!(info.about || info.lyrics || info.type || info.transcribedBy || info.links?.length);

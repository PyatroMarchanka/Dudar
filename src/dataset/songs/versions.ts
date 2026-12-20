import { BagpipeTypes } from '../../interfaces';
import { Song, SongVersion, VersionLevel } from './interfaces';

// The URL query parameter that picks a version: /app/play/<id>?v=<version _id>
export const versionParam = 'v';

export interface VersionOption {
  // '' for the song's default version
  id: string;
  // Absent on the default version without a label: shown as "Basic"
  label?: string;
  author?: string;
  level?: VersionLevel;
  // The bagpipes it is for
  bagpipes?: BagpipeTypes[];
}

export const hasVersions = (song: Song | null | undefined) => !!song?.versions?.length;

// Every version of a song, the default one first
export const getVersionOptions = (song: Song): VersionOption[] =>
  [
    { id: '', label: song.versionLabel, author: song.versionAuthor, level: song.versionLevel },
    ...(song.versions ?? []).map((version) => ({
      id: version._id,
      label: version.label,
      author: version.author,
      level: version.level,
      bagpipes: versionBagpipes(song, version._id),
    })),
  ].map((option, index) => (index === 0 ? { ...option, bagpipes: versionBagpipes(song, '') } : option));

export const findVersion = (song: Song, versionId: string | null | undefined): SongVersion | undefined =>
  versionId ? song.versions?.find((version) => version._id === versionId) : undefined;

// The song as it plays in one of its versions: the version's notes, tempo and
// time signature over the song's shared fields. The default version (or an
// unknown id) gives back the song itself, so nothing changes for songs without versions.
export const songWithVersion = (song: Song, versionId: string | null | undefined): Song => {
  const version = findVersion(song, versionId);
  if (!version) return song.activeVersionId ? { ...song, activeVersionId: undefined } : song;

  return {
    ...song,
    pathName: version.pathName,
    source: version.source,
    sourceMelodyId: version.sourceMelodyId,
    melody: version.melody,
    timeSignature: version.timeSignature,
    originalTempo: version.originalTempo,
    transcribedBy: version.transcribedBy,
    activeVersionId: version._id,
  };
};

export const readVersionParam = (search: string) => new URLSearchParams(search).get(versionParam) || undefined;

// The search part of a URL that plays `versionId` ('' or undefined: the default version)
export const versionSearch = (versionId?: string) =>
  versionId ? `?${versionParam}=${encodeURIComponent(versionId)}` : '';

// --- Versions per bagpipe ---------------------------------------------------
// Each version (the song's own notes too, the "main" version, id '') is for its own
// bagpipes. On each bagpipe one version is basic: it opens by default there. The others
// for that bagpipe are additional. Older songs have no such fields: every version is
// for the song's bagpipes and the main version is basic. The server keeps the same rules
// (dudahero-server src/utils/songBagpipes.ts).

// How the server names the song's own notes in basicVersions
export const MAIN_VERSION = 'main';

const unique = <T>(list: T[]) => list.filter((item, index) => list.indexOf(item) === index);

export const mainBagpipes = (song: Song): BagpipeTypes[] => unique(song.mainBagpipes ?? song.bagpipesToPlay ?? []);

// The bagpipes of a version ('' = the main version)
export const versionBagpipes = (song: Song, versionId: string): BagpipeTypes[] => {
  if (!versionId) return mainBagpipes(song);
  const version = findVersion(song, versionId);
  return version ? unique(version.bagpipesToPlay ?? mainBagpipes(song)) : [];
};

// Every bagpipe that has a version of the song, the main version's first
export const songBagpipes = (song: Song): BagpipeTypes[] =>
  unique([...mainBagpipes(song), ...(song.versions ?? []).flatMap((version) => versionBagpipes(song, version._id))]);

// The basic version on a bagpipe: '' for the main version, a version id, or undefined
// when the song has no version for that bagpipe
export const basicVersionId = (song: Song, bagpipe: BagpipeTypes): string | undefined => {
  const fits = (id: string) => versionBagpipes(song, id).includes(bagpipe);
  const stored = song.basicVersions?.[bagpipe];
  if (stored !== undefined) {
    const id = stored === MAIN_VERSION ? '' : stored;
    if ((id === '' || findVersion(song, id)) && fits(id)) return id;
  }
  if (fits('')) return '';
  return (song.versions ?? []).find((version) => fits(version._id))?._id;
};

// The versions for a bagpipe, the basic one first
export const getVersionOptionsForBagpipe = (song: Song, bagpipe: BagpipeTypes): VersionOption[] => {
  const basic = basicVersionId(song, bagpipe);
  const options = getVersionOptions(song).filter((option) => option.bagpipes?.includes(bagpipe));
  return [...options.filter((option) => option.id === basic), ...options.filter((option) => option.id !== basic)];
};

// The version to play on a bagpipe: the one asked for in the link if it is for this
// bagpipe, else the bagpipe's basic one. A song with no version for the bagpipe keeps
// the one asked for (the screen says the song isn't for this bagpipe).
export const pickVersionId = (song: Song, bagpipe: BagpipeTypes, requested?: string): string | undefined => {
  const basic = basicVersionId(song, bagpipe);
  if (basic === undefined) return requested === MAIN_VERSION ? undefined : requested;
  // 'main' asks for the song's own notes where another version is basic
  const asked = !requested || requested === MAIN_VERSION ? '' : requested;
  if (
    requested !== undefined &&
    (asked === '' || findVersion(song, asked)) &&
    versionBagpipes(song, asked).includes(bagpipe)
  ) {
    return asked || undefined;
  }
  return basic || undefined;
};

// The version the link asks for exists but is for other bagpipes only: their list, else undefined
export const requestedVersionBagpipes = (
  song: Song,
  bagpipe: BagpipeTypes,
  requested?: string
): BagpipeTypes[] | undefined => {
  if (!requested || !findVersion(song, requested)) return undefined;
  const bagpipes = versionBagpipes(song, requested);
  return bagpipes.includes(bagpipe) ? undefined : bagpipes;
};

// A link to the version played: the basic version on the bagpipe needs no `v`, so the
// link still works if the basic one changes later
export const shareVersionId = (song: Song, bagpipe: BagpipeTypes): string | undefined =>
  versionParamFor(song, bagpipe, song.activeVersionId ?? '');

// The `v` value that plays a version ('' = main) on a bagpipe: none for its basic version
export const versionParamFor = (song: Song, bagpipe: BagpipeTypes, versionId: string): string | undefined => {
  const basic = basicVersionId(song, bagpipe);
  if (versionId === (basic ?? '')) return undefined;
  return versionId || MAIN_VERSION;
};

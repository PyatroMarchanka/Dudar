import { Song } from './interfaces';
import { BagpipeTypes } from '../../interfaces';
import {
  basicVersionId,
  getVersionOptions,
  getVersionOptionsForBagpipe,
  MAIN_VERSION,
  pickVersionId,
  readVersionParam,
  requestedVersionBagpipes,
  songBagpipes,
  songWithVersion,
  versionBagpipes,
  versionParamFor,
  versionSearch,
} from './versions';

const song = {
  _id: 's1',
  id: 'belarusian_Test',
  name: 'Test',
  type: 'belarusian',
  bagpipesToPlay: [],
  timeSignature: '2/4',
  pathName: 'belarusian/test.mid',
  labels: [],
  links: [],
  originalTempo: 200,
  transcribedBy: 'A',
  stats: { views: 0, likes: 0, lastViewed: new Date(0) },
  versions: [
    {
      _id: 'v1',
      label: 'Ornamented',
      author: 'Piper',
      level: 'advanced',
      pathName: 'melody/s1/v1',
      source: 'melody',
      timeSignature: '6/8',
      originalTempo: 300,
    },
  ],
} as unknown as Song;

describe('song versions', () => {
  it('keeps the song as it is for the default version or an unknown id', () => {
    expect(songWithVersion(song, undefined)).toBe(song);
    expect(songWithVersion(song, 'nope')).toBe(song);
  });

  it('plays a version with its own notes over the shared fields', () => {
    const played = songWithVersion(song, 'v1');
    expect(played).toMatchObject({
      _id: 's1',
      name: 'Test',
      pathName: 'melody/s1/v1',
      source: 'melody',
      timeSignature: '6/8',
      originalTempo: 300,
      transcribedBy: undefined,
      activeVersionId: 'v1',
    });
    expect(songWithVersion(played, undefined).activeVersionId).toBeUndefined();
  });

  it('lists the default version first', () => {
    expect(getVersionOptions(song).map((option) => option.id)).toEqual(['', 'v1']);
  });

  it('reads and writes the URL parameter', () => {
    expect(readVersionParam('?v=v1')).toBe('v1');
    expect(readVersionParam('')).toBeUndefined();
    expect(versionSearch('v1')).toBe('?v=v1');
    expect(versionSearch(undefined)).toBe('');
  });
});

describe('versions per bagpipe', () => {
  const multi = {
    ...song,
    bagpipesToPlay: ['bd', 'ghb', 'pl'],
    mainBagpipes: ['bd', 'pl'],
    basicVersions: { bd: 'main', pl: 'main', ghb: 'v2' },
    versions: [
      { ...song.versions![0], _id: 'v1', bagpipesToPlay: ['bd'] },
      { ...song.versions![0], _id: 'v2', label: 'Highland', bagpipesToPlay: ['ghb'] },
    ],
  } as unknown as Song;

  it('treats older songs as one set of bagpipes with the main version basic', () => {
    const old = { ...song, bagpipesToPlay: ['bd', 'pl'] } as unknown as Song;
    expect(songBagpipes(old)).toEqual(['bd', 'pl']);
    expect(versionBagpipes(old, 'v1')).toEqual(['bd', 'pl']);
    expect(basicVersionId(old, BagpipeTypes.Polish)).toBe('');
    expect(basicVersionId(old, BagpipeTypes.Highlander)).toBeUndefined();
  });

  it('opens the basic version of the bagpipe, or the asked one if it is for it', () => {
    expect(pickVersionId(multi, BagpipeTypes.BelarusianTraditionalDuda)).toBeUndefined();
    expect(pickVersionId(multi, BagpipeTypes.Highlander)).toBe('v2');
    expect(pickVersionId(multi, BagpipeTypes.BelarusianTraditionalDuda, 'v1')).toBe('v1');
    // v2 is for the Highlander only
    expect(pickVersionId(multi, BagpipeTypes.BelarusianTraditionalDuda, 'v2')).toBeUndefined();
    expect(requestedVersionBagpipes(multi, BagpipeTypes.BelarusianTraditionalDuda, 'v2')).toEqual(['ghb']);
  });

  it('lists only the versions of the bagpipe, the basic one first', () => {
    expect(getVersionOptionsForBagpipe(multi, BagpipeTypes.BelarusianTraditionalDuda).map((o) => o.id)).toEqual([
      '',
      'v1',
    ]);
    expect(getVersionOptionsForBagpipe(multi, BagpipeTypes.Highlander).map((o) => o.id)).toEqual(['v2']);
  });

  it('puts the version in a link only when it is not the basic one', () => {
    expect(versionParamFor(multi, BagpipeTypes.Highlander, 'v2')).toBeUndefined();
    expect(versionParamFor(multi, BagpipeTypes.BelarusianTraditionalDuda, 'v1')).toBe('v1');
    const mainNotBasic = { ...multi, basicVersions: { ...multi.basicVersions, bd: 'v1' } } as Song;
    expect(versionParamFor(mainNotBasic, BagpipeTypes.BelarusianTraditionalDuda, '')).toBe(MAIN_VERSION);
    expect(pickVersionId(mainNotBasic, BagpipeTypes.BelarusianTraditionalDuda, MAIN_VERSION)).toBeUndefined();
    expect(pickVersionId(mainNotBasic, BagpipeTypes.BelarusianTraditionalDuda)).toBe('v1');
  });
});

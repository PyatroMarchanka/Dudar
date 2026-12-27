import { songPlayerHref, Song, Site } from '../../edge/songs';

const site: Site = { name: 'Duda Hero', url: 'https://dudahero.org', noun: 'bagpipe', isProduction: true };
const song = (bagpipesToPlay: string[]): Song => ({ id: 'krzesany', name: 'Krzesany', type: 'polish', bagpipesToPlay });

describe('songPlayerHref', () => {
  it('opens a Koza-only song on the Koza', () => {
    expect(songPlayerHref(song(['tc']), site)).toBe('/app/play/krzesany?bagpipe=tc');
  });

  it('keeps the visitor’s bagpipe for a song on the Belarusian duda', () => {
    expect(songPlayerHref(song(['pl', 'bd']), site)).toBe('/app/play/krzesany');
  });

  it('keeps the version', () => {
    expect(songPlayerHref(song(['pl']), site, 'v1')).toBe('/app/play/krzesany?v=v1&bagpipe=pl');
  });
});

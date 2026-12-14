import { parseBagpipeParam, withBagpipeParam } from './sharedBagpipe';
import { BagpipeTypes } from '../interfaces';

describe('shared bagpipe link', () => {
  it('adds the instrument and keeps other parameters', () => {
    expect(withBagpipeParam('https://dudahero.org/app/play/song-1?v=2', BagpipeTypes.Highlander)).toBe(
      'https://dudahero.org/app/play/song-1?v=2&bagpipe=ghb'
    );
  });

  it('reads known instruments only', () => {
    expect(parseBagpipeParam('?bagpipe=pl')).toBe(BagpipeTypes.Polish);
    expect(parseBagpipeParam('?bagpipe=nope')).toBeUndefined();
    expect(parseBagpipeParam('?v=2')).toBeUndefined();
  });
});

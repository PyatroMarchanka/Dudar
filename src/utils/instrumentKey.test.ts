import { keyForInstrument } from './instrumentKey';
import { BagpipeTypes } from '../interfaces';

describe('keyForInstrument', () => {
  it('moves other keys to B flat on the Polish bagpipe', () => {
    expect(keyForInstrument(BagpipeTypes.Polish, 0)).toBe(1);
    expect(keyForInstrument(BagpipeTypes.Polish, -5)).toBe(1);
  });

  it('keeps B and B flat in any octave', () => {
    [2, 1, -10, -11].forEach((transpose) => expect(keyForInstrument(BagpipeTypes.Polish, transpose)).toBe(transpose));
  });

  it('keeps the triple-chanter bagpipe in F', () => {
    expect(keyForInstrument(BagpipeTypes.TripleChanter, 0)).toBe(-4);
    expect(keyForInstrument(BagpipeTypes.TripleChanter, 1)).toBe(-4);
    expect(keyForInstrument(BagpipeTypes.TripleChanter, 8)).toBe(8);
  });

  it('keeps the Gajdy śląskie in low E flat, in its octave', () => {
    expect(keyForInstrument(BagpipeTypes.Silesian, 0)).toBe(-6);
    expect(keyForInstrument(BagpipeTypes.Silesian, 5)).toBe(-6);
    expect(keyForInstrument(BagpipeTypes.Silesian, 6)).toBe(-6);
    expect(keyForInstrument(BagpipeTypes.Silesian, -6)).toBe(-6);
  });

  it('leaves other bagpipes alone', () => {
    expect(keyForInstrument(BagpipeTypes.Highlander, 0)).toBe(0);
  });
});

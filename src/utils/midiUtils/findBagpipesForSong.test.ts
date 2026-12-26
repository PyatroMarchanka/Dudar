import { Midi } from '@tonejs/midi';
import { BagpipeTypes } from '../../interfaces';
import { findBagpipesForSong, hasSimultaneousNotes } from './findBagpipesForSong';

// Notes as [midi pitch, start, length] in 8ths (ppq 480)
const melody = (notes: [number, number, number][]) => {
  const midi = new Midi();
  const track = midi.addTrack();
  notes.forEach(([pitch, start, length]) =>
    track.addNote({ midi: pitch, ticks: start * 240, durationTicks: length * 240 })
  );
  return midi;
};

// A Koza tune written in A: A4 is f1, B4..F#5 are g1..d2
const kozaTune: [number, number, number][] = [
  [71, 0, 1],
  [73, 1, 1],
  [76, 2, 1],
  [78, 3, 1],
];

describe('findBagpipesForSong', () => {
  it('finds the Koza for a tune in its scale', () => {
    expect(findBagpipesForSong(melody(kozaTune))).toContain(BagpipeTypes.TripleChanter);
  });

  it('gives a tune with two notes at once only to the Koza', () => {
    // f1 held under the melody
    const midi = melody([[69, 0, 4], ...kozaTune]);
    expect(hasSimultaneousNotes(midi)).toBe(true);
    expect(findBagpipesForSong(midi)).toEqual([BagpipeTypes.TripleChanter]);
  });

  it('gives the Koza no tune with two melody notes at once', () => {
    // g1 and a1 together: both on the melody bore
    expect(findBagpipesForSong(melody([[71, 0, 2], [73, 0, 2], ...kozaTune]))).toEqual([]);
  });

  it('gives the Koza no tune with three notes at once', () => {
    expect(findBagpipesForSong(melody([[69, 0, 2], [71, 0, 2], [73, 0, 2]]))).toEqual([]);
  });

  it('keeps a tune for other bagpipes when one note only runs a little into the next', () => {
    const midi = melody([
      [69, 0, 1.1],
      [71, 1, 1.1],
      [73, 2, 1],
    ]);
    expect(hasSimultaneousNotes(midi)).toBe(false);
    expect(findBagpipesForSong(midi)).toContain(BagpipeTypes.BelarusianNONTraditionalDuda);
  });
});

describe('ABC melodies with two notes at once', () => {
  // abcToMidi and the bagpipe keys, as findBagpipesForMelody checks an ABC melody
  const { abcToMidi } = require('./abcToMidi');
  const { notesMaps } = require('../../dataset/bagpipesNotesMaps');
  const { convertNoteToMidiPitch } = require('./noteUtils');
  const { keyForInstrument } = require('../instrumentKey');
  const bagpipesFor = (abc: string) =>
    Object.values(BagpipeTypes).filter((bagpipeType) => {
      const playableNotes = Object.keys(notesMaps[bagpipeType]).map((note) => convertNoteToMidiPitch(note));
      const { buffer } = abcToMidi(abc, { instrument: { transpose: keyForInstrument(bagpipeType, 0), playableNotes } });
      return findBagpipesForSong(new Midi(buffer)).includes(bagpipeType);
    });
  const head = 'X:1\nT:Koza\nM:2/4\nL:1/8\nK:F\n';

  it('plays an F Lydian tune on the Koza', () => {
    expect(bagpipesFor(head + '|:FAcA|=Bcdc|AGA=B|c2A2|F4:|')).toContain(BagpipeTypes.TripleChanter);
  });

  it('keeps a tune with f1 under the melody for the Koza only', () => {
    expect(bagpipesFor(head + '|:[F4A4][F=B][Fc][Fd][Fc]|[F2A2][F2G2]|cdcA|F4:|')).toEqual([BagpipeTypes.TripleChanter]);
  });

  it('plays no tune with two melody notes at once', () => {
    expect(bagpipesFor(head + '|:[F2A2][G2=B2]|cdcA|F4:|')).toEqual([]);
  });
});

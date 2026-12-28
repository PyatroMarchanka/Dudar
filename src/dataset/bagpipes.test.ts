import { BagpipeTypes } from '../interfaces';
import { activeNoteNames, bagpipes, getNoteVelocity } from './bagpipes';

describe('getNoteVelocity', () => {
  const softened = [
    BagpipeTypes.BelarusianTraditionalDuda,
    BagpipeTypes.BelarusianNONTraditionalDuda,
    BagpipeTypes.BelarusianOpenDuda,
    BagpipeTypes.Polish,
    BagpipeTypes.Silesian,
  ];

  it.each(softened)('goes from 50%% on the lowest note to 100%% on the top note of %s', (type) => {
    const notes = Object.keys(bagpipes[type].notesMap);
    const velocities = notes.map((note) => getNoteVelocity(type, note));
    expect(velocities[0]).toBe(0.5);
    expect(velocities[velocities.length - 1]).toBe(1);
    velocities.slice(1).forEach((v, i) => expect(v).toBeGreaterThan(velocities[i]));
  });

  it('plays other bagpipes and unknown notes at full velocity', () => {
    expect(getNoteVelocity(BagpipeTypes.Highlander, 'G4')).toBe(1);
    expect(getNoteVelocity(BagpipeTypes.Polish, 'C3')).toBe(1);
  });
});

describe('activeNoteNames', () => {
  const koza = BagpipeTypes.TripleChanter;

  it('fingers f1 with the melody note sounding over it', () => {
    expect(activeNoteNames(koza, { note: 'B', octave: 4, chord: ['A4'] })).toEqual(['B4', 'A4']);
    expect(activeNoteNames(koza, { note: 'A', octave: 4, chord: ['C#5'] })).toEqual(['A4', 'C#5']);
  });

  it('never fingers two melody notes together', () => {
    expect(activeNoteNames(koza, { note: 'B', octave: 4, chord: ['C#5'] })).toEqual(['B4']);
  });

  it('fingers one note on other bagpipes', () => {
    expect(activeNoteNames(BagpipeTypes.Polish, { note: 'B', octave: 4, chord: ['A4'] })).toEqual(['B4']);
  });
});

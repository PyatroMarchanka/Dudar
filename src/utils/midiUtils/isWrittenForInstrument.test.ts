import { Midi } from '@tonejs/midi';
import { BagpipeTypes } from '../../interfaces';
import { isWrittenForInstrument } from './isWrittenForInstrument';

const melody = (notes: number[]) => {
  const midi = new Midi();
  const track = midi.addTrack();
  notes.forEach((note, index) => track.addNote({ midi: note, ticks: index * 480, durationTicks: 480 }));
  return midi;
};

describe('isWrittenForInstrument', () => {
  it('keeps a whistle tune that starts above the low tonic where it is written', () => {
    // D5 E5 F#5 A5 B5: a tune on G for a D whistle, written in A
    expect(isWrittenForInstrument(melody([74, 76, 78, 81, 83]), BagpipeTypes.TinWhistle)).toBe(true);
  });

  it('moves a file with notes the instrument has not got', () => {
    // D4 is under the whistle's lowest A4
    expect(isWrittenForInstrument(melody([62, 69, 71]), BagpipeTypes.TinWhistle)).toBe(false);
  });

  it('says no for a file without notes', () => {
    expect(isWrittenForInstrument(new Midi(), BagpipeTypes.TinWhistle)).toBe(false);
  });
});

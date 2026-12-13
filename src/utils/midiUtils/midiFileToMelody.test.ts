import fs from 'fs';
import path from 'path';
import { Midi } from '@tonejs/midi';
import { BagpipeTypes } from '../../interfaces';
import { MidiFileError, midiFileToMelody } from './midiFileToMelody';

// catalogMelody imports the API client, which jest can't load (ESM axios)
jest.mock('../../api/songClient', () => ({ songApi: {} }));

const toArrayBuffer = (bytes: Uint8Array) => {
  const buffer = new ArrayBuffer(bytes.length);
  new Uint8Array(buffer).set(bytes);
  return buffer;
};

const makeMidi = (pitches: number[], meter?: [number, number]) => {
  const midi = new Midi();
  if (meter) midi.header.timeSignatures.push({ ticks: 0, timeSignature: meter });
  midi.header.setTempo(120);
  const track = midi.addTrack();
  track.name = 'Test tune';
  pitches.forEach((midiPitch, index) => track.addNote({ midi: midiPitch, ticks: index * 480, durationTicks: 480 }));
  return toArrayBuffer(midi.toArray());
};

const codeOf = (run: () => unknown) => {
  try {
    run();
  } catch (error) {
    return error instanceof MidiFileError ? error.code : 'other';
  }
  return undefined;
};

describe('midiFileToMelody', () => {
  it('turns a playable file into a roll melody', () => {
    // A minor scale from A4
    const result = midiFileToMelody(
      makeMidi([69, 71, 72, 74, 76], [3, 4]),
      'tune.mid',
      BagpipeTypes.BelarusianTraditionalDuda
    );
    expect(result.title).toBe('Test tune');
    expect(result.bagpipes.length).toBeGreaterThan(0);
    expect(result.roll.notes).toHaveLength(5);
    expect(result.roll.timeSignature).toBe('3/4');
    expect(result.bagpipes).toContain(result.roll.bagpipeType);
  });

  it('plays a catalog file', () => {
    const dir = path.join(process.cwd(), 'public', 'midi');
    const genre = fs
      .readdirSync(dir)
      .find((name) => name !== 'common' && fs.statSync(path.join(dir, name)).isDirectory())!;
    const file = fs.readdirSync(path.join(dir, genre)).find((name) => name.toLowerCase().endsWith('.mid'))!;
    const result = midiFileToMelody(
      toArrayBuffer(fs.readFileSync(path.join(dir, genre, file))),
      file,
      BagpipeTypes.BelarusianTraditionalDuda
    );
    expect(result.bagpipes.length).toBeGreaterThan(0);
  });

  it('falls back to 4/4 for a meter the editor lacks', () => {
    expect(
      midiFileToMelody(makeMidi([69, 71], [2, 2]), 'a.mid', BagpipeTypes.BelarusianTraditionalDuda).roll.timeSignature
    ).toBe('4/4');
  });

  it('rejects notes no bagpipe can play', () => {
    expect(
      codeOf(() => midiFileToMelody(makeMidi([60, 61, 96, 100]), 'wide.mid', BagpipeTypes.BelarusianTraditionalDuda))
    ).toBe('noBagpipe');
  });

  it('rejects a file that is not MIDI', () => {
    expect(
      codeOf(() =>
        midiFileToMelody(
          toArrayBuffer(Uint8Array.from('hello', (char) => char.charCodeAt(0))),
          'x.mid',
          BagpipeTypes.BelarusianTraditionalDuda
        )
      )
    ).toBe('unreadable');
  });

  it('rejects a file without notes', () => {
    expect(codeOf(() => midiFileToMelody(makeMidi([]), 'empty.mid', BagpipeTypes.BelarusianTraditionalDuda))).toBe(
      'unreadable'
    );
  });

  it('moves a melody in G up to A and keeps G as its key', () => {
    // G major scale from G4
    const result = midiFileToMelody(makeMidi([67, 69, 71, 72, 74]), 'g.mid', BagpipeTypes.BelarusianTraditionalDuda, 7);
    expect(result.roll.notes.map(([pitch]) => pitch)).toEqual([69, 71, 73, 74, 76]);
    expect(result.roll.tonic).toBe(7);
  });

  it('moves a melody in D down to A', () => {
    const result = midiFileToMelody(makeMidi([74, 76, 78]), 'd.mid', BagpipeTypes.BelarusianTraditionalDuda, 2);
    expect(result.roll.notes.map(([pitch]) => pitch)).toEqual([69, 71, 73]);
    expect(result.roll.tonic).toBe(2);
  });

  it('keeps a melody in A as it is', () => {
    const result = midiFileToMelody(makeMidi([69, 71]), 'a.mid', BagpipeTypes.BelarusianTraditionalDuda, 9);
    expect(result.roll.notes.map(([pitch]) => pitch)).toEqual([69, 71]);
    expect(result.roll.tonic).toBe(9);
  });
});

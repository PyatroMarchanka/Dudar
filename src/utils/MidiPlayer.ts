import MidiPlayerLib from "midi-player-js";
import { Midi } from "@tonejs/midi";
import {
  getDroneLength,
  loadSampler,
  playNote,
  // samplerPlayDrumLoop,
  stopNote,
} from "./midiUtils/sampler";
import { midiNumbersToNotes } from "./midiUtils/notesToMidiNumbers";
import { convertMidiPitchToNote } from "./midiUtils/noteUtils";
import { bagpipes, getNoteVelocity } from "../dataset/bagpipes";
import { BagpipeTypes, SharpNotesEnum } from "../interfaces";
import { TimeSignatures } from "../dataset/songs/interfaces";
import { isFluteInstrument } from "../brand";
import { getVisualDelayMs } from "./audioSync";
import { registerAudioContextRef } from "./audioContext";
import { logNoteOff, logNoteOn, logPlayback } from "./playbackDebug";

// Called with the note-on event, and the chanter notes sounding at that moment
// (the note itself included)
export type MidiNoteHandler = (event: MidiEvent, soundingNotes: number[]) => void;
export type PlaybackProgressHandler = (
  percent: number,
  time: number,
  timeRemaining: number
) => void;
export type NotesMovingHandler = (tick: number) => void;
export type SetTransposeType = (num: number, isPlaying: boolean) => void;

export interface MidiEvent {
  byteIndex?: number;
  delta?: number;
  name?: "End of Track" | "Note on" | "Note off" | "Sequence/Track Name";
  tick?: number;
  track?: number;
  channel?: number;
  noteName?: SharpNotesEnum;
  noteNumber?: number;
  velocity?: number;
}

var Player = new MidiPlayerLib.Player(function (event: any) {});
Player.on("fileLoaded", function () {});
Player.on("playing", function (currentTick: any) {});
Player.on("midiEvent", function (event: any) {});
Player.on("endOfFile", function () {
  Player.stop();
});

const bagpipeChanter = 1166;
const metronomeTick = 1219;
const drone = 731;

export const instruments = [bagpipeChanter, metronomeTick, drone];

const clickSoundWaitMs = 3000;

export class MidiPlayer {
  playRef: any;
  bpm: number = 80;
  midiData: Midi | null = null;
  envelopes: { [key: string]: any };
  transpose: number = 0;
  droneNote: number = 57;
  metronom: boolean = true;
  isSilentMode: boolean = false;
  bagpipeType: BagpipeTypes;
  loopData = { startLoopTicks: 0, endLoopTicks: 0, loopBars: 1 };
  loop: boolean = false;
  // True once a wrapping loop has played through the end of the track and
  // is now replaying from tick 0, waiting to reach the overflow point.
  loopWrapped: boolean = false;
  timeSignature: TimeSignatures = "4/4";
  barLength = 1;
  isPlaying = false;
  handleNotesMoving?: NotesMovingHandler;
  handleProgress?: PlaybackProgressHandler;
  // Chanter notes sounding now, in the order they started
  soundingNotes = new Set<number>();
  // Visual updates waiting for their sound to reach the speakers.
  visualTimers = new Set<ReturnType<typeof setTimeout>>();

  constructor(
    playRef: any,
    bpm: number,
    metronom: boolean,
    loopBars: number,
    bagpipeType: BagpipeTypes = BagpipeTypes.BelarusianTraditionalDuda,
    timeSignature?: TimeSignatures
  ) {
    this.playRef = playRef;
    this.bpm = bpm;
    this.envelopes = {};
    this.metronom = metronom;
    this.loopData.loopBars = loopBars;
    this.timeSignature = timeSignature || "4/4";
    this.bagpipeType = bagpipeType;
    registerAudioContextRef(playRef);

    if (this.playRef.current) {
      this.playRef.current?.setBand256(-5);
      this.playRef.current?.setBand512(-5);
      this.playRef.current?.setInstrumentVolume(drone, 1);
    }
  }

  initPlayer = (
    handleNote: MidiNoteHandler,
    handleProgress: PlaybackProgressHandler,
    switchIsPlaying: () => void
  ) => {
    console.log("initPlayer");
    Player = new MidiPlayerLib.Player(function (event: any) {});
    this.handleProgress = handleProgress;
    Player.on("playing", ({ tick }: any) => {
      const percentRemaining = Player.getSongPercentRemaining();
      const songTime = Player.getSongTime();
      const timeRemaining = Player.getSongTimeRemaining();
      this.runVisual(() => {
        handleProgress(percentRemaining, songTime, timeRemaining);
        this.handleNotesMoving?.(tick);
      });
      if (this.loopBar(tick)) {
        return;
      }
      if (tick >= this.midiData?.durationTicks!) {
        this.setProgress(0, true);
      }
    });

    Player.on("midiEvent", (event: MidiEvent) => {
      if (event.noteNumber === 33 && this.metronom) {
        this.handleMetronomeEvent(event);
      } else if (!this.isSilentMode) {
        this.handleSamplerEvent(event, handleNote);
      }
    });

    Player.on("endOfFile", () => {
      console.log("end of file");
    });
  };

  // The count-in and metronome click is played by MIDISounds, which downloads
  // it on its own, apart from the bagpipe samples.
  waitForClickSound = (): Promise<void> => {
    const sounds = this.playRef.current;
    const loader = sounds?.player?.loader;
    if (!loader) {
      return Promise.resolve();
    }
    if (loader.loaded(loader.instrumentInfo(metronomeTick).variable)) {
      return Promise.resolve();
    }
    sounds.cacheInstrument(metronomeTick);
    // The click comes from a third-party server, so a failed download (or no
    // connection) must not hold up the song for long.
    return new Promise((resolve) => {
      loader.waitLoad(resolve);
      setTimeout(resolve, clickSoundWaitMs);
    });
  };

  // Where MIDISounds downloads its instruments (the click among them) from.
  getClickSoundUrls = (): string[] => {
    const loader = this.playRef.current?.player?.loader;
    return loader ? instruments.map((n) => loader.instrumentInfo(n).url) : [];
  };

  // Resolves once the sounds this playback needs are downloaded and decoded.
  waitForSounds = (withClick: boolean): Promise<void> =>
    Promise.all([loadSampler(this.bagpipeType), withClick ? this.waitForClickSound() : undefined]).then(() => {});

  // Sound comes out later than it is triggered (Tone.js lookahead plus the
  // output device, a lot more with Bluetooth headphones), so the visuals are
  // held back by the same amount to stay in sync with what the user hears.
  runVisual(update: () => void) {
    const delayMs = getVisualDelayMs();
    if (delayMs <= 0) {
      update();
      return;
    }
    const timer = setTimeout(() => {
      this.visualTimers.delete(timer);
      update();
    }, delayMs);
    this.visualTimers.add(timer);
  }

  // A seek drops the pending visual updates, so show the new position right away.
  // Otherwise dragging the progress bar keeps cancelling them and the view freezes.
  showSeekPosition() {
    if (!(Player as any).totalTicks) return;
    this.handleProgress?.(Player.getSongPercentRemaining(), Player.getSongTime(), Player.getSongTimeRemaining());
    this.handleNotesMoving?.(Player.getCurrentTick());
  }

  clearPendingVisuals() {
    this.visualTimers.forEach((timer) => clearTimeout(timer));
    this.visualTimers.clear();
  }

  setLoop(loop: boolean) {
    this.loop = loop;
    if (!loop) {
      this.loopWrapped = false;
    }
  }

  setLoopBarsCount(num: number) {
    this.loopData.loopBars = num;
  }

  setBagpipeType(bagpipeType: BagpipeTypes) {
    if (this.bagpipeType === bagpipeType) {
      return;
    }
    this.stopAllNotes();
    this.bagpipeType = bagpipeType;
  }

  setTimeSignature(timeSignature: TimeSignatures) {
    this.timeSignature = timeSignature;
    this.setCurrentBarStart();
  }

  setIsSilentMode(isSilentMode: boolean) {
    this.isSilentMode = isSilentMode;

    if (isSilentMode) {
      this.stopAllNotes();
    } else if (this.isPlaying) {
      this.playDrone(this.droneNote);
    }
  }

  setCurrentBarStart() {
    const tick = Player.getCurrentTick();
    const [first, second] = this.timeSignature.split("/");
    const ticksPerBar =
      ((this.midiData?.header.ppq || 480) * +first) / (+second / 4);
    const currentBar = Math.trunc(tick / ticksPerBar);
    this.loopData.startLoopTicks = currentBar * ticksPerBar;
    this.loopData.endLoopTicks =
      this.loopData.startLoopTicks + this.loopData.loopBars * ticksPerBar;
    this.loopWrapped = false;
  }

  loopBar(tick: number): boolean {
    if (!this.loop || !this.loopData.endLoopTicks) {
      return false;
    }
    const durationTicks = this.midiData?.durationTicks;

    // The loop region runs past the end of the track (e.g. a 4-bar loop
    // starting 2 bars before the end): play the tail up to the end of the
    // track, then wrap to tick 0 and keep playing until the remaining bars
    // ("overflow") have played, before jumping back to the loop start.
    if (durationTicks !== undefined && this.loopData.endLoopTicks > durationTicks) {
      const overflowTicks = this.loopData.endLoopTicks - durationTicks;
      if (!this.loopWrapped) {
        if (tick >= durationTicks) {
          this.loopWrapped = true;
          this.setTick(0, true, false);
          return true;
        }
        return false;
      }
      if (tick >= overflowTicks) {
        this.loopWrapped = false;
        this.setTick(this.loopData.startLoopTicks, true, false);
        return true;
      }
      return false;
    }

    if (tick >= this.loopData.endLoopTicks) {
      this.setTick(this.loopData.startLoopTicks, true, false);
      return true;
    }
    return false;
  }

  handleMetronomeEvent = (event: MidiEvent) => {
    const delayMs = 75;
    if (event.noteNumber === 33 && this.metronom) {
      if (event.name === "Note on") {
        setTimeout(() => {
          this.playMidiNote(65, 0, metronomeTick, 8);
        }, delayMs);
      } else if (event.name === "Note off") {
        this.stopMidiNote(65);
      }
    }
  };

  handleSamplerEvent = (event: any, handleNote: MidiNoteHandler) => {
    if (
      event.name === "Note off" ||
      (event.name === "Note on" && event.velocity === 0)
    ) {
      this.keyUp(event.noteNumber);
      this.soundingNotes.delete(event.noteNumber);
      // A bagpipe playing two notes at once shows the note left sounding when
      // the other one ends (the Koza closing its f1 bore under the melody)
      const remaining = Array.from(this.soundingNotes);
      if (bagpipes[this.bagpipeType]?.polyphonic && remaining.length) {
        const last = remaining[remaining.length - 1];
        this.runVisual(() => handleNote({ ...event, name: "Note on", noteNumber: last }, remaining));
      }
    } else if (event.name === "Note on" && event.noteNumber !== 33) {
      this.keyDown(event.noteNumber);
      this.soundingNotes.add(event.noteNumber);
      const sounding = Array.from(this.soundingNotes);
      this.runVisual(() => handleNote(event, sounding));
      this.checkTempo(this.bpm);
    }
  };

  playMidiNote = (
    note: number,
    tick: number,
    instrument = bagpipeChanter,
    volume = 1
  ) => {
    this.envelopes[tick] = this.playRef.current?.player.queueWaveTable(
      this.playRef.current?.audioContext,
      this.playRef.current?.equalizer.input,
      window[
        this.playRef.current?.player.loader.instrumentInfo(instrument).variable
      ],
      0,
      note + this.transpose - 1,
      9999,
      volume
    );
  };

  stopMidiNote = (tick: number) => {
    if (this.envelopes) {
      if (this.envelopes[tick]) {
        this.envelopes[tick].cancel();
        this.envelopes[tick] = null;
      }
    }
  };

  keyDown(note: number, volume = 0.5) {
    logNoteOn(note);
    const { note: name, octave } = convertMidiPitchToNote(note);
    playNote(
      this.bagpipeType,
      (midiNumbersToNotes as any)[note + this.transpose + 12],
      volume,
      getNoteVelocity(this.bagpipeType, name + octave)
    );
    this.envelopes[note] = note;
  }

  keyUp(noteNumber: number) {
    logNoteOff(noteNumber);
    if (this.envelopes) {
      if (this.envelopes[noteNumber]?.cancel) {
        this.envelopes[noteNumber].cancel();
        this.envelopes[noteNumber] = null;
      } else {
        stopNote(
          this.bagpipeType,
          (midiNumbersToNotes as any)[noteNumber + this.transpose + 12]
        );
      }
    }
  }

  setProgress = (percent: number, isPlaying: boolean) => {
    this.clearPendingVisuals();
    Player.skipToPercent(percent);
    this.setCurrentBarStart();
    this.showSeekPosition();
    if (isPlaying) {
      Player.play();
      this.stopAllNotes();

      this.playDrone(this.droneNote);
    }
  };

  // A seek drops visual updates still waiting from before it, so they don't
  // pull the view back to the old position. Loop jumps keep them
  // (clearPending = false): the bar before the jump is still being heard.
  setTick = (tick: number, isPlaying: boolean, clearPending = true) => {
    Player.skipToTick(tick);
    if (clearPending) {
      this.clearPendingVisuals();
      this.showSeekPosition();
    }
    if (isPlaying) {
      Player.play();
      this.stopAllNotes();
      this.playDrone(this.droneNote);
    }
  };

  setTranspose: SetTransposeType = (num: number) => {
    this.transpose = num;
  };

  // How fast the playhead moves, so the piano roll can move smoothly between "playing" events
  getTicksPerMs = () => ((Player as any).division * Player.tempo) / 60000;

  setMidiData = (midi: Midi) => {
    this.midiData = midi;
  };

  checkTempo = (bpm: number) => {
    const newTempo = Math.floor(bpm / 2);
    if (Player.tempo === newTempo) {
      return;
    }

    // midi-player-js's setTempo() only reassigns Player.tempo. It doesn't
    // reset startTime/startTick, so getCurrentTick() keeps computing ticks
    // as if the new tempo had applied for the whole elapsed time since the
    // last skip, not just from now on. That makes the tick jump backward
    // whenever the tempo is lowered, landing behind the events already
    // fired, so melody notes go silent until real time catches back up.
    // So the clock is re-anchored at the current tick.
    //
    // This runs on the very first note of every playback (the file's own
    // tempo event is read later than that note), so it must not stop the
    // notes that are sounding: doing that cut off the first note.
    logPlayback(`TEMPO ${Player.tempo} -> ${newTempo} (restart ${this.isPlaying})`);
    const currentTick = Player.getCurrentTick();
    Player.tempo = newTempo;
    (Player as any).setTempo(newTempo);
    this.bpm = bpm;

    if (Player.isPlaying()) {
      (Player as any).startTick = currentTick;
      (Player as any).startTime = new Date().getTime();
    }
  };

  setMetronome = (metronome: boolean) => {
    this.metronom = metronome;
  };

  // The notes the drones sound, written like the chanter's (in A).
  // The triple-chanter bagpipe has the bass drone two octaves under the tonic and
  // the chanter's middle bore sounding the fifth under the tonic (F2 and c1 in F).
  getDroneNotes = (note: number): number[] => {
    switch (this.bagpipeType) {
      case BagpipeTypes.Dudelsack:
      case BagpipeTypes.Highlander:
        return [note - 12];
      case BagpipeTypes.TripleChanter:
        return [note - 12, note + 7];
      default:
        return [note];
    }
  };

  playDrone = (note: number) => {
    if (isFluteInstrument(this.bagpipeType)) {
      return;
    }
    clearTimeout(this.envelopes[drone]);
    this.getDroneNotes(note).forEach((droneNote) => {
      this.keyUp(droneNote);
      this.keyDown(droneNote, 0.3);
    });

    const timeout = setTimeout(() => {
      if (this.isPlaying) {
        this.playDrone(note);
      }
    }, getDroneLength(this.bagpipeType));
    this.envelopes[drone] = timeout;
  };

  stopDrone = () => {
    this.getDroneNotes(this.droneNote).forEach((droneNote) => this.keyUp(droneNote));
    clearTimeout(this.envelopes[drone]);
  };

  // playDrumLoop = () => {
  //   samplerPlayDrumLoop();
  // };

  playMidi = (
    midi: ArrayBuffer | null,
    progress: number,
    timeSignature: TimeSignatures
  ) => {
    if (!midi) {
      return;
    }
    this.isPlaying = true;
    Player.loadArrayBuffer(midi);
    Player.play();
    if (progress) {
      this.setProgress(progress, true);
    }

    this.playDrone(this.droneNote);
    // this.playDrumLoop();
  };

  playWithPreclick = (
    midi: ArrayBuffer | null,
    progress: number,
    timeSignature: TimeSignatures
  ) => {
    const when = this.playRef?.current?.contextTime();
    const N = (4 * 60) / this.bpm;
    const duration4th = N / 2;
    const dur = duration4th;
    const preClickBeatsCount = 4;

    const preClickTime = (60 / this.bpm) * 1000 * (preClickBeatsCount * 2);
    for (let index = 0; index < preClickBeatsCount; index++) {
      this.playRef?.current?.playChordAt(
        when + dur * index,
        1219,
        [60],
        dur * 1
      );
    }

    setTimeout(() => {
      this.playMidi(midi, progress, timeSignature);
    }, preClickTime);
  };

  stop = () => {
    this.isPlaying = false;
    this.clearPendingVisuals();
    this.playRef.current?.cancelQueue();
    Player.stop();
    this.stopAllNotes();
  };

  stopAllNotes = () => {
    logPlayback("STOP ALL");
    this.soundingNotes.clear();
    if (this.envelopes) {
      Object.values(this.envelopes).forEach((num) => {
        if (typeof num === "number") {
          stopNote(
            this.bagpipeType,
            midiNumbersToNotes[
              (num + this.transpose + 12) as keyof typeof midiNumbersToNotes
            ]
          );
        } else if (num) {
          this.stopMidiNote(num);
        }
      });
      this.stopDrone();
    }
  };

  pause = () => {
    this.isPlaying = false;
    this.clearPendingVisuals();
    this.playRef.current?.cancelQueue();
    this.stopAllNotes();
    Player.pause();
  };
}

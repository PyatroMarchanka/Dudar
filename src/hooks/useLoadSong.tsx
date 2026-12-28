import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { store } from '../context';
import { Song } from '../dataset/songs/interfaces';
import { Midi } from '@tonejs/midi';
import { convertNoteToMidiPitch, prepareSongMidi } from '../utils/midiUtils';
import { isWrittenForInstrument } from '../utils/midiUtils/isWrittenForInstrument';
import { isAbcMelodySong, isMelodySong, melodySongToMidi } from '../utils/midiUtils/catalogMelody';
import { notesMaps } from '../dataset/bagpipesNotesMaps';
import { SharpNotesEnum } from '../interfaces';
import { songApi } from '../api/songClient';
import { useLocation, useParams } from 'react-router-dom';
import { decodeSongId, findSongInListById, getFirstSongFromList } from '../dataset/songs/utils';
import { useSongList } from './useSongLIst';
import { useSong } from './useSong';
import { pickVersionId, readVersionParam, songBagpipes, songWithVersion } from '../dataset/songs/versions';
import { loadSongList, loadUserProfile } from '../api/appData';
import { currentBrand } from '../brand';
import { keyForInstrument } from '../utils/instrumentKey';

export const useLoadSong = () => {
  const params: any = useParams();
  const {
    state: { activeSong, metronome, tempo, listsByBagpipe, transpose, bagpipeType },
    setMidi,
    setMidiData,
    setSongLength,
    setActiveSong,
    setIsSongLoading,
    setIsPlaying,
    setProgress,
    setTempo,
    setBagpipeType,
    setTranspose,
  } = useContext(store);

  const onStop = () => {
    setIsPlaying(false);
    setProgress(100);
  };

  useSongList(onStop);

  const [lowestOctave, setLowestOctave] = useState(4);
  useSong();
  const songId = params.id;
  const versionId = readVersionParam(useLocation().search);
  useEffect(() => {
    if (!(songId && listsByBagpipe)) return;
    const songFromParam = findSongInListById(songId, listsByBagpipe);
    if (songFromParam) {
      // The version asked for if it is for this bagpipe, else the bagpipe's basic one
      setActiveSong(songWithVersion(songFromParam, pickVersionId(songFromParam, bagpipeType, versionId)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songId, listsByBagpipe, versionId, bagpipeType]);

  // A song opened by its link plays on a bagpipe it is for. When it has no version
  // for the bagpipe in the settings (a Koza-only song while on the Belarusian duda),
  // the player switches to the song's first bagpipe, as a ?bagpipe= link does.
  // Once per song, after the saved settings are applied, so they don't switch it
  // back and a bagpipe chosen afterwards stands. Not saved to the user's settings.
  const settingsRef = useRef({ bagpipeType, transpose });
  settingsRef.current = { bagpipeType, transpose };
  const switchedForSong = useRef<string>();
  useEffect(() => {
    if (!songId || switchedForSong.current === songId) return;
    let cancelled = false;
    // listsByBagpipe holds only the current bagpipe's songs, so the song is looked
    // up in the whole catalog
    Promise.all([loadSongList().catch(() => [] as Song[]), loadUserProfile().catch(() => undefined)])
      // The next task: the settings from the profile are in the state by then
      .then(([songs]) => new Promise<Song[]>((resolve) => setTimeout(() => resolve(songs))))
      .then((songs) => {
        if (cancelled) return;
        const id = decodeSongId(songId);
        const song = songs.find((item) => item.id === songId || item.id === id);
        if (!song) return;
        switchedForSong.current = songId;
        const bagpipes = songBagpipes(song).filter((bagpipe) => currentBrand.instruments.includes(bagpipe));
        const { bagpipeType: current, transpose: currentTranspose } = settingsRef.current;
        if (!bagpipes.length || bagpipes.includes(current)) return;
        setBagpipeType(bagpipes[0]);
        const key = keyForInstrument(bagpipes[0], currentTranspose);
        if (key !== currentTranspose) setTranspose(key);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songId]);

  const playableNotes = useMemo(
    () => Object.keys(notesMaps[bagpipeType] ?? {}).map((note) => convertNoteToMidiPitch(note as SharpNotesEnum)),
    [bagpipeType]
  );

  const loadMidiSong = useCallback(
    async (song: Song) => {
      try {
        if (!song.pathName) {
          listsByBagpipe && setActiveSong(getFirstSongFromList(listsByBagpipe));
        }
        setIsSongLoading(true);
        let buffer: ArrayBuffer;
        let normalizeOctaves = true;
        if (isMelodySong(song)) {
          // Approved from a user's melody: built in the browser, there is no file to fetch
          ({ buffer, normalizeOctaves } = await melodySongToMidi(song, { transpose, playableNotes }));
        } else {
          const file = await songApi.getSong(song);
          buffer = await file.arrayBuffer();
          normalizeOctaves = !isWrittenForInstrument(new Midi(buffer), bagpipeType);
        }

        const {
          midi,
          songWithMetronome,
          songLength,
          lowestOctave: lowestOctaveFromFile,
        } = await prepareSongMidi(buffer, song.timeSignature, song.originalTempo, tempo, normalizeOctaves);

        setSongLength(songLength);
        setLowestOctave(lowestOctaveFromFile);
        setMidiData(midi);
        setMidi(songWithMetronome);
        setIsSongLoading(false);

        if (song.originalTempo) {
          setTempo(song.originalTempo);
        }
      } catch (error) {
        listsByBagpipe && setActiveSong(getFirstSongFromList(listsByBagpipe));
        console.log(error);
      }
    },
    [
      listsByBagpipe,
      setActiveSong,
      setIsSongLoading,
      setMidi,
      setMidiData,
      setSongLength,
      tempo,
      transpose,
      playableNotes,
      bagpipeType,
    ]
  );

  // An ABC melody song is rearranged for the instrument, so it's rebuilt when the instrument changes.
  // A file is reloaded on another instrument too: whether its octaves are moved depends on it.
  const instrumentKey = activeSong && isAbcMelodySong(activeSong) ? `${transpose}:${bagpipeType}` : bagpipeType;

  useEffect(() => {
    if (activeSong) {
      loadMidiSong(activeSong);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSong, metronome, instrumentKey]);

  return { lowestOctave };
};

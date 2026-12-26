import React, { useContext, useEffect, useRef, useState } from "react";
import styled, { createGlobalStyle } from "styled-components";
import { ActiveNote } from "../../interfaces";
import { PlayerControls } from "../Controls/PlayerControls";
import { useMidiPlayer } from "../../hooks/useMidiPlayer";
import { mainColors } from "../../utils/theme";
import { StaticCanvas } from "../Canvas/StaticCanvas";
import { BackCanvas } from "../Canvas/BackCanvas";
import { DynamicCanvas } from "../Canvas/DynamicCanvas";
import { convertMidiPitchToNote } from "../../utils/midiUtils";
import { MidiPlayerComponent } from "../MidiPlayerComponent";
import { BackdropSpinner } from "../global/BackdropSpinner";
import { Redirect, Route, Switch, useRouteMatch } from "react-router-dom";
import { useSongListShort } from "../../hooks/useSongLIst";
import { getFirstSongFromList } from "../../dataset/songs/utils";
import { isFluteBrand } from "../../brand";
import { routes } from "../../router/routes";
import { PlayPageHeader } from "../Dudar/PlayPage";
import { AbcPlayPageHeader, UserMelodyPlayPageHeader, MelodyDraftPlayPageHeader } from "../Dudar/AbcPlayPage";
import { store } from "../../context";
import { useDimensions } from "../../hooks/useDimensions";
import { useGoogleProfile } from "../../hooks/useGoogleProfile";
import { NoSong } from "../NoSong";
import { LoginReminderContainer } from "../LoginReminder";
import Logger from "../global/Logger";
import MusicSheet from "../MusicSheets";
import { PlaybackDebug } from "../PlaybackDebug";

export const Dudar = () => {
  let { path } = useRouteMatch();
  const {
    state: {
      midiData,
      isSongLoading,
      bagpipeType,
      isSongUnavailable,
      isMusicSheets,
    },
    setProgress,
  } = useContext(store);
  const [activeNote, setActiveNote] = useState<ActiveNote | null>(null);
  // `soundingNotes`: the chanter notes sounding with this one, for a bagpipe
  // that can play two at once
  const handleNote = (event: any, soundingNotes: number[] = []) => {
    const { note, octave } = convertMidiPitchToNote(event.noteNumber);
    const chord = soundingNotes
      .filter((noteNumber) => noteNumber !== event.noteNumber)
      .map((noteNumber) => {
        const other = convertMidiPitchToNote(noteNumber);
        return other.note + other.octave;
      });
    setActiveNote({ note, octave, ...(chord.length && { chord }) });
  };

  const playerRef = useRef(null);
  const { Player: midiPlayer } = useMidiPlayer(
    handleNote,
    setProgress,
    playerRef
  );

  useEffect(() => {
    if (midiData) {
      midiPlayer?.setMidiData(midiData);
    }
  }, [midiPlayer, midiData]);

  useDimensions();
  useGoogleProfile();

  const PlayerComponent = isMusicSheets ? (
    <>
      <MusicSheet player={midiPlayer} />
      <MidiPlayerComponent playerRef={playerRef} />
    </>
  ) : (
    <>
      <BagpipeContainer>
        <BackCanvas />
        <DynamicCanvas player={midiPlayer} />
        <StaticCanvas activeHole={activeNote} />
      </BagpipeContainer>
      <Inputs>
        <PlayerControls player={midiPlayer} />
      </Inputs>
      <MidiPlayerComponent playerRef={playerRef} />
    </>
  );

  return (
    <Container>
      <GlobalStyle />
      <LoginReminderContainer />
      <Logger />
      <PlaybackDebug />
      <BackdropSpinner isOpen={isSongLoading} />
      <Switch>
        <Route exact path={path}>
          <OpenLastSong />
        </Route>
        <Route exact path={`${path}/${routes.play}/:id`}>
          <PlayPageHeader midiPlayer={midiPlayer} />
          {isSongUnavailable || !bagpipeType ? <NoSong /> : PlayerComponent}
        </Route>
        <Route exact path={`${path}/${routes.abc}`}>
          <AbcPlayPageHeader midiPlayer={midiPlayer} />
          {isSongUnavailable || !bagpipeType ? <NoSong /> : PlayerComponent}
        </Route>
        <Route exact path={`${path}/${routes.melody}/:id`}>
          <UserMelodyPlayPageHeader midiPlayer={midiPlayer} />
          {isSongUnavailable || !bagpipeType ? <NoSong /> : PlayerComponent}
        </Route>
        <Route exact path={`${path}/${routes.draft}/:key`}>
          <MelodyDraftPlayPageHeader midiPlayer={midiPlayer} />
          {isSongUnavailable || !bagpipeType ? <NoSong /> : PlayerComponent}
        </Route>
      </Switch>
    </Container>
  );
};

// /app on its own (the "Play" app shortcut, old links) showed an empty screen.
// Open the last played song, or the first one, like the navbar's Play link.
const OpenLastSong = () => {
  const {
    state: { activeSong, listsByBagpipe, userLastSongUrl },
  } = useContext(store);
  useSongListShort();
  const songId =
    (!isFluteBrand && userLastSongUrl) ||
    activeSong?.id ||
    (listsByBagpipe && getFirstSongFromList(listsByBagpipe)?.id) ||
    "";
  return songId ? <Redirect to={`${routes.app}/${routes.play}/${songId}`} /> : null;
};

const GlobalStyle = createGlobalStyle`
  body {
    margin: 0;
  }
`;

const Container = styled.div`
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: ${mainColors.lightestGrey};
  overflow-y: hidden;
  .last {
    margin-top: auto;
    margin-bottom: 20px;
  }

  .button {
    z-index: 1000;
  }
`;

const BagpipeContainer = styled.div`
  display: flex;

  > div {
    position: relative;
  }
  &.center {
    justify-content: center;
  }

  .notes-bricks {
    transform: translate(0px, 0);
  }
`;

const Inputs = styled.div`
  position: absolute;
  width: 100%;
  /* padding: 0 0; */
  bottom: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;

  &:first-child {
    justify-content: space-around;
  }

  &:last-child {
    justify-content: flex-start;
  }
`;

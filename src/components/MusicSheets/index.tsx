import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import styled, { createGlobalStyle } from 'styled-components';
import { store } from '../../context';
import { transposeNote } from '../../utils/midiUtils';
import { isFluteInstrument } from '../../brand';
import { buildSheet, Sheet, TICKS_PER_QUARTER } from './notation';
import { findNoteAt, getKeyInfo, renderSheet, RenderedSheet } from './utils';
import { detectMode, pitchClassOf, signatureTonic } from './mode';
import { MidiPlayer } from '../../utils/MidiPlayer';
import { useNotesMoving } from '../../hooks/useNotesMoving';
import { PlayerControls } from '../Controls/PlayerControls';
import { useTranslation } from 'react-i18next';
import { Button, CircularProgress, Typography } from '@material-ui/core';
import PictureAsPdfIcon from '@material-ui/icons/PictureAsPdf';
import { mainColors, theme } from '../../utils/theme';
import { useSongTitle } from '../../hooks/useSongTitle';
import { currentBrand } from '../../brand';
import { track } from '../../utils/gtm';

const MAX_SHEET_WIDTH = 1000;
const ACTIVE_CLASS = 'sheet-note-active';

interface MusicSheetProps {
  player: MidiPlayer | null;
}

const MusicSheet: React.FC<MusicSheetProps> = ({ player }) => {
  const {
    state: { transpose, midiData, activeSong, isPlaying, screenSize, bagpipeType },
  } = useContext(store);
  const { t } = useTranslation('translation');
  const { setTick, tick } = useNotesMoving();
  const tonality = transposeNote('A', transpose);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const renderedRef = useRef<RenderedSheet | null>(null);
  const activeRef = useRef<{ index: number; line: number }>({ index: -1, line: -1 });
  const [isMusicViewValid, setIsMusicViewValid] = useState(true);
  const [width, setWidth] = useState(0);
  const [isMakingPdf, setIsMakingPdf] = useState(false);
  const songTitle = useSongTitle();

  useEffect(() => {
    if (player) {
      player.handleNotesMoving = setTick;
    }
  }, [player, setTick]);

  const sheetData = useMemo<{ sheet: Sheet; keySignature: string } | null>(() => {
    if (!midiData || !activeSong) return null;
    // The metronome is appended as the last track; the melody is the first track with notes.
    const melody = midiData.tracks.find((track) => track.notes.length);
    if (!melody) return null;
    try {
      // Show the pitches that are actually played, so they match the transposed key signature.
      // Whistle music is written an octave below the sound (a D whistle's low D is written D4).
      const writtenOctave = isFluteInstrument(bagpipeType) ? -12 : 0;
      const notes = melody.notes.map((note) => ({
        midi: note.midi + transpose + writtenOctave,
        ticks: note.ticks,
        durationTicks: note.durationTicks,
      }));
      // Minor melodies are written with the relative major's key signature, e.g. A minor without sharps.
      const mode = detectMode(notes, pitchClassOf(tonality));
      return {
        sheet: buildSheet(notes, midiData.header.ppq, activeSong.timeSignature),
        keySignature: signatureTonic(tonality, mode),
      };
    } catch (error) {
      console.error('Failed to build music sheet', error);
      return null;
    }
  }, [midiData, activeSong, transpose, tonality, bagpipeType]);

  useEffect(() => {
    const element = scrollRef.current;
    if (element) setWidth(Math.min(element.clientWidth, MAX_SHEET_WIDTH));
  }, [screenSize]);

  useEffect(() => {
    if (!sheetRef.current || !width) return;
    renderedRef.current = null;
    activeRef.current = { index: -1, line: -1 };
    if (!sheetData) {
      setIsMusicViewValid(!midiData);
      return;
    }
    try {
      renderedRef.current = renderSheet(sheetRef.current, sheetData.sheet, getKeyInfo(sheetData.keySignature), width);
      setIsMusicViewValid(true);
    } catch (error) {
      console.error('Failed to render music sheet', error);
      setIsMusicViewValid(false);
    }
  }, [sheetData, width, midiData]);

  // Highlight the sounding note without re-rendering the score.
  useEffect(() => {
    const rendered = renderedRef.current;
    if (!rendered || !midiData) return;
    const normalisedTick = (tick * TICKS_PER_QUARTER) / (midiData.header.ppq || TICKS_PER_QUARTER);
    const index = findNoteAt(rendered.notes, normalisedTick);
    const previous = activeRef.current;
    if (index === previous.index) return;

    rendered.notes[previous.index]?.element?.classList.remove(ACTIVE_CLASS);
    const note = rendered.notes[index];
    note?.element?.classList.add(ACTIVE_CLASS);
    activeRef.current = { index, line: note ? note.line : previous.line };

    // Keep the playing line in view.
    const scroller = scrollRef.current;
    const sheetElement = sheetRef.current?.querySelector('svg');
    if (note && note.line !== previous.line && scroller && sheetElement && isPlaying) {
      const sheetTop =
        sheetElement.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
      const top = sheetTop + rendered.lineTops[note.line] - scroller.clientHeight / 4;
      scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  }, [tick, midiData, isPlaying]);

  const downloadPdf = async () => {
    if (!sheetData || isMakingPdf) return;
    setIsMakingPdf(true);
    try {
      // Loaded on first use: the PDF library is only needed here.
      const { buildSheetPdf, downloadBlob, pdfFileName } = await import('./pdf');
      const title = songTitle || activeSong?.name || '';
      const pdf = await buildSheetPdf({
        sheet: sheetData.sheet,
        keyInfo: getKeyInfo(sheetData.keySignature),
        title,
        footer: currentBrand.siteUrl.replace(/^https?:\/\//, ''),
      });
      downloadBlob(pdf.output('blob'), pdfFileName(title));
      track('sheet_pdf_download', { song_id: activeSong?.id });
    } catch (error) {
      console.error('Failed to make the music sheet PDF', error);
    } finally {
      setIsMakingPdf(false);
    }
  };

  return (
    <CenteredContainer>
      <SolidHeaderStyle />
      <ScrollContainer ref={scrollRef}>
        {!isMusicViewValid && (
          <FallbackContainer>
            <Typography variant="h4">{t('noMusicSheets')}</Typography>
            <Typography variant="h6">{t('noMusicSheetsSubtitle')}</Typography>
          </FallbackContainer>
        )}
        <SheetColumn hidden={!isMusicViewValid}>
          <SheetToolbar>
            <Button
              variant="outlined"
              size="small"
              onClick={downloadPdf}
              disabled={!sheetData || isMakingPdf}
              startIcon={isMakingPdf ? <CircularProgress size={16} /> : <PictureAsPdfIcon />}
              title={t('musicSheetPdf.hint') ?? ''}
            >
              {t('musicSheetPdf.download')}
            </Button>
          </SheetToolbar>
          <SheetContainer ref={sheetRef} />
        </SheetColumn>
      </ScrollContainer>
      {isMusicViewValid && (
        <PlayerControlsContainer>
          <PlayerControls player={player} />
        </PlayerControlsContainer>
      )}
    </CenteredContainer>
  );
};

export default MusicSheet;

const CenteredContainer = styled.div`
  display: flex;
  justify-content: center;
  width: 100%;
  flex: 1;
  min-height: 0;
`;

const ScrollContainer = styled.div`
  width: 100%;
  height: 100%;
  overflow-y: auto;
  display: flex;
  justify-content: center;
  /* don't stretch the sheet to the viewport height, or its bottom padding overflows and can't be scrolled to */
  align-items: flex-start;
`;

const SheetColumn = styled.div`
  width: 100%;
  max-width: ${MAX_SHEET_WIDTH}px;
  /* room for the song header above */
  padding-top: 90px;
`;

const SheetToolbar = styled.div`
  display: flex;
  justify-content: flex-end;
  padding: 0 10px 4px;

  .MuiButton-root {
    background-color: ${theme.colors.white};
    text-transform: none;
  }
`;

const SheetContainer = styled.div`
  /* enough room to scroll the last line well above the fixed player controls, also on mobile where
     100vh reaches under the browser toolbar */
  padding-bottom: max(220px, 50vh);

  svg {
    display: block;
  }

  .${ACTIVE_CLASS} path,
  .${ACTIVE_CLASS} text,
  .${ACTIVE_CLASS} rect {
    fill: ${mainColors.red};
    stroke: ${mainColors.red};
  }
`;

// The song header floats over the scrolling sheet, so give it a solid background to keep it readable.
const SolidHeaderStyle = createGlobalStyle`
  .settingsButtons {
    top: 0;
    padding-top: 3px;
    background-color: ${theme.colors.white};
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
  }
`;

const PlayerControlsContainer = styled.div`
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
  background-color: ${mainColors.lightestGrey};
  box-shadow: 0 -1px 4px rgba(0, 0, 0, 0.12);
`;

const FallbackContainer = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
  text-align: center;
`;

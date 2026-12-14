import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import { Link, useHistory } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button as MuiButton, CircularProgress, IconButton, TextField, Typography } from '@material-ui/core';
import CreateIcon from '@material-ui/icons/Create';
import MusicNoteIcon from '@material-ui/icons/MusicNote';
import TextFieldsIcon from '@material-ui/icons/TextFields';
import MicIcon from '@material-ui/icons/Mic';
import CloseIcon from '@material-ui/icons/Close';
import { Navbar } from '../global/Navbar';
import { ShareButton } from '../ShareButton';
import { Button } from '../global/Button';
import { store } from '../../context';
import { routes } from '../../router/routes';
import { mainColors } from '../../utils/theme';
import { mediaQueries } from '../../constants/style';
import { abcToMidi } from '../../utils/midiUtils';
import {
  abcToMelody,
  DEFAULT_MIDI_TONIC,
  MidiFileError,
  MidiFileMelody,
  midiFileToMelody,
} from '../../utils/midiUtils/midiFileToMelody';
import { findBagpipesForMelody } from '../../utils/midiUtils/catalogMelody';
import { MelodyRoll } from '../../utils/midiUtils/melodyRoll';
import { loadDraft, NEW_DRAFT_KEY, saveDraft } from '../MelodyEditor/draft';
import { pitchClassOf } from '../MusicSheets/mode';
import { SharpNotes } from '../../interfaces';
import { getTranslationKeyByBagpipeType } from '../../interfaces/enumUtils';
import { getMelodyError, melodiesApi, reviewStatusOf, UserMelody } from '../../api/melodies';
import { ReviewBadge } from './ReviewBadge';
import { MelodyInfoDialog } from './MelodyInfoDialog';
import { hasInfo } from '../../utils/melodyInfo';

const EXAMPLE_ABC = `X:1
T:My first tune
M:3/4
L:1/8
Q:1/4=100
K:Am
E2 A2 B2 | c4 B2 | A2 G2 F2 | E6 |
E2 A2 B2 | c4 d2 | e2 d2 c2 | B6 |
c2 B2 A2 | G4 F2 | E2 F2 G2 | A6 |]`;

const MAX_TITLE_LENGTH = 200;
const MIDI_ACCEPT = '.mid,.midi,audio/midi,audio/x-midi';

// Same list as the melody editor's key picker, starting from A
const KEY_NOTES: SharpNotes[] = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'];

type Parsed = { title: string; error?: undefined } | { error: string; title?: undefined };

// Runs the same conversion the player uses, so a melody that saves also plays
const parseAbc = (abc: string): Parsed | null => {
  if (!abc.trim()) return null;
  try {
    return { title: abcToMidi(abc).song.name };
  } catch (error: any) {
    return { error: error?.message || 'Invalid ABC notation' };
  }
};

export const MyMelodies = () => {
  const { t } = useTranslation('translation');
  const history = useHistory();
  const {
    state: { userData, bagpipeType },
  } = useContext(store);
  const isLoggedIn = !!userData?._id;

  const [melodies, setMelodies] = useState<UserMelody[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [abc, setAbc] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  // The add form open under the options
  const [mode, setMode] = useState<'abc' | 'midi' | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const [midiFile, setMidiFile] = useState<{ name: string; buffer: ArrayBuffer } | null>(null);
  const [midiTonic, setMidiTonic] = useState(DEFAULT_MIDI_TONIC);
  const [midiTitle, setMidiTitle] = useState('');
  const [midiSaveError, setMidiSaveError] = useState<string>();
  const [isSavingMidi, setIsSavingMidi] = useState(false);
  // The details dialog: to edit them, or to check them before sending for review
  const [infoFor, setInfoFor] = useState<{ melody: UserMelody; mode: 'edit' | 'submit' } | null>(null);

  useEffect(() => {
    if (!isLoggedIn) return;
    melodiesApi
      .getMyMelodies()
      .then(setMelodies)
      .catch((error) => {
        console.log(error);
        setLoadError(true);
      });
  }, [isLoggedIn]);

  const parsed = useMemo(() => parseAbc(abc), [abc]);
  const finalTitle = (title.trim() || parsed?.title || '').slice(0, MAX_TITLE_LENGTH);
  const canSave = !!parsed?.title && !!finalTitle && !isSaving;

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setAbc('');
    setSaveError(undefined);
  };

  const onSave = async () => {
    if (!canSave) return;
    setIsSaving(true);
    setSaveError(undefined);
    try {
      const input = { title: finalTitle, abc };
      if (editingId) {
        const updated = await melodiesApi.updateMelody(editingId, input);
        setMelodies((list) => (list ?? []).map((melody) => (melody.id === updated.id ? updated : melody)));
      } else {
        const added = await melodiesApi.addMelody(input);
        setMelodies((list) => [added, ...(list ?? [])]);
        setInfoFor({ melody: added, mode: 'edit' });
      }
      closeForm();
    } catch (error) {
      console.log(error);
      setSaveError(getMelodyError(error) || t('melodies.saveError') || undefined);
    } finally {
      setIsSaving(false);
    }
  };

  const onEdit = (melody: UserMelody) => {
    setEditingId(melody.id);
    setTitle(melody.title);
    setAbc(melody.abc ?? '');
    setSaveError(undefined);
    resetMidi();
    setMode('abc');
  };

  const onDelete = async (melody: UserMelody) => {
    if (!window.confirm(t('melodies.confirmDelete', { title: melody.title }) ?? '')) return;
    try {
      await melodiesApi.removeMelody(melody.id);
      setMelodies((list) => (list ?? []).filter((item) => item.id !== melody.id));
      if (editingId === melody.id) closeForm();
    } catch (error) {
      console.log(error);
      window.alert(t('melodies.deleteError') ?? '');
    }
  };

  const replaceMelody = (updated: UserMelody) =>
    setMelodies((list) => (list ?? []).map((melody) => (melody.id === updated.id ? updated : melody)));

  // The owner checks the description, lyrics and links before the melody goes to the admins
  const onSubmitForReview = (melody: UserMelody) => setInfoFor({ melody, mode: 'submit' });

  const onWithdraw = async (melody: UserMelody) => {
    try {
      replaceMelody(await melodiesApi.withdrawMelody(melody.id));
    } catch (error) {
      console.log(error);
      window.alert(getMelodyError(error) || t('melodies.withdrawError') || '');
    }
  };

  const onPaste = async () => {
    setSaveError(undefined);
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setSaveError(t('melodies.clipboardEmpty') || undefined);
        return;
      }
      setAbc(text);
    } catch (error) {
      console.log(error);
      setSaveError(t('melodies.pasteError') || undefined);
    }
  };

  const resetMidi = () => {
    setMidiFile(null);
    setMidiTitle('');
    setMidiSaveError(undefined);
  };

  // Converted again whenever the key changes: the notes are moved from that key to A and checked for every bagpipe
  const midiConversion = useMemo(():
    | { melody: MidiFileMelody; error?: undefined }
    | { error: string; melody?: undefined }
    | null => {
    if (!midiFile) return null;
    try {
      return { melody: midiFileToMelody(midiFile.buffer, midiFile.name, bagpipeType, midiTonic) };
    } catch (error: any) {
      const code = error instanceof MidiFileError ? error.code : 'unreadable';
      return {
        error:
          code === 'tooLarge'
            ? t('melodies.midiTooLarge') || error.message
            : `${t('melodies.midiInvalid')}: ${error?.message}`,
      };
    }
  }, [midiFile, midiTonic, bagpipeType, t]);
  const midiMelody = midiConversion?.melody;
  const midiUnplayable = !!midiMelody && !midiMelody.bagpipes.length;

  // The same check for ABC, as each bagpipe would play it
  const abcUnplayable = useMemo(
    () => !!parsed?.title && !findBagpipesForMelody({ format: 'abc', abc }, parsed.title).length,
    [abc, parsed]
  );

  // A melody no bagpipe can play opens in the editor as notes, to be fixed there
  // (moved up or down, or notes changed). It goes in as the editor's unsaved new melody.
  const openInEditor = (melodyTitle: string, roll: MelodyRoll) => {
    const existing = loadDraft(NEW_DRAFT_KEY);
    if (existing?.roll.notes.length && !window.confirm(t('melodies.replaceDraft') ?? '')) return;
    saveDraft(NEW_DRAFT_KEY, { title: melodyTitle.trim().slice(0, MAX_TITLE_LENGTH), roll });
    history.push(routes.melodyEditor);
  };

  const onAbcToEditor = () => {
    if (!parsed?.title) return;
    try {
      openInEditor(finalTitle, abcToMelody(abc, bagpipeType).roll);
    } catch (error) {
      console.log(error);
      setSaveError(t('melodies.saveError') || undefined);
    }
  };

  const onMidiFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Lets the same file be picked again after a fix
    event.target.value = '';
    if (!file) return;
    resetMidi();
    resetForm();
    setMode('midi');
    const buffer = await file.arrayBuffer();
    setMidiFile({ name: file.name, buffer });
    try {
      // The title doesn't depend on the key
      setMidiTitle(midiFileToMelody(buffer, file.name, bagpipeType).title);
    } catch (error) {
      setMidiTitle(file.name.replace(/\.(mid|midi)$/i, ''));
    }
  };

  const finalMidiTitle = midiTitle.trim().slice(0, MAX_TITLE_LENGTH);

  const onSaveMidi = async () => {
    if (!midiMelody || !finalMidiTitle || isSavingMidi) return;
    setIsSavingMidi(true);
    setMidiSaveError(undefined);
    try {
      const added = await melodiesApi.addMelody({ title: finalMidiTitle, format: 'roll', roll: midiMelody.roll });
      setMelodies((list) => [added, ...(list ?? [])]);
      closeForm();
      // Straight on to what the tune is, while the user still has it in mind
      setInfoFor({ melody: added, mode: 'edit' });
    } catch (error) {
      console.log(error);
      setMidiSaveError(getMelodyError(error) || t('melodies.saveError') || undefined);
    } finally {
      setIsSavingMidi(false);
    }
  };

  const openForm = (next: 'abc' | 'midi') => {
    if (next !== mode) {
      resetForm();
      resetMidi();
    }
    setMode(next);
  };

  const closeForm = () => {
    resetForm();
    resetMidi();
    setMode(null);
  };

  // Bring the form into view when it opens, and when an ABC melody is opened for editing from the list
  useEffect(() => {
    if (mode) formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [mode, editingId]);

  const onTry = () => {
    if (parsed?.title) {
      // Close the phone keyboard first, otherwise the player measures the shrunken window and cuts the bagpipe.
      (document.activeElement as HTMLElement | null)?.blur?.();
      history.push(`${routes.app}/${routes.abc}?abc=${encodeURIComponent(abc)}`);
    }
  };

  return (
    <Container>
      <Navbar />
      <Content>
        <Title variant="h4">{t('melodies.title')}</Title>
        <Subtitle>{t('melodies.createSubtitle')}</Subtitle>
        <SectionTitle variant="h5">{t('melodies.addTitle')}</SectionTitle>
        <Options>
          <Option>
            <OptionIcon>
              <CreateIcon />
            </OptionIcon>
            <OptionTitle>{t('melodies.optionEditor')}</OptionTitle>
            <OptionText>{t('melodies.createHint')}</OptionText>
            <OptionAction>
              <MuiButton
                variant="contained"
                color="primary"
                disableElevation
                onClick={() => history.push(routes.melodyEditor)}
              >
                {t('melodies.create')}
              </MuiButton>
            </OptionAction>
          </Option>
          <Option $active={mode === 'midi'}>
            <OptionIcon>
              <MusicNoteIcon />
            </OptionIcon>
            <OptionTitle>{t('melodies.midiSection')}</OptionTitle>
            <OptionText>{t('melodies.midiHint')}</OptionText>
            <OptionAction>
              {isLoggedIn ? (
                <MuiButton variant="outlined" component="label">
                  {t('melodies.midiChoose')}
                  <input type="file" accept={MIDI_ACCEPT} hidden onChange={onMidiFile} />
                </MuiButton>
              ) : (
                <MuiButton variant="outlined" onClick={() => openForm('midi')}>
                  {t('melodies.midiChoose')}
                </MuiButton>
              )}
            </OptionAction>
          </Option>
          <Option $active={mode === 'abc'}>
            <OptionIcon>
              <TextFieldsIcon />
            </OptionIcon>
            <OptionTitle>{t('melodies.abcSection')}</OptionTitle>
            <OptionText>{t('melodies.subtitle')}</OptionText>
            <OptionAction>
              <MuiButton variant="outlined" onClick={() => openForm('abc')}>
                {t('melodies.abcOpen')}
              </MuiButton>
            </OptionAction>
          </Option>
          <Option>
            <OptionIcon>
              <MicIcon />
            </OptionIcon>
            <OptionTitle>{t('melodies.optionRecognize')}</OptionTitle>
            <OptionText>{t('melodies.recognizeHint')}</OptionText>
            <OptionAction>
              <MuiButton variant="outlined" onClick={() => history.push(routes.melodyRecognize)}>
                {t('melodies.recognizeOpen')}
              </MuiButton>
            </OptionAction>
          </Option>
        </Options>

        {mode && (
          <FormCard ref={formRef}>
            <FormHeader>
              <SectionTitle variant="h6">
                {mode === 'midi'
                  ? t('melodies.midiSection')
                  : editingId
                    ? t('melodies.abcEditing')
                    : t('melodies.abcSection')}
              </SectionTitle>
              <IconButton size="small" aria-label={t('melodies.cancelEdit') ?? ''} onClick={closeForm}>
                <CloseIcon />
              </IconButton>
            </FormHeader>
            {!isLoggedIn ? (
              <>
                <Typography>{t('melodies.loginRequired')}</Typography>
                <Actions>
                  <Button type="big" onClick={() => history.push(routes.login)}>
                    {t('login.login')}
                  </Button>
                </Actions>
              </>
            ) : mode === 'midi' ? (
              <>
                <Actions>
                  <MuiButton variant="outlined" component="label">
                    {t(midiFile ? 'melodies.midiChooseOther' : 'melodies.midiChoose')}
                    <input type="file" accept={MIDI_ACCEPT} hidden onChange={onMidiFile} />
                  </MuiButton>
                  {midiFile && <FileName>{midiFile.name}</FileName>}
                </Actions>
                {midiFile && (
                  <>
                    <KeyField>
                      <label htmlFor="midi-key">{t('melodies.midiKey')}</label>
                      <select id="midi-key" value={midiTonic} onChange={(e) => setMidiTonic(Number(e.target.value))}>
                        {KEY_NOTES.map((note) => (
                          <option key={note} value={pitchClassOf(note)}>
                            {note}
                          </option>
                        ))}
                      </select>
                    </KeyField>
                    <Hint>{t('melodies.midiKeyHint')}</Hint>
                    {midiMelody && !midiUnplayable && (
                      <>
                        <Hint>
                          {t('melodies.midiBagpipes')}:{' '}
                          {midiMelody.bagpipes
                            .map((type) => t(`dudas.${getTranslationKeyByBagpipeType(type)}`))
                            .join(', ')}
                        </Hint>
                        {midiMelody.warnings.map((warning) => (
                          <Hint key={warning}>{warning}</Hint>
                        ))}
                      </>
                    )}
                    <TextField
                      label={t('melodies.nameLabel')}
                      value={midiTitle}
                      onChange={(e) => setMidiTitle(e.target.value)}
                      inputProps={{ maxLength: MAX_TITLE_LENGTH }}
                      InputLabelProps={{ shrink: true }}
                      error={!finalMidiTitle}
                      fullWidth
                      margin="normal"
                    />
                  </>
                )}
                {(midiConversion?.error || midiSaveError) && (
                  <ErrorText>{midiConversion?.error || midiSaveError}</ErrorText>
                )}
                {midiUnplayable && (
                  <FixBox>
                    <ErrorText>{t('melodies.midiNoBagpipe')}</ErrorText>
                    <Hint>{t('melodies.fixInEditorHint')}</Hint>
                    <Actions>
                      <Button onClick={() => openInEditor(finalMidiTitle || midiMelody!.title, midiMelody!.roll)}>
                        {t('melodies.openInEditor')}
                      </Button>
                    </Actions>
                  </FixBox>
                )}
                {midiFile && (
                  <Actions>
                    <Button
                      onClick={onSaveMidi}
                      disabled={!midiMelody || midiUnplayable || !finalMidiTitle || isSavingMidi}
                    >
                      {isSavingMidi ? <CircularProgress size={16} /> : t('melodies.save')}
                    </Button>
                    <MuiButton onClick={closeForm}>{t('melodies.cancelEdit')}</MuiButton>
                  </Actions>
                )}
              </>
            ) : (
              <>
                <Hint>
                  {t('melodies.abcFormHint')}{' '}
                  <a href="https://abcnotation.com/learn" target="_blank" rel="noreferrer">
                    {t('melodies.learnAbc')}
                  </a>
                </Hint>
                <TextField
                  label={t('melodies.nameLabel')}
                  value={title}
                  placeholder={parsed?.title}
                  onChange={(e) => setTitle(e.target.value)}
                  inputProps={{ maxLength: MAX_TITLE_LENGTH }}
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                  margin="normal"
                />
                <AbcField
                  label={t('melodies.abcLabel')}
                  value={abc}
                  onChange={(e) => setAbc(e.target.value)}
                  placeholder={EXAMPLE_ABC}
                  multiline
                  minRows={10}
                  maxRows={24}
                  fullWidth
                  margin="normal"
                  variant="outlined"
                  InputLabelProps={{ shrink: true }}
                  error={!!parsed?.error}
                  helperText={
                    parsed?.error
                      ? `${t('melodies.invalid')}: ${parsed.error}`
                      : parsed?.title
                        ? abcUnplayable
                          ? t('melodies.midiNoBagpipe')
                          : t('melodies.valid')
                        : t('melodies.empty')
                  }
                />
                {abcUnplayable && (
                  <FixBox>
                    <Hint>{t('melodies.fixInEditorHint')}</Hint>
                    <Actions>
                      <MuiButton variant="outlined" onClick={onAbcToEditor}>
                        {t('melodies.openInEditor')}
                      </MuiButton>
                    </Actions>
                  </FixBox>
                )}
                {saveError && <ErrorText>{saveError}</ErrorText>}
                <Actions>
                  <Button onClick={onSave} disabled={!canSave}>
                    {isSaving ? <CircularProgress size={16} /> : editingId ? t('melodies.update') : t('melodies.save')}
                  </Button>
                  {!!navigator.clipboard?.readText && (
                    <MuiButton variant="outlined" onClick={onPaste}>
                      {t('melodies.paste')}
                    </MuiButton>
                  )}
                  <MuiButton variant="outlined" onClick={onTry} disabled={!parsed?.title}>
                    {t('melodies.tryIt')}
                  </MuiButton>
                  {!abc && !editingId && (
                    <MuiButton onClick={() => setAbc(EXAMPLE_ABC)}>{t('melodies.example')}</MuiButton>
                  )}
                  <MuiButton onClick={closeForm}>{t('melodies.cancelEdit')}</MuiButton>
                </Actions>
              </>
            )}
          </FormCard>
        )}

        <SavedSection>
          <SectionTitle variant="h5">{t('melodies.saved')}</SectionTitle>
          {!isLoggedIn ? (
            <>
              <Typography>{t('melodies.loginRequired')}</Typography>
              <Actions>
                <Button onClick={() => history.push(routes.login)}>{t('login.login')}</Button>
              </Actions>
            </>
          ) : (
            <>
              {loadError ? (
                <ErrorText>{t('melodies.loadError')}</ErrorText>
              ) : !melodies ? (
                <CircularProgress />
              ) : !melodies.length ? (
                <Typography>{t('melodies.noMelodies')}</Typography>
              ) : (
                <List>
                  {melodies.map((melody) => {
                    const status = reviewStatusOf(melody);
                    return (
                      <Item key={melody.id}>
                        <ItemTitle to={`${routes.app}/${routes.melody}/${melody.id}`}>{melody.title}</ItemTitle>
                        <ReviewBadge status={status} />
                        <ItemDate>{new Date(melody.updatedAt).toLocaleDateString()}</ItemDate>
                        <ItemActions>
                          {(status === 'draft' || status === 'rejected') && (
                            <MuiButton size="small" color="primary" onClick={() => onSubmitForReview(melody)}>
                              {t('melodyEditor.submit')}
                            </MuiButton>
                          )}
                          {status === 'pending' && (
                            <MuiButton size="small" onClick={() => onWithdraw(melody)}>
                              {t('melodies.withdraw')}
                            </MuiButton>
                          )}
                          <ShareButton
                            url={`${window.location.origin}${routes.app}/${routes.melody}/${melody.id}`}
                            title={melody.title}
                            bagpipeType={melody.roll?.bagpipeType}
                          />
                          <MuiButton
                            size="small"
                            onClick={() =>
                              melody.format === 'roll'
                                ? history.push(`${routes.melodyEditor}/${melody.id}`)
                                : onEdit(melody)
                            }
                          >
                            {t('melodies.edit')}
                          </MuiButton>
                          <MuiButton size="small" onClick={() => setInfoFor({ melody, mode: 'edit' })}>
                            {hasInfo(melody.info) ? t('melodyInfo.editButton') : t('melodyInfo.addButton')}
                          </MuiButton>
                          <MuiButton size="small" onClick={() => onDelete(melody)}>
                            {t('melodies.delete')}
                          </MuiButton>
                        </ItemActions>
                        {status === 'rejected' && melody.reviewComment && (
                          <ReviewComment>
                            {t('melodies.reviewComment')}: {melody.reviewComment}
                          </ReviewComment>
                        )}
                      </Item>
                    );
                  })}
                </List>
              )}
            </>
          )}
          <Hint>{t('melodies.privacy')}</Hint>
        </SavedSection>
        {infoFor && (
          <MelodyInfoDialog
            open
            melodyId={infoFor.melody.id}
            title={infoFor.melody.title}
            status={reviewStatusOf(infoFor.melody)}
            info={infoFor.melody.info ?? {}}
            mode={infoFor.mode}
            onClose={() => setInfoFor(null)}
            onSaved={replaceMelody}
          />
        )}
      </Content>
    </Container>
  );
};

const Container = styled.div`
  min-height: 100vh;
  padding-top: 70px;
  background-color: ${mainColors.lightestGrey};
`;

const Content = styled.div`
  max-width: 800px;
  margin: 0 auto;
  padding: 2rem 1.5rem;

  @media (max-width: ${mediaQueries.mobile}) {
    padding: 1rem;
  }
`;

const Title = styled(Typography)`
  color: ${mainColors.darkerGray};
  font-weight: 700 !important;
`;

const Subtitle = styled(Typography)`
  color: ${mainColors.darkerGray};
  margin: 0.5rem 0 1.5rem !important;

  a {
    color: ${mainColors.orange};
  }
`;

const Card = styled.div`
  margin-top: 2rem;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  padding: 1rem 1.5rem 1.5rem;

  @media (max-width: ${mediaQueries.mobile}) {
    padding: 0.5rem 1rem 1rem;
  }
`;

const Options = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;

  @media (max-width: ${mediaQueries.mobile}) {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }
`;

const Option = styled.div<{ $active?: boolean }>`
  display: flex;
  flex-direction: column;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  border: 2px solid ${({ $active }) => ($active ? mainColors.orange : 'transparent')};
  padding: 1.25rem;

  @media (max-width: ${mediaQueries.mobile}) {
    display: grid;
    grid-template-columns: auto 1fr;
    column-gap: 0.75rem;
    padding: 1rem;
  }
`;

const OptionIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: ${mainColors.lightestGrey};
  color: ${mainColors.orange};
  margin-bottom: 0.75rem;

  @media (max-width: ${mediaQueries.mobile}) {
    grid-row: span 3;
    margin-bottom: 0;
  }
`;

const OptionTitle = styled.h3`
  font-family: 'Roboto', sans-serif;
  font-size: 1.1rem;
  font-weight: 500;
  color: ${mainColors.darkerGray};
  margin: 0 0 0.5rem;
`;

const OptionText = styled.p`
  font-family: 'Roboto', sans-serif;
  font-size: 14px;
  line-height: 1.45;
  color: ${mainColors.darkerGray};
  margin: 0 0 1rem;
  flex: 1;
`;

const OptionAction = styled.div`
  button,
  label {
    width: 100%;
  }

  .MuiButton-outlined {
    color: ${mainColors.orange};
    border-color: ${mainColors.orange};
  }

  .MuiButton-contained {
    color: white;
    background-color: ${mainColors.orange};

    &:hover {
      background-color: ${mainColors.orange};
      filter: brightness(0.95);
    }
  }
`;

// Scrolled to when it opens: kept clear of the fixed navbar
const FormCard = styled(Card)`
  scroll-margin-top: 80px;
`;

const FormHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-top: 0.5rem;
`;

const SavedSection = styled.section`
  margin-top: 2.5rem;
`;

const AbcField = styled(TextField)`
  textarea {
    font-family: 'Roboto Mono', Menlo, Consolas, monospace;
    /* iOS Safari zooms the page into any input under 16px and keeps the zoom on later screens */
    font-size: 16px;
  }
`;

const FixBox = styled.div`
  margin-top: 1rem;
  padding: 0.25rem 1rem 1rem;
  border-radius: 8px;
  background: ${mainColors.lightestGrey};
`;

const KeyField = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1rem;
  font-family: 'Roboto', sans-serif;
  color: ${mainColors.darkerGray};

  select {
    /* iOS Safari zooms into inputs under 16px */
    font-size: 16px;
    padding: 0.25rem 0.5rem;
  }
`;

const FileName = styled.span`
  font-family: 'Roboto', sans-serif;
  color: ${mainColors.darkerGray};
  overflow-wrap: anywhere;
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1rem;
`;

const Hint = styled(Typography).attrs({ variant: 'body2' })`
  color: ${mainColors.darkerGray};
  margin-top: 1rem !important;

  a {
    color: ${mainColors.orange};
  }
`;

const ErrorText = styled(Typography)`
  color: #c62828;
  margin-top: 0.5rem !important;
`;

const SectionTitle = styled(Typography)`
  color: ${mainColors.darkerGray};
  margin-bottom: 0.5rem !important;
`;

const List = styled.ul`
  list-style: none;
  margin: 0 0 2rem;
  padding: 0;
`;

const Item = styled.li`
  font-family: 'Roboto', sans-serif;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 1rem;
  padding: 0.5rem 0;
  border-bottom: 1px solid ${mainColors.lightGrey};
`;

const ItemTitle = styled(Link)`
  flex: 1 1 12rem;
  color: ${mainColors.darkerGray};
  font-weight: 500;
  text-decoration: none;
  overflow-wrap: anywhere;

  &:hover {
    color: ${mainColors.orange};
  }
`;

const ItemDate = styled.span`
  font-size: 12px;
  color: ${mainColors.midGrey};
`;

const ItemActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
`;

const ReviewComment = styled.p`
  flex: 1 1 100%;
  margin: 0.25rem 0 0;
  font-size: 13px;
  color: #c62828;
  overflow-wrap: anywhere;
`;

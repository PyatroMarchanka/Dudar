import React, { useContext, useState } from 'react';
import { ListItemIcon, ListItemText, Menu, MenuItem } from '@material-ui/core';
import { Check, ExpandMore } from '@material-ui/icons';
import { useTranslation } from 'react-i18next';
import { useHistory, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { store } from '../../context';
import {
  getVersionOptionsForBagpipe,
  readVersionParam,
  requestedVersionBagpipes,
  VersionOption,
  versionParam,
  versionParamFor,
} from '../../dataset/songs/versions';
import { getTranslationKeyByBagpipeType } from '../../interfaces/enumUtils';
import { mainColors } from '../../utils/theme';
import { mediaQueries } from '../../constants/style';

// The name a version is shown with: its label, or "Basic" for the default version without one
export const useVersionName = () => {
  const { t } = useTranslation('translation');
  return (option: Pick<VersionOption, 'id' | 'label'>) => option.label || String(t('versions.basic'));
};

// Under the song title: the version being played, which opens the list of the
// song's other versions for the user's bagpipe (its basic one first). Hidden when the
// bagpipe has one version. A link to a version for another bagpipe gets a note
// with a button to switch to that bagpipe.
export const SongVersions = () => {
  const { t } = useTranslation('translation');
  const versionName = useVersionName();
  const history = useHistory();
  const location = useLocation();
  const {
    state: { activeSong, bagpipeType },
    setBagpipeType,
  } = useContext(store);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  if (!activeSong) return null;

  const requested = readVersionParam(location.search);
  const otherBagpipes = requestedVersionBagpipes(activeSong, bagpipeType, requested);
  const options = getVersionOptionsForBagpipe(activeSong, bagpipeType);
  const activeId = activeSong.activeVersionId ?? '';
  const active = options.find((option) => option.id === activeId) ?? options[0];

  const otherBagpipeNote = otherBagpipes?.length ? (
    <OtherBagpipe>
      {/* Only the button fits a phone's header; it says which bagpipe in its tooltip */}
      <button
        type="button"
        onClick={() => setBagpipeType(otherBagpipes[0])}
        title={String(
          t('versions.forOtherBagpipe', {
            bagpipe: t(`dudas.${getTranslationKeyByBagpipeType(otherBagpipes[0])}`),
          })
        )}
      >
        {t('versions.switchBagpipe')}
      </button>
    </OtherBagpipe>
  ) : null;

  if (options.length < 2 || !active) return otherBagpipeNote;

  const choose = (id: string) => {
    setAnchor(null);
    if (id === activeId) return;
    const search = new URLSearchParams(location.search);
    // The bagpipe's basic version needs no parameter
    const value = versionParamFor(activeSong, bagpipeType, id);
    if (value) search.set(versionParam, value);
    else search.delete(versionParam);
    const query = search.toString();
    history.replace({ pathname: location.pathname, search: query ? `?${query}` : '' });
  };

  const details = (option: VersionOption) =>
    [option.author, option.level && t(`versions.levels.${option.level}`)].filter(Boolean).join(' · ');

  return (
    <>
      {otherBagpipeNote}
      <Toggle
        type="button"
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-haspopup="true"
        aria-expanded={Boolean(anchor)}
        title={String(t('versions.choose'))}
      >
        <span className="name">{versionName(active)}</span>
        <span className="count">{t('versions.count', { count: options.length })}</span>
        <ExpandMore className={anchor ? 'arrow open' : 'arrow'} fontSize="small" />
      </Toggle>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        getContentAnchorEl={null}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
        PaperProps={{ style: { borderRadius: 8, minWidth: 240, maxWidth: 340 } }}
      >
        <MenuHeader>{t('versions.title')}</MenuHeader>
        {options.map((option) => (
          <MenuItem key={option.id || 'default'} selected={option.id === activeId} onClick={() => choose(option.id)}>
            <ListItemIcon style={{ minWidth: 32 }}>
              {option.id === activeId ? <Check style={{ color: mainColors.orange }} fontSize="small" /> : <span />}
            </ListItemIcon>
            <ListItemText primary={versionName(option)} secondary={details(option) || undefined} />
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};

const Toggle = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  margin-top: 2px;
  padding: 2px 6px 2px 10px;
  border: 1px solid rgba(43, 35, 33, 0.25);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.85);
  color: #2b2321;
  font-family:
    'Inter',
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    Roboto,
    Arial,
    sans-serif;
  font-size: 13px;
  line-height: 1.4;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    border-color: ${mainColors.orange};
  }

  .name {
    font-weight: 600;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .count {
    color: #6b605c;
    white-space: nowrap;
  }

  .arrow {
    transition: transform 0.15s ease;
  }

  .arrow.open {
    transform: rotate(180deg);
  }

  @media (max-width: ${mediaQueries.mobile}) {
    font-size: 12px;
  }
`;

const OtherBagpipe = styled.div`
  display: flex;
  justify-content: center;
  gap: 6px;
  max-width: 100%;
  margin-top: 2px;
  font-family:
    'Inter',
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    Roboto,
    Arial,
    sans-serif;
  font-size: 12px;
  color: #6b605c;

  button {
    flex-shrink: 0;
    padding: 0;
    border: none;
    background: none;
    color: ${mainColors.orange};
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
`;

const MenuHeader = styled.li`
  padding: 6px 16px 4px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #6b605c;
  list-style: none;
`;

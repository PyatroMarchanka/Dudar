import { useContext } from "react";
import { useTranslation } from "react-i18next";
import { store } from "../../../context";
import { BagpipeTypes } from "../../../interfaces";
import { RedRadio } from "../../global/RedRadioButton";
import styled from "styled-components";
import { settingsColors } from "./styles";
import { bagpipes } from "../../../dataset/bagpipes";
import { useUpdateUserSettings } from "../../../hooks/useGoogleProfile";
import Modal from "../../global/Modal";
import { IconButton } from "@material-ui/core";
import { Icon } from "../../global/Icon";
import { Add } from "@material-ui/icons";
import { currentBrand, isFluteBrand, isFluteInstrument } from "../../../brand";
import { keyForInstrument } from "../../../utils/instrumentKey";

export const InstrumentTypes = () => {
  const { t } = useTranslation("translation");
  const { updateUserSettings } = useUpdateUserSettings();
  const {
    state: { bagpipeType, transpose },
    setBagpipeType,
    setTranspose,
  } = useContext(store);

  // Bagpipes of one country share a row: it shows the chosen one (or the first),
  // and the + button opens the list of them all
  const bagpipeGroups = [
    [
      BagpipeTypes.BelarusianTraditionalDuda,
      BagpipeTypes.BelarusianOpenDuda,
      BagpipeTypes.BelarusianNONTraditionalDuda,
    ],
    [BagpipeTypes.Polish, BagpipeTypes.TripleChanter, BagpipeTypes.Silesian],
  ];
  const otherTypes = [BagpipeTypes.Dudelsack, BagpipeTypes.Highlander];

  const onChange = (bagpipeType: BagpipeTypes) => {
    setBagpipeType(bagpipeType);
    // Some bagpipes play only in a few keys
    const key = keyForInstrument(bagpipeType, transpose);
    if (key !== transpose) {
      setTranspose(key);
    }
    // The backend keeps one instrument per user, and it belongs to the bagpipe site
    if (!isFluteInstrument(bagpipeType)) {
      updateUserSettings(key !== transpose ? { bagpipeType, transpose: key } : { bagpipeType });
    }
  };

  if (isFluteBrand) {
    return (
      <InstrumentTypesContainer>
        {currentBrand.instruments.map((type) => (
          <TypeItem key={type} onClick={() => onChange(type)}>
            <RedRadio
              checked={type === bagpipeType}
              name="radio-button-demo"
              inputProps={{ "aria-label": "C" }}
            />
            <BigTitle>{t(`dudas.${bagpipes[type].name}`)}</BigTitle>
          </TypeItem>
        ))}
      </InstrumentTypesContainer>
    );
  }

  return (
    <InstrumentTypesContainer>
      {bagpipeGroups.map((group) => {
        const shown = group.includes(bagpipeType) ? bagpipeType : group[0];
        return (
          <BagpipeGroup key={group[0]}>
            <TypeItem onClick={() => onChange(shown)}>
              <RedRadio
                checked={group.includes(bagpipeType)}
                name="radio-button-demo"
                inputProps={{ "aria-label": "C" }}
              />
              <BigTitle>{t(`dudas.${bagpipes[shown].name}`)}</BigTitle>
            </TypeItem>

            <Modal
              triggerComponent={
                <IconButton>
                  <Icon type="material" fill={settingsColors.ink} Icon={Add} />
                </IconButton>
              }
            >
              {group.map((type) => (
                <TypeItem key={type} onClick={() => onChange(type)}>
                  <RedRadio
                    checked={type === bagpipeType}
                    name="radio-button-demo"
                    inputProps={{ "aria-label": "C" }}
                  />
                  <BigTitle>{t(`dudas.${bagpipes[type].name}`)}</BigTitle>
                </TypeItem>
              ))}
            </Modal>
          </BagpipeGroup>
        );
      })}
      {otherTypes.map((type, i) => (
        <TypeItem key={type} onClick={() => onChange(type as BagpipeTypes)}>
          <RedRadio
            checked={type === bagpipeType}
            name="radio-button-demo"
            inputProps={{ "aria-label": "C" }}
          />
          <BigTitle>{t(`dudas.${bagpipes[type].name}`)}</BigTitle>
        </TypeItem>
      ))}
    </InstrumentTypesContainer>
  );
};

const BagpipeGroup = styled.div`
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  padding-right: 8px;
`;

const InstrumentTypesContainer = styled.div`
  display: flex;
  flex-direction: column;
`;

const TypeItem = styled.div`
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  align-items: center;
  min-width: 0;
  padding: 0 20px 0 12px;
  cursor: pointer;
`;

const BigTitle = styled.h3`
  color: ${settingsColors.ink};
  font-family: "Inter";
  font-style: normal;
  font-weight: 500;
  font-size: 16px;
  line-height: 140%;
  letter-spacing: 0.003em;
  margin: 10px 0 10px 4px;
`;

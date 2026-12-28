import { useContext, useState } from "react";
import { useTranslation } from "react-i18next";
import { store } from "../../../context";
import { BagpipeTypes } from "../../../interfaces";
import { RedRadio } from "../../global/RedRadioButton";
import styled from "styled-components";
import { settingsColors } from "./styles";
import { bagpipes } from "../../../dataset/bagpipes";
import { useUpdateUserSettings } from "../../../hooks/useGoogleProfile";
import { Icon } from "../../global/Icon";
import { ExpandMore } from "@material-ui/icons";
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

  // Bagpipes of one family share a row: its bold title is the family, the chosen
  // type (or the first) is shown under it, and the arrow opens the types below
  const bagpipeGroups: { family: string; types: BagpipeTypes[] }[] = [
    {
      family: "belarusian",
      types: [
        BagpipeTypes.BelarusianTraditionalDuda,
        BagpipeTypes.BelarusianOpenDuda,
        BagpipeTypes.BelarusianNONTraditionalDuda,
      ],
    },
    { family: "polish", types: [BagpipeTypes.Polish, BagpipeTypes.TripleChanter, BagpipeTypes.Silesian] },
  ];
  const [openFamily, setOpenFamily] = useState<string | null>(null);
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
      {bagpipeGroups.map(({ family, types }) => {
        const shown = types.includes(bagpipeType) ? bagpipeType : types[0];
        const isOpen = openFamily === family;
        return (
          <div key={family}>
            <TypeItem
              role="button"
              aria-expanded={isOpen}
              onClick={() => setOpenFamily(isOpen ? null : family)}
            >
              <RedRadio checked={types.includes(bagpipeType)} name="radio-button-demo" inputProps={{ "aria-label": "C" }} />
              <FamilyTitle>
                <strong>{t(`bagpipeFamilies.${family}`)}</strong>
                <span>{t(`dudas.${bagpipes[shown].name}`)}</span>
              </FamilyTitle>
              <Arrow $open={isOpen}>
                <Icon type="material" fill={settingsColors.ink} Icon={ExpandMore} />
              </Arrow>
            </TypeItem>
            {isOpen && (
              <FamilyTypes>
                {types.map((type) => (
                  <TypeItem key={type} onClick={() => onChange(type)}>
                    <RedRadio checked={type === bagpipeType} name="radio-button-demo" inputProps={{ "aria-label": "C" }} />
                    <BigTitle>{t(`dudas.${bagpipes[type].name}`)}</BigTitle>
                  </TypeItem>
                ))}
              </FamilyTypes>
            )}
          </div>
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

const FamilyTitle = styled.div`
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  margin: 8px 0 8px 4px;
  font-family: "Inter";
  color: ${settingsColors.ink};

  strong {
    font-size: 16px;
    font-weight: 700;
    line-height: 140%;
  }

  span {
    font-size: 14px;
    line-height: 130%;
    opacity: 0.75;
  }
`;

const Arrow = styled.div<{ $open: boolean }>`
  display: flex;
  margin-left: 8px;
  transition: transform 0.2s;
  transform: rotate(${({ $open }) => ($open ? "180deg" : "0deg")});
`;

const FamilyTypes = styled.div`
  padding-left: 28px;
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

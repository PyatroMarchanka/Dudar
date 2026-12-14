import React from 'react';
import styled from 'styled-components';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ArrowBackIcon from '@material-ui/icons/ArrowBack';
import { Navbar } from '../global/Navbar';
import { routes } from '../../router/routes';
import { mainColors } from '../../utils/theme';
import { RecognizeMelody } from './RecognizeMelody';

// The page /melodies/recognize, opened from the add options of My melodies
const RecognizeMelodyPage = () => {
  const { t } = useTranslation('translation');

  return (
    <Container>
      <Navbar />
      <Content>
        <Back to={routes.melodies}>
          <ArrowBackIcon fontSize="small" />
          {t('recognize.back')}
        </Back>
        <RecognizeMelody />
      </Content>
    </Container>
  );
};

export default RecognizeMelodyPage;

const Container = styled.div`
  min-height: 100vh;
  padding-top: 70px;
  background-color: ${mainColors.lightestGrey};
  font-family: 'Roboto', Arial, sans-serif;
`;

const Content = styled.div`
  max-width: 640px;
  margin: 0 auto;
  padding: 1rem 12px 2rem;
  display: flex;
  flex-direction: column;
  align-items: stretch;
`;

const Back = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  align-self: flex-start;
  color: ${mainColors.orange};
  text-decoration: none;
  font-size: 15px;
`;

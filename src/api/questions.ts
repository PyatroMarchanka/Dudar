import axios from 'axios';
import { links } from './links';

export interface QuestionInput {
  message: string;
  name?: string;
  // Optional: without it the owner can read the message but can't answer
  email?: string;
  language?: string;
  page?: string;
  // Honeypot, always empty for people
  website?: string;
}

// Format check only, the same rule as the server's
export const isValidEmail = (email: string) => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

export const questionsApi = {
  send: async (question: QuestionInput) => {
    await axios.post(links.questions, question, { timeout: 15000 });
  },
};

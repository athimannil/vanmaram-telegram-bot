import axios from "axios";
import { wordLanguage } from "../utils/language";

export interface DictionaryResponse {
  word: string;
  meaning: string[];
  source: string;
}

export const getMeaning = async (word: string): Promise<DictionaryResponse> => {
  const url = `${process.env.API_URL}/meaning/${wordLanguage(
    word
  )}/${encodeURIComponent(word)}`;

  try {
    const response = await axios.get<DictionaryResponse>(url);

    if (response.data && response.data.meaning) {
      return response.data;
    } else {
      throw new Error("No meaning found for this word.");
    }
  } catch (error) {
    throw new Error("Something went wrong. Please try again.");
  }
};

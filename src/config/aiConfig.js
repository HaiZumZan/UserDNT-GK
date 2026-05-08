import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = "AIzaSyB3EEBO7XF2Fo73MG_BgYMP-twBDppokUE"; // Từ user cung cấp

export const genAI = new GoogleGenerativeAI(API_KEY);

export const getGeminiModel = () => {
  return genAI.getGenerativeModel({
    model: "gemini-flash-latest",
  });
};

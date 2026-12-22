import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(apiKey);

const model = genAI.getGenerativeModel({
  model: "gemini-3.5-flash-lite",
});

const generationConfig = {
  maxOutputTokens: 8192,
  responseMimeType: "text/plain",
};

async function run(prompt, history = []) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const chatSession = model.startChat({
        generationConfig,
        history,
      });

      const result = await chatSession.sendMessage(prompt);
      return result.response.text();
    } catch (error) {
      // retry only when the server is busy
      if (error.status !== 503 || attempt === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
}

export default run;
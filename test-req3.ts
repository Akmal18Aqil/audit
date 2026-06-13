import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();

async function run() {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const config: any = {
    tools: [{ googleSearch: {} }]
  };
  try {
    let response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: "what is the price of rtx 5090 in indonesia?",
      config: config
    });
    console.log(response.text);
  } catch(e: any) {
    if (e.message && e.message.includes("429")) {
        console.log("Caught 429! Retrying without tools...");
        delete config.tools;
        let res2 = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: "what is the price of rtx 5090 in indonesia?",
            config: config
          });
        console.log("Success on retry!");
    } else {
        console.error("Other error:", e.message);
    }
  }
}
run();

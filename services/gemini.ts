import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const solveMathProblem = async (textPrompt: string, imageBase64?: string): Promise<string> => {
  try {
    const parts: any[] = [];
    
    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: imageBase64
        }
      });
    }

    parts.push({
      text: `You are an expert math tutor. Solve the following problem step-by-step. 
      If an image is provided, analyze the mathematical content in the image.
      Provide the final answer clearly at the end. 
      Keep the formatting clean using Markdown.
      
      Problem: ${textPrompt}`
    });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts },
      config: {
        systemInstruction: "You are a helpful and encouraging math tutor.",
        thinkingConfig: { thinkingBudget: 0 } // Faster response for standard solver
      }
    });

    return response.text || "I couldn't solve that right now.";
  } catch (error) {
    console.error("Gemini Solver Error:", error);
    return "Sorry, I encountered an error while solving the problem.";
  }
};

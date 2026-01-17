
import { GoogleGenAI } from "@google/genai";

const API_KEY = process.env.API_KEY || '';

export const editImageWithGemini = async (
  base64Data: string,
  mimeType: string,
  prompt: string
): Promise<string | null> => {
  try {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    
    // Explicitly instruct the model to preserve quality and dimensions with authoritative wording
    const enhancedPrompt = `
      ROLE: You are a world-class digital image forensics and restoration specialist.
      
      TASK: Edit the following image according to this instruction: "${prompt}"
      
      CRITICAL STYLE GUIDELINES (MANDATORY):
      1. EXACT DIMENSIONS: The output image MUST have the identical pixel width and height as the input. Do not crop, scale, or resize.
      2. FONT CLONING: When changing numbers or text, you MUST clone the exact font family, weight, kerning (letter spacing), and anti-aliasing style from the surrounding text in the original image.
      3. COLOR MATCHING: The color, opacity, and any gradients/shadows on the new text/numbers must be a 100% match to the source.
      4. TEXTURE PRESERVATION: Preserve the underlying texture (e.g., paper grain, digital noise, screen pixels, metallic sheen). The edit should look like it was part of the original photo or document.
      5. SEAMLESS BLENDING: There must be no visible edges or "photoshopped" artifacts where the content was changed.
      
      Ensure the final image quality (DPI and clarity) is indistinguishable from the original.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType,
            },
          },
          {
            text: enhancedPrompt,
          },
        ],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }

    return null;
  } catch (error) {
    console.error("Gemini Edit Error:", error);
    throw error;
  }
};

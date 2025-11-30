import { GoogleGenAI, Type } from "@google/genai";
import { OcrResult } from "../types";

// Helper to convert File to Base64
export const fileToGenerativePart = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove the data URL prefix (e.g., "data:image/jpeg;base64,")
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const extractStudentData = async (imageFile: File): Promise<OcrResult> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("API_KEY is missing");

    const ai = new GoogleGenAI({ apiKey });
    const base64Data = await fileToGenerativePart(imageFile);

    const modelId = "gemini-2.5-flash"; 

    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: imageFile.type,
              data: base64Data,
            },
          },
          {
            text: `Extract student details from this Identity Card image.
            
            Fields required:
            - Name
            - Father's Name
            - School Name
            - Class
            - Section
            - Roll Number
            - Gender (Infer from photo or name if not explicitly stated: 'Male', 'Female', or 'Other')

            Strict Requirements:
            - If a text field is blurred or not found, use an empty string "".
            - Do not invent data.
            - Return strictly valid JSON matching the schema.`,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            fatherName: { type: Type.STRING },
            schoolName: { type: Type.STRING },
            className: { type: Type.STRING },
            section: { type: Type.STRING },
            rollNumber: { type: Type.STRING },
            gender: { type: Type.STRING, enum: ['Male', 'Female', 'Other'] },
          },
        },
      },
    });

    // Access the text property directly as per latest SDK guidelines
    if (response.text) {
      return JSON.parse(response.text) as OcrResult;
    }
    throw new Error("No data returned from AI");
  } catch (error) {
    console.error("OCR Extraction failed:", error);
    // Return empty object as fallback to allow manual entry
    return {};
  }
};
import { GoogleGenAI, Modality, Type, GenerateContentResponse } from "@google/genai";
import type { AspectRatio, FileData, Operation } from '../types';

if (!process.env.API_KEY) {
    console.warn("API_KEY environment variable not set. Using a placeholder. Please set your API key.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "YOUR_API_KEY_HERE" });

const fileToGenerativePart = (file: FileData) => {
  return {
    inlineData: {
      data: file.base64,
      mimeType: file.mimeType,
    },
  };
};

export const generateImage = async (prompt: string, negativePrompt: string, aspectRatio: AspectRatio, seed?: number | null): Promise<{ imageBase64: string }> => {
  const config: {
      numberOfImages: number;
      outputMimeType: string;
      aspectRatio: AspectRatio;
      seed?: number;
  } = {
    numberOfImages: 1,
    outputMimeType: 'image/jpeg',
    aspectRatio,
  };

  if (seed && Number.isInteger(seed)) {
      config.seed = seed;
  }

  const response = await ai.models.generateImages({
    model: 'imagen-4.0-generate-001',
    prompt: `${prompt} ${negativePrompt ? ` --no ${negativePrompt}` : ''}`,
    config,
  });

  if (!response.generatedImages || response.generatedImages.length === 0) {
    throw new Error('Image generation failed.');
  }
  return { imageBase64: response.generatedImages[0].image.imageBytes };
};


export const editImage = async (prompt: string, baseImage: FileData, blendImage: FileData | null): Promise<{ imageBase64: string, text?: string }> => {
    const parts = [
        fileToGenerativePart(baseImage),
        { text: prompt },
    ];
    if (blendImage) {
        parts.splice(1, 0, fileToGenerativePart(blendImage));
    }

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: { parts },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    let imageBase64 = '';
    let text = '';
    
    if (response.candidates && response.candidates[0].content.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                imageBase64 = part.inlineData.data;
            } else if (part.text) {
                text += part.text + '\n';
            }
        }
    }

    if (!imageBase64) {
        throw new Error('Image editing failed to produce an image.');
    }

    return { imageBase64, text: text.trim() || undefined };
};

export const inpaintImage = async (prompt: string, baseImage: FileData, maskImage: FileData): Promise<{ imageBase64: string, text?: string }> => {
    const parts = [
        { text: prompt },
        fileToGenerativePart(baseImage),
        fileToGenerativePart(maskImage),
    ];

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: { parts },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    let imageBase64 = '';
    let text = '';
    
    if (response.candidates && response.candidates[0].content.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                imageBase64 = part.inlineData.data;
            } else if (part.text) {
                text += part.text + '\n';
            }
        }
    }

    if (!imageBase64) {
        throw new Error('Image inpainting failed to produce an image.');
    }

    return { imageBase64, text: text.trim() || undefined };
};


export const generateVideo = async (prompt: string, baseImage: FileData | null): Promise<Operation> => {
    const operation = await ai.models.generateVideos({
        model: 'veo-2.0-generate-001',
        prompt,
        ...(baseImage && { image: { imageBytes: baseImage.base64, mimeType: baseImage.mimeType } }),
        config: {
            numberOfVideos: 1,
        },
    });
    return operation;
};

export const checkVideoOperation = async (operation: Operation): Promise<Operation> => {
    // FIX: Cast `operation` to `any`. The custom `Operation` type is a subset of the SDK's `GenerateVideosOperation` type.
    // This is safe because the object passed is the full operation object from the SDK.
    return await ai.operations.getVideosOperation({ operation: operation as any });
};

export const translateText = async (text: string): Promise<string> => {
  const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Translate the following text to English: "${text}"`,
  });
  return response.text.trim();
};

export const buildPrompt = async (promptTemplate: string): Promise<string> => {
  const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: promptTemplate,
  });
  return response.text.trim();
};

export const fetchVideoAsBlob = async (uri: string): Promise<Blob> => {
    const apiKey = process.env.API_KEY || "YOUR_API_KEY_HERE";
    const response = await fetch(`${uri}&key=${apiKey}`);
    if (!response.ok) {
        throw new Error(`Failed to fetch video: ${response.statusText}`);
    }
    return response.blob();
};

export enum Mode {
  Image = 'image',
  Video = 'video',
}

export type AspectRatio = '1:1' | '16:9' | '9:16' | '4:3' | '3:4';

export interface FileData {
  base64: string;
  mimeType: string;
  name: string;
}

export interface GeneratedMedia {
  type: 'image' | 'video';
  url: string; // data URL for image, object URL for video
  text?: string;
  base64?: string; // Storing base64 for images for persistence
}

export interface Creation {
  id?: number;
  timestamp: number;
  media: GeneratedMedia;
  state: {
    mode: Mode;
    prompt: string;
    negativePrompt: string;
    aspectRatio: AspectRatio;
    baseImage: FileData | null;
    blendImage: FileData | null;
    seed: number | null;
  };
}

export interface Operation {
    // FIX: Made name optional to match the Gemini API's GenerateVideosOperation type.
    name?: string;
    // FIX: Made `done` optional to match the Gemini API's `GenerateVideosOperation` type.
    done?: boolean;
    response?: {
        generatedVideos?: {
            // FIX: Made `video` optional to align with the Gemini API's `GeneratedVideo` type, as it is not always present in the operation response.
            video?: {
                // FIX: Made `uri` optional to match the Gemini API's `GenerateVideosOperation` type.
                uri?: string;
            };
        }[];
    };
    // FIX: Updated `error` to be compatible with the SDK's `GenerateVideosOperation` type which uses `Record<string, unknown>` for the error property.
    // This makes `code` and `message` optional and allows other properties to exist.
    error?: {
      code?: number;
      message?: string;
      [key: string]: any;
    };
}

export interface PromptHistoryItem {
  id: number;
  prompt: string;
  thumbnail?: string; // data URL for image thumbnail
  type: 'image' | 'video';
}

export interface EditorState {
  prompt: string;
  editMode: 'inpaint' | 'outpaint';
  tool: 'brush' | 'eraser';
  brushSize: number;
  frameSize: number;
  isMaskVisible: boolean;
  maskDataUrl: string | null;
}
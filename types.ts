
export interface ImageData {
  base64: string;
  mimeType: string;
  width: number;
  height: number;
  name: string;
}

export interface EditHistoryItem {
  id: string;
  original: ImageData;
  edited: string;
  prompt: string;
  timestamp: number;
}

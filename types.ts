export type TextObject = {
  id: number;
  x: number;
  y: number;
  value: string;
  color: string;
  fontSize: number;
};

export interface AnnotationState {
  drawingDataUrl: string;
  texts: TextObject[];
}

export interface LogImage {
  id: string; // Unique ID for each image
  originalDataUrl: string;
  annotatedDataUrl: string;
  annotations?: AnnotationState;
  caption?: string; // Optional caption for each image
}

export interface Log {
  id: string;
  description: string;
  timestamp: number;
  images: LogImage[];
}

export interface Project {
  id: string;
  name: string;
  createdAt: number;
  logs: Log[];
}

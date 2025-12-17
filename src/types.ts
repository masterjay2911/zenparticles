export type ShapeType = 'sphere' | 'heart' | 'flower' | 'saturn' | 'buddha' | 'fireworks';

export interface HandData {
  tension: number;
  clap: boolean;
}

export interface ParticleProps {
  handData: HandData;
  shape: ShapeType;
  color: string;
}

export interface ControlsProps {
  setShape: (shape: ShapeType) => void;
  setColor: (color: string) => void;
  handTension: number;
  currentShape: ShapeType;
}

export type ShapeGenerator = (count: number) => Float32Array;

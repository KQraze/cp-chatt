import type { Canvas } from "fabric";

// Расширяем Canvas для поддержки isDragging
export interface CanvasWithDrag extends Canvas {
  isDragging?: boolean
}
import { NodeData, Guide, ResizeHandle } from '../../../types';

export const getSnapGuides = (
  draggingNode: NodeData,
  newX: number,
  newY: number,
  otherNodes: NodeData[]
): { x: number; y: number; guides: Guide[] } => {
  const SNAP_THRESHOLD = 5;
  const guides: Guide[] = [];
  
  let snappedX = newX;
  let snappedY = newY;

  // Center X
  const centerX = newX + draggingNode.width / 2;
  // Center Y
  const centerY = newY + draggingNode.height / 2;

  otherNodes.forEach(other => {
    const otherCenterX = other.x + other.width / 2;
    const otherCenterY = other.y + other.height / 2;

    // Snap Left to Left
    if (Math.abs(newX - other.x) < SNAP_THRESHOLD) {
      snappedX = other.x;
      guides.push({ type: 'vertical', x: other.x, start: Math.min(newY, other.y), end: Math.max(newY + draggingNode.height, other.y + other.height) });
    }
    // Snap Top to Top
    if (Math.abs(newY - other.y) < SNAP_THRESHOLD) {
      snappedY = other.y;
      guides.push({ type: 'horizontal', y: other.y, start: Math.min(newX, other.x), end: Math.max(newX + draggingNode.width, other.x + other.width) });
    }
  });

  return { x: snappedX, y: snappedY, guides };
};

export const getResizeSnap = (
  newX: number,
  newY: number,
  newWidth: number,
  newHeight: number,
  handle: ResizeHandle,
  otherNodes: NodeData[]
): { x: number; y: number; width: number; height: number; guides: Guide[] } => {
  // Simplified snapping for resize - just return values for now to prevent crash
  return { x: newX, y: newY, width: newWidth, height: newHeight, guides: [] };
};
import React from 'react';
import { NodeData } from '../../types';

interface ConnectionLineProps {
  fromNode: NodeData;
  toNode: NodeData;
  fromHandle: 'top' | 'right' | 'bottom' | 'left';
  toHandle: 'top' | 'right' | 'bottom' | 'left';
  isSelected?: boolean;
  onSelect?: () => void;
}

const getHandleCoords = (node: NodeData, handle: 'top' | 'right' | 'bottom' | 'left') => {
    switch (handle) {
        case 'top': return { x: node.x + node.width / 2, y: node.y };
        case 'right': return { x: node.x + node.width, y: node.y + node.height / 2 };
        case 'bottom': return { x: node.x + node.width / 2, y: node.y + node.height };
        case 'left': return { x: node.x, y: node.y + node.height / 2 };
        default: return { x: node.x, y: node.y }; // Should not happen
    }
};


const ConnectionLine: React.FC<ConnectionLineProps> = ({ fromNode, toNode, fromHandle, toHandle, isSelected, onSelect }) => {
  const { x: fromX, y: fromY } = getHandleCoords(fromNode, fromHandle);
  const { x: toX, y: toY } = getHandleCoords(toNode, toHandle);
  
  const controlOffset = 50;
  let controlX1 = fromX, controlY1 = fromY;
  let controlX2 = toX, controlY2 = toY;

  switch (fromHandle) {
      case 'right': controlX1 += controlOffset; break;
      case 'left': controlX1 -= controlOffset; break;
      case 'bottom': controlY1 += controlOffset; break;
      case 'top': controlY1 -= controlOffset; break;
  }
  
  switch (toHandle) {
      case 'right': controlX2 += controlOffset; break;
      case 'left': controlX2 -= controlOffset; break;
      case 'bottom': controlY2 += controlOffset; break;
      case 'top': controlY2 -= controlOffset; break;
  }
  
  const pathData = `M ${fromX} ${fromY} C ${controlX1} ${controlY1}, ${controlX2} ${controlY2}, ${toX} ${toY}`;

  return (
    <g onClick={(e) => {
        e.stopPropagation();
        onSelect && onSelect();
    }}>
        {/* Invisible wide path for easier clicking */}
        <path
            d={pathData}
            stroke="transparent"
            strokeWidth="20"
            fill="none"
            style={{ cursor: 'pointer' }}
        />
        {/* Visible path */}
        <path
            d={pathData}
            stroke={isSelected ? "#3b82f6" : "#9ca3af"}
            strokeWidth={isSelected ? "3" : "2"}
            fill="none"
            markerEnd={isSelected ? "url(#arrowhead-selected)" : "url(#arrowhead)"}
            style={{ pointerEvents: 'none' }}
        />
    </g>
  );
};

export default ConnectionLine;
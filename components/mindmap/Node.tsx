
import React, { useState, useRef } from 'react';
import { NodeData, MapToken, ResizeHandle } from '../../types';
import TextNode from './nodes/TextNode';
import ImageNode from './nodes/ImageNode';
import MapNode from './nodes/MapNode';

interface NodeProps {
  data: NodeData;
  isSelected: boolean;
  isHovered: boolean;
  isHoveredAsTarget: boolean;
  onUpdate: (id: string, updates: Partial<NodeData>) => void;
  onBringToFront: (id: string) => void;
  onOpenContextMenu: (e: React.MouseEvent, id: string) => void;
  onMouseDown: (e: React.MouseEvent, id: string) => void;
  onStartConnection: (id: string, handlePosition: 'top' | 'right' | 'bottom' | 'left') => void;
  onAddConnectedNode: (id: string, direction: 'top' | 'right' | 'bottom' | 'left') => void;
  onCancelConnectionPreview: () => void;
  onMouseEnter: (id: string) => void;
  onMouseLeave: () => void;
  onResizeStart: (e: React.MouseEvent, id: string, handle: ResizeHandle) => void;
  onOpenDetailedView: (id: string) => void;
  onTokenTransfer: (sourceId: string, targetId: string, token: MapToken) => void;
  onPortalClick: (targetNodeId: string) => void;
  onPortalContextMenu: (e: React.MouseEvent, nodeId: string, portalId: string) => void;
  connectionPreview: {
    startNodeId: string;
    startHandle: 'top' | 'right' | 'bottom' | 'left';
  } | null;
  onEditEnd?: (text: string) => void;
}

const Node: React.FC<NodeProps> = ({ 
  data, isSelected, isHovered, isHoveredAsTarget, onUpdate, onBringToFront, 
  onOpenContextMenu, onMouseDown, onStartConnection, 
  onAddConnectedNode, onCancelConnectionPreview, 
  onMouseEnter, onMouseLeave, onResizeStart, onOpenDetailedView, onTokenTransfer,
  onPortalClick, onPortalContextMenu, connectionPreview, onEditEnd
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const handleDownInfo = useRef<{ time: number; x: number; y: number } | null>(null);

  const handleMouseDownDrag = (e: React.MouseEvent) => {
    e.stopPropagation();
    
    // Map Node: Only drag on Middle Mouse Button (1)
    if (data.type === 'map') {
        if (e.button !== 1) { // 1 is middle button
            // If left click (0), just select it but don't drag
            if (e.button === 0) {
                 onMouseDown(e, data.id); // Triggers selection in App.tsx but we prevent drag there if needed
            }
            return;
        }
    } else {
        // Other Nodes: Only drag on Left Mouse Button (0)
        if (e.button !== 0 || isEditing) return;
    }
    
    onMouseDown(e, data.id);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onOpenContextMenu(e, data.id);
  };

  const handleMouseDownOnHandle = (e: React.MouseEvent, handlePosition: 'top' | 'right' | 'bottom' | 'left') => {
    e.stopPropagation();
    if(e.button === 0) {
        handleDownInfo.current = { time: Date.now(), x: e.clientX, y: e.clientY };
        onStartConnection(data.id, handlePosition);
    }
  };
  
  const handleMouseUpOnHandle = (e: React.MouseEvent, handlePosition: 'top' | 'right' | 'bottom' | 'left') => {
      e.stopPropagation();
      if (handleDownInfo.current) {
          const isClick = Date.now() - handleDownInfo.current.time < 250 &&
                          Math.hypot(e.clientX - handleDownInfo.current.x, e.clientY - handleDownInfo.current.y) < 5;
  
          if (isClick) {
              onAddConnectedNode(data.id, handlePosition);
              onCancelConnectionPreview();
          }
      }
      handleDownInfo.current = null;
  };

  const ringClass = isHoveredAsTarget ? 'ring-2 ring-green-500 ring-offset-2' 
                : isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : '';
  
  const ConnectionHandle: React.FC<{
    position: 'top' | 'right' | 'bottom' | 'left',
    ariaLabel: string,
  }> = ({ position, ariaLabel }) => {
    const positionStyles = {
        top: { top: '-10px', left: '50%', transform: 'translateX(-50%)' },
        right: { top: '50%', right: '-10px', transform: 'translateY(-50%)' },
        bottom: { bottom: '-10px', left: '50%', transform: 'translateX(-50%)' },
        left: { top: '50%', left: '-10px', transform: 'translateY(-50%)' },
    };

    const isStartingPoint = connectionPreview &&
      connectionPreview.startNodeId === data.id &&
      connectionPreview.startHandle === position;

    return (
        <div
            className={`absolute w-3 h-3 rounded-full shadow-md cursor-crosshair transition-colors z-30 ${isStartingPoint ? 'bg-blue-500' : 'bg-white hover:bg-blue-100 border border-sky-400'}`}
            style={positionStyles[position]}
            onMouseDown={(e) => handleMouseDownOnHandle(e, position)}
            onMouseUp={(e) => handleMouseUpOnHandle(e, position)}
            aria-label={ariaLabel}
        />
    );
  };

  const ResizeHandleDiv: React.FC<{
      direction: ResizeHandle,
      cursor: string,
      style: React.CSSProperties
  }> = ({ direction, cursor, style }) => (
      <div 
        className={`absolute bg-transparent z-40 hover:bg-blue-400/20 ${cursor}`}
        style={style}
        onMouseDown={(e) => {
            if (e.button === 0) onResizeStart(e, data.id, direction);
        }}
      />
  );

  return (
    <div
      className={`absolute flex rounded-lg shadow-xl cursor-default transition-all duration-100 overflow-visible ${ringClass}`}
      style={{
        left: `${data.x}px`,
        top: `${data.y}px`,
        width: `${data.width}px`,
        height: `${data.height}px`,
        backgroundColor: data.type === 'text' ? data.color : 'transparent',
        zIndex: data.zIndex,
        transition: 'box-shadow 0.2s ease-out',
      }}
      onMouseDown={handleMouseDownDrag}
      onContextMenu={handleContextMenu}
      onMouseEnter={() => onMouseEnter(data.id)}
      onMouseLeave={onMouseLeave}
    >
        {/* Content Render Logic based on Type */}
        {data.type === 'text' && (
            <TextNode 
                data={data} 
                onUpdate={onUpdate} 
                isEditingParent={isEditing} 
                setIsEditingParent={(editing) => {
                    setIsEditing(editing);
                    if (!editing && onEditEnd) {
                        onEditEnd(data.text);
                    }
                }} 
            />
        )}
        
        {data.type === 'image' && (
            <ImageNode data={data} />
        )}

        {data.type === 'map' && (
            <MapNode 
                data={data} 
                onOpenDetailedView={onOpenDetailedView} 
                onUpdate={onUpdate}
                onTokenTransfer={onTokenTransfer}
                onPortalClick={onPortalClick}
                onPortalContextMenu={(e, portalId) => onPortalContextMenu(e, data.id, portalId)}
            />
        )}


      {/* Connection Handles */}
      { (isSelected || isHovered) && !isEditing && (
        <>
            <ConnectionHandle position="top" ariaLabel="Create connection from top" />
            <ConnectionHandle position="right" ariaLabel="Create connection from right" />
            <ConnectionHandle position="bottom" ariaLabel="Create connection from bottom" />
            <ConnectionHandle position="left" ariaLabel="Create connection from left" />
        </>
      )}
      
      {/* Resize Handles - visible when selected */}
      {isSelected && (
          <>
            <ResizeHandleDiv direction="n" cursor="cursor-n-resize" style={{ top: -4, left: 4, right: 4, height: 8 }} />
            <ResizeHandleDiv direction="s" cursor="cursor-s-resize" style={{ bottom: -4, left: 4, right: 4, height: 8 }} />
            <ResizeHandleDiv direction="e" cursor="cursor-e-resize" style={{ top: 4, bottom: 4, right: -4, width: 8 }} />
            <ResizeHandleDiv direction="w" cursor="cursor-w-resize" style={{ top: 4, bottom: 4, left: -4, width: 8 }} />
            
            <ResizeHandleDiv direction="nw" cursor="cursor-nw-resize" style={{ top: -4, left: -4, width: 12, height: 12 }} />
            <ResizeHandleDiv direction="ne" cursor="cursor-ne-resize" style={{ top: -4, right: -4, width: 12, height: 12 }} />
            <ResizeHandleDiv direction="sw" cursor="cursor-sw-resize" style={{ bottom: -4, left: -4, width: 12, height: 12 }} />
            <ResizeHandleDiv direction="se" cursor="cursor-se-resize" style={{ bottom: -4, right: -4, width: 12, height: 12 }} />
          </>
      )}
    </div>
  );
};

export default Node;

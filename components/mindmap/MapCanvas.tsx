import React, { useRef, useEffect, useState } from 'react';
import { NodeData, MapDrawing, MapToken, MapPortal } from '../../types';

interface MapCanvasProps {
  data: NodeData;
  onUpdate: (id: string, updates: Partial<NodeData>) => void;
  onTokenTransfer?: (sourceId: string, targetId: string, token: MapToken) => void;
  onPortalClick?: (targetNodeId: string) => void;
  onPortalContextMenu?: (e: React.MouseEvent, portalId: string) => void;
  isMaximized?: boolean;
}

const MapCanvas: React.FC<MapCanvasProps> = ({ 
    data, onUpdate, onTokenTransfer, onPortalClick, onPortalContextMenu, isMaximized 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isInteractionActive, setIsInteractionActive] = useState(false);
  const [currentPath, setCurrentPath] = useState<{ x: number; y: number }[]>([]);
  const [currentPortalStart, setCurrentPortalStart] = useState<{ x: number; y: number } | null>(null);
  const [currentPortalEnd, setCurrentPortalEnd] = useState<{ x: number; y: number } | null>(null);
  const [draggingTokenId, setDraggingTokenId] = useState<string | null>(null);

  const gridSize = data.gridSize || 40;
  const gridColor = data.gridColor || '#000000';
  const gridOpacity = data.gridOpacity !== undefined ? data.gridOpacity : 0.2;
  const tool = data.mapTool || 'view';

  // Redraw canvas when drawings change or container resizes
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    // Set canvas resolution to match display size for sharpness
    canvas.width = container.offsetWidth;
    canvas.height = container.offsetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawings = data.drawings || [];
    
    // Draw all saved paths
    drawings.forEach(drawing => {
      if (drawing.points.length < 2) return;
      
      ctx.beginPath();
      // Eraser acts as clearing on the canvas layer
      if (drawing.type === 'eraser') {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.strokeStyle = 'rgba(0,0,0,1)'; // Color doesn't matter for destination-out
      } else {
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = drawing.color;
      }
      ctx.lineWidth = drawing.width;

      ctx.moveTo(drawing.points[0].x * canvas.width, drawing.points[0].y * canvas.height);
      for (let i = 1; i < drawing.points.length; i++) {
        ctx.lineTo(drawing.points[i].x * canvas.width, drawing.points[i].y * canvas.height);
      }
      ctx.stroke();
    });

    // Reset composite op for current path
    ctx.globalCompositeOperation = tool === 'erase' ? 'destination-out' : 'source-over';

    // Draw current path being drawn
    if (isInteractionActive && currentPath.length > 0 && (tool === 'draw' || tool === 'erase')) {
        ctx.beginPath();
        ctx.strokeStyle = tool === 'erase' ? 'rgba(0,0,0,1)' : (data.brushColor || '#ef4444');
        ctx.lineWidth = data.brushSize || 4;
        ctx.moveTo(currentPath[0].x * canvas.width, currentPath[0].y * canvas.height);
        for (let i = 1; i < currentPath.length; i++) {
            ctx.lineTo(currentPath[i].x * canvas.width, currentPath[i].y * canvas.height);
        }
        ctx.stroke();
    }
    
    // Cleanup composite op
    ctx.globalCompositeOperation = 'source-over';

  }, [data.drawings, data.width, data.height, currentPath, tool, data.brushColor, data.brushSize, isMaximized, isInteractionActive]);

  const getRelativeCoords = (e: React.MouseEvent) => {
      if (!containerRef.current) return { x: 0, y: 0 };
      const rect = containerRef.current.getBoundingClientRect();
      return {
          x: (e.clientX - rect.left) / rect.width,
          y: (e.clientY - rect.top) / rect.height
      };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
      // If middle click, let parent handle panning/dragging
      if (e.button === 1) return;
      e.stopPropagation(); // Stop Node selection if interacting with map content

      const coords = getRelativeCoords(e);

      if (tool === 'draw' || tool === 'erase') {
          setIsInteractionActive(true);
          setCurrentPath([coords]);
      } else if (tool === 'portal') {
          setIsInteractionActive(true);
          setCurrentPortalStart(coords);
          setCurrentPortalEnd(coords);
      } else if (tool === 'token' && e.button === 0) {
          // Add token on Left Click if token tool is selected
          const newToken: MapToken = {
              id: Date.now().toString(),
              x: coords.x * 100, // Store as percentage
              y: coords.y * 100,
              label: data.activeTokenLabel || '👤',
              color: '#3b82f6'
          };
          onUpdate(data.id, { tokens: [...(data.tokens || []), newToken] });
      } else if (tool === 'view') {
          // Check for Portal Click
          const portals = data.portals || [];
          const clickedPortal = portals.find(p => 
              coords.x * 100 >= p.x && coords.x * 100 <= p.x + p.width &&
              coords.y * 100 >= p.y && coords.y * 100 <= p.y + p.height
          );

          if (clickedPortal) {
              if (e.button === 0 && clickedPortal.targetNodeId && onPortalClick) {
                  onPortalClick(clickedPortal.targetNodeId);
              } else if (e.button === 2 && onPortalContextMenu) {
                  onPortalContextMenu(e, clickedPortal.id);
                  e.preventDefault();
              }
          }
      }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
      if (isInteractionActive && (tool === 'draw' || tool === 'erase')) {
          const coords = getRelativeCoords(e);
          setCurrentPath(prev => [...prev, coords]);
      } else if (isInteractionActive && tool === 'portal') {
          const coords = getRelativeCoords(e);
          setCurrentPortalEnd(coords);
      } else if (draggingTokenId) {
          e.preventDefault();
          e.stopPropagation();
          const coords = getRelativeCoords(e);
          const tokens = data.tokens || [];
          onUpdate(data.id, {
              tokens: tokens.map(t => t.id === draggingTokenId ? { ...t, x: coords.x * 100, y: coords.y * 100 } : t)
          });
      }
  };

  const handleMouseUp = () => {
      if (isInteractionActive) {
          if (tool === 'draw' || tool === 'erase') {
             if (currentPath.length > 1) {
                  const newDrawing: MapDrawing = {
                      id: Date.now().toString(),
                      points: currentPath,
                      color: data.brushColor || '#ef4444',
                      width: data.brushSize || 4,
                      type: tool === 'erase' ? 'eraser' : 'pen'
                  };
                  onUpdate(data.id, { drawings: [...(data.drawings || []), newDrawing] });
             }
             setCurrentPath([]);
          } else if (tool === 'portal' && currentPortalStart && currentPortalEnd) {
             // Create Portal
             const x = Math.min(currentPortalStart.x, currentPortalEnd.x);
             const y = Math.min(currentPortalStart.y, currentPortalEnd.y);
             const w = Math.abs(currentPortalStart.x - currentPortalEnd.x);
             const h = Math.abs(currentPortalStart.y - currentPortalEnd.y);
             
             if (w > 0.05 && h > 0.05) { // Minimum size threshold
                 const newPortal: MapPortal = {
                     id: Date.now().toString(),
                     x: x * 100,
                     y: y * 100,
                     width: w * 100,
                     height: h * 100,
                 };
                 onUpdate(data.id, { portals: [...(data.portals || []), newPortal] });
             }
             setCurrentPortalStart(null);
             setCurrentPortalEnd(null);
          }
          setIsInteractionActive(false);
      }

      // Drop Token Logic (Teleport Check)
      if (draggingTokenId) {
          const token = (data.tokens || []).find(t => t.id === draggingTokenId);
          if (token && onTokenTransfer) {
             // Check overlapping portals
             const portals = data.portals || [];
             const hitPortal = portals.find(p => 
                 token.x >= p.x && token.x <= p.x + p.width &&
                 token.y >= p.y && token.y <= p.y + p.height &&
                 p.targetNodeId // Only teleport if linked
             );

             if (hitPortal && hitPortal.targetNodeId) {
                 onTokenTransfer(data.id, hitPortal.targetNodeId, token);
             }
          }
          setDraggingTokenId(null);
      }
  };

  const handleTokenMouseDown = (e: React.MouseEvent, tokenId: string) => {
      if (tool === 'view' || tool === 'token') {
        e.stopPropagation();
        if (e.button === 0) {
            setDraggingTokenId(tokenId);
        } else if (e.button === 2) {
            e.preventDefault();
            const tokens = data.tokens || [];
            onUpdate(data.id, { tokens: tokens.filter(t => t.id !== tokenId) });
        }
      }
  };

  return (
    <div 
        ref={containerRef}
        className={`relative w-full h-full overflow-hidden select-none bg-slate-200 ${tool === 'draw' || tool === 'erase' || tool === 'portal' ? 'cursor-crosshair' : 'cursor-default'}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
    >
        {/* Background Image - Object Fill ensures stretching to fill container, maintaining coordinate consistency */}
        {data.imageUrl ? (
            <img 
                src={data.imageUrl} 
                className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
                alt="map background" 
            />
        ) : (
             <div className="absolute inset-0 flex items-center justify-center text-slate-400 pointer-events-none">
                 <div className="text-center p-4">
                    <p className="font-bold">Map Node</p>
                    <p className="text-xs">Drag image here or Right-click to set</p>
                 </div>
             </div>
        )}

        {/* Grid Overlay */}
        <div 
            className="absolute inset-0 pointer-events-none"
            style={{
                backgroundImage: `
                    linear-gradient(${gridColor} 1px, transparent 1px),
                    linear-gradient(90deg, ${gridColor} 1px, transparent 1px)
                `,
                backgroundSize: `${gridSize}px ${gridSize}px`,
                opacity: gridOpacity,
                backgroundPosition: '-1px -1px'
            }}
        />

        {/* Portals Layer */}
        {data.portals?.map(portal => (
            <div 
                key={portal.id}
                className={`absolute border-2 transition-opacity group ${portal.targetNodeId ? 'border-green-400 bg-green-400/20 hover:bg-green-400/30 cursor-pointer' : 'border-dashed border-gray-400 bg-gray-400/10'}`}
                style={{
                    left: `${portal.x}%`,
                    top: `${portal.y}%`,
                    width: `${portal.width}%`,
                    height: `${portal.height}%`,
                    zIndex: 15
                }}
                title={portal.targetNodeId ? "Click to enter map | Drag token here to teleport" : "Right-click to link to a map"}
            >
                {portal.targetNodeId && (
                     <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                         <span className="text-xl drop-shadow-md">🚪</span>
                     </div>
                )}
            </div>
        ))}

        {/* Drawings Layer (Canvas) */}
        <canvas 
            ref={canvasRef}
            className="absolute inset-0 pointer-events-none"
            style={{ zIndex: 10 }}
        />
        
        {/* Current Portal Preview */}
        {isInteractionActive && tool === 'portal' && currentPortalStart && currentPortalEnd && (
             <div 
                className="absolute border-2 border-blue-500 bg-blue-500/20 pointer-events-none"
                style={{
                    left: `${Math.min(currentPortalStart.x, currentPortalEnd.x) * 100}%`,
                    top: `${Math.min(currentPortalStart.y, currentPortalEnd.y) * 100}%`,
                    width: `${Math.abs(currentPortalStart.x - currentPortalEnd.x) * 100}%`,
                    height: `${Math.abs(currentPortalStart.y - currentPortalEnd.y) * 100}%`,
                    zIndex: 20
                }}
             />
        )}

        {/* Tokens Layer */}
        {data.tokens?.map(token => (
            <div
                key={token.id}
                className={`absolute transform -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing hover:scale-110 transition-transform flex items-center justify-center shadow-md rounded-full border-2 border-white select-none z-30`}
                style={{
                    left: `${token.x}%`,
                    top: `${token.y}%`,
                    width: isMaximized ? '48px' : '24px',
                    height: isMaximized ? '48px' : '24px',
                    fontSize: isMaximized ? '28px' : '14px',
                    backgroundColor: 'rgba(255,255,255,0.9)',
                }}
                onMouseDown={(e) => handleTokenMouseDown(e, token.id)}
                title="Right-click to delete"
            >
                {token.label}
            </div>
        ))}
    </div>
  );
};

export default MapCanvas;
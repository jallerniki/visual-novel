
import React, { useRef, useState, useEffect } from 'react';
import { VNState, VNCharacter, VNAnchor, VNDialogueStyle, AssetItem } from '../../types';
import { Icons } from '../Icons';

interface VisualNovelPreviewProps {
  state: VNState;
  characterDefs: Record<string, VNCharacter>;
  assets?: Record<string, AssetItem>;
  dialogueStyle?: VNDialogueStyle;
  isPickingAnchor?: boolean;
  onCanvasClick?: (x: number, y: number) => void;
  showAnchors?: boolean;
  anchors?: Record<string, VNAnchor>;
  onAnchorUpdate?: (id: string, x: number, y: number) => void;
  highlightedAnchorId?: string | null;
  onAnchorSelect?: (id: string) => void;
  onAssetDrop?: (assetId: string, type: 'character' | 'image', positionId?: string, content?: string, emotion?: string, absoluteX?: number, absoluteY?: number) => void;
  
  // Selection
  onCharacterSelect?: (id: string) => void;
  onCharacterDelete?: (id: string) => void;
  onDialogueSelect?: () => void;
  selectedCharacterId?: string | null;

  // Dragging Props for Ghost Effect
  draggingResource?: { type: 'character' | 'image', id: string, emotion?: string, url?: string } | null;
  onExistingCharDragStart?: (charId: string, emotion: string, url: string) => void;
  onExistingCharDragEnd?: () => void;
}

const styles = `
  @keyframes vnFadeIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes vnSlideIn { from { transform: translate(-50%, -80%); opacity: 0; } to { transform: translate(-50%, -100%); opacity: 1; } }
`;

const VisualNovelPreview: React.FC<VisualNovelPreviewProps> = ({ 
    state, 
    characterDefs, 
    assets,
    dialogueStyle,
    isPickingAnchor, 
    onCanvasClick, 
    showAnchors, 
    anchors,
    onAnchorUpdate,
    highlightedAnchorId,
    onAnchorSelect,
    onAssetDrop,
    onCharacterSelect,
    onCharacterDelete,
    onDialogueSelect,
    selectedCharacterId,
    draggingResource,
    onExistingCharDragStart,
    onExistingCharDragEnd
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [draggingAnchorId, setDraggingAnchorId] = useState<string | null>(null);
  const [dragOverAnchorId, setDragOverAnchorId] = useState<string | null>(null);
  const [dragOverLocalAnchor, setDragOverLocalAnchor] = useState<{charId: string, anchorId: string} | null>(null);

  // Handle Delete Key for Characters
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if ((e.key === 'Delete' || e.key === 'Backspace') && selectedCharacterId && onCharacterDelete) {
            onCharacterDelete(selectedCharacterId);
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCharacterId, onCharacterDelete]);


  const handleClick = (e: React.MouseEvent) => {
    // If picking new anchor, prioritize that
    if (isPickingAnchor && onCanvasClick && containerRef.current) {
        e.stopPropagation();
        const rect = containerRef.current.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        onCanvasClick(Math.round(x), Math.round(y));
        return;
    }
  };

  const handleAnchorMouseDown = (e: React.MouseEvent, anchorId: string) => {
      e.stopPropagation();
      e.preventDefault();
      setDraggingAnchorId(anchorId);
      onAnchorSelect?.(anchorId);
  };

  useEffect(() => {
      const handleMouseMove = (e: MouseEvent) => {
          if (!draggingAnchorId || !containerRef.current || !onAnchorUpdate) return;

          const rect = containerRef.current.getBoundingClientRect();
          let x = ((e.clientX - rect.left) / rect.width) * 100;
          let y = ((e.clientY - rect.top) / rect.height) * 100;

          // Clamp values
          x = Math.max(0, Math.min(100, x));
          y = Math.max(0, Math.min(100, y));

          onAnchorUpdate(draggingAnchorId, Math.round(x), Math.round(y));
      };

      const handleMouseUp = () => {
          setDraggingAnchorId(null);
      };

      if (draggingAnchorId) {
          window.addEventListener('mousemove', handleMouseMove);
          window.addEventListener('mouseup', handleMouseUp);
      }

      return () => {
          window.removeEventListener('mousemove', handleMouseMove);
          window.removeEventListener('mouseup', handleMouseUp);
      };
  }, [draggingAnchorId, onAnchorUpdate]);

  // Drag & Drop Handlers for Assets
  const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      if (!containerRef.current) return;
      
      const target = e.target as HTMLElement;
      const localAnchorDiv = target.closest('[data-local-anchor-id]') as HTMLElement;
      
      if (localAnchorDiv) {
          const charId = localAnchorDiv.getAttribute('data-char-id')!;
          const anchorId = localAnchorDiv.getAttribute('data-local-anchor-id')!;
          setDragOverLocalAnchor({ charId, anchorId });
          setDragOverAnchorId(null);
          return;
      } else {
          setDragOverLocalAnchor(null);
      }

      if (!anchors) return;

      const rect = containerRef.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;

      // Find closest global anchor
      let closestId: string | null = null;
      let minDist = 15; 

      (Object.values(anchors) as VNAnchor[]).forEach(anchor => {
          const dist = Math.hypot(anchor.x - x, anchor.y - y);
          if (dist < minDist) {
              minDist = dist;
              closestId = anchor.id;
          }
      });

      setDragOverAnchorId(closestId);
  };

  const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      
      const targetAnchorId = dragOverAnchorId;
      setDragOverAnchorId(null);
      setDragOverLocalAnchor(null);

      const charId = e.dataTransfer.getData('vn-asset-id');
      const assetType = e.dataTransfer.getData('vn-asset-type') as 'character' | 'image' | '';
      const content = e.dataTransfer.getData('vn-asset-content');
      const emotion = e.dataTransfer.getData('vn-asset-emotion');
      
      onExistingCharDragEnd?.();
      
      // Check if dropped on local anchor
      const target = e.target as HTMLElement;
      const localAnchorDiv = target.closest('[data-local-anchor-id]') as HTMLElement;
      
      let absX: number | undefined;
      let absY: number | undefined;

      if (localAnchorDiv && containerRef.current) {
           const anchorRect = localAnchorDiv.getBoundingClientRect();
           const containerRect = containerRef.current.getBoundingClientRect();
           
           // Calculate center of anchor relative to container percentage
           const centerX = anchorRect.left + anchorRect.width / 2;
           const centerY = anchorRect.top + anchorRect.height / 2;
           
           absX = Math.round(((centerX - containerRect.left) / containerRect.width) * 100);
           absY = Math.round(((centerY - containerRect.top) / containerRect.height) * 100);
      } else if (!targetAnchorId && containerRef.current) {
           // Dropped on empty space, calculate absolute coords
           const containerRect = containerRef.current.getBoundingClientRect();
           absX = Math.round(((e.clientX - containerRect.left) / containerRect.width) * 100);
           absY = Math.round(((e.clientY - containerRect.top) / containerRect.height) * 100);
      }

      if ((charId || content) && onAssetDrop) {
          onAssetDrop(charId, assetType || 'character', targetAnchorId || undefined, content, emotion, absX, absY);
      }
  };

  const handleDragLeave = (e: React.DragEvent) => {
      // Logic to prevent flickering when moving between elements
  };
  
  const dialogueBoxStyle: React.CSSProperties = dialogueStyle ? {
      width: `${dialogueStyle.width}%`,
      minHeight: `${dialogueStyle.height}px`,
      bottom: `${dialogueStyle.bottomOffset}px`,
      padding: `${dialogueStyle.sidePadding}px`,
      backgroundColor: dialogueStyle.backgroundColor, 
  } : {};

  const bgStyle: React.CSSProperties = dialogueStyle ? {
      opacity: dialogueStyle.opacity,
      backgroundColor: dialogueStyle.backgroundColor,
      borderRadius: `${dialogueStyle.borderRadius}px`,
      backgroundImage: dialogueStyle.backgroundImage ? `url(${dialogueStyle.backgroundImage})` : undefined,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
  } : {};

  return (
    <div className="w-full h-full flex items-center justify-center bg-gray-900 p-4 select-none outline-none" tabIndex={0}>
      <style>{styles}</style>
      {dialogueStyle?.customCss && <style>{dialogueStyle.customCss}</style>}
      
      <div 
        ref={containerRef}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onDragLeave={handleDragLeave}
        className={`relative w-full max-w-5xl aspect-video bg-black shadow-2xl rounded-lg overflow-hidden border border-gray-700 ${isPickingAnchor ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-black cursor-crosshair' : ''}`}
      >
        {isPickingAnchor && (
            <div 
                onClick={handleClick}
                className="absolute inset-0 z-50 bg-blue-500/10 flex items-center justify-center"
            >
                <div className="bg-blue-600 text-white px-4 py-2 rounded-full shadow-lg font-bold text-sm pointer-events-none animate-pulse">
                    Click anywhere to place Anchor
                </div>
            </div>
        )}

        {/* Background Layer */}
        {state.background ? (
          <img 
            src={state.background} 
            alt="bg" 
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-500 pointer-events-none"
          />
        ) : (
          <div className="absolute inset-0 bg-slate-800 flex items-center justify-center text-slate-600 pointer-events-none">
             No Background (/bg url)
          </div>
        )}

        {/* Character/Object Layer - Rendered based on State Order */}
        <div className="absolute inset-0 pointer-events-auto overflow-hidden">
          {state.characters.map((charState) => {
             // 1. Try to resolve definition from Characters
             let def: VNCharacter | undefined = characterDefs[charState.characterId];
             let spriteUrl = '';
             let name = '';
             let localAnchors: Record<string, VNAnchor> = {};
             let isAsset = false;

             if (def) {
                 spriteUrl = def.sprites[charState.emotion] || def.sprites['normal'] || Object.values(def.sprites)[0];
                 name = def.name;
                 localAnchors = def.anchors?.[charState.emotion] || {};
             } else if (assets && assets[charState.characterId]) {
                 // 2. Fallback to Assets if ID matches an asset ID
                 const asset = assets[charState.characterId];
                 if (asset.type === 'image') {
                     spriteUrl = asset.content || '';
                     name = asset.name;
                     isAsset = true;
                     // Assets effectively act as characters with "normal" emotion
                 }
             }

             if (!spriteUrl && !name) return null; // Skip if cannot resolve

             const displayId = def ? def.id : charState.characterId;
             const transitionType = def?.defaultTransition || 'none';
             const duration = def?.transitionDuration || 300;
             const isDraggingThis = draggingResource?.id === displayId && draggingResource?.type === 'character';
             const isSelected = selectedCharacterId === displayId;

             const animation = (transitionType === 'slide' && !isDraggingThis)
                ? `vnSlideIn ${duration}ms cubic-bezier(0.25, 1, 0.5, 1) forwards` 
                : (transitionType === 'fade' && !isDraggingThis ? `vnFadeIn ${duration}ms ease forwards` : 'none');

             const style: React.CSSProperties = {
                 left: `${charState.position.x}%`,
                 top: `${charState.position.y}%`, 
                 transform: 'translate(-50%, -100%)', 
                 animation: animation,
                 transition: isDraggingThis ? 'none' : `left ${duration}ms, top ${duration}ms`,
                 opacity: isDraggingThis ? 0 : 1, 
                 zIndex: isAsset ? 5 : 10 // Assets slightly behind characters by default unless order dictates otherwise, but map order is preserved
             };
             
             // If it's an asset acting as a prop, we might want to scale it differently? 
             // For now we use the same 1/3 width container for consistency, 
             // but usually props might be smaller.
             // We'll keep the standard character container for now.

             return (
              <div 
                key={`${charState.characterId}-${charState.emotion}`} // Use composite key to force re-render on emotion change if needed
                draggable
                onDragStart={(e) => {
                    if (onExistingCharDragStart) {
                        e.dataTransfer.setData('vn-asset-id', displayId);
                        e.dataTransfer.setData('vn-asset-type', 'character');
                        e.dataTransfer.setData('vn-asset-emotion', charState.emotion);
                        e.dataTransfer.effectAllowed = 'move';
                        
                        const emptyImg = new Image();
                        emptyImg.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
                        e.dataTransfer.setDragImage(emptyImg, 0, 0);

                        onExistingCharDragStart(displayId, charState.emotion, spriteUrl);
                    }
                }}
                onDragEnd={() => onExistingCharDragEnd?.()}
                onClick={(e) => {
                    e.stopPropagation();
                    if (def) onCharacterSelect?.(def.id);
                }}
                className={`absolute w-1/3 h-[80%] cursor-pointer active:cursor-grabbing hover:brightness-110 transition-all group`}
                style={style}
                title={def ? `Drag to move ${name}, Click to edit, Del to remove` : `Asset: ${name}`}
              >
                {spriteUrl ? (
                   <img 
                     src={spriteUrl} 
                     alt={name} 
                     className="w-full h-full object-contain object-bottom drop-shadow-xl pointer-events-none select-none"
                   />
                ) : (
                   <div className="w-full h-full flex items-end justify-center pb-10 pointer-events-none">
                      <span className="bg-black/50 text-white px-2 py-1 rounded">{name} ({charState.emotion})</span>
                   </div>
                )}
                 
                 {/* Selection Border */}
                 <div className={`absolute inset-0 transition-colors pointer-events-none border-2 rounded-lg ${isSelected ? 'border-blue-500 bg-blue-500/10' : 'border-transparent group-hover:border-blue-500/30'}`}></div>
                 
                 {/* Local Anchors Renderer (Only for Characters with Defs) */}
                 {Object.entries(localAnchors).map(([anchorId, anchorData]) => {
                     const isHovered = dragOverLocalAnchor?.charId === displayId && dragOverLocalAnchor?.anchorId === anchorId;
                     
                     return (
                         <div
                            key={anchorId}
                            data-local-anchor-id={anchorId}
                            data-char-id={displayId}
                            className={`absolute w-6 h-6 -translate-x-1/2 -translate-y-1/2 border border-white/50 rounded-full flex items-center justify-center transition-all z-50 ${isHovered ? 'bg-blue-500 scale-125 border-white' : 'bg-blue-500/30 hover:bg-blue-500/60'}`}
                            style={{ left: `${anchorData.x}%`, top: `${anchorData.y}%` }}
                            title={`Local Anchor: ${anchorId}`}
                         >
                            <div className="w-1.5 h-1.5 bg-white rounded-full pointer-events-none" />
                            {isHovered && <div className="absolute -top-6 bg-black/80 text-white text-[10px] px-1 rounded whitespace-nowrap">{anchorId}</div>}
                         </div>
                     );
                 })}
              </div>
            );
          })}
        </div>
        
        {dragOverAnchorId && draggingResource?.type === 'character' && draggingResource.url && anchors && anchors[dragOverAnchorId] && (
             <div 
                className="absolute w-1/3 h-[80%] pointer-events-none z-30 transition-all duration-75 ease-out"
                style={{
                    left: `${anchors[dragOverAnchorId].x}%`,
                    top: `${anchors[dragOverAnchorId].y}%`,
                    transform: 'translate(-50%, -100%)',
                    opacity: 0.6,
                    filter: 'grayscale(0.5)'
                }}
             >
                 <img 
                    src={draggingResource.url} 
                    className="w-full h-full object-contain object-bottom" 
                    alt="ghost"
                />
             </div>
        )}

        {(showAnchors || draggingAnchorId || dragOverAnchorId) && anchors && (
            <div className="absolute inset-0 pointer-events-none z-40">
                {Object.values(anchors).map((anchor: VNAnchor) => {
                    const isHighlighted = highlightedAnchorId === anchor.id;
                    const isDragging = draggingAnchorId === anchor.id;
                    const isMagnetic = dragOverAnchorId === anchor.id;
                    
                    return (
                    <div
                        key={anchor.id}
                        className="absolute group pointer-events-auto cursor-move flex flex-col items-center justify-center transition-all duration-200"
                        style={{
                            left: `${anchor.x}%`,
                            top: `${anchor.y}%`,
                            transform: 'translate(-50%, -50%)',
                            width: '40px',
                            height: '40px',
                            zIndex: isHighlighted || isDragging || isMagnetic ? 55 : 45 
                        }}
                        onMouseDown={(e) => handleAnchorMouseDown(e, anchor.id)}
                    >
                        <div className={`
                            absolute bottom-full mb-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold whitespace-nowrap shadow-sm
                            transition-all duration-200 pointer-events-none
                            ${isHighlighted || isDragging || isMagnetic 
                                ? 'bg-blue-600 text-white scale-110 z-50 ring-2 ring-white' 
                                : 'bg-black/60 text-white/90 scale-100'}
                        `}>
                            {anchor.id}
                        </div>

                        <div className={`
                            relative flex items-center justify-center transition-all duration-200
                            ${isHighlighted || isDragging || isMagnetic ? 'text-blue-400 scale-125' : 'text-purple-400 hover:text-purple-300 hover:scale-110'}
                        `}>
                            <Icons.Crosshair size={24} strokeWidth={(isHighlighted || isMagnetic) ? 3 : 2} className="drop-shadow-md" />
                            <div className={`absolute w-1.5 h-1.5 rounded-full ${(isHighlighted || isMagnetic) ? 'bg-white' : 'bg-white/80'}`} />
                        </div>
                        
                        {isMagnetic && (
                            <div className="absolute w-16 h-16 rounded-full border-2 border-blue-400/50 animate-ping" />
                        )}
                    </div>
                )})}
            </div>
        )}

        {/* Dialogue Layer */}
        <div 
            className="absolute left-0 right-0 z-10 flex justify-center vn-dialogue-container pointer-events-auto"
            style={dialogueBoxStyle}
            onClick={(e) => {
                e.stopPropagation();
                onDialogueSelect?.();
            }}
        >
           <div 
                className="absolute inset-0 z-0 transition-all border-2 border-transparent hover:border-blue-500/50"
                style={bgStyle}
           />

           <div className="relative z-10 w-full h-full flex flex-col justify-start text-left">
              {state.speaker && (
                 <div 
                    className="text-xl font-bold mb-2 tracking-wide"
                    style={{ 
                        color: (Object.values(characterDefs) as VNCharacter[]).find(c => c.name === state.speaker)?.color || dialogueStyle?.nameColor || '#fff' 
                    }}
                 >
                    {state.speaker}
                 </div>
              )}
              <div 
                className="text-lg leading-relaxed font-medium font-sans"
                style={{ color: dialogueStyle?.textColor || '#fff' }}
              >
                 {state.dialogue || <span className="opacity-50 italic">...</span>}
              </div>
           </div>
        </div>

      </div>
    </div>
  );
};

export default VisualNovelPreview;

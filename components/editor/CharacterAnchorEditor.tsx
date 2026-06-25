

import React, { useState, useRef, useEffect } from 'react';
import { VNCharacter, VNAnchor } from '../../types';
import { Icons } from '../Icons';

interface CharacterAnchorEditorProps {
    character: VNCharacter;
    onUpdate: (updates: Partial<VNCharacter>) => void;
    onClose?: () => void;
    draggingResource?: any;
}

// Sub-component for individual anchor list items to handle local input state
const AnchorListItem: React.FC<{
    anchor: VNAnchor;
    onRename: (newId: string) => void;
    onDelete: () => void;
    onHover: (isHovering: boolean) => void;
}> = ({ anchor, onRename, onDelete, onHover }) => {
    const [name, setName] = useState(anchor.id);

    // Sync if prop changes externally (e.g. initial load or parent update)
    useEffect(() => {
        setName(anchor.id);
    }, [anchor.id]);

    const handleBlur = () => {
        const trimmed = name.trim();
        if (trimmed && trimmed !== anchor.id) {
            onRename(trimmed);
        } else {
            setName(anchor.id); // Revert if empty or unchanged
        }
    };

    return (
        <div 
            className="bg-white border border-gray-200 rounded p-2 flex items-center gap-2 group hover:border-blue-300 transition-colors"
            onMouseEnter={() => onHover(true)}
            onMouseLeave={() => onHover(false)}
        >
            <div className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0"></div>
            <div className="flex-grow min-w-0">
                <input 
                    className="w-full text-xs font-bold text-gray-700 border-none p-0 focus:ring-0 focus:outline-none"
                    value={name}
                    onChange={(e) => setName(e.target.value.replace(/\s/g, '_'))} // Enforce no spaces
                    onBlur={handleBlur}
                    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                    placeholder="Anchor Name"
                    title="Rename Anchor (No spaces)"
                />
                <div className="text-[10px] text-gray-400 flex gap-2">
                    <span>X: {Math.round(anchor.x)}%</span>
                    <span>Y: {Math.round(anchor.y)}%</span>
                </div>
            </div>
            <button 
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
                className="text-gray-300 hover:text-red-500 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
            >
                <Icons.Trash size={14}/>
            </button>
        </div>
    );
};

export const CharacterAnchorEditor: React.FC<CharacterAnchorEditorProps> = ({ character, onUpdate, onClose, draggingResource }) => {
    const [activeSpriteKey, setActiveSpriteKey] = useState<string>(Object.keys(character.sprites)[0] || '');
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const [hoveredAnchorId, setHoveredAnchorId] = useState<string | null>(null);
    const [dragOver, setDragOver] = useState(false);
    const [snapTargetId, setSnapTargetId] = useState<string | null>(null);
    
    // Attachments visual state: anchorId -> imageUrl
    const [previewAttachments, setPreviewAttachments] = useState<Record<string, string>>({});

    const containerRef = useRef<HTMLDivElement>(null);
    
    // Get anchors for current emotion
    const currentAnchors = (character.anchors && character.anchors[activeSpriteKey]) || {};
    const spriteUrl = character.sprites[activeSpriteKey];

    const handleCanvasClick = (e: React.MouseEvent) => {
        if (draggingId) return;
        if (!containerRef.current) return;
        if ((e.target as HTMLElement).closest('.vn-anchor-point')) return;

        const rect = containerRef.current.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;

        const newId = `anchor_${Math.floor(Math.random() * 1000)}`;
        const newAnchor: VNAnchor = { id: newId, x: Math.round(x), y: Math.round(y) };

        const updatedAnchors = { 
            ...character.anchors, 
            [activeSpriteKey]: {
                ...currentAnchors,
                [newId]: newAnchor
            }
        };

        onUpdate({ anchors: updatedAnchors });
    };

    const handleAnchorMouseDown = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        setDraggingId(id);
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!draggingId || !containerRef.current) return;
            
            const rect = containerRef.current.getBoundingClientRect();
            let x = ((e.clientX - rect.left) / rect.width) * 100;
            let y = ((e.clientY - rect.top) / rect.height) * 100;

            x = Math.max(0, Math.min(100, x));
            y = Math.max(0, Math.min(100, y));

            const updatedCurrentAnchors = { 
                ...currentAnchors, 
                [draggingId]: { ...currentAnchors[draggingId], x, y } 
            };
            
            const updatedAnchors = {
                ...character.anchors,
                [activeSpriteKey]: updatedCurrentAnchors
            };
            
            onUpdate({ anchors: updatedAnchors });
        };

        const handleMouseUp = () => {
            setDraggingId(null);
        };

        if (draggingId) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [draggingId, currentAnchors, character.anchors, activeSpriteKey, onUpdate]);

    const handleDeleteAnchor = (id: string) => {
        const updatedCurrentAnchors = { ...currentAnchors };
        delete updatedCurrentAnchors[id];
        
        onUpdate({ 
            anchors: {
                ...character.anchors,
                [activeSpriteKey]: updatedCurrentAnchors
            }
        });

        // Also remove any attachments
        if (previewAttachments[id]) {
            const newAtt = { ...previewAttachments };
            delete newAtt[id];
            setPreviewAttachments(newAtt);
        }
    };

    const handleRenameAnchor = (oldId: string, newId: string) => {
        if (!newId || oldId === newId) return;
        
        const updatedCurrentAnchors = { ...currentAnchors };
        const anchor = updatedCurrentAnchors[oldId];
        delete updatedCurrentAnchors[oldId];
        updatedCurrentAnchors[newId] = { ...anchor, id: newId };
        
        onUpdate({ 
            anchors: {
                ...character.anchors,
                [activeSpriteKey]: updatedCurrentAnchors
            }
        });
        
        // Move attachment if exists
        if (previewAttachments[oldId]) {
            const newAtt = { ...previewAttachments };
            newAtt[newId] = newAtt[oldId];
            delete newAtt[oldId];
            setPreviewAttachments(newAtt);
        }
    };

    // --- Drop Handling ---
    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'copy';
        setDragOver(true);

        // Snap targeting
        if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            
            let closest: string | null = null;
            let minDst = 15; // Hit area threshold
            
            Object.values(currentAnchors).forEach(a => {
                const d = Math.hypot(a.x - x, a.y - y);
                if (d < minDst) {
                    minDst = d;
                    closest = a.id;
                }
            });
            
            setSnapTargetId(closest);
        }
    };

    const handleDragLeave = () => {
        setDragOver(false);
        setSnapTargetId(null);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragOver(false);
        
        let targetId = snapTargetId;

        // If no snap target identified during hover, try once more precise calc on drop point
        if (!targetId && containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            
            let minDistance = 15;
            Object.values(currentAnchors).forEach(anchor => {
                const dist = Math.hypot(anchor.x - x, anchor.y - y);
                if (dist < minDistance) {
                    minDistance = dist;
                    targetId = anchor.id;
                }
            });
        }
        
        setSnapTargetId(null);

        const content = e.dataTransfer.getData('vn-asset-content') || (draggingResource?.url); 
        if (!content || !targetId) return;

        setPreviewAttachments(prev => ({ ...prev, [targetId!]: content }));
    };

    return (
        <div className="flex flex-col border border-gray-300 rounded-lg overflow-hidden bg-gray-50 mt-2 shadow-sm">
            
            {/* Header / Emotion Selector */}
            <div className="bg-white p-2 border-b border-gray-200">
                <div className="flex items-center justify-between mb-2">
                     <span className="text-xs font-bold text-gray-500 uppercase tracking-tight">Active Sprite: {activeSpriteKey}</span>
                     {onClose && <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><Icons.Close size={14}/></button>}
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
                    {Object.entries(character.sprites).map(([key, url]) => (
                        <button
                            key={key}
                            onClick={() => setActiveSpriteKey(key)}
                            className={`flex-shrink-0 w-10 h-10 rounded overflow-hidden border-2 transition-all relative ${activeSpriteKey === key ? 'border-blue-500 opacity-100 ring-2 ring-blue-500/50' : 'border-gray-200 opacity-60 hover:opacity-100'}`}
                            title={key}
                        >
                            <img src={url} className="w-full h-full object-cover" />
                        </button>
                    ))}
                </div>
            </div>

            {/* Canvas Area */}
            <div className="bg-gray-800 relative w-full aspect-[4/3] flex items-center justify-center overflow-hidden group">
                {/* Instructions Overlay */}
                <div className="absolute top-2 left-2 right-2 z-10 flex justify-between pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="bg-black/60 text-white px-2 py-1 rounded text-[10px] backdrop-blur-sm">Click to add anchor</span>
                    <span className="bg-black/60 text-white px-2 py-1 rounded text-[10px] backdrop-blur-sm">Drag items to attach</span>
                </div>
                
                <div 
                    ref={containerRef}
                    className={`relative h-full w-full select-none cursor-crosshair transition-colors ${dragOver ? 'ring-4 ring-blue-500/50' : ''}`}
                    onClick={handleCanvasClick}
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onDragLeave={handleDragLeave}
                >
                    {spriteUrl ? (
                        <img 
                            src={spriteUrl} 
                            className="h-full w-full object-contain pointer-events-none" 
                            alt="Character Sprite"
                        />
                    ) : (
                        <div className="h-full w-full flex items-center justify-center text-gray-500 text-xs">
                            No Sprite Selected
                        </div>
                    )}

                    {Object.values(currentAnchors).map((anchor: VNAnchor) => {
                        const isHovered = hoveredAnchorId === anchor.id;
                        const isSnapTarget = snapTargetId === anchor.id;
                        const attachmentUrl = previewAttachments[anchor.id];

                        return (
                            <div
                                key={anchor.id}
                                className="absolute w-0 h-0 vn-anchor-point"
                                style={{ left: `${anchor.x}%`, top: `${anchor.y}%` }}
                                data-id={anchor.id}
                            >
                                <div 
                                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center group cursor-move z-20 ${isHovered || isSnapTarget ? 'z-30' : ''}`}
                                    onMouseDown={(e) => handleAnchorMouseDown(e, anchor.id)}
                                >
                                    {/* Attachment Preview */}
                                    {attachmentUrl && (
                                        <div className="absolute -top-6 w-12 h-12 pointer-events-none z-0 opacity-90 drop-shadow-md">
                                            <img src={attachmentUrl} className="w-full h-full object-contain" />
                                        </div>
                                    )}

                                    {/* Snap Target Highlight Ring */}
                                    {isSnapTarget && (
                                        <div className="absolute w-12 h-12 rounded-full border-2 border-green-400 animate-ping opacity-75 pointer-events-none"></div>
                                    )}

                                    <div className={`w-3 h-3 rounded-full border-2 shadow-md transition-all ${isSnapTarget ? 'bg-green-500 border-white scale-150' : 'bg-red-500 border-white'} ${isHovered ? 'scale-125 ring-2 ring-white' : ''}`}></div>
                                    <div className={`absolute left-4 top-1/2 -translate-y-1/2 bg-black/80 text-white text-[10px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap pointer-events-none transition-opacity ${isHovered || isSnapTarget ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                                        {anchor.id}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    
                    {dragOver && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-blue-500/10">
                            {snapTargetId ? (
                                <div className="bg-green-600 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-lg">
                                    Release to Attach
                                </div>
                            ) : (
                                <div className="bg-blue-600 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-lg animate-bounce">
                                    Drop Asset on Anchor
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Anchors List */}
            <div className="p-2 border-t border-gray-200 bg-gray-50 max-h-48 overflow-y-auto space-y-2">
                {Object.values(currentAnchors).length === 0 && (
                    <div className="text-center text-gray-400 text-xs italic py-4">
                        No local anchors defined.<br/>Click on the image to create one.
                    </div>
                )}
                {Object.values(currentAnchors).map((anchor: VNAnchor) => (
                    <AnchorListItem 
                        key={anchor.id}
                        anchor={anchor}
                        onRename={(newId) => handleRenameAnchor(anchor.id, newId)}
                        onDelete={() => handleDeleteAnchor(anchor.id)}
                        onHover={(isHover) => setHoveredAnchorId(isHover ? anchor.id : null)}
                    />
                ))}
            </div>

        </div>
    );
};
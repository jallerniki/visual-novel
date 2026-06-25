

import React, { useState, useEffect } from 'react';
import { Icons } from '../Icons';
import { VNCharacter, VNAnchor, FileSystemItem, FileType, AssetItem, VNDialogueStyle, MapSceneData } from '../../types';
import { ScriptEditor } from './ScriptEditor';
import { CharacterAnchorEditor } from './CharacterAnchorEditor';

interface AnchorRowProps {
    anchor: VNAnchor;
    isFocused: boolean;
    onRename: (oldId: string, newId: string) => void;
    onUpdate: (anchor: VNAnchor | null) => void;
    onFocus: () => void;
}

const AnchorRow: React.FC<AnchorRowProps> = ({ anchor, isFocused, onRename, onUpdate, onFocus }) => {
    const [localId, setLocalId] = useState(anchor.id);

    useEffect(() => {
        setLocalId(anchor.id);
    }, [anchor.id]);

    const handleBlur = () => {
        const trimmed = localId.trim();
        if (!trimmed) {
            setLocalId(anchor.id); // Revert if empty
            return;
        }
        if (trimmed !== anchor.id) {
            onRename(anchor.id, trimmed);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.currentTarget.blur();
        }
    };

    return (
        <div 
            onClick={onFocus}
            className={`p-2 rounded border flex items-center justify-between group transition-colors cursor-pointer
                ${isFocused ? 'bg-blue-50 border-blue-400 shadow-sm ring-1 ring-blue-200' : 'bg-gray-50 border-gray-200 hover:border-blue-300'}
            `}
        >
             <div className="flex items-center gap-2 flex-grow">
                <span className={`border text-xs px-1 py-0.5 rounded font-bold min-w-[20px] text-center font-mono ${isFocused ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-white text-purple-700 border-gray-200'}`}>/</span>
                <input 
                    className={`w-full text-xs font-mono font-bold bg-transparent outline-none ${isFocused ? 'text-blue-900' : 'text-purple-700'}`}
                    value={localId}
                    onChange={(e) => setLocalId(e.target.value.replace(/\s/g, '_'))}
                    onBlur={handleBlur}
                    onKeyDown={handleKeyDown}
                    onFocus={onFocus}
                />
             </div>
             <div className="flex items-center gap-2 flex-shrink-0">
                 <div className="flex items-center gap-1 text-[10px] text-gray-500">
                    <span className="font-bold text-gray-400">X</span>
                    <input 
                        className="w-7 text-center border rounded px-0.5 py-0.5 bg-white text-gray-700 focus:border-blue-500 outline-none" 
                        type="number" 
                        value={anchor.x} 
                        onChange={(e) => onUpdate({ ...anchor, x: parseInt(e.target.value) })}
                        onFocus={onFocus}
                    />
                 </div>
                 <div className="flex items-center gap-1 text-[10px] text-gray-500">
                    <span className="font-bold text-gray-400">Y</span>
                    <input 
                        className="w-7 text-center border rounded px-0.5 py-0.5 bg-white text-gray-700 focus:border-blue-500 outline-none" 
                        type="number" 
                        value={anchor.y} 
                        onChange={(e) => onUpdate({ ...anchor, y: parseInt(e.target.value) })}
                        onFocus={onFocus}
                    />
                 </div>
                 <button onClick={(e) => { e.stopPropagation(); onUpdate(null); }} className="text-gray-300 hover:text-red-500 ml-1"><Icons.Close size={12}/></button>
             </div>
         </div>
    );
};

interface PropertiesPanelProps {
    activeTab: 'script' | 'properties';
    onTabChange: (tab: 'script' | 'properties') => void;
    
    // Script Props
    activeFile: FileSystemItem | null;
    activeLineIndex: number;
    onScriptChange: (content: string) => void;
    onLineChange: (line: number) => void;
    onScriptDrop: (e: React.DragEvent) => void;

    // Character Properties
    selectedCharacterId: string | null;
    characters: Record<string, VNCharacter>;
    
    // Asset Properties
    selectedAssetId: string | null;
    assets: Record<string, AssetItem>;
    onUpdateAsset: (id: string, updates: Partial<AssetItem>) => void;

    // Dialogue Properties
    dialogueStyle?: VNDialogueStyle;
    onUpdateDialogueStyle?: (updates: Partial<VNDialogueStyle>) => void;

    // Map Scene Properties
    selectedMapObjectId?: string | null;
    
    // Global Props
    anchors: Record<string, VNAnchor>;
    focusedAnchorId: string | null;
    isPickingAnchor: boolean;
    
    // Handlers
    onUpdateCharacter: (id: string, updates: Partial<VNCharacter>) => void;
    onUpdateAnchor: (id: string, anchor: VNAnchor | null) => void;
    onRenameAnchor: (oldId: string, newId: string) => void;
    onAnchorFocus: (id: string) => void;
    onPickAnchorStart: () => void;
    onCloseCharacter: () => void;
    onManageSprites: () => void;

    // Dragging State
    draggingResource?: any;
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
    activeTab,
    onTabChange,
    activeFile,
    activeLineIndex,
    onScriptChange,
    onLineChange,
    onScriptDrop,
    
    selectedCharacterId,
    characters,
    
    selectedAssetId,
    assets,
    onUpdateAsset,

    dialogueStyle,
    onUpdateDialogueStyle,
    
    selectedMapObjectId,

    anchors,
    focusedAnchorId,
    isPickingAnchor,
    onUpdateCharacter,
    onUpdateAnchor,
    onRenameAnchor,
    onAnchorFocus,
    onPickAnchorStart,
    onCloseCharacter,
    onManageSprites,
    draggingResource
}) => {
    
    const [isEditingAnchors, setIsEditingAnchors] = useState(false);

    // Helper to update Map Object
    const handleUpdateMapObject = (updates: any) => {
        if (activeFile && activeFile.type === FileType.MAP && selectedMapObjectId) {
             let mapData: MapSceneData;
             try {
                mapData = JSON.parse(activeFile.content || '{}');
             } catch(e) { return; }

             const newObjects = mapData.objects.map(obj => 
                 obj.id === selectedMapObjectId ? { ...obj, ...updates } : obj
             );
             onScriptChange(JSON.stringify({ ...mapData, objects: newObjects }));
        }
    };
    
    // Helper to update Map Background
    const handleUpdateMapBackground = (url: string) => {
        if (activeFile && activeFile.type === FileType.MAP) {
             let mapData: MapSceneData;
             try {
                mapData = JSON.parse(activeFile.content || '{}');
             } catch(e) { return; }
             
             onScriptChange(JSON.stringify({ ...mapData, backgroundUrl: url }));
        }
    };

    const renderProperties = () => {
        // --- MAP SCENE PROPERTIES ---
        if (activeFile && activeFile.type === FileType.MAP) {
             let mapData: MapSceneData = { backgroundUrl: '', objects: [] };
             try {
                mapData = JSON.parse(activeFile.content || '{"backgroundUrl":"", "objects": []}');
             } catch (e) {}
             
             const selectedObj = selectedMapObjectId ? mapData.objects.find(o => o.id === selectedMapObjectId) : null;

             if (selectedObj) {
                 return (
                    <div className="flex flex-col h-full bg-gray-50 overflow-y-auto p-4 gap-4">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="font-bold text-gray-800">Map Object Properties</span>
                        </div>
                        
                        <div className="bg-white p-3 rounded shadow-sm border border-gray-200 space-y-3">
                            <div>
                                <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Name</label>
                                <input className="w-full text-xs border rounded p-1.5"
                                    value={selectedObj.name} onChange={(e) => handleUpdateMapObject({ name: e.target.value })} />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Width (px)</label>
                                    <input type="number" className="w-full text-xs border rounded p-1.5"
                                        value={selectedObj.width} onChange={(e) => handleUpdateMapObject({ width: parseInt(e.target.value) })} />
                                </div>
                                <div>
                                    <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Height (px)</label>
                                    <input type="number" className="w-full text-xs border rounded p-1.5"
                                        value={selectedObj.height} onChange={(e) => handleUpdateMapObject({ height: parseInt(e.target.value) })} />
                                </div>
                            </div>
                        </div>

                        <div className="bg-white p-3 rounded shadow-sm border border-gray-200 space-y-3">
                             <h3 className="text-xs font-bold text-gray-700 border-b pb-1">Interactions</h3>
                             <div>
                                <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">On Click</label>
                                <select 
                                    className="w-full text-xs border rounded p-1.5 mb-2"
                                    value={selectedObj.interaction.type}
                                    onChange={(e) => handleUpdateMapObject({ interaction: { ...selectedObj.interaction, type: e.target.value } })}
                                >
                                    <option value="none">Nothing</option>
                                    <option value="dialogue">Show Dialogue</option>
                                    <option value="scene">Go to Scene/Map</option>
                                    <option value="popup">Show Popup Menu</option>
                                </select>

                                {selectedObj.interaction.type === 'dialogue' && (
                                    <textarea 
                                        className="w-full text-xs border rounded p-1.5 h-20"
                                        placeholder="Dialogue text..."
                                        value={selectedObj.interaction.value}
                                        onChange={(e) => handleUpdateMapObject({ interaction: { ...selectedObj.interaction, value: e.target.value } })}
                                    />
                                )}
                                
                                {selectedObj.interaction.type === 'scene' && (
                                    <input 
                                        className="w-full text-xs border rounded p-1.5"
                                        placeholder="Target Scene ID"
                                        value={selectedObj.interaction.value}
                                        onChange={(e) => handleUpdateMapObject({ interaction: { ...selectedObj.interaction, value: e.target.value } })}
                                    />
                                )}
                                
                                {selectedObj.interaction.type === 'popup' && (
                                    <div className="text-xs text-gray-500 italic">Popup menu configuration (Coming Soon)</div>
                                )}
                             </div>
                        </div>
                        
                        <div className="mt-4">
                             <button 
                                onClick={() => {
                                    const newObjs = mapData.objects.filter(o => o.id !== selectedObj.id);
                                    onScriptChange(JSON.stringify({ ...mapData, objects: newObjs }));
                                }}
                                className="w-full py-2 bg-red-50 text-red-600 border border-red-200 rounded text-xs font-bold hover:bg-red-100"
                             >
                                 Delete Object
                             </button>
                        </div>
                    </div>
                 );
             } else {
                 // Map Scene General Properties (Background)
                 return (
                    <div className="flex flex-col h-full bg-gray-50 overflow-y-auto p-4 gap-4">
                         <div className="flex items-center gap-2 mb-2">
                             <span className="font-bold text-gray-800">Map Settings</span>
                         </div>
                         <div className="bg-white p-3 rounded shadow-sm border border-gray-200 space-y-3">
                             <div>
                                <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Background Image URL</label>
                                <textarea 
                                    className="w-full text-xs border rounded p-1.5 h-20 font-mono"
                                    value={mapData.backgroundUrl}
                                    onChange={(e) => handleUpdateMapBackground(e.target.value)}
                                    placeholder="https://..."
                                />
                             </div>
                             <div className="text-[10px] text-gray-400">
                                 Drag and drop images onto the canvas to add interactive objects.
                             </div>
                         </div>
                    </div>
                 );
             }
        }

        const selectedChar = selectedCharacterId ? characters[selectedCharacterId] : null;
        const selectedAsset = selectedAssetId && selectedAssetId !== 'dialogue' ? assets[selectedAssetId] : null;
        const isDialogueSelected = selectedAssetId === 'dialogue';

        if (selectedChar) {
            return (
                <div className="flex flex-col h-full bg-gray-50 overflow-y-auto p-4 gap-4">
                     <div className="flex items-center gap-2 mb-2">
                         <button onClick={onCloseCharacter} className="p-1 hover:bg-gray-200 rounded"><Icons.ChevronLeft size={16}/></button>
                         <span className="font-bold text-gray-800">Character Settings</span>
                     </div>
                     
                     {/* Identity */}
                     <div className="bg-white p-3 rounded shadow-sm border border-gray-200 space-y-3">
                         <div>
                            <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Variable Name</label>
                            <code className="bg-gray-100 px-2 py-1 rounded text-xs text-blue-600 block w-full">/{selectedChar.id}</code>
                         </div>
                         <div>
                            <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Display Name</label>
                            <input 
                                className="w-full text-xs border rounded p-1.5"
                                value={selectedChar.name}
                                onChange={(e) => onUpdateCharacter(selectedChar.id, { name: e.target.value })}
                            />
                         </div>
                         <div>
                            <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Name Color</label>
                            <div className="flex gap-2">
                                <input 
                                    type="color" 
                                    className="w-8 h-8 rounded cursor-pointer border-0 p-0"
                                    value={selectedChar.color}
                                    onChange={(e) => onUpdateCharacter(selectedChar.id, { color: e.target.value })}
                                />
                                <input 
                                    className="flex-1 text-xs border rounded p-1.5 font-mono"
                                    value={selectedChar.color}
                                    onChange={(e) => onUpdateCharacter(selectedChar.id, { color: e.target.value })}
                                />
                            </div>
                         </div>
                     </div>
    
                     {/* Transitions */}
                     <div className="bg-white p-3 rounded shadow-sm border border-gray-200 space-y-3">
                         <div className="flex items-center gap-2 border-b pb-2 mb-2">
                            <Icons.Sliders size={14} className="text-gray-500"/>
                            <span className="text-xs font-bold text-gray-700">Appearance Animation</span>
                         </div>
                         <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Type</label>
                                <select 
                                    className="w-full text-xs border rounded p-1.5"
                                    value={selectedChar.defaultTransition || 'none'}
                                    onChange={(e) => onUpdateCharacter(selectedChar.id, { defaultTransition: e.target.value as any })}
                                >
                                    <option value="none">Instant</option>
                                    <option value="fade">Fade In</option>
                                    <option value="slide">Slide In</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Duration (ms)</label>
                                <input 
                                    type="number"
                                    className="w-full text-xs border rounded p-1.5"
                                    value={selectedChar.transitionDuration || 0}
                                    onChange={(e) => onUpdateCharacter(selectedChar.id, { transitionDuration: parseInt(e.target.value) })}
                                />
                            </div>
                         </div>
                     </div>
                     
                     {/* Sprites Quick View */}
                      <div className="bg-white p-3 rounded shadow-sm border border-gray-200">
                         <div className="flex items-center justify-between border-b pb-2 mb-2">
                            <div className="flex items-center gap-2">
                                <Icons.Image size={14} className="text-gray-500"/>
                                <span className="text-xs font-bold text-gray-700">Sprites</span>
                            </div>
                            <button onClick={onManageSprites} className="text-[10px] text-blue-500 font-bold hover:underline">Manage All</button>
                         </div>
                         <div className="grid grid-cols-3 gap-2">
                             {Object.entries(selectedChar.sprites).map(([emotion, url]) => (
                                 <div key={emotion} className="text-center">
                                     <div className="aspect-square bg-gray-100 rounded overflow-hidden border border-gray-200 mb-1">
                                        <img src={url} className="w-full h-full object-cover" />
                                     </div>
                                     <span className="text-[10px] text-gray-500 font-mono">{emotion}</span>
                                 </div>
                             ))}
                         </div>
                      </div>
                      
                      {/* Character Anchors */}
                      <div className="bg-white p-3 rounded shadow-sm border border-gray-200">
                         <div className="flex items-center justify-between border-b pb-2 mb-2">
                            <div className="flex items-center gap-2">
                                <Icons.Crosshair size={14} className="text-gray-500"/>
                                <span className="text-xs font-bold text-gray-700">Character Anchors</span>
                            </div>
                         </div>
                         <p className="text-[10px] text-gray-400 mb-3">
                             Define local anchors on the character sprite (e.g. face, hand) for precise asset placement.
                         </p>
                         
                         <button 
                            onClick={() => setIsEditingAnchors(!isEditingAnchors)}
                            className={`w-full py-2 mb-2 border rounded text-xs font-bold flex items-center justify-center gap-2 transition-colors
                                ${isEditingAnchors ? 'bg-purple-100 text-purple-700 border-purple-300' : 'bg-purple-50 text-purple-600 border-purple-200 hover:bg-purple-100'}
                            `}
                         >
                             <Icons.Edit size={12}/> {isEditingAnchors ? 'Close Anchor Editor' : 'Edit Local Anchors'}
                         </button>
                         
                         {/* Inline Anchor Editor */}
                         {isEditingAnchors && (
                             <CharacterAnchorEditor 
                                character={selectedChar}
                                onUpdate={(updates) => onUpdateCharacter(selectedChar.id, updates)}
                                draggingResource={draggingResource}
                             />
                         )}
                      </div>
    
                </div>
            );
        }

        if (isDialogueSelected && dialogueStyle && onUpdateDialogueStyle) {
            return (
                <div className="flex flex-col h-full bg-gray-50 overflow-y-auto p-4 gap-4">
                     <div className="flex items-center gap-2 mb-2">
                         <span className="font-bold text-gray-800">Dialogue Box Properties</span>
                     </div>
                     
                     <div className="bg-white p-3 rounded shadow-sm border border-gray-200 space-y-3">
                         <h3 className="text-xs font-bold text-gray-700 border-b pb-1">Layout & Size</h3>
                         <div className="grid grid-cols-2 gap-3">
                             <div>
                                <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Width (%)</label>
                                <input type="number" className="w-full text-xs border rounded p-1.5"
                                    value={dialogueStyle.width} onChange={(e) => onUpdateDialogueStyle({ width: parseInt(e.target.value) })} />
                             </div>
                             <div>
                                <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Height (px)</label>
                                <input type="number" className="w-full text-xs border rounded p-1.5"
                                    value={dialogueStyle.height} onChange={(e) => onUpdateDialogueStyle({ height: parseInt(e.target.value) })} />
                             </div>
                             <div>
                                <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Bottom Offset</label>
                                <input type="number" className="w-full text-xs border rounded p-1.5"
                                    value={dialogueStyle.bottomOffset} onChange={(e) => onUpdateDialogueStyle({ bottomOffset: parseInt(e.target.value) })} />
                             </div>
                              <div>
                                <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Border Radius</label>
                                <input type="number" className="w-full text-xs border rounded p-1.5"
                                    value={dialogueStyle.borderRadius} onChange={(e) => onUpdateDialogueStyle({ borderRadius: parseInt(e.target.value) })} />
                             </div>
                         </div>
                     </div>

                     <div className="bg-white p-3 rounded shadow-sm border border-gray-200 space-y-3">
                         <h3 className="text-xs font-bold text-gray-700 border-b pb-1">Appearance</h3>
                         <div>
                            <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Background Color</label>
                            <div className="flex gap-2">
                                <input type="color" className="w-8 h-8 border rounded cursor-pointer p-0"
                                    value={dialogueStyle.backgroundColor} onChange={(e) => onUpdateDialogueStyle({ backgroundColor: e.target.value })} />
                                <input className="flex-1 text-xs border rounded p-1.5"
                                    value={dialogueStyle.backgroundColor} onChange={(e) => onUpdateDialogueStyle({ backgroundColor: e.target.value })} />
                            </div>
                         </div>
                         <div>
                             <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Opacity (0-1)</label>
                             <input type="range" min="0" max="1" step="0.1" className="w-full"
                                value={dialogueStyle.opacity} onChange={(e) => onUpdateDialogueStyle({ opacity: parseFloat(e.target.value) })} />
                         </div>
                          <div>
                            <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Background Image URL</label>
                            <input className="w-full text-xs border rounded p-1.5" placeholder="https://..."
                                value={dialogueStyle.backgroundImage || ''} onChange={(e) => onUpdateDialogueStyle({ backgroundImage: e.target.value })} />
                         </div>
                     </div>
                     
                     <div className="bg-white p-3 rounded shadow-sm border border-gray-200 space-y-3">
                         <h3 className="text-xs font-bold text-gray-700 border-b pb-1">Advanced</h3>
                         <div>
                            <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Custom CSS</label>
                            <textarea className="w-full text-xs border rounded p-1.5 font-mono h-24" placeholder=".vn-dialogue-container { ... }"
                                value={dialogueStyle.customCss || ''} onChange={(e) => onUpdateDialogueStyle({ customCss: e.target.value })} />
                         </div>
                     </div>
                </div>
            );
        }

        if (selectedAsset) {
             return (
                <div className="flex flex-col h-full bg-gray-50 overflow-y-auto p-4 gap-4">
                     <div className="flex items-center gap-2 mb-2">
                         <span className="font-bold text-gray-800">Asset Properties</span>
                     </div>
                     
                     <div className="bg-white p-3 rounded shadow-sm border border-gray-200 space-y-3">
                         <div>
                            <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Name</label>
                            <input 
                                className="w-full text-xs border rounded p-1.5"
                                value={selectedAsset.name}
                                onChange={(e) => onUpdateAsset(selectedAsset.id, { name: e.target.value })}
                            />
                         </div>
                         
                         {selectedAsset.type === 'folder' && (
                             <div>
                                <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Custom Icon</label>
                                <div className="flex items-center gap-2">
                                     <span className="text-xl border rounded w-10 h-10 flex items-center justify-center bg-gray-50">{selectedAsset.icon || '📁'}</span>
                                     <button 
                                        className="text-xs bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded"
                                        onClick={() => {
                                            const icons = ['⭐', '🟢', '🔴', '🔷', ''];
                                            const currentIdx = icons.indexOf(selectedAsset.icon || '');
                                            const nextIcon = icons[(currentIdx + 1) % icons.length];
                                            onUpdateAsset(selectedAsset.id, { icon: nextIcon });
                                        }}
                                     >
                                        Toggle
                                     </button>
                                </div>
                             </div>
                         )}

                         {selectedAsset.type === 'image' && (
                             <>
                                <div>
                                    <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Preview</label>
                                    <div className="w-full aspect-video bg-gray-100 rounded overflow-hidden border border-gray-200">
                                        {selectedAsset.content ? (
                                            <img src={selectedAsset.content} className="w-full h-full object-contain bg-[url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAHElEQVQYlWNgYGBg+M9AAWARBwV8g/7/Z6CBAAB+1Qv5Fw+2gAAAAABJRU5ErkJggg==')]" />
                                        ) : (
                                            <div className="flex items-center justify-center h-full text-gray-400 text-xs">No Image</div>
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[10px] text-gray-400 uppercase font-bold block mb-1">Image URL</label>
                                    <textarea 
                                        className="w-full text-xs border rounded p-1.5 font-mono h-20 resize-none"
                                        value={selectedAsset.content || ''}
                                        onChange={(e) => onUpdateAsset(selectedAsset.id, { content: e.target.value })}
                                    />
                                </div>
                             </>
                         )}
                     </div>
                </div>
            );
        }

        return (
            <div className="flex flex-col h-full bg-gray-50 overflow-y-auto p-4 gap-4">
                 {/* Global Settings / Anchors */}
                 <div className="bg-white p-3 rounded shadow-sm border border-gray-200">
                     <div className="flex items-center gap-2 mb-3 text-gray-700 font-bold border-b pb-1">
                        <Icons.Anchor size={16}/> <span>Global Anchors</span>
                     </div>
                     <p className="text-[10px] text-gray-400 mb-3">
                        Define screen positions (x, y) to use in your script. Click the button and then the preview to place.
                     </p>
                     <div className="space-y-2">
                         {Object.values(anchors).map((anchor: VNAnchor) => (
                             <AnchorRow 
                                key={anchor.id}
                                anchor={anchor}
                                isFocused={focusedAnchorId === anchor.id}
                                onRename={onRenameAnchor}
                                onUpdate={(val) => onUpdateAnchor(anchor.id, val)}
                                onFocus={() => onAnchorFocus(anchor.id)}
                             />
                         ))}
                         <button 
                            className={`w-full py-2.5 border border-dashed text-xs rounded transition-all flex items-center justify-center gap-2 font-medium shadow-sm
                                 ${isPickingAnchor 
                                    ? 'bg-blue-600 border-blue-700 text-white animate-pulse' 
                                    : 'bg-white border-gray-300 text-gray-500 hover:border-blue-500 hover:text-blue-600 hover:bg-blue-50'}
                            `}
                            onClick={onPickAnchorStart}
                         >
                             {isPickingAnchor ? (
                                 <>
                                    <Icons.Crosshair size={14} className="animate-spin" />
                                    <span>Click on preview to place...</span>
                                 </>
                             ) : (
                                 <>
                                    <Icons.Plus size={14} />
                                    <span>Add Custom Anchor</span>
                                 </>
                             )}
                         </button>
                     </div>
                 </div>
                 
                 <div className="text-center text-gray-400 text-xs mt-4">
                    Select a character or dialogue box to edit its properties.
                 </div>
            </div>
        );
    };

    return (
        <div className="flex flex-col h-full bg-white relative">
            <div className="flex items-center border-b border-gray-200 bg-gray-50">
              <button 
                onClick={() => onTabChange('script')}
                className={`flex-1 py-2 text-xs font-medium uppercase tracking-wide flex items-center justify-center gap-2 ${activeTab === 'script' ? 'bg-white border-b-2 border-blue-500 text-blue-600' : 'text-gray-500 hover:bg-gray-100'}`}
              >
                  <Icons.Edit size={14}/> Script
              </button>
              <button 
                onClick={() => onTabChange('properties')}
                className={`flex-1 py-2 text-xs font-medium uppercase tracking-wide flex items-center justify-center gap-2 ${activeTab === 'properties' ? 'bg-white border-b-2 border-blue-500 text-blue-600' : 'text-gray-500 hover:bg-gray-100'}`}
              >
                  <Icons.Sliders size={14}/> Properties
              </button>
          </div>

          <div className="flex-grow overflow-hidden relative">
              {activeTab === 'script' && activeFile?.type === FileType.FILE && (
                  <ScriptEditor 
                    file={activeFile}
                    activeLineIndex={activeLineIndex}
                    onChange={onScriptChange}
                    onLineChange={onLineChange}
                    onDrop={onScriptDrop}
                    characters={characters}
                  />
              )}
              {activeTab === 'script' && activeFile?.type === FileType.MAP && <div className="p-4 text-sm text-gray-400">Map Scene configuration is done in the Properties panel.</div>}
              {activeTab === 'script' && activeFile?.type !== FileType.FILE && activeFile?.type !== FileType.MAP && <div className="p-4 text-sm text-gray-400">Select a Script file to edit</div>}
              
              {activeTab === 'properties' && renderProperties()}
          </div>
        </div>
    );
};
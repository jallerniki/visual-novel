
import React from 'react';
import { Icons } from '../Icons';
import { AssetItem, VNCharacter, FileSystemState } from '../../types';

interface AssetBrowserProps {
    fileSystem: FileSystemState;
    currentPath: string[];
    selectedAssetId?: string | null;
    onNavigate: (folderId: string | null) => void;
    onCreateFolder: () => void;
    onCreateImage: () => void;
    onManageCharacters: () => void;
    onSelectAsset: (id: string, type: 'character' | 'folder' | 'image') => void;
    onDragStart: (e: React.DragEvent, id: string, type: 'character' | 'image', content?: string, emotion?: string) => void;
    onDragEnd: () => void;
    onContextMenu: (e: React.MouseEvent, type: 'folder' | 'image' | 'character' | 'sprite', id: string, name?: string) => void;
}

export const AssetBrowser: React.FC<AssetBrowserProps> = ({
    fileSystem,
    currentPath,
    selectedAssetId,
    onNavigate,
    onCreateFolder,
    onCreateImage,
    onManageCharacters,
    onSelectAsset,
    onDragStart,
    onDragEnd,
    onContextMenu
}) => {
    const isRoot = currentPath.length === 0;
    const isCharList = currentPath.length === 1 && currentPath[0] === 'folder-chars';
    const isInsideChar = currentPath.length === 2 && currentPath[0] === 'folder-chars';
    
    const currentFolderId = !isRoot && !isCharList && !isInsideChar ? currentPath[currentPath.length - 1] : null;
    
    // Breadcrumb Label
    let pathLabel = "";
    if (isCharList) pathLabel = "Characters";
    else if (isInsideChar) {
        const charId = currentPath[1];
        pathLabel = fileSystem.characters[charId]?.name || charId;
    } else if (currentFolderId) {
        pathLabel = fileSystem.assets[currentFolderId]?.name;
    }

    const getSelectionClass = (id: string) => 
        selectedAssetId === id ? 'border-blue-500 ring-1 ring-blue-300 bg-blue-50' : 'border-gray-200 hover:border-blue-300 bg-white';

    return (
    <div className="h-52 bg-gray-50 border-t border-gray-300 flex flex-col flex-shrink-0">
        <div className="px-4 py-2 border-b border-gray-200 bg-white flex items-center justify-between">
            <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase text-gray-500 tracking-wider">Assets Library</span>
                
                {/* Breadcrumbs / Back */}
                {!isRoot && (
                    <>
                        <span className="text-gray-300">/</span>
                        <button 
                            onClick={() => onNavigate(null)}
                            className="text-xs flex items-center gap-1 hover:bg-gray-100 px-1 rounded"
                        >
                            <Icons.ChevronLeft size={12}/> Back
                        </button>
                        <span className="text-xs font-medium text-gray-700 ml-1">
                            {pathLabel}
                        </span>
                    </>
                )}
            </div>
            
            {/* Create Actions */}
            <div className="flex items-center gap-1">
                {isRoot && (
                    <button onClick={onCreateFolder} title="New Folder" className="p-1 hover:bg-gray-100 rounded text-gray-500"><Icons.NewFolder size={14}/></button>
                )}
                {!isRoot && !isCharList && !isInsideChar && (
                    <button onClick={onCreateImage} title="New Image Asset" className="p-1 hover:bg-gray-100 rounded text-gray-500"><Icons.Image size={14}/></button>
                )}
                {(isCharList || isInsideChar) && (
                     <button onClick={onManageCharacters} title="Manage Characters" className="p-1 hover:bg-gray-100 rounded text-blue-500"><Icons.Settings size={14}/></button>
                )}
            </div>
        </div>

        <div 
            className="flex-grow overflow-x-auto overflow-y-hidden p-4 flex gap-4 items-center" 
            onContextMenu={(e) => e.preventDefault()}
            onClick={() => onSelectAsset('', 'image')} // Deselect on background click
        >
            
            {/* ROOT VIEW */}
            {isRoot && (
                <>
                    <div 
                        onClick={() => onNavigate('folder-chars')}
                        className="flex-shrink-0 w-28 h-32 bg-white border border-gray-200 hover:border-blue-300 rounded-lg p-2 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all shadow-sm select-none"
                    >
                        <Icons.User size={32} className="text-purple-500" />
                        <span className="text-xs font-bold text-gray-700">Characters</span>
                        <span className="text-[10px] text-gray-400">{Object.keys(fileSystem.characters).length} Items</span>
                    </div>

                    {(Object.values(fileSystem.assets) as AssetItem[]).filter(a => a.parentId === null).map(asset => (
                         asset.type === 'folder' ? (
                             <div 
                                key={asset.id}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectAsset(asset.id, 'folder');
                                }}
                                onDoubleClick={() => onNavigate(asset.id)}
                                onContextMenu={(e) => onContextMenu(e, 'folder', asset.id, asset.name)}
                                className={`flex-shrink-0 w-28 h-32 rounded-lg p-2 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all shadow-sm relative select-none border ${getSelectionClass(asset.id)}`}
                            >
                                {asset.icon && <div className="absolute top-2 right-2 text-xs">{asset.icon}</div>}
                                <Icons.Folder size={32} className="text-yellow-500 fill-yellow-100" />
                                <span className="text-xs font-bold text-gray-700 truncate w-full text-center">{asset.name}</span>
                                <span className="text-[10px] text-gray-400">Folder</span>
                            </div>
                         ) : (
                             <div 
                                key={asset.id}
                                draggable
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectAsset(asset.id, 'image');
                                }}
                                onDragStart={(e) => onDragStart(e, asset.id, 'image', asset.content || '')}
                                onDragEnd={onDragEnd}
                                onContextMenu={(e) => onContextMenu(e, 'image', asset.id, asset.name)}
                                className={`flex-shrink-0 w-28 h-32 rounded-lg p-2 flex flex-col items-center gap-2 cursor-grab active:cursor-grabbing transition-all shadow-sm group relative select-none border ${getSelectionClass(asset.id)}`}
                            >
                                {asset.icon && <div className="absolute top-2 right-2 text-xs z-10">{asset.icon}</div>}
                                <div className="w-full h-20 bg-gray-100 rounded overflow-hidden border border-gray-100 relative">
                                    {asset.content ? <img src={asset.content} className="w-full h-full object-cover pointer-events-none" /> : <Icons.Image className="text-gray-300 m-auto mt-6"/>}
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors" />
                                </div>
                                <span className="text-xs font-medium text-gray-700 truncate w-full text-center">{asset.name}</span>
                            </div>
                         )
                    ))}
                    
                    <button 
                        onClick={(e) => { e.stopPropagation(); onCreateFolder(); }}
                        className="flex-shrink-0 w-28 h-32 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:text-blue-500 hover:border-blue-500 hover:bg-blue-50 transition-colors gap-2 select-none"
                    >
                        <Icons.NewFolder size={24} />
                        <span className="text-xs font-medium">New Folder</span>
                    </button>
                </>
            )}

            {/* CHARACTER LIST VIEW (As Folders) */}
            {isCharList && (
                <>
                 {Object.values(fileSystem.characters).map((char: VNCharacter) => (
                     <div 
                        key={char.id}
                        onClick={() => onNavigate(char.id)} // Keep single click for char folders
                        onContextMenu={(e) => onContextMenu(e, 'character', char.id, char.name)}
                        className="flex-shrink-0 w-28 h-32 bg-white border border-gray-200 hover:border-blue-300 rounded-lg p-2 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all shadow-sm group select-none"
                     >
                        <div className="w-16 h-16 bg-gray-100 rounded-full overflow-hidden border border-gray-100 pointer-events-none group-hover:scale-105 transition-transform">
                            <img src={Object.values(char.sprites)[0]} className="w-full h-full object-cover" alt={char.name}/>
                        </div>
                        <div className="text-center pointer-events-none">
                            <div className="text-xs font-bold text-gray-700 truncate w-24">{char.name}</div>
                            <div className="text-[10px] text-gray-400 font-mono">/{char.id}</div>
                        </div>
                     </div>
                ))}
                 <button 
                    onClick={onManageCharacters}
                    className="flex-shrink-0 w-28 h-32 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:text-blue-500 hover:border-blue-500 hover:bg-blue-50 transition-colors gap-2 select-none"
                >
                    <Icons.Plus size={24} />
                    <span className="text-xs font-medium">Add Char</span>
                </button>
                </>
            )}

            {/* INSIDE CHARACTER (Sprites) */}
            {isInsideChar && (
                <>
                 {(() => {
                     const charId = currentPath[1];
                     const char = fileSystem.characters[charId];
                     if(!char) return <div>Character not found</div>;

                     return Object.entries(char.sprites).map(([emotion, url]) => (
                         <div 
                            key={emotion}
                            draggable
                            onDragStart={(e) => onDragStart(e, char.id, 'character', url, emotion)}
                            onDragEnd={onDragEnd}
                            onClick={() => onSelectAsset(charId, 'character')}
                            onContextMenu={(e) => onContextMenu(e, 'sprite', charId, emotion)}
                            className="flex-shrink-0 w-28 h-32 bg-white border border-gray-200 hover:border-blue-300 rounded-lg p-2 flex flex-col items-center gap-2 cursor-grab active:cursor-grabbing transition-all shadow-sm select-none"
                         >
                             <div className="w-full h-20 bg-gray-100 rounded overflow-hidden border border-gray-100 relative">
                                {url ? <img src={url} className="w-full h-full object-cover pointer-events-none" /> : <div className="text-xs text-gray-300 flex items-center justify-center h-full">No Img</div>}
                             </div>
                             <span className="text-xs font-medium text-gray-700 truncate w-full text-center capitalize">{emotion}</span>
                         </div>
                     ));
                 })()}
                 <button 
                    onClick={onManageCharacters}
                    className="flex-shrink-0 w-28 h-32 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:text-blue-500 hover:border-blue-500 hover:bg-blue-50 transition-colors gap-2 select-none"
                >
                    <Icons.Image size={24} />
                    <span className="text-xs font-medium">Add Sprite</span>
                </button>
                </>
            )}

            {/* GENERIC FOLDER VIEW */}
            {!isRoot && !isCharList && !isInsideChar && currentFolderId && (
                <>
                    {(Object.values(fileSystem.assets) as AssetItem[]).filter(a => a.parentId === currentFolderId).map(asset => (
                         asset.type === 'folder' ? (
                             <div 
                                key={asset.id}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectAsset(asset.id, 'folder');
                                }}
                                onDoubleClick={() => onNavigate(asset.id)}
                                onContextMenu={(e) => onContextMenu(e, 'folder', asset.id, asset.name)}
                                className={`flex-shrink-0 w-28 h-32 rounded-lg p-2 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all shadow-sm relative select-none border ${getSelectionClass(asset.id)}`}
                            >
                                {asset.icon && <div className="absolute top-2 right-2 text-xs">{asset.icon}</div>}
                                <Icons.Folder size={32} className="text-yellow-500 fill-yellow-100" />
                                <span className="text-xs font-bold text-gray-700 truncate w-full text-center">{asset.name}</span>
                            </div>
                         ) : (
                             <div 
                                key={asset.id}
                                draggable
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectAsset(asset.id, 'image');
                                }}
                                onDragStart={(e) => onDragStart(e, asset.id, 'image', asset.content || '')}
                                onDragEnd={onDragEnd}
                                onContextMenu={(e) => onContextMenu(e, 'image', asset.id, asset.name)}
                                className={`flex-shrink-0 w-28 h-32 rounded-lg p-2 flex flex-col items-center gap-2 cursor-grab active:cursor-grabbing transition-all shadow-sm group relative select-none border ${getSelectionClass(asset.id)}`}
                            >
                                {asset.icon && <div className="absolute top-2 right-2 text-xs z-10">{asset.icon}</div>}
                                <div className="w-full h-20 bg-gray-100 rounded overflow-hidden border border-gray-100 relative">
                                    {asset.content ? <img src={asset.content} className="w-full h-full object-cover pointer-events-none" /> : <Icons.Image className="text-gray-300 m-auto mt-6"/>}
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors" />
                                </div>
                                <span className="text-xs font-medium text-gray-700 truncate w-full text-center">{asset.name}</span>
                            </div>
                         )
                    ))}
                    
                    <button 
                        onClick={(e) => { e.stopPropagation(); onCreateImage(); }}
                        className="flex-shrink-0 w-28 h-32 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:text-blue-500 hover:border-blue-500 hover:bg-blue-50 transition-colors gap-2 select-none"
                    >
                        <Icons.Image size={24} />
                        <span className="text-xs font-medium">Add Image</span>
                    </button>
                </>
            )}

        </div>
    </div>
    );
};

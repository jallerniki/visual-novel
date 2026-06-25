

import React, { useState, useEffect, useRef } from 'react';
import { Icons } from './Icons';
import { FileTree } from './FileTree';
import { ContextMenu } from './ContextMenu';
import { FileSystemState, FileType, FileSystemItem, ContextMenuItem, TabItem, VNCharacter, Project, VNAnchor, AssetItem, VNDialogueStyle } from '../types';
import { INITIAL_DATA, generateId } from '../utils';
import CharacterManager from './visual_novel/CharacterManager';

// Sub Components
import { AssetBrowser } from './editor/AssetBrowser';
import { PropertiesPanel } from './editor/PropertiesPanel';
import { PreviewPanel } from './editor/PreviewPanel';

interface ProjectEditorProps {
    project: Project;
    onExit: () => void;
}

export const ProjectEditor: React.FC<ProjectEditorProps> = ({ project, onExit }) => {
  // --- State ---
  const [fileSystem, setFileSystem] = useState<FileSystemState>(INITIAL_DATA);
  const [activeFileId, setActiveFileId] = useState<string | null>('file-1');
  const [openTabs, setOpenTabs] = useState<TabItem[]>([{ id: 'tab-1', fileId: 'file-1' }]);
  
  // Rename Dialog State
  const [renameDialog, setRenameDialog] = useState<{ visible: boolean; itemId: string | null; initialName: string; type: 'file' | 'asset' }>({
    visible: false, itemId: null, initialName: '', type: 'file'
  });
  const renameInputRef = useRef<HTMLInputElement>(null);
  
  // Right Sidebar State
  const [activeTab, setActiveTab] = useState<'script' | 'properties'>('script');

  // Script Editor State
  const [activeLineIndex, setActiveLineIndex] = useState(0);

  // Playback State
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackLineIndex, setPlaybackLineIndex] = useState(0);

  // Selection State
  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>(null);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null); // For backgrounds/images properties
  const [selectedMapObjectId, setSelectedMapObjectId] = useState<string | null>(null); // For Map Scene Objects
  
  const [isPickingAnchor, setIsPickingAnchor] = useState(false);
  const [focusedAnchorId, setFocusedAnchorId] = useState<string | null>(null);

  // Asset Browser State
  const [currentAssetPath, setCurrentAssetPath] = useState<string[]>([]); // Stack of folder IDs.
  
  // Dragging State for Ghost Effect
  const [draggingResource, setDraggingResource] = useState<{
      type: 'character' | 'image';
      id: string; // Character ID or Image ID/URL
      emotion?: string;
      url?: string;
  } | null>(null);

  // Resize State
  const [leftSidebarWidth, setLeftSidebarWidth] = useState(250);
  const [rightSidebarWidth, setRightSidebarWidth] = useState(400); 
  const [isResizingLeft, setIsResizingLeft] = useState(false);
  const [isResizingRight, setIsResizingRight] = useState(false);

  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(true);
  
  // Context Menu State
  const [contextMenu, setContextMenu] = useState<{ visible: boolean; x: number; y: number; items: ContextMenuItem[] }>({ 
    visible: false, x: 0, y: 0, items: []
  });

  // VN Manager State
  const [showCharManager, setShowCharManager] = useState(false);

  // Refs for animation frames
  const animationFrameRef = useRef<number | null>(null);

  // --- Resize Effect ---
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (animationFrameRef.current) return; 

      animationFrameRef.current = requestAnimationFrame(() => {
        if (isResizingLeft) {
          const newWidth = e.clientX - 40; 
          if (newWidth > 150 && newWidth < 800) {
            setLeftSidebarWidth(newWidth);
          }
        }
        if (isResizingRight) {
          const newWidth = document.body.clientWidth - e.clientX;
          if (newWidth > 200 && newWidth < 800) {
            setRightSidebarWidth(newWidth);
          }
        }
        animationFrameRef.current = null;
      });
    };

    const handleMouseUp = () => {
      setIsResizingLeft(false);
      setIsResizingRight(false);
      document.body.style.cursor = 'default';
      document.body.style.userSelect = '';
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };

    if (isResizingLeft || isResizingRight) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'col-resize';
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isResizingLeft, isResizingRight]);

  // Focus rename input
  useEffect(() => {
      if (renameDialog.visible && renameInputRef.current) {
          renameInputRef.current.focus();
          renameInputRef.current.select();
      }
  }, [renameDialog.visible]);

  useEffect(() => {
    // When switching files, reset to show full content
    if(activeFileId && fileSystem.items[activeFileId]?.content) {
         const lines = fileSystem.items[activeFileId].content?.split('\n').length || 0;
         setActiveLineIndex(lines);
    }
  }, [activeFileId]);

  // Stop playback if file changes
  useEffect(() => {
    setIsPlaying(false);
    setPlaybackLineIndex(0);
  }, [activeFileId]);

  // Keyboard Navigation for Preview
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        // Only if a file is active and we aren't typing in an input
        if (!activeFileId) return;
        const activeTag = (document.activeElement as HTMLElement)?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

        const activeFile = fileSystem.items[activeFileId];
        if (!activeFile || activeFile.type !== FileType.FILE) return;
        
        const lines = (activeFile.content || '').split('\n');
        const maxLines = lines.length;

        if (e.key === 'ArrowRight') {
            setActiveLineIndex(prev => {
                const clampedPrev = Math.min(prev, maxLines);
                return Math.min(clampedPrev + 1, maxLines);
            });
        } else if (e.key === 'ArrowLeft') {
            setActiveLineIndex(prev => {
                const clampedPrev = Math.min(prev, maxLines);
                return Math.max(0, clampedPrev - 1);
            });
        } else if (e.code === 'Space') {
            e.preventDefault();
            setActiveLineIndex(prev => {
                const clampedPrev = Math.min(prev, maxLines);
                return Math.min(clampedPrev + 1, maxLines);
            });
        }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeFileId, fileSystem]);

  // Playback Loop Logic
  useEffect(() => {
    const activeFile = activeFileId ? fileSystem.items[activeFileId] : null;
    if (!isPlaying || !activeFile || activeFile.type !== FileType.FILE) return;

    const lines = (activeFile.content || '').split('\n');
    
    // Stop if reached end
    if (playbackLineIndex >= lines.length) {
        setIsPlaying(false);
        return;
    }

    const currentLine = lines[playbackLineIndex] || '';
    
    // Calculate delay based on content
    let delay = 0;
    const trimmed = currentLine.trim();
    
    if (!trimmed) {
        delay = 50; // Skip empty lines quickly
    } else if (trimmed.startsWith('/')) {
        delay = 150; // Fast command processing
    } else {
        // Dialogue pacing: Base delay + per-word delay
        const words = trimmed.split(/\s+/).length;
        delay = 1000 + (words * 250); 
    }

    const timer = setTimeout(() => {
        setPlaybackLineIndex(prev => prev + 1);
    }, delay);

    return () => clearTimeout(timer);
  }, [isPlaying, playbackLineIndex, activeFileId, fileSystem.items]);

  const togglePlay = () => {
      if (isPlaying) {
          setIsPlaying(false);
      } else {
          setPlaybackLineIndex(0);
          setIsPlaying(true);
      }
  };

  // --- Actions ---

  const handleFileClick = (id: string) => {
    setActiveFileId(id);
    if (!openTabs.find(t => t.fileId === id)) {
      setOpenTabs([...openTabs, { id: generateId(), fileId: id }]);
    }
  };

  const handleToggleFolder = (id: string) => {
    setFileSystem(prev => ({
      ...prev,
      items: {
        ...prev.items,
        [id]: {
          ...prev.items[id],
          collapsed: !prev.items[id].collapsed
        }
      }
    }));
  };

  const createItem = (type: FileType, parentId: string | null, customName?: string, shouldNavigate = true): string => {
    const newId = generateId();
    const defaultContent = type === FileType.FILE ? '' : type === FileType.MIND_MAP ? '{}' : type === FileType.MAP ? '{"backgroundUrl":"", "objects": []}' : undefined;
    const defaultName = customName || (type === FileType.FILE ? 'New Scene' : type === FileType.MIND_MAP ? 'New Flow' : type === FileType.MAP ? 'New Map Scene' : 'New Folder');

    const newItem: FileSystemItem = {
      id: newId,
      name: defaultName,
      type: type,
      parentId: parentId,
      content: defaultContent,
      collapsed: false,
      children: type === FileType.FOLDER ? [] : undefined
    };

    setFileSystem(prev => {
      const newItems = { ...prev.items, [newId]: newItem };
      
      // Add to parent or root
      if (parentId) {
        const parent = newItems[parentId];
        if (parent) {
          newItems[parentId] = {
            ...parent,
            children: [...(parent.children || []), newId]
          };
        }
      } else {
        return {
             ...prev,
             items: newItems,
             rootIds: [...prev.rootIds, newId]
        };
      }

      return { ...prev, items: newItems };
    });

    if (shouldNavigate && type !== FileType.FOLDER) {
        handleFileClick(newId);
    }
    
    return newId;
  };

  const handleDeleteFile = (id: string) => {
      const getDescendantIds = (itemId: string, items: Record<string, FileSystemItem>): string[] => {
          const item = items[itemId];
          if (!item || !item.children) return [];
          let ids: string[] = [];
          item.children.forEach(childId => {
              ids.push(childId);
              ids = [...ids, ...getDescendantIds(childId, items)];
          });
          return ids;
      };

      const allDeletedIds = [id, ...getDescendantIds(id, fileSystem.items)];
      const newTabs = openTabs.filter(t => !allDeletedIds.includes(t.fileId));
      setOpenTabs(newTabs);

      if (activeFileId && allDeletedIds.includes(activeFileId)) {
           if (newTabs.length > 0) {
               setActiveFileId(newTabs[newTabs.length - 1].fileId);
           } else {
               setActiveFileId(null);
           }
      }

      setFileSystem(prev => {
          const item = prev.items[id];
          if(!item) return prev;

          const deleteRecursive = (itemId: string, currentItems: Record<string, FileSystemItem>): Record<string, FileSystemItem> => {
               const it = currentItems[itemId];
               if (!it) return currentItems;

               let newItems = { ...currentItems };
               if (it.children) {
                   it.children.forEach(childId => {
                       newItems = deleteRecursive(childId, newItems);
                   });
               }
               delete newItems[itemId];
               return newItems;
          };

          let newItems = deleteRecursive(id, prev.items);
          let newRootIds = [...prev.rootIds];

          if (item.parentId && newItems[item.parentId]) {
              const parent = newItems[item.parentId];
              newItems[item.parentId] = {
                  ...parent,
                  children: parent.children ? parent.children.filter(c => c !== id) : []
              };
          } else {
              newRootIds = newRootIds.filter(rid => rid !== id);
          }

          return { ...prev, items: newItems, rootIds: newRootIds };
      });
  };
  
  const handleDeleteAsset = (id: string) => {
      const getAllDescendants = (assetId: string, assets: Record<string, AssetItem>): string[] => {
          const children = Object.values(assets).filter(a => a.parentId === assetId);
          let descendants = children.map(c => c.id);
          children.forEach(c => {
              descendants = [...descendants, ...getAllDescendants(c.id, assets)];
          });
          return descendants;
      };

      const toDelete = [id, ...getAllDescendants(id, fileSystem.assets)];
      if (selectedAssetId && toDelete.includes(selectedAssetId)) {
           setSelectedAssetId(null);
      }

      setFileSystem(prev => {
          const newAssets = { ...prev.assets };
          toDelete.forEach(targetId => delete newAssets[targetId]);
          return { ...prev, assets: newAssets };
      });
  };

  const handleRenameSubmit = () => {
      if (!renameDialog.itemId || !renameInputRef.current) return;
      const newName = renameInputRef.current.value.trim();
      if (!newName) return;

      if (renameDialog.type === 'file') {
          setFileSystem(prev => ({
              ...prev,
              items: {
                  ...prev.items,
                  [renameDialog.itemId!]: {
                      ...prev.items[renameDialog.itemId!],
                      name: newName
                  }
              }
          }));
      } else {
          setFileSystem(prev => {
              const newAssets = { ...prev.assets };
              if (newAssets[renameDialog.itemId!]) {
                   newAssets[renameDialog.itemId!] = { ...newAssets[renameDialog.itemId!], name: newName };
              }
              return { ...prev, assets: newAssets };
          });
      }
      setRenameDialog({ ...renameDialog, visible: false });
  };

  const handleContextMenu = (e: React.MouseEvent, id: string | null) => {
    e.preventDefault();
    e.stopPropagation();

    if (id === null) {
        setContextMenu({
            visible: true, x: e.clientX, y: e.clientY,
            items: [
                { label: 'New Scene', icon: <Icons.FilePlus size={16}/>, action: () => createItem(FileType.FILE, null) },
                { label: 'New Folder', icon: <Icons.NewFolder size={16}/>, action: () => createItem(FileType.FOLDER, null) },
                { label: 'New Map Scene', icon: <Icons.Image size={16}/>, action: () => createItem(FileType.MAP, null) },
                { label: 'New Flow', icon: <Icons.MindMap size={16}/>, action: () => createItem(FileType.MIND_MAP, null) },
            ]
        });
        return;
    }

    const item = fileSystem.items[id];
    if (!item) return;

    const items: ContextMenuItem[] = [
        { label: 'Rename', icon: <Icons.Edit size={16}/>, action: () => setRenameDialog({ visible: true, itemId: id, initialName: item.name, type: 'file' }) },
        { label: 'Delete', icon: <Icons.Trash size={16}/>, action: () => handleDeleteFile(id), className: 'text-red-600' }
    ];

    if (item.type === FileType.FOLDER) {
        items.unshift(
            { label: 'New Scene', icon: <Icons.FilePlus size={16}/>, action: () => createItem(FileType.FILE, id) },
            { label: 'New Folder', icon: <Icons.NewFolder size={16}/>, action: () => createItem(FileType.FOLDER, id) },
            { label: 'New Map', icon: <Icons.Image size={16}/>, action: () => createItem(FileType.MAP, id) },
            { label: 'New Flow', icon: <Icons.MindMap size={16}/>, action: () => createItem(FileType.MIND_MAP, id) },
        );
    }

    setContextMenu({ visible: true, x: e.clientX, y: e.clientY, items });
  };
  
  const handleAssetContextMenu = (e: React.MouseEvent, type: 'folder' | 'image' | 'character' | 'sprite', id: string, name?: string) => {
      e.preventDefault();
      e.stopPropagation();

      const items: ContextMenuItem[] = [];

      if (type === 'character' || type === 'sprite') {
          return; 
      }
      
      items.push({
          label: 'Rename',
          icon: <Icons.Edit size={16}/>,
          action: () => setRenameDialog({ visible: true, itemId: id, initialName: name || '', type: 'asset' })
      });

      if (type === 'folder') {
           items.push({
              label: 'Toggle Icon',
              icon: <Icons.Image size={16}/>,
              action: () => {
                   setFileSystem(prev => {
                       const asset = prev.assets[id];
                       if (!asset) return prev;
                       const icons = ['⭐', '🟢', '🔴', '🔷', ''];
                       const currentIdx = icons.indexOf(asset.icon || '');
                       const nextIcon = icons[(currentIdx + 1) % icons.length];
                       return {
                           ...prev,
                           assets: { ...prev.assets, [id]: { ...asset, icon: nextIcon } }
                       };
                   })
              }
           });
      }

      items.push({
          label: 'Delete',
          icon: <Icons.Trash size={16}/>,
          action: () => handleDeleteAsset(id),
          className: 'text-red-600'
      });

      setContextMenu({ visible: true, x: e.clientX, y: e.clientY, items });
  };

  const handleCreateAssetFolder = () => {
      const parentId = currentAssetPath.length > 0 && currentAssetPath[0] !== 'folder-chars' ? currentAssetPath[currentAssetPath.length - 1] : null;
      if (currentAssetPath.length > 0 && currentAssetPath[0] === 'folder-chars') return;

      const newId = generateId();
      const newAsset: AssetItem = {
          id: newId,
          name: 'New Folder',
          type: 'folder',
          parentId: parentId,
          children: []
      };
      
      setFileSystem(prev => ({
          ...prev,
          assets: { ...prev.assets, [newId]: newAsset }
      }));
      setRenameDialog({ visible: true, itemId: newId, initialName: 'New Folder', type: 'asset' });
  };

  const handleCreateAssetImage = () => {
      const parentId = currentAssetPath.length > 0 && currentAssetPath[0] !== 'folder-chars' ? currentAssetPath[currentAssetPath.length - 1] : null;
      if (currentAssetPath.length > 0 && currentAssetPath[0] === 'folder-chars') return;

      const newId = generateId();
      const newAsset: AssetItem = {
          id: newId,
          name: 'New Image',
          type: 'image',
          parentId: parentId,
          content: ''
      };
      
       setFileSystem(prev => ({
          ...prev,
          assets: { ...prev.assets, [newId]: newAsset }
      }));
      setRenameDialog({ visible: true, itemId: newId, initialName: 'New Image', type: 'asset' });
  };

  return (
    <div className="flex h-screen bg-white text-gray-900 overflow-hidden font-sans">
      
      {/* --- LEFT SIDEBAR (File Explorer) --- */}
      {leftSidebarOpen && (
        <div 
          className="flex flex-col border-r border-gray-200 bg-[#fbfbfb] flex-shrink-0"
          style={{ width: leftSidebarWidth }}
        >
          {/* Header */}
          <div className="h-10 flex items-center justify-between px-3 border-b border-gray-200 bg-white">
             <div className="flex items-center gap-2 font-semibold text-sm text-gray-700">
                <div className="w-5 h-5 bg-blue-600 rounded flex items-center justify-center text-[10px] text-white font-bold">VN</div>
                {project.name}
             </div>
             <button onClick={onExit} className="p-1 hover:bg-gray-100 rounded text-gray-400"><Icons.Close size={14} /></button>
          </div>
          
          {/* Toolbar */}
          <div className="flex items-center gap-1 p-2 border-b border-gray-200 bg-white shadow-sm z-10">
             <button onClick={() => createItem(FileType.FILE, null)} className="p-1.5 hover:bg-gray-100 rounded text-gray-600" title="New File"><Icons.FilePlus size={16}/></button>
             <button onClick={() => createItem(FileType.FOLDER, null)} className="p-1.5 hover:bg-gray-100 rounded text-gray-600" title="New Folder"><Icons.NewFolder size={16}/></button>
             <div className="flex-grow"/>
             <button onClick={() => setFileSystem(prev => ({...prev, items: Object.keys(prev.items).reduce((acc, key) => ({...acc, [key]: {...prev.items[key], collapsed: true}}), {}) as any }))} className="p-1.5 hover:bg-gray-100 rounded text-gray-600" title="Collapse All"><Icons.ChevronDown size={16}/></button>
          </div>

          {/* Tree */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden pt-2" onContextMenu={(e) => handleContextMenu(e, null)}>
             <FileTree 
                items={fileSystem.items}
                parentIds={fileSystem.rootIds}
                activeFileId={activeFileId}
                onFileClick={handleFileClick}
                onToggleFolder={handleToggleFolder}
                onContextMenu={handleContextMenu}
                onDragStart={() => {}} 
                onDragOver={() => {}}
                onDrop={() => {}}
             />
          </div>
        </div>
      )}
      
      {/* Resizer Left */}
      <div 
         className="w-1 bg-gray-200 hover:bg-blue-400 cursor-col-resize z-50 flex-shrink-0 transition-colors"
         onMouseDown={() => setIsResizingLeft(true)}
      />

      {/* --- CENTER CONTENT --- */}
      <div className="flex-1 flex flex-col min-w-0 bg-white">
         
         {/* Top Tabs */}
         <div className="h-9 flex items-center bg-[#f0f0f0] border-b border-gray-300 overflow-x-auto">
            {!leftSidebarOpen && (
                <button onClick={() => setLeftSidebarOpen(true)} className="px-2 h-full hover:bg-gray-200 border-r border-gray-300 text-gray-500">
                    <Icons.SidebarLeft size={16} />
                </button>
            )}
            
            {openTabs.map(tab => {
                const item = fileSystem.items[tab.fileId];
                if (!item) return null;
                const isActive = activeFileId === tab.fileId;
                
                return (
                    <div 
                        key={tab.id}
                        onClick={() => setActiveFileId(tab.fileId)}
                        onAuxClick={(e) => { if(e.button === 1) { e.stopPropagation(); handleDeleteFile(tab.fileId); } }} 
                        className={`
                            group flex items-center h-full px-3 text-xs border-r border-gray-300 cursor-pointer min-w-[120px] max-w-[200px] select-none
                            ${isActive ? 'bg-white text-blue-600 font-medium border-t-2 border-t-blue-500' : 'bg-[#e5e5e5] text-gray-600 hover:bg-[#eaeaea]'}
                        `}
                    >
                        <span className="mr-2">
                             {item.type === FileType.FILE ? <Icons.File size={12}/> : item.type === FileType.MIND_MAP ? <Icons.MindMap size={12}/> : <Icons.Image size={12}/>}
                        </span>
                        <span className="truncate flex-grow">{item.name}</span>
                        <button 
                            className={`ml-2 opacity-0 group-hover:opacity-100 hover:bg-gray-200 rounded-full p-0.5 ${isActive ? 'opacity-100' : ''}`}
                            onClick={(e) => {
                                e.stopPropagation();
                                const newTabs = openTabs.filter(t => t.id !== tab.id);
                                setOpenTabs(newTabs);
                                if (isActive && newTabs.length > 0) setActiveFileId(newTabs[newTabs.length - 1].fileId);
                                else if (isActive) setActiveFileId(null);
                            }}
                        >
                            <Icons.Close size={12}/>
                        </button>
                    </div>
                )
            })}
         </div>

         {/* Workspace Area */}
         <div className="flex-1 flex flex-col min-h-0 relative">
             <PreviewPanel 
                activeFile={activeFileId ? fileSystem.items[activeFileId] : null}
                fileSystem={fileSystem}
                isPlaying={isPlaying}
                activeLineIndex={activeLineIndex}
                playbackLineIndex={playbackLineIndex}
                isPickingAnchor={isPickingAnchor}
                draggingResource={draggingResource}
                showAnchors={true}
                focusedAnchorId={focusedAnchorId}
                onPlayToggle={togglePlay}
                onUpdateFileContent={(newContent) => {
                    if (activeFileId) {
                         setFileSystem(prev => ({
                             ...prev,
                             items: { ...prev.items, [activeFileId]: { ...prev.items[activeFileId], content: newContent } }
                         }));
                    }
                }}
                onNavigateToFile={(id) => {
                    if (fileSystem.items[id]) handleFileClick(id);
                }}
                onCreateLinkedFile={(sourceId, name, type) => {
                    return createItem(type, null, name, false);
                }}
                onAnchorPickEnd={(x, y) => {
                    setIsPickingAnchor(false);
                    const newId = `anchor_${Math.floor(Math.random()*1000)}`;
                    const newAnchor: VNAnchor = { id: newId, x, y };
                    setFileSystem(prev => ({
                        ...prev,
                        anchors: { ...prev.anchors, [newId]: newAnchor }
                    }));
                    setFocusedAnchorId(newId);
                    setActiveTab('properties');
                }}
                onAnchorUpdate={(id, x, y) => {
                     setFileSystem(prev => ({
                        ...prev,
                        anchors: { ...prev.anchors, [id]: { ...prev.anchors[id], x, y } }
                    }));
                }}
                onAnchorSelect={(id) => {
                     setFocusedAnchorId(id);
                     setActiveTab('properties');
                }}
                onAssetDropOnPreview={(assetId, type, posId, content, emotion, absoluteX, absoluteY) => {
                    if (activeFileId && fileSystem.items[activeFileId].type === FileType.FILE) {
                        const currentFile = fileSystem.items[activeFileId];
                        const lines = (currentFile.content || '').split('\n');
                        const insertIndex = Math.min(activeLineIndex, lines.length);
                        
                        let newCommand = '';
                        if (type === 'character') {
                            const emo = emotion || 'normal';
                            const pos = posId || 'center';
                            newCommand = `/${assetId} ${emo} ${pos}`;

                            let foundIndex = -1;
                            for (let i = insertIndex - 1; i >= 0; i--) {
                                const line = lines[i].trim();
                                if (line.startsWith(`/${assetId} `) || line === `/${assetId}`) {
                                    foundIndex = i;
                                    break;
                                }
                            }

                            const newLines = [...lines];

                            if (foundIndex !== -1) {
                                newLines[foundIndex] = newCommand;
                            } else {
                                newLines.splice(insertIndex, 0, newCommand);
                                setActiveLineIndex(prev => prev + 1);
                            }

                            const newContent = newLines.join('\n');
                            setFileSystem(prev => ({
                                ...prev,
                                items: { ...prev.items, [activeFileId]: { ...prev.items[activeFileId], content: newContent } }
                            }));

                        } else if (type === 'image') {
                            // If dropping image with absolute coordinates, assume it's a character/prop
                            if (absoluteX !== undefined && absoluteY !== undefined) {
                                // We treat it as a character command if we want positioning. 
                                // Since we don't have a separate 'prop' entity in the parser, 
                                // users often define props as characters or we assume assetId is a valid charId.
                                // If not, the parser might just ignore it visually or we need to add it to characters.
                                // For now, let's output the command.
                                // NOTE: The assetId for images is random, users usually want a variable name. 
                                // The system uses the ID. 
                                newCommand = `/${assetId} normal ${absoluteX} ${absoluteY}`; // Special absolute pos syntax
                            } else {
                                newCommand = `/bg ${content}`;
                            }
                            
                            const newLines = [...lines];
                            newLines.splice(insertIndex, 0, newCommand);
                            const newContent = newLines.join('\n');
                            
                            setFileSystem(prev => ({
                                ...prev,
                                items: { 
                                    ...prev.items, 
                                    [activeFileId]: { 
                                        ...prev.items[activeFileId], 
                                        content: newContent 
                                    } 
                                }
                            }));
                            setActiveLineIndex(prev => prev + 1);
                        }
                    }
                }}
                onExistingCharDragStart={(id, emotion, url) => setDraggingResource({ type: 'character', id, emotion, url })}
                onExistingCharDragEnd={() => setDraggingResource(null)}
                onCharacterSelect={(id) => {
                     setSelectedCharacterId(id);
                     setSelectedAssetId(null);
                     setActiveTab('properties');
                }}
                onCharacterDelete={(id) => {
                    if (activeFileId && fileSystem.items[activeFileId].type === FileType.FILE) {
                        const currentFile = fileSystem.items[activeFileId];
                        const lines = (currentFile.content || '').split('\n');
                        const insertIndex = Math.min(activeLineIndex, lines.length);
                        
                        const newCommand = `/${id} gone`;
                        const newLines = [...lines];
                        newLines.splice(insertIndex, 0, newCommand);
                        
                        setFileSystem(prev => ({
                            ...prev,
                            items: { 
                                ...prev.items, 
                                [activeFileId]: { 
                                    ...prev.items[activeFileId], 
                                    content: newLines.join('\n') 
                                } 
                            }
                        }));
                        setActiveLineIndex(prev => prev + 1);
                        setSelectedCharacterId(null);
                    }
                }}
                onDialogueSelect={() => {
                     setSelectedAssetId('dialogue');
                     setSelectedCharacterId(null);
                     setActiveTab('properties');
                }}
                selectedMapObjectId={selectedMapObjectId}
                onSelectMapObject={(id) => {
                     setSelectedMapObjectId(id);
                     if (id) {
                         setActiveTab('properties');
                     }
                }}
                onNodeTextChange={(fileId, text) => {
                    if (fileSystem.items[fileId]) {
                        setFileSystem(prev => ({
                            ...prev,
                            items: { ...prev.items, [fileId]: { ...prev.items[fileId], name: text } }
                        }));
                    }
                }}
             />

             {/* Asset Browser (Bottom Panel) */}
             <AssetBrowser 
                fileSystem={fileSystem}
                currentPath={currentAssetPath}
                selectedAssetId={selectedAssetId}
                onNavigate={(folderId) => {
                    if (folderId === null) {
                         const newPath = [...currentAssetPath];
                         newPath.pop();
                         setCurrentAssetPath(newPath);
                    } else {
                         setCurrentAssetPath([...currentAssetPath, folderId]);
                    }
                }}
                onCreateFolder={handleCreateAssetFolder}
                onCreateImage={handleCreateAssetImage}
                onManageCharacters={() => setShowCharManager(true)}
                onSelectAsset={(id, type) => {
                    if (type !== 'folder') {
                        setSelectedAssetId(id);
                        setSelectedCharacterId(null);
                        setActiveTab('properties');
                    }
                }}
                onDragStart={(e, id, type, content, emotion) => {
                    e.dataTransfer.setData('vn-asset-id', id);
                    e.dataTransfer.setData('vn-asset-type', type);
                    if(content) e.dataTransfer.setData('vn-asset-content', content);
                    if(emotion) e.dataTransfer.setData('vn-asset-emotion', emotion);
                    
                    setDraggingResource({ type, id, emotion, url: content });
                }}
                onDragEnd={() => setDraggingResource(null)}
                onContextMenu={handleAssetContextMenu}
             />
         </div>

      </div>

      {/* Resizer Right */}
      <div 
         className="w-1 bg-gray-200 hover:bg-blue-400 cursor-col-resize z-50 flex-shrink-0 transition-colors"
         onMouseDown={() => setIsResizingRight(true)}
      />

      {/* --- RIGHT SIDEBAR (Properties) --- */}
      {rightSidebarOpen && (
        <div 
            className="flex flex-col border-l border-gray-200 bg-white flex-shrink-0"
            style={{ width: rightSidebarWidth }}
        >
           <PropertiesPanel 
                activeTab={activeTab}
                onTabChange={setActiveTab}
                
                activeFile={activeFileId ? fileSystem.items[activeFileId] : null}
                activeLineIndex={activeLineIndex}
                onScriptChange={(content) => {
                     if (activeFileId) {
                         setFileSystem(prev => ({
                             ...prev,
                             items: { ...prev.items, [activeFileId]: { ...prev.items[activeFileId], content } }
                         }));
                    }
                }}
                onLineChange={setActiveLineIndex}
                onScriptDrop={() => {}} 

                selectedCharacterId={selectedCharacterId}
                characters={fileSystem.characters}
                
                selectedAssetId={selectedAssetId}
                assets={fileSystem.assets}
                onUpdateAsset={(id, updates) => {
                     setFileSystem(prev => ({
                        ...prev,
                        assets: { ...prev.assets, [id]: { ...prev.assets[id], ...updates } }
                    }));
                }}

                dialogueStyle={fileSystem.dialogueStyle}
                onUpdateDialogueStyle={(updates) => {
                    setFileSystem(prev => ({
                        ...prev,
                        dialogueStyle: { ...prev.dialogueStyle, ...updates }
                    }));
                }}

                selectedMapObjectId={selectedMapObjectId}

                anchors={fileSystem.anchors}
                focusedAnchorId={focusedAnchorId}
                isPickingAnchor={isPickingAnchor}

                onUpdateCharacter={(id, updates) => {
                     setFileSystem(prev => ({
                        ...prev,
                        characters: { ...prev.characters, [id]: { ...prev.characters[id], ...updates } }
                    }));
                }}
                onUpdateAnchor={(id, anchor) => {
                    setFileSystem(prev => {
                        const newAnchors = { ...prev.anchors };
                        if (anchor === null) delete newAnchors[id];
                        else newAnchors[id] = anchor;
                        return { ...prev, anchors: newAnchors };
                    });
                }}
                onRenameAnchor={(oldId, newId) => {
                    if (oldId === newId || !newId) return;
                    setFileSystem(prev => {
                        const newAnchors = { ...prev.anchors };
                        const anchor = newAnchors[oldId];
                        delete newAnchors[oldId];
                        newAnchors[newId] = { ...anchor, id: newId };
                        return { ...prev, anchors: newAnchors };
                    });
                    setFocusedAnchorId(newId);
                }}
                onAnchorFocus={(id) => setFocusedAnchorId(id)}
                onPickAnchorStart={() => setIsPickingAnchor(true)}
                onCloseCharacter={() => setSelectedCharacterId(null)}
                onManageSprites={() => setShowCharManager(true)}
                draggingResource={draggingResource}
           />
        </div>
      )}

      {/* Global Modals/Overlays */}
      <ContextMenu 
        x={contextMenu.x} 
        y={contextMenu.y} 
        visible={contextMenu.visible} 
        items={contextMenu.items} 
        onClose={() => setContextMenu(prev => ({ ...prev, visible: false }))} 
      />

      {showCharManager && (
          <CharacterManager 
            characters={fileSystem.characters} 
            onSave={(newChars) => setFileSystem(prev => ({ ...prev, characters: newChars }))} 
            onClose={() => setShowCharManager(false)} 
          />
      )}

      {renameDialog.visible && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center backdrop-blur-sm" onMouseDown={() => setRenameDialog(prev => ({ ...prev, visible: false }))}>
            <div className="bg-white p-4 rounded-lg shadow-xl w-80" onMouseDown={e => e.stopPropagation()}>
                <h3 className="font-bold text-gray-700 mb-2">Rename {renameDialog.type}</h3>
                <input 
                    ref={renameInputRef}
                    className="w-full border border-gray-300 rounded p-2 mb-4 outline-none focus:border-blue-500"
                    defaultValue={renameDialog.initialName}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRenameSubmit();
                        if (e.key === 'Escape') setRenameDialog(prev => ({ ...prev, visible: false }));
                    }}
                />
                <div className="flex justify-end gap-2">
                    <button onClick={() => setRenameDialog(prev => ({ ...prev, visible: false }))} className="px-3 py-1 text-gray-500 hover:bg-gray-100 rounded text-sm">Cancel</button>
                    <button onClick={handleRenameSubmit} className="px-3 py-1 bg-blue-600 text-white hover:bg-blue-700 rounded text-sm font-medium">Rename</button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};
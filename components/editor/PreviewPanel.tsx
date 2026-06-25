
import React, { useMemo } from 'react';
import { Icons } from '../Icons';
import { FileSystemItem, FileType, VNState, VNCharacter, VNAnchor, FileSystemState, MapSceneData } from '../../types';
import MindMapEditor from '../mindmap/MindMapEditor';
import VisualNovelPreview from '../visual_novel/VisualNovelPreview';
import { MapSceneEditor } from './MapSceneEditor';
import { parseScript } from '../visual_novel/ScriptParser';

interface PreviewPanelProps {
    activeFile: FileSystemItem | null;
    fileSystem: FileSystemState;
    isPlaying: boolean;
    activeLineIndex: number;
    playbackLineIndex: number;
    isPickingAnchor: boolean;
    draggingResource: any;
    showAnchors: boolean;
    focusedAnchorId: string | null;
    
    // Handlers
    onPlayToggle: () => void;
    onUpdateFileContent: (content: string) => void;
    onNavigateToFile: (id: string) => void;
    onCreateLinkedFile: (id: string, name: string, type: FileType) => string;
    onAnchorPickEnd: (x: number, y: number) => void;
    onAnchorUpdate: (id: string, x: number, y: number) => void;
    onAnchorSelect: (id: string) => void;
    onAssetDropOnPreview: (id: string, type: 'character' | 'image', posId?: string, content?: string, emotion?: string, absoluteX?: number, absoluteY?: number) => void;
    onExistingCharDragStart: (id: string, emotion: string, url: string) => void;
    onExistingCharDragEnd: () => void;
    
    // Selection
    onCharacterSelect: (id: string) => void;
    onCharacterDelete: (id: string) => void;
    selectedCharacterId?: string | null;
    onDialogueSelect: () => void;
    
    // Map Scene Props
    selectedMapObjectId?: string | null;
    onSelectMapObject?: (id: string | null) => void;

    // Node Sync
    onNodeTextChange?: (fileId: string, newText: string) => void;
}

export const PreviewPanel: React.FC<PreviewPanelProps> = ({
    activeFile,
    fileSystem,
    isPlaying,
    activeLineIndex,
    playbackLineIndex,
    isPickingAnchor,
    draggingResource,
    showAnchors,
    focusedAnchorId,
    onPlayToggle,
    onUpdateFileContent,
    onNavigateToFile,
    onCreateLinkedFile,
    onAnchorPickEnd,
    onAnchorUpdate,
    onAnchorSelect,
    onAssetDropOnPreview,
    onExistingCharDragStart,
    onExistingCharDragEnd,
    onCharacterSelect,
    onCharacterDelete,
    selectedCharacterId,
    onDialogueSelect,
    selectedMapObjectId,
    onSelectMapObject,
    onNodeTextChange
}) => {

    const vnState = useMemo(() => {
          if (activeFile && activeFile.type === FileType.FILE) {
              const lines = (activeFile.content || '').split('\n');
              const limit = isPlaying ? playbackLineIndex + 1 : activeLineIndex;
              const contentToParse = lines.slice(0, limit).join('\n');
              return parseScript(contentToParse, fileSystem.characters, fileSystem.anchors);
          }
          return null;
      }, [activeFile?.content, fileSystem.characters, fileSystem.anchors, activeLineIndex, isPlaying, playbackLineIndex]);

    if (!activeFile) {
        return <div className="flex-grow flex items-center justify-center text-gray-500 flex-col bg-[#252525]"><Icons.Book size={64} className="mb-4 opacity-20" /><p>No scene open</p></div>;
    }

    if (activeFile.type === FileType.MIND_MAP) {
        return (
            <div className="flex-grow relative h-full bg-white">
                <MindMapEditor 
                    key={activeFile.id} 
                    initialContent={activeFile.content || '{}'} 
                    onSave={onUpdateFileContent} 
                    onNavigateToFile={onNavigateToFile} 
                    onCreateLinkedFile={onCreateLinkedFile} 
                    onNodeTextChange={onNodeTextChange}
                />
            </div>
        );
    }
    
    if (activeFile.type === FileType.MAP) {
        let mapData: MapSceneData = { backgroundUrl: '', objects: [] };
        try {
            mapData = JSON.parse(activeFile.content || '{"backgroundUrl":"", "objects": []}');
        } catch (e) {
            console.error("Failed to parse map data", e);
        }

        return (
            <div className="flex-grow relative h-full bg-[#1e1e1e] flex flex-col">
                <MapSceneEditor 
                    data={mapData}
                    onUpdate={(newData) => onUpdateFileContent(JSON.stringify(newData))}
                    selectedObjectId={selectedMapObjectId || null}
                    onSelectObject={onSelectMapObject || (() => {})}
                    draggingResource={draggingResource}
                />
            </div>
        );
    }

    return (
        <div className="flex-grow relative h-full bg-[#1e1e1e] flex flex-col">
            <div className="flex-grow relative overflow-hidden">
                {/* Playback Controls / Status Overlay */}
                <div className="absolute top-4 left-0 right-0 z-10 flex justify-center pointer-events-none">
                    <div className="bg-black/50 text-white text-xs pl-1 pr-3 py-1 rounded-full backdrop-blur-md flex items-center gap-2 pointer-events-auto shadow-lg border border-white/10 transition-all hover:bg-black/70">
                        <button 
                            onClick={onPlayToggle}
                            className={`p-1.5 rounded-full transition-all flex items-center justify-center ${isPlaying ? 'bg-red-500 hover:bg-red-600 shadow-red-500/50' : 'bg-green-500 hover:bg-green-600 shadow-green-500/50'} shadow-md`}
                        >
                            {isPlaying ? <Icons.Square size={12} fill="currentColor" className="text-white" /> : <Icons.Play size={12} fill="currentColor" className="text-white ml-0.5" />}
                        </button>
                        <span className="font-mono tracking-tight opacity-90">
                            {isPlaying ? `PLAYING (${playbackLineIndex + 1})` : `PREVIEW (Ln ${activeLineIndex})`}
                        </span>
                    </div>
                </div>

                {vnState && (
                    <VisualNovelPreview 
                        state={vnState} 
                        characterDefs={fileSystem.characters}
                        assets={fileSystem.assets}
                        dialogueStyle={fileSystem.dialogueStyle}
                        isPickingAnchor={isPickingAnchor}
                        onCanvasClick={onAnchorPickEnd}
                        showAnchors={showAnchors}
                        anchors={fileSystem.anchors}
                        onAnchorUpdate={onAnchorUpdate}
                        highlightedAnchorId={focusedAnchorId}
                        onAnchorSelect={onAnchorSelect}
                        onAssetDrop={onAssetDropOnPreview}
                        draggingResource={draggingResource}
                        onExistingCharDragStart={onExistingCharDragStart}
                        onExistingCharDragEnd={onExistingCharDragEnd}
                        onCharacterSelect={onCharacterSelect}
                        onCharacterDelete={onCharacterDelete}
                        selectedCharacterId={selectedCharacterId}
                        onDialogueSelect={onDialogueSelect}
                    />
                )}
            </div>
        </div>
    );
};

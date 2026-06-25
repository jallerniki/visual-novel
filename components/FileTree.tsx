import React from 'react';
import { FileSystemItem, FileType } from '../types';
import { Icons } from './Icons';

interface FileTreeProps {
  items: Record<string, FileSystemItem>;
  parentIds: string[]; // This list determines the order
  activeFileId: string | null;
  onFileClick: (id: string) => void;
  onToggleFolder: (id: string) => void;
  onContextMenu: (e: React.MouseEvent, id: string | null) => void;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDragOver: (e: React.DragEvent, id: string) => void;
  onDrop: (e: React.DragEvent, targetId: string | null) => void; 
  depth?: number;
}

export const FileTree: React.FC<FileTreeProps> = ({ 
  items, 
  parentIds, 
  activeFileId, 
  onFileClick, 
  onToggleFolder,
  onContextMenu,
  onDragStart,
  onDragOver,
  onDrop,
  depth = 0 
}) => {
  // We use parentIds directly to respect the order in state (no sorting)
  
  return (
    <div className="flex flex-col h-full">
      {parentIds.map(id => {
        const item = items[id];
        if (!item) return null;

        const isFolder = item.type === FileType.FOLDER;
        const isActive = activeFileId === id;
        
        // Use the children array from the item for recursion
        const childIds = item.children || [];

        return (
          <div key={id}>
            <div 
              draggable
              onDragStart={(e) => onDragStart(e, id)}
              onDragOver={(e) => {
                 e.preventDefault();
                 e.stopPropagation(); // Stop propagation to prevent dropping on parent
                 onDragOver(e, id);
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation(); // Stop propagation to handle drop on this specific item
                onDrop(e, id);
              }}
              className={`
                group flex items-center py-[2px] pr-2 cursor-pointer select-none text-sm
                transition-colors duration-75 ease-in-out border border-transparent
                ${isActive ? 'bg-[#d8dae1] text-gray-900' : 'text-[#5c5c5c] hover:bg-[#f0f0f0]'}
              `}
              style={{ paddingLeft: `${depth * 16 + 8}px` }}
              onClick={() => isFolder ? onToggleFolder(id) : onFileClick(id)}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onContextMenu(e, id);
              }}
            >
              <div className="mr-1 opacity-70 flex-shrink-0">
                {isFolder ? (
                  <div className="transition-transform duration-100 transform" style={{ transform: item.collapsed ? 'rotate(-90deg)' : 'rotate(0deg)' }}>
                    <Icons.ChevronDown size={12} />
                  </div>
                ) : (
                  <div className="w-3" /> 
                )}
              </div>
              
              <div className="mr-1.5 opacity-80 flex-shrink-0 text-[#8e8e8e]">
                {isFolder ? (
                  item.collapsed ? <Icons.Folder /> : <Icons.FolderOpen />
                ) : item.type === FileType.MIND_MAP ? (
                  <Icons.MindMap className="text-gray-500" />
                ) : (
                   <Icons.File className="text-gray-400" />
                )}
              </div>
              
              <span className={`truncate ${isActive ? 'font-medium' : ''}`}>
                {item.name}
              </span>
            </div>

            {isFolder && !item.collapsed && (
              <FileTree 
                items={items}
                parentIds={childIds}
                activeFileId={activeFileId}
                onFileClick={onFileClick}
                onToggleFolder={onToggleFolder}
                onContextMenu={onContextMenu}
                onDragStart={onDragStart}
                onDragOver={onDragOver}
                onDrop={onDrop}
                depth={depth + 1}
              />
            )}
          </div>
        );
      })}
      
      {/* Empty space at bottom of root level to allow right-click for creating root items */}
      {depth === 0 && (
        <div 
          className="flex-grow min-h-[50px]" 
          onContextMenu={(e) => {
             e.preventDefault();
             onContextMenu(e, null); 
          }}
          onDragOver={(e) => {
             e.preventDefault();
             onDragOver(e, 'root'); // specialized handling needed in parent? 
             // Actually App.tsx onFileDragOver just prevents default. 
             // onDrop handles null as root.
          }}
          onDrop={(e) => onDrop(e, null)}
        />
      )}
    </div>
  );
};
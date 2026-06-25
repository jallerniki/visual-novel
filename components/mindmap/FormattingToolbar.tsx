
import React from 'react';
import { NodeData, FileType } from '../../types';

interface FormattingToolbarProps {
  node: NodeData;
  onUpdateNode: (updates: Partial<NodeData>) => void;
  zoom: number;
  onNavigateToFile?: (fileId: string) => void;
  onCreateLinkedFile?: (nodeId: string, nodeName: string, type: FileType) => string;
}

const colors = ['#facc15', '#fb923c', '#f87171', '#a78bfa', '#4ade80', '#38bdf8', '#f4f4f5'];
const fontSizes = [12, 14, 16, 20, 24, 32];
const fontFamilies = ['Arial', 'Verdana', 'Times New Roman', 'Courier New', 'Georgia', 'Comic Sans MS'];
const tokenEmojis = ['👤', '⚔️', '💀', '🛡️', '💰', '❓', '🚩', '🔥'];

const ToolButton: React.FC<{onClick: () => void; isActive: boolean; children: React.ReactNode; ariaLabel: string; title?: string}> = ({ onClick, isActive, children, ariaLabel, title }) => (
    <button onClick={onClick} className={`p-1.5 rounded transition-colors ${isActive ? 'bg-blue-500 text-white shadow-sm' : 'hover:bg-gray-200 text-gray-700'}`} aria-label={ariaLabel} title={title}>
        {children}
    </button>
);


const FormattingToolbar: React.FC<FormattingToolbarProps> = ({ node, onUpdateNode, zoom, onNavigateToFile, onCreateLinkedFile }) => {
  const toolbarStyle: React.CSSProperties = {
    position: 'absolute',
    top: `${node.y - 80 / zoom}px`, // Slightly higher to accommodate 2 rows if needed
    left: `${node.x + node.width / 2}px`,
    transform: `translateX(-50%) scale(${1 / zoom})`,
    transformOrigin: 'center bottom',
    zIndex: 1000,
  };

  // Render Map Toolbar
  if (node.type === 'map') {
      const tool = node.mapTool || 'view';
      
      return (
        <div
            className="bg-white/95 backdrop-blur-sm rounded-lg shadow-xl p-2 flex flex-col space-y-2 border border-gray-200 select-none"
            style={toolbarStyle}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
        >
             {/* Tools Row */}
             <div className="flex items-center space-x-1 border-b border-gray-200 pb-2 mb-1">
                 <ToolButton onClick={() => onUpdateNode({ mapTool: 'view' })} isActive={tool === 'view'} ariaLabel="View Mode" title="View / Drag Tokens (Left Click)">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
                 </ToolButton>
                 <ToolButton onClick={() => onUpdateNode({ mapTool: 'draw' })} isActive={tool === 'draw'} ariaLabel="Draw" title="Pen Tool (Draw with Left Click)">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13.5c0 2-3 2-3 6m-5.5-2l-3-14 14 3-1 3h-3"/></svg>
                 </ToolButton>
                 <ToolButton onClick={() => onUpdateNode({ mapTool: 'erase' })} isActive={tool === 'erase'} ariaLabel="Erase" title="Eraser (Erase with Left Click)">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 20H7L3 16C2 15 2 13 3 12L13 2L22 11L20 20Z"/><line x1="10" y1="10" x2="21" y2="21"/></svg>
                 </ToolButton>
                 <ToolButton onClick={() => onUpdateNode({ mapTool: 'token' })} isActive={tool === 'token'} ariaLabel="Token" title="Place Token (Click on map to place)">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="7" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/></svg>
                 </ToolButton>
                 <ToolButton onClick={() => onUpdateNode({ mapTool: 'portal' })} isActive={tool === 'portal'} ariaLabel="Portal" title="Create Portal (Drag to create zone)">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 9l-6 6"/><path d="M9 9h6v6"/></svg>
                 </ToolButton>
                 
                 <div className="w-px h-6 bg-gray-300 mx-2"></div>
                 
                 {/* Quick Grid Settings */}
                 <div className="flex flex-col">
                    <label className="text-[8px] text-gray-400 font-bold uppercase leading-none">Grid</label>
                    <input type="range" min="10" max="100" value={node.gridSize || 40} onChange={(e) => onUpdateNode({ gridSize: parseInt(e.target.value) })} className="w-16 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer mt-1" title="Grid Size"/>
                 </div>
             </div>

             {/* Sub-tools Row (Colors/Tokens) */}
             {tool === 'draw' && (
                 <div className="flex items-center space-x-1.5 justify-center">
                    {['#ef4444', '#3b82f6', '#10b981', '#ffffff', '#000000'].map(c => (
                        <button key={c} onClick={() => onUpdateNode({ brushColor: c })} className={`w-4 h-4 rounded-full border border-gray-300 ${node.brushColor === c ? 'ring-2 ring-blue-500' : ''}`} style={{ backgroundColor: c }} />
                    ))}
                    <input type="range" min="2" max="20" value={node.brushSize || 4} onChange={(e) => onUpdateNode({ brushSize: parseInt(e.target.value) })} className="w-16 h-1 ml-2" title="Brush Size"/>
                 </div>
             )}
             
             {tool === 'token' && (
                 <div className="flex items-center space-x-1 justify-center flex-wrap max-w-[200px]">
                     {tokenEmojis.map(emoji => (
                         <button 
                            key={emoji} 
                            onClick={() => onUpdateNode({ activeTokenLabel: emoji })}
                            className={`w-6 h-6 flex items-center justify-center rounded text-sm hover:bg-gray-100 ${node.activeTokenLabel === emoji ? 'bg-blue-100 ring-1 ring-blue-400' : ''}`}
                            title="Select Icon"
                         >
                             {emoji}
                         </button>
                     ))}
                 </div>
             )}
        </div>
      );
  }

  // Render Image Toolbar (Minimal)
  if (node.type === 'image') {
      return null;
  }

  // Render Text Toolbar
  return (
    <div
      className="bg-white/90 backdrop-blur-sm rounded-lg shadow-lg flex flex-col items-center border border-gray-200 p-1"
      style={toolbarStyle}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top Row: Scene Navigation */}
      <div className="w-full border-b border-gray-200 pb-1 mb-1 flex justify-center">
        {node.linkedFileId ? (
             <button 
                onClick={() => onNavigateToFile && onNavigateToFile(node.linkedFileId!)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-colors 
                    ${node.linkedFileType === FileType.MAP ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-purple-100 text-purple-700 hover:bg-purple-200'}
                `}
             >
                {node.linkedFileType === FileType.MAP ? (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>
                ) : (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                )}
                {node.linkedFileType === FileType.MAP ? 'Go to Map' : 'Go to Scene'}
             </button>
        ) : (
            <button 
                onClick={() => {
                    if (onCreateLinkedFile) {
                        const newId = onCreateLinkedFile(node.id, node.text.split('\n')[0], FileType.FILE); // Use first line as name
                        // Immediately update the node so the UI reflects the change
                        onUpdateNode({ linkedFileId: newId, linkedFileType: FileType.FILE });
                    }
                }}
                className="flex items-center gap-1.5 px-3 py-1 bg-gray-100 text-gray-600 rounded-md text-xs font-semibold hover:bg-gray-200 transition-colors"
            >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>
                Create Linked Scene
            </button>
        )}
      </div>

      {/* Bottom Row: Formatting */}
      <div className="flex items-center space-x-0.5">
        {/* Color picker */}
        <div className="flex items-center p-1 space-x-1.5 border-r border-gray-300 pr-2">
            {colors.map(color => (
            <button
                key={color}
                onClick={() => onUpdateNode({ color })}
                className={`w-5 h-5 rounded-full border border-gray-300 ${node.color === color ? 'ring-2 ring-blue-500 ring-offset-1' : ''}`}
                style={{ backgroundColor: color }}
                aria-label={`Set node color to ${color}`}
            />
            ))}
        </div>
        
        {/* Font Family Dropdown */}
        <div className="border-r border-gray-300 px-2">
            <select
            value={node.fontFamily || 'Arial'}
            onChange={(e) => onUpdateNode({ fontFamily: e.target.value })}
            className="bg-transparent text-sm p-1 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 w-28"
            >
            {fontFamilies.map(font => <option key={font} value={font}>{font}</option>)}
            </select>
        </div>

        {/* Font Size Dropdown */}
        <div className="border-r border-gray-300 px-2">
            <select
            value={node.fontSize || 16}
            onChange={(e) => onUpdateNode({ fontSize: parseInt(e.target.value, 10) })}
            className="bg-transparent text-sm p-1 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
            {fontSizes.map(size => <option key={size} value={size}>{size}</option>)}
            </select>
        </div>

        {/* Text Alignment */}
        <div className="flex items-center space-x-0.5 pl-2">
            <ToolButton onClick={() => onUpdateNode({ textAlign: 'left' })} isActive={node.textAlign === 'left'} ariaLabel="Align left">
                <svg width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M3,3H21V5H3V3M3,7H15V9H3V7M3,11H21V13H3V11M3,15H15V17H3V15M3,19H21V21H3V19Z" /></svg>
            </ToolButton>
            <ToolButton onClick={() => onUpdateNode({ textAlign: 'center' })} isActive={node.textAlign === 'center' || !node.textAlign} ariaLabel="Align center">
                <svg width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M3,3H21V5H3V3M7,7H17V9H7V7M3,11H21V13H3V11M7,15H17V17H7V15M3,19H21V21H3V19Z" /></svg>
            </ToolButton>
            <ToolButton onClick={() => onUpdateNode({ textAlign: 'right' })} isActive={node.textAlign === 'right'} ariaLabel="Align right">
                <svg width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M3,3H21V5H3V3M9,7H21V9H9V7M3,11H21V13H3V11M9,15H21V17H9V15M3,19H21V21H3V19Z" /></svg>
            </ToolButton>
        </div>
      </div>
    </div>
  );
};

export default FormattingToolbar;

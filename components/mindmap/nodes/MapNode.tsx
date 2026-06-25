import React from 'react';
import { NodeData, MapToken } from '../../../types';
import MapCanvas from '../MapCanvas';

interface MapNodeProps {
  data: NodeData;
  onOpenDetailedView: (id: string) => void;
  onUpdate?: (id: string, updates: Partial<NodeData>) => void;
  onTokenTransfer?: (sourceId: string, targetId: string, token: MapToken) => void;
  onPortalClick?: (targetNodeId: string) => void;
  onPortalContextMenu?: (e: React.MouseEvent, portalId: string) => void;
}

const MapNode: React.FC<MapNodeProps> = ({ data, onOpenDetailedView, onUpdate, onTokenTransfer, onPortalClick, onPortalContextMenu }) => {
  return (
    <div className="w-full h-full relative group">
      {/* Title Input - Positioned Above the Node */}
      <input 
          value={data.title || ''}
          onChange={(e) => onUpdate && onUpdate(data.id, { title: e.target.value })}
          placeholder="Map Name"
          className="absolute -top-9 left-0 z-50 bg-transparent text-red-500 font-bold text-lg focus:outline-none w-full placeholder-red-300/50"
          onMouseDown={(e) => e.stopPropagation()} 
      />

      {/* Map Content Container */}
      <div className="w-full h-full relative bg-slate-200 border border-slate-300 overflow-hidden">
        
        {/* Interactive Map Canvas (Mini Mode) */}
        <MapCanvas 
          data={data} 
          onUpdate={onUpdate || (() => {})}
          onTokenTransfer={onTokenTransfer}
          onPortalClick={onPortalClick}
          onPortalContextMenu={onPortalContextMenu}
        />

        {/* Hover Info */}
        <div className="absolute bottom-1 right-1 bg-black/50 text-white text-[10px] px-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-30">
          MMB: Drag Node | LMB: Interact
        </div>
      </div>
    </div>
  );
};

export default MapNode;
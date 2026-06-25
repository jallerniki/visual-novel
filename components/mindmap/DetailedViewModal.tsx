import React, { useRef, useLayoutEffect, useState } from 'react';
import { NodeData, MapToken } from '../../types';
import MapCanvas from './MapCanvas';
import FormattingToolbar from './FormattingToolbar';

interface DetailedViewModalProps {
  node: NodeData;
  onClose: () => void;
  onUpdateNode: (id: string, updates: Partial<NodeData>) => void;
  onTokenTransfer: (sourceId: string, targetId: string, token: MapToken) => void;
  onPortalClick: (targetNodeId: string) => void;
  onPortalContextMenu: (e: React.MouseEvent, portalId: string) => void;
}

const DetailedViewModal: React.FC<DetailedViewModalProps> = ({ 
    node, onClose, onUpdateNode, onTokenTransfer, onPortalClick, onPortalContextMenu 
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState<{ width: number, height: number } | null>(null);

  // Calculate the best fit dimensions to maintain the exact aspect ratio
  // This ensures that 50% left in mini view is exactly 50% left in detailed view visually
  useLayoutEffect(() => {
    const handleResize = () => {
        if (!containerRef.current) return;
        
        const availableWidth = containerRef.current.clientWidth;
        const availableHeight = containerRef.current.clientHeight;
        const aspectRatio = node.aspectRatio || (node.width / node.height);
        
        let newWidth = availableWidth;
        let newHeight = availableWidth / aspectRatio;

        if (newHeight > availableHeight) {
            newHeight = availableHeight;
            newWidth = availableHeight * aspectRatio;
        }

        setDimensions({ width: newWidth, height: newHeight });
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [node.aspectRatio, node.width, node.height]);

  return (
    <div 
        className="fixed inset-0 z-[2000] bg-black/95 flex items-center justify-center p-4"
        onClick={onClose}
    >
        <div className="flex flex-col w-full h-full max-w-[95vw] max-h-[95vh]" onClick={e => e.stopPropagation()}>
            
            {/* Header */}
            <div className="h-12 flex items-center justify-between shrink-0 mb-2 px-2">
                <h2 className="text-white font-bold flex items-center gap-2">
                    <span className="text-xl">🗺️</span> {node.title || 'Detailed Map View'}
                </h2>
                <div className="flex items-center space-x-2">
                    <button 
                        className="bg-red-500 hover:bg-red-600 text-white px-4 py-1 rounded shadow transition-colors text-sm font-medium"
                        onClick={onClose}
                    >
                        Close
                    </button>
                </div>
            </div>

            {/* Canvas Container */}
            <div 
                ref={containerRef}
                className="flex-1 relative flex items-center justify-center overflow-hidden bg-slate-900 rounded-lg border border-slate-700"
            >
                 {dimensions && (
                     <div 
                        style={{ 
                            width: dimensions.width, 
                            height: dimensions.height,
                            position: 'relative',
                            boxShadow: '0 0 50px rgba(0,0,0,0.5)'
                        }}
                     >
                        <MapCanvas 
                            data={node} 
                            onUpdate={onUpdateNode} 
                            onTokenTransfer={onTokenTransfer}
                            onPortalClick={onPortalClick}
                            onPortalContextMenu={(e, portalId) => onPortalContextMenu(e, portalId)}
                            isMaximized={true}
                        />
                        
                        {/* Floating Toolbar centered over the map content */}
                        <div className="absolute top-4 left-1/2 -translate-x-1/2">
                            <FormattingToolbar 
                                node={node} 
                                onUpdateNode={(updates) => onUpdateNode(node.id, updates)} 
                                zoom={1} 
                            />
                        </div>
                     </div>
                 )}
            </div>
        </div>
    </div>
  );
};

export default DetailedViewModal;
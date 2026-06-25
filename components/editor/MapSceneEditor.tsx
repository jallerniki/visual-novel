import React, { useRef, useState, useEffect } from 'react';
import { MapSceneData, MapObject } from '../../types';
import { generateId } from '../../utils';

interface MapSceneEditorProps {
    data: MapSceneData;
    onUpdate: (data: MapSceneData) => void;
    selectedObjectId: string | null;
    onSelectObject: (id: string | null) => void;
    draggingResource?: any;
}

export const MapSceneEditor: React.FC<MapSceneEditorProps> = ({
    data,
    onUpdate,
    selectedObjectId,
    onSelectObject,
    draggingResource
}) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [dragOver, setDragOver] = useState(false);
    
    // Internal drag state for moving objects around on the map
    const [movingObjectId, setMovingObjectId] = useState<string | null>(null);

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        setMovingObjectId(null);

        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        
        // Calculate percentage position
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;

        // 1. Moving an existing object
        const existingId = e.dataTransfer.getData('map-obj-id');
        if (existingId) {
             const updatedObjects = data.objects.map(obj => {
                 if (obj.id === existingId) {
                     return { ...obj, x, y };
                 }
                 return obj;
             });
             onUpdate({ ...data, objects: updatedObjects });
             return;
        }

        // 2. Dropping a new asset (Image)
        const assetType = e.dataTransfer.getData('vn-asset-type');
        const content = e.dataTransfer.getData('vn-asset-content'); // URL
        const assetName = e.dataTransfer.getData('vn-asset-id'); // Use ID as temp name

        if (assetType === 'image' && content) {
            // Is this a background replacement or an object?
            // If dropped roughly in center with no objects, maybe replace BG?
            // For now, let's assume if it's dragged onto an empty space it's an object.
            // But we need a way to set BG. Let's say if you drop it while holding Shift, it sets BG?
            // Or just make it an object and let user set BG via properties.
            
            // Actually, usually dropping a big image is BG, small is object. 
            // Let's create an object by default.
            
            const newObject: MapObject = {
                id: generateId(),
                name: assetName || 'New Object',
                x,
                y,
                width: 100, // Default px size
                height: 100,
                imageUrl: content,
                interaction: { type: 'none', value: '' }
            };

            onUpdate({ ...data, objects: [...data.objects, newObject] });
            onSelectObject(newObject.id);
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(true);
    };

    const handleDragLeave = () => {
        setDragOver(false);
    };

    // --- Object Movement Logic ---
    const handleObjectDragStart = (e: React.DragEvent, id: string) => {
        e.dataTransfer.setData('map-obj-id', id);
        e.dataTransfer.effectAllowed = 'move';
        setMovingObjectId(id);
        // Set invisible drag image or custom one if needed
    };
    
    // Background drop handler (separate from container to allow distinct "Set Background" action if we wanted, 
    // but here we just reuse the container drop for object placement. 
    // To set background, we might check if user dropped on a specific area or modify Properties panel).
    
    // For now, let's allow replacing background if dropped on the background specifically while holding Shift? 
    // Or just provide a property in the side panel to set BG URL.

    return (
        <div className="w-full h-full flex items-center justify-center bg-gray-900 p-4 select-none">
            <div 
                ref={containerRef}
                className={`relative w-full max-w-5xl aspect-video bg-black shadow-2xl rounded-lg overflow-hidden border border-gray-700 transition-colors ${dragOver ? 'border-blue-500 ring-2 ring-blue-500/50' : ''}`}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onDragLeave={handleDragLeave}
                onClick={() => onSelectObject(null)} // Deselect on BG click
            >
                {/* Background Image */}
                {data.backgroundUrl ? (
                    <img 
                        src={data.backgroundUrl} 
                        alt="Scene Background" 
                        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                    />
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-gray-500 flex-col">
                        <span>No Background Image</span>
                        <span className="text-xs mt-2">Drag an image here or set URL in properties</span>
                    </div>
                )}

                {/* Objects */}
                {data.objects.map(obj => (
                    <div
                        key={obj.id}
                        draggable
                        onDragStart={(e) => handleObjectDragStart(e, obj.id)}
                        onClick={(e) => {
                            e.stopPropagation();
                            onSelectObject(obj.id);
                        }}
                        className={`absolute group cursor-pointer hover:brightness-110 active:cursor-grabbing ${selectedObjectId === obj.id ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-black' : ''}`}
                        style={{
                            left: `${obj.x}%`,
                            top: `${obj.y}%`,
                            width: `${obj.width}px`,
                            height: `${obj.height}px`,
                            transform: 'translate(-50%, -50%)', // Center on coordinates
                            zIndex: 10
                        }}
                    >
                        <img 
                            src={obj.imageUrl} 
                            alt={obj.name}
                            className="w-full h-full object-contain pointer-events-none drop-shadow-md"
                        />
                        {/* Interaction Indicator */}
                        {obj.interaction.type !== 'none' && (
                            <div className="absolute -top-2 -right-2 w-4 h-4 bg-yellow-400 rounded-full border border-white shadow-sm flex items-center justify-center text-[8px] font-bold text-black" title={`Interaction: ${obj.interaction.type}`}>
                                !
                            </div>
                        )}
                    </div>
                ))}
                
                {/* Ghost for dragging external resource */}
                {dragOver && draggingResource?.type === 'image' && draggingResource.url && (
                    <div className="absolute inset-0 bg-blue-500/10 pointer-events-none flex items-center justify-center">
                        <div className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg">
                            Drop to place object
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
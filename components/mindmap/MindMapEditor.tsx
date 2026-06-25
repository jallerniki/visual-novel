
import React, { useState, useCallback, useRef, MouseEvent, WheelEvent, useEffect } from 'react';
import { NodeData, ConnectionData, Guide, MapToken, ResizeHandle, FileType } from '../../types';
import Node from './Node';
import MindMapContextMenu from './MindMapContextMenu';
import ConnectionLine from './ConnectionLine';
import FormattingToolbar from './FormattingToolbar';
import DetailedViewModal from './DetailedViewModal';
import { getSnapGuides, getResizeSnap } from './utils/snapping';

interface ContextMenuItem {
  label: string;
  action: () => void;
}

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  items: ContextMenuItem[];
}

const getConnectionId = (conn: ConnectionData) => 
  `${conn.from}-${conn.fromHandle}-${conn.to}-${conn.toHandle}`;

interface MindMapEditorProps {
    initialContent: string;
    onSave: (content: string) => void;
    onNavigateToFile?: (fileId: string) => void;
    onCreateLinkedFile?: (nodeId: string, nodeName: string, type: FileType) => string;
    onNodeTextChange?: (fileId: string, newText: string) => void;
}

const MindMapEditor: React.FC<MindMapEditorProps> = ({ initialContent, onSave, onNavigateToFile, onCreateLinkedFile, onNodeTextChange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Initialize state
  const [nodes, setNodes] = useState<NodeData[]>([]);
  const [connections, setConnections] = useState<ConnectionData[]>([]);
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
  
  // Load content and view state
  useEffect(() => {
    try {
        const parsed = JSON.parse(initialContent);
        if (parsed.nodes) setNodes(parsed.nodes);
        if (parsed.connections) setConnections(parsed.connections);
        // Load saved camera view if available
        if (parsed.view) {
            setView(parsed.view);
        }
    } catch (e) {
        // Init default if empty
        setNodes([]);
        setConnections([]);
    }
  }, [initialContent]);

  // Keep a ref to the current state for unmount saving
  const stateRef = useRef({ nodes, connections, view });
  useEffect(() => {
      stateRef.current = { nodes, connections, view };
  }, [nodes, connections, view]);

  // Debounced Save including View state
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (saveTimeout.current) clearTimeout(saveTimeout.current);
    saveTimeout.current = setTimeout(() => {
        onSave(JSON.stringify({ nodes, connections, view }));
    }, 500);
    
    // Clear timeout on unmount or dep change to prevent duplicate saves during active editing
    return () => {
         if (saveTimeout.current) clearTimeout(saveTimeout.current);
    };
  }, [nodes, connections, view, onSave]);

  // Force Save on Unmount (e.g. when navigating to a linked scene)
  useEffect(() => {
      return () => {
          onSave(JSON.stringify(stateRef.current));
      };
  }, []); // Empty dependency array ensures this runs only on mount/unmount


  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
    items: [],
  });
  const [guides, setGuides] = useState<Guide[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);
  const [detailedViewNodeId, setDetailedViewNodeId] = useState<string | null>(null);
  
  const nextZIndex = useRef(1);
  const clipboard = useRef<NodeData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const targetMapNodeId = useRef<string | null>(null);
  
  // Dragging entire node
  const dragInfo = useRef<{ id: string; startMouse: { x: number; y: number }; startNode: { x: number; y: number } } | null>(null);
  
  // Resizing node
  const resizeInfo = useRef<{ 
      id: string; 
      handle: ResizeHandle; 
      startMouse: { x: number; y: number }; 
      startNode: { x: number; y: number; width: number; height: number };
      aspectRatio?: number;
  } | null>(null);

  const isPanning = useRef(false);
  const panStart = useRef({ x: 0, y: 0 });

  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [connectionPreview, setConnectionPreview] = useState<{
    startNodeId: string;
    startHandle: 'top' | 'right' | 'bottom' | 'left';
    startX: number;
    startY: number;
    endX: number;
    endY: number;
  } | null>(null);

  const screenToCanvas = useCallback((screenX: number, screenY: number) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const relativeX = screenX - rect.left;
    const relativeY = screenY - rect.top;
    return {
      x: (relativeX - view.x) / view.zoom,
      y: (relativeY - view.y) / view.zoom,
    };
  }, [view]);

  const bringToFront = useCallback((id: string) => {
    setNodes(prevNodes => {
      const node = prevNodes.find(n => n.id === id);
      if (node && node.zIndex < nextZIndex.current - 1) {
        const newZIndex = nextZIndex.current++;
        return prevNodes.map(n =>
          n.id === id ? { ...n, zIndex: newZIndex } : n
        );
      }
      return prevNodes;
    });
  }, []);

  const handleUpdateNode = useCallback((id: string, updates: Partial<NodeData>) => {
    setNodes(prevNodes =>
      prevNodes.map(node =>
        node.id === id ? { ...node, ...updates } : node
      )
    );
  }, []);

  const handleNodeEditEnd = useCallback((id: string, text: string) => {
      const node = nodes.find(n => n.id === id);
      if (node && node.linkedFileId && onNodeTextChange) {
          onNodeTextChange(node.linkedFileId, text);
      }
  }, [nodes, onNodeTextChange]);

  const handleTokenTransfer = useCallback((sourceId: string, targetId: string, token: MapToken) => {
      setNodes(prevNodes => prevNodes.map(node => {
          if (node.id === sourceId) {
              return { ...node, tokens: (node.tokens || []).filter(t => t.id !== token.id) };
          }
          if (node.id === targetId) {
              return { ...node, tokens: [...(node.tokens || []), { ...token, x: 50, y: 50 }] }; // Center in new map
          }
          return node;
      }));
  }, []);

  const handlePortalClick = useCallback((targetNodeId: string) => {
      setDetailedViewNodeId(targetNodeId);
  }, []);

  const handleAddNode = useCallback((clientX: number, clientY: number, type: 'text' | 'map' = 'text') => {
    const { x, y } = screenToCanvas(clientX, clientY);
    const newId = Date.now().toString();
    const newZIndex = nextZIndex.current++;
    
    let newNode: NodeData;

    if (type === 'map') {
        newNode = {
            id: newId,
            type: 'map',
            x: x - 200,
            y: y - 150,
            width: 400,
            height: 300,
            color: '#e2e8f0',
            zIndex: newZIndex,
            text: '',
            title: 'New Map',
            gridSize: 40,
            gridOpacity: 0.2,
            mapTool: 'view',
            activeTokenLabel: '👤',
            brushColor: '#ef4444',
            brushSize: 4,
            drawings: [],
            tokens: [],
            portals: [],
        };
    } else {
        newNode = {
            id: newId,
            type: 'text',
            x: x - 100,
            y: y - 50,
            width: 200,
            height: 100,
            color: '#facc15',
            zIndex: newZIndex,
            text: 'Double-click to edit',
            fontSize: 16,
            textAlign: 'center',
            fontFamily: 'Arial',
        };
    }

    setNodes(prevNodes => [...prevNodes, newNode]);
    setSelectedNodeId(newId);
    setSelectedConnectionId(null);
  }, [screenToCanvas]);

  const handleCreateLinkedMap = useCallback((clientX: number, clientY: number) => {
      if (!onCreateLinkedFile) return;

      const { x, y } = screenToCanvas(clientX, clientY);
      const newId = Date.now().toString();
      const newZIndex = nextZIndex.current++;
      
      const fileId = onCreateLinkedFile(newId, 'New Map', FileType.MAP);

      const newNode: NodeData = {
          id: newId,
          type: 'text', // It's a Text node acting as a link
          x: x - 100,
          y: y - 50,
          width: 200,
          height: 100,
          color: '#86efac', // Greenish for Maps
          zIndex: newZIndex,
          text: 'New Map',
          fontSize: 16,
          textAlign: 'center',
          fontFamily: 'Arial',
          linkedFileId: fileId,
          linkedFileType: FileType.MAP
      };
      
      setNodes(prevNodes => [...prevNodes, newNode]);
      setSelectedNodeId(newId);
  }, [screenToCanvas, onCreateLinkedFile]);

  const handleAddChildNode = useCallback((parentId: string) => {
    const parentNode = nodes.find(n => n.id === parentId);
    if (!parentNode) return;

    const newId = Date.now().toString();
    const newZIndex = nextZIndex.current++;
    const newNode: NodeData = {
      id: newId,
      type: 'text',
      x: parentNode.x + parentNode.width + 80,
      y: parentNode.y,
      width: 200,
      height: 100,
      color: '#facc15',
      zIndex: newZIndex,
      text: 'New node',
      fontSize: 16,
      textAlign: 'center',
      fontFamily: 'Arial',
    };
    
    const newConnection: ConnectionData = {
      from: parentId,
      to: newId,
      fromHandle: 'right',
      toHandle: 'left',
    };

    setNodes(prev => [...prev, newNode]);
    setConnections(prev => [...prev, newConnection]);
    setSelectedNodeId(newId);
    setSelectedConnectionId(null);
  }, [nodes]);

  const handleAddConnectedNode = useCallback((parentId: string, direction: 'top' | 'right' | 'bottom' | 'left') => {
    const parentNode = nodes.find(n => n.id === parentId);
    if (!parentNode) return;

    const newId = Date.now().toString();
    const newZIndex = nextZIndex.current++;
    const defaultWidth = 200;
    const defaultHeight = 100;
    const GAP = 80;

    let x = 0, y = 0;
    switch (direction) {
        case 'top': x = parentNode.x + (parentNode.width / 2) - (defaultWidth / 2); y = parentNode.y - defaultHeight - GAP; break;
        case 'right': x = parentNode.x + parentNode.width + GAP; y = parentNode.y + (parentNode.height / 2) - (defaultHeight / 2); break;
        case 'bottom': x = parentNode.x + (parentNode.width / 2) - (defaultWidth / 2); y = parentNode.y + parentNode.height + GAP; break;
        case 'left': x = parentNode.x - defaultWidth - GAP; y = parentNode.y + (parentNode.height / 2) - (defaultHeight / 2); break;
    }

    const newNode: NodeData = {
      id: newId,
      type: 'text',
      x, y, width: defaultWidth, height: defaultHeight,
      color: '#facc15',
      zIndex: newZIndex,
      text: 'New node',
      fontSize: 16,
      textAlign: 'center',
      fontFamily: 'Arial',
    };
    
    const handleMap = {
        top: { from: 'top', to: 'bottom' },
        right: { from: 'right', to: 'left' },
        bottom: { from: 'bottom', to: 'top' },
        left: { from: 'left', to: 'right' },
    } as const;

    const newConnection: ConnectionData = {
      from: parentId,
      to: newId,
      fromHandle: handleMap[direction].from,
      toHandle: handleMap[direction].to,
    };

    setNodes(prev => [...prev, newNode]);
    setConnections(prev => [...prev, newConnection]);
    setSelectedNodeId(newId);
    setSelectedConnectionId(null);
  }, [nodes]);


  const handleDeleteNode = useCallback((id: string) => {
    setNodes(prevNodes => prevNodes.filter(node => node.id !== id));
    setConnections(prevConnections =>
      prevConnections.filter(conn => conn.from !== id && conn.to !== id)
    );
    if(selectedNodeId === id) setSelectedNodeId(null);
  }, [selectedNodeId]);

  const handlePasteNode = useCallback(() => {
      if (clipboard.current) {
          const offset = 20;
          clipboard.current = {
              ...clipboard.current,
              x: clipboard.current.x + offset,
              y: clipboard.current.y + offset
          };
          const newId = Date.now().toString();
          const newZIndex = nextZIndex.current++;
          const newNode: NodeData = { ...clipboard.current, id: newId, zIndex: newZIndex };
          setNodes(prev => [...prev, newNode]);
          setSelectedNodeId(newId);
          setSelectedConnectionId(null);
      }
  }, []);

  const handleDelete = useCallback(() => {
    if (selectedNodeId) handleDeleteNode(selectedNodeId);
    else if (selectedConnectionId) {
        setConnections(prev => prev.filter(c => getConnectionId(c) !== selectedConnectionId));
        setSelectedConnectionId(null);
    }
  }, [selectedNodeId, selectedConnectionId, handleDeleteNode]);

  const createImageNode = useCallback((x: number, y: number, url: string, targetNodeId?: string) => {
        const img = new Image();
        img.onload = () => {
            const maxWidth = 500;
            const aspectRatio = img.width / img.height;
            let width = img.width;
            let height = img.height;
            
            // Constrain max initial size
            if (width > maxWidth) {
                width = maxWidth;
                height = width / aspectRatio;
            }

            if (targetNodeId) {
                setNodes(prev => prev.map(n => {
                    if (n.id === targetNodeId && n.type === 'map') {
                        return { ...n, imageUrl: url, width, height, aspectRatio };
                    }
                    return n;
                }));
                return;
            }

            const newId = Date.now().toString();
            const newZIndex = nextZIndex.current++;

            const newNode: NodeData = {
                id: newId,
                type: 'image',
                x: x - width / 2,
                y: y - height / 2,
                width,
                height,
                color: '#ffffff',
                zIndex: newZIndex,
                text: '',
                imageUrl: url,
            };

            setNodes(prev => [...prev, newNode]);
            setSelectedNodeId(newId);
        };
        img.src = url;
  }, []);

  // Map Image Input Handler
  const handleMapImageInput = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0] && targetMapNodeId.current) {
          const file = e.target.files[0];
          const reader = new FileReader();
          reader.onload = (event) => {
              const result = event.target?.result as string;
              createImageNode(0, 0, result, targetMapNodeId.current!);
              targetMapNodeId.current = null;
          };
          reader.readAsDataURL(file);
      }
  };

  const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      
      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
          const file = files[0];
          if (file.type.startsWith('image/')) {
              const { x, y } = screenToCanvas(e.clientX, e.clientY);
              const reader = new FileReader();
              reader.onload = (event) => {
                  const result = event.target?.result as string;
                  const droppedOnMap = nodes.slice().reverse().find(n => 
                      n.type === 'map' && 
                      x >= n.x && x <= n.x + n.width &&
                      y >= n.y && y <= n.y + n.height
                  );

                  createImageNode(x, y, result, droppedOnMap?.id);
              };
              reader.readAsDataURL(file);
          }
      }
  };

  useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
          if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;
          if (e.key === 'Delete' || e.key === 'Backspace') handleDelete();
      };

      const handleCopyEvent = (e: ClipboardEvent) => {
          if (['INPUT', 'TEXTAREA'].includes((document.activeElement as HTMLElement).tagName)) return;
          if (selectedNodeId) {
              const node = nodes.find(n => n.id === selectedNodeId);
              if (node) {
                  e.preventDefault();
                  clipboard.current = { ...node };
                  if (e.clipboardData) e.clipboardData.setData('text/plain', JSON.stringify(node));
              }
          }
      };

      const handlePasteEvent = (e: ClipboardEvent) => {
        if (['INPUT', 'TEXTAREA'].includes((document.activeElement as HTMLElement).tagName)) return;
        const items = e.clipboardData?.items;
        if (items) {
          for (const item of items) {
            if (item.type.indexOf('image') !== -1) {
               const blob = item.getAsFile();
               if (blob) {
                 const reader = new FileReader();
                 reader.onload = (event) => {
                   const result = event.target?.result as string;
                   // Just paste in center of view
                   if(containerRef.current) {
                        const rect = containerRef.current.getBoundingClientRect();
                        const centerX = (rect.width / 2 - view.x) / view.zoom;
                        const centerY = (rect.height / 2 - view.y) / view.zoom;
                        createImageNode(centerX, centerY, result);
                   }
                 };
                 reader.readAsDataURL(blob);
                 return;
               }
            }
          }
        }
        const text = e.clipboardData?.getData('text/plain');
        if (text) {
             try {
                 const parsed = JSON.parse(text);
                 if (parsed.id && typeof parsed.x === 'number') {
                     clipboard.current = parsed;
                     handlePasteNode();
                 }
             } catch (err) {}
        } else if (clipboard.current) {
            handlePasteNode();
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('copy', handleCopyEvent);
      window.addEventListener('paste', handlePasteEvent);
      return () => {
          window.removeEventListener('keydown', handleKeyDown);
          window.removeEventListener('copy', handleCopyEvent);
          window.removeEventListener('paste', handlePasteEvent);
      };
  }, [handleDelete, handlePasteNode, createImageNode, view, nodes, selectedNodeId]);

  
  const handleNodeMouseDown = useCallback((e: React.MouseEvent, id: string) => {
    const node = nodes.find(n => n.id === id);
    if (!node) return;

    setSelectedNodeId(id);
    setSelectedConnectionId(null);
    bringToFront(id);

    const isMap = node.type === 'map';
    const isLMB = e.button === 0;
    const isMMB = e.button === 1;

    if ((isMap && isMMB) || (!isMap && isLMB)) {
        dragInfo.current = {
            id,
            startMouse: { x: e.clientX, y: e.clientY },
            startNode: { x: node.x, y: node.y },
        };
    }
  }, [nodes, bringToFront]);

  const handleResizeStart = useCallback((e: React.MouseEvent, id: string, handle: ResizeHandle) => {
      e.stopPropagation();
      e.preventDefault();
      setSelectedNodeId(id);
      bringToFront(id);
      const node = nodes.find(n => n.id === id);
      if(node) {
          resizeInfo.current = {
              id,
              handle,
              startMouse: { x: e.clientX, y: e.clientY },
              startNode: { x: node.x, y: node.y, width: node.width, height: node.height },
              aspectRatio: node.aspectRatio // Pass current aspect ratio
          };
      }
  }, [nodes, bringToFront]);

  const handleStartConnection = useCallback((nodeId: string, handlePosition: 'top' | 'right' | 'bottom' | 'left') => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    let startX = 0, startY = 0;
    switch (handlePosition) {
        case 'top': startX = node.x + node.width / 2; startY = node.y; break;
        case 'right': startX = node.x + node.width; startY = node.y + node.height / 2; break;
        case 'bottom': startX = node.x + node.width / 2; startY = node.y + node.height; break;
        case 'left': startX = node.x; startY = node.y + node.height / 2; break;
    }

    setConnectionPreview({
        startNodeId: nodeId,
        startHandle: handlePosition,
        startX: startX,
        startY: startY,
        endX: startX,
        endY: startY,
    });
  }, [nodes]);


  const handleMouseMove = useCallback((e: MouseEvent<HTMLDivElement>) => {
    // 1. Panning Canvas
    if (isPanning.current) {
      const dx = e.clientX - panStart.current.x;
      const dy = e.clientY - panStart.current.y;
      setView(prevView => ({ ...prevView, x: prevView.x + dx, y: prevView.y + dy }));
      panStart.current = { x: e.clientX, y: e.clientY };
      return;
    }
    
    // 2. Connection Preview
    if (connectionPreview) {
      e.preventDefault();
      const { x: canvasX, y: canvasY } = screenToCanvas(e.clientX, e.clientY);
      setConnectionPreview(prev => prev ? { ...prev, endX: canvasX, endY: canvasY } : null);
      return;
    }

    // 3. Resizing Node
    if (resizeInfo.current) {
        e.preventDefault();
        const { id, handle, startMouse, startNode, aspectRatio } = resizeInfo.current;
        const dx = (e.clientX - startMouse.x) / view.zoom;
        const dy = (e.clientY - startMouse.y) / view.zoom;
        const otherNodes = nodes.filter(n => n.id !== id);

        let newX = startNode.x;
        let newY = startNode.y;
        let newWidth = startNode.width;
        let newHeight = startNode.height;

        // Calculate raw new dimensions based on handle
        if (handle.includes('e')) newWidth = Math.max(50, startNode.width + dx);
        if (handle.includes('s')) newHeight = Math.max(50, startNode.height + dy);
        if (handle.includes('w')) {
            const w = Math.max(50, startNode.width - dx);
            newX = startNode.x + (startNode.width - w);
            newWidth = w;
        }
        if (handle.includes('n')) {
            const h = Math.max(50, startNode.height - dy);
            newY = startNode.y + (startNode.height - h);
            newHeight = h;
        }

        // Apply Aspect Ratio Lock if exists (Maps/Images)
        if (aspectRatio) {
            // Prioritize Width for E/W handles, Height for N/S, or largest delta for corners
            const isHorizontal = handle === 'e' || handle === 'w';
            const isVertical = handle === 'n' || handle === 's';
            
            if (isHorizontal) {
                newHeight = newWidth / aspectRatio;
            } else if (isVertical) {
                newWidth = newHeight * aspectRatio;
                 if (handle.includes('w')) {
                     newX = startNode.x + startNode.width - newWidth;
                 }
            } else {
                // Corner drag
                if (Math.abs(dx) > Math.abs(dy)) {
                   newHeight = newWidth / aspectRatio;
                } else {
                   newWidth = newHeight * aspectRatio;
                }
                
                // Correction for 'west' and 'north' position shifts when dimensions change due to aspect ratio
                if (handle.includes('w')) newX = startNode.x + startNode.width - newWidth;
                if (handle.includes('n')) newY = startNode.y + startNode.height - newHeight;
            }
        }

        // Calculate Snapping (Disable for aspect-locked nodes to prevent fighting)
        let guides: Guide[] = [];
        if (!aspectRatio) {
            const snapResult = getResizeSnap(newX, newY, newWidth, newHeight, handle, otherNodes);
            newX = snapResult.x;
            newY = snapResult.y;
            newWidth = snapResult.width;
            newHeight = snapResult.height;
            guides = snapResult.guides;
        }

        setGuides(guides);
        handleUpdateNode(id, { x: newX, y: newY, width: newWidth, height: newHeight });
        return;
    }

    // 4. Dragging Node
    if (dragInfo.current) {
        e.preventDefault();
        const { id, startMouse, startNode } = dragInfo.current;
        const dx = (e.clientX - startMouse.x) / view.zoom;
        const dy = (e.clientY - startMouse.y) / view.zoom;
        const currentX = startNode.x + dx;
        const currentY = startNode.y + dy;
        const draggingNode = nodes.find(n => n.id === id);
        
        if (draggingNode) {
            const otherNodes = nodes.filter(n => n.id !== id);
            const { x, y, guides: newGuides } = getSnapGuides(draggingNode, currentX, currentY, otherNodes);
            setGuides(newGuides);
            handleUpdateNode(id, { x, y });
        }
    }
  }, [nodes, handleUpdateNode, connectionPreview, view.zoom, screenToCanvas]);

  const handleMouseUp = useCallback(() => {
    if (isPanning.current) {
        isPanning.current = false;
        document.body.style.cursor = 'default';
    }

    if (connectionPreview && hoveredNodeId && hoveredNodeId !== connectionPreview.startNodeId) {
        const toNode = nodes.find(n => n.id === hoveredNodeId);
        if(toNode) {
            const handlePoints = {
                top: { x: toNode.x + toNode.width / 2, y: toNode.y },
                right: { x: toNode.x + toNode.width, y: toNode.y + toNode.height / 2 },
                bottom: { x: toNode.x + toNode.width / 2, y: toNode.y + toNode.height },
                left: { x: toNode.x, y: toNode.y + toNode.height / 2 },
            };
            
            let closestHandle: 'top' | 'right' | 'bottom' | 'left' = 'top';
            let minDistance = Infinity;

            for (const handle in handlePoints) {
                const key = handle as keyof typeof handlePoints;
                const point = handlePoints[key];
                const distance = Math.hypot(point.x - connectionPreview.endX, point.y - connectionPreview.endY);
                if (distance < minDistance) {
                    minDistance = distance;
                    closestHandle = key;
                }
            }
            const toHandle = closestHandle;

            const newConnection: ConnectionData = {
                from: connectionPreview.startNodeId,
                to: hoveredNodeId,
                fromHandle: connectionPreview.startHandle,
                toHandle: toHandle,
            };

            const connectionExists = connections.some(c =>
                (c.from === newConnection.from && c.to === newConnection.to && c.fromHandle === newConnection.fromHandle && c.toHandle === newConnection.toHandle) ||
                (c.from === newConnection.to && c.to === newConnection.from && c.fromHandle === newConnection.toHandle && c.toHandle === newConnection.fromHandle)
            );

            if (!connectionExists) {
                setConnections(prev => [...prev, newConnection]);
            }
        }
    }
    setConnectionPreview(null);
    dragInfo.current = null;
    resizeInfo.current = null;
    setGuides([]);
    setHoveredNodeId(null);
  }, [connectionPreview, hoveredNodeId, connections, nodes]);

  // Context Menu Handlers
  const closeContextMenu = useCallback(() => setContextMenu(prev => ({ ...prev, visible: false })), []);
  
  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    // Middle button for panning
    if (e.button === 1) { 
        e.preventDefault();
        isPanning.current = true;
        panStart.current = { x: e.clientX, y: e.clientY };
        document.body.style.cursor = 'grabbing';
        return;
    }
    // Left button
    if (e.button === 0) {
      if (e.target === e.currentTarget) {
          setSelectedNodeId(null);
          setSelectedConnectionId(null);
      }
      closeContextMenu();
    }
  };

  const handleWheel = useCallback((e: WheelEvent<HTMLDivElement>) => {
    // Only zoom if ctrl is pressed or if it is strictly a zoom intention
    // But standard mind map behavior is wheel to zoom usually.
    // In this embedded app, we must be careful not to scroll the parent.
    // The parent has overflow hidden on body, and this container should capture wheel.
    
    e.preventDefault();
    e.stopPropagation();

    const zoomFactor = 1.1;
    const newZoom = e.deltaY < 0 ? view.zoom * zoomFactor : view.zoom / zoomFactor;
    const clampedZoom = Math.max(0.2, Math.min(newZoom, 4));
    
    if(!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    const canvasPointX = (mouseX - view.x) / view.zoom;
    const canvasPointY = (mouseY - view.y) / view.zoom;
    
    const newX = mouseX - canvasPointX * clampedZoom;
    const newY = mouseY - canvasPointY * clampedZoom;
    
    setView({ x: newX, y: newY, zoom: clampedZoom });
  }, [view]);

  const handleCanvasContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.target !== e.currentTarget) return;
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      items: [
        { label: 'Create Sticky Note', action: () => handleAddNode(e.clientX, e.clientY, 'text') },
        { label: 'Create Map', action: () => handleCreateLinkedMap(e.clientX, e.clientY) }, // Updated Action
      ],
    });
  };

  const handleNodeContextMenu = (e: React.MouseEvent, nodeId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const node = nodes.find(n => n.id === nodeId);
    if(!node) return;

    const items: ContextMenuItem[] = [
        { label: 'Delete Node', action: () => handleDeleteNode(nodeId) }
    ];

    if (node.type === 'text') {
        items.unshift({ label: 'Add Child Node', action: () => handleAddChildNode(nodeId) });
    }

    if (node.type === 'map') {
        items.unshift({ label: 'Open Detailed View', action: () => setDetailedViewNodeId(nodeId) });
        items.push({ 
            label: 'Change Background Image', 
            action: () => {
                targetMapNodeId.current = nodeId;
                if(fileInputRef.current) fileInputRef.current.click();
            }
        });
    }

    setContextMenu({ visible: true, x: e.clientX, y: e.clientY, items });
  };

  const handlePortalContextMenu = useCallback((e: React.MouseEvent, nodeId: string, portalId: string) => {
      e.preventDefault();
      e.stopPropagation();
      const mapNodes = nodes.filter(n => n.type === 'map' && n.id !== nodeId);
      
      const items: ContextMenuItem[] = [
          {
            label: 'Delete Portal',
            action: () => {
                const node = nodes.find(n => n.id === nodeId);
                if (node) {
                    const updatedPortals = (node.portals || []).filter(p => p.id !== portalId);
                    handleUpdateNode(nodeId, { portals: updatedPortals });
                }
            }
          },
          { 
              label: 'Unlink Portal', 
              action: () => {
                  const node = nodes.find(n => n.id === nodeId);
                  if (node) {
                      const updatedPortals = (node.portals || []).map(p => 
                        p.id === portalId ? { ...p, targetNodeId: undefined } : p
                      );
                      handleUpdateNode(nodeId, { portals: updatedPortals });
                  }
              }
          },
          ...mapNodes.map(targetNode => ({
              label: `Link to: ${targetNode.title || 'Untitled Map'}`,
              action: () => {
                   const node = nodes.find(n => n.id === nodeId);
                   if (node) {
                       const updatedPortals = (node.portals || []).map(p => 
                           p.id === portalId ? { ...p, targetNodeId: targetNode.id } : p
                       );
                       handleUpdateNode(nodeId, { portals: updatedPortals });
                   }
              }
          }))
      ];
      
      if (mapNodes.length === 0) {
          items.push({ label: 'No other maps available', action: () => {} });
      }

      setContextMenu({ visible: true, x: e.clientX, y: e.clientY, items });
  }, [nodes, handleUpdateNode]);


  const selectedNode = nodes.find(n => n.id === selectedNodeId);
  const detailedNode = nodes.find(n => n.id === detailedViewNodeId);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-gray-100 select-none"
      style={{
        backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(0,0,0,0.05) 1px, transparent 0)',
        backgroundSize: '20px 20px',
      }}
      onContextMenu={handleCanvasContextMenu}
      onMouseDown={handleCanvasMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onWheel={handleWheel}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleMapImageInput} />

      <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white/50 backdrop-blur-sm text-slate-700 px-4 py-2 rounded-lg shadow-lg text-sm z-50 pointer-events-none">
        Right-click canvas to add Nodes/Maps. Drag Map with MMB. Drag images onto Map to set background.
      </div>

      <div 
        className="absolute top-0 left-0"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`, transformOrigin: '0 0' }}
      >
        {selectedNode && !detailedViewNodeId && !selectedNode.imageUrl && selectedNode.type !== 'map' && (
            <FormattingToolbar 
                node={selectedNode} 
                onUpdateNode={(updates) => handleUpdateNode(selectedNode.id, updates)} 
                zoom={view.zoom} 
                onNavigateToFile={onNavigateToFile}
                onCreateLinkedFile={onCreateLinkedFile}
            />
        )}
        
        {selectedNode && !detailedViewNodeId && selectedNode.type === 'map' && (
            <FormattingToolbar 
                node={selectedNode} 
                onUpdateNode={(updates) => handleUpdateNode(selectedNode.id, updates)} 
                zoom={view.zoom} 
                onNavigateToFile={onNavigateToFile}
                onCreateLinkedFile={onCreateLinkedFile}
            />
        )}

        <svg className="absolute top-0 left-0" style={{ zIndex: 0, overflow: 'visible' }}>
          <defs>
              <marker id="arrowhead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#9ca3af" /></marker>
              <marker id="arrowhead-selected" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#3b82f6" /></marker>
          </defs>
          {connections.map(conn => {
              const fromNode = nodes.find(n => n.id === conn.from);
              const toNode = nodes.find(n => n.id === conn.to);
              const connId = getConnectionId(conn);
              if (fromNode && toNode) {
                  return <ConnectionLine key={connId} fromNode={fromNode} toNode={toNode} fromHandle={conn.fromHandle} toHandle={conn.toHandle} isSelected={selectedConnectionId === connId} onSelect={() => { setSelectedConnectionId(connId); setSelectedNodeId(null); }} />;
              }
              return null;
          })}
          {guides.map((guide, i) => (
              <line key={i} x1={guide.type === 'vertical' ? guide.x : guide.start} y1={guide.type === 'vertical' ? guide.start : guide.y} x2={guide.type === 'vertical' ? guide.x : guide.end} y2={guide.type === 'vertical' ? guide.end : guide.y} stroke="#60a5fa" strokeWidth={1 / view.zoom} strokeDasharray={`${4 / view.zoom} ${2 / view.zoom}`} style={{ pointerEvents: 'none' }} />
          ))}
          {connectionPreview && (
            <path d={`M ${connectionPreview.startX} ${connectionPreview.startY} L ${connectionPreview.endX} ${connectionPreview.endY}`} stroke="#60a5fa" strokeWidth="2" fill="none" markerEnd="url(#arrowhead)" style={{ pointerEvents: 'none' }} />
          )}
        </svg>
        
        {nodes.map(node => (
          <Node
            key={node.id}
            data={node}
            isSelected={node.id === selectedNodeId}
            isHovered={hoveredNodeId === node.id && !connectionPreview}
            isHoveredAsTarget={hoveredNodeId === node.id && !!connectionPreview && connectionPreview.startNodeId !== node.id}
            onUpdate={handleUpdateNode}
            onBringToFront={bringToFront}
            onOpenContextMenu={handleNodeContextMenu}
            onMouseDown={handleNodeMouseDown}
            onStartConnection={handleStartConnection}
            onCancelConnectionPreview={() => setConnectionPreview(null)}
            onAddConnectedNode={handleAddConnectedNode}
            onMouseEnter={setHoveredNodeId}
            onMouseLeave={() => setHoveredNodeId(null)}
            onResizeStart={handleResizeStart}
            onOpenDetailedView={setDetailedViewNodeId}
            onTokenTransfer={handleTokenTransfer}
            onPortalClick={handlePortalClick}
            onPortalContextMenu={handlePortalContextMenu}
            connectionPreview={connectionPreview}
            onEditEnd={(text) => handleNodeEditEnd(node.id, text)}
          />
        ))}
      </div>
      
      {contextMenu.visible && <MindMapContextMenu x={contextMenu.x} y={contextMenu.y} items={contextMenu.items} onClose={closeContextMenu} />}

      {detailedNode && (
          <DetailedViewModal 
            node={detailedNode} 
            onClose={() => setDetailedViewNodeId(null)} 
            onUpdateNode={handleUpdateNode}
            onTokenTransfer={handleTokenTransfer}
            onPortalClick={handlePortalClick}
            onPortalContextMenu={(e, portalId) => handlePortalContextMenu(e, detailedNode.id, portalId)}
          />
      )}
    </div>
  );
};

export default MindMapEditor;

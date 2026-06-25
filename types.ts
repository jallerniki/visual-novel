
import React from 'react';

export enum FileType {
  FILE = 'file',
  FOLDER = 'folder',
  MIND_MAP = 'mind_map',
  MAP = 'map_scene'
}

export interface FileSystemItem {
  id: string;
  name: string;
  type: FileType;
  parentId: string | null;
  content?: string; // For files: text. For MindMaps/MapScenes: JSON string.
  collapsed?: boolean; // Only for folders
  children?: string[]; // Ordered list of child IDs
}

export interface VNAnchor {
  id: string; // e.g. 'l', 'r', 'c', 'window'
  x: number; // 0-100 percentage
  y: number; // 0-100 percentage (usually 100 for bottom aligned)
}

export interface VNCharacter {
  id: string; // The variable name used in script (e.g., 'maria')
  name: string; // Display name (e.g., 'Maria')
  color: string; // Name color
  sprites: Record<string, string>; // Emotion key -> Image URL
  defaultTransition?: 'fade' | 'slide' | 'none';
  transitionDuration?: number; // ms
  anchors?: Record<string, Record<string, VNAnchor>>; // Emotion -> AnchorID -> AnchorData
}

export interface VNDialogueStyle {
  width: number; // Percentage (e.g. 90)
  height: number; // px (min-height)
  bottomOffset: number; // px
  sidePadding: number; // px
  backgroundColor: string; // Hex or rgba
  opacity: number; // 0-1
  backgroundImage?: string; // URL
  textColor: string;
  nameColor: string; // Default name color if not specified by character
  borderRadius: number; // px
  customCss?: string; // Raw CSS string for advanced styling
}

export type AssetType = 'folder' | 'image';

export interface AssetItem {
  id: string;
  name: string;
  type: AssetType;
  parentId: string | null;
  content?: string; // URL for images
  children?: string[]; // For folders
  icon?: string; // Optional custom icon identifier
}

export interface FileSystemState {
  items: Record<string, FileSystemItem>;
  rootIds: string[]; // Ordered list of root IDs
  characters: Record<string, VNCharacter>; // Global character definitions
  anchors: Record<string, VNAnchor>; // Global positions
  assets: Record<string, AssetItem>; // Asset library (Backgrounds, Effects, etc.)
  dialogueStyle: VNDialogueStyle; // Global dialogue box settings
}

export interface ContextMenuItem {
    label: string;
    icon?: React.ReactNode;
    action: () => void;
    className?: string;
}

export interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  items: ContextMenuItem[];
}

export interface TabItem {
  id: string;
  fileId: string;
}

// --- Project Types ---
export interface Project {
  id: string;
  name: string;
  lastEdited: string;
  thumbnail?: string;
}

// --- Visual Novel Types ---

export interface VNState {
  background: string;
  characters: {
    characterId: string;
    emotion: string;
    position: { x: number; y: number }; // Resolved coordinates
  }[];
  dialogue: string;
  speaker: string | null;
}

// --- Map Scene Types (New) ---

export type InteractionType = 'none' | 'dialogue' | 'scene' | 'popup';

export interface MapObject {
  id: string;
  x: number; // Percentage
  y: number; // Percentage
  width: number; // px or %
  height: number; // px or %
  imageUrl: string;
  name: string;
  interaction: {
    type: InteractionType;
    value: string; // Dialogue text, Scene ID, or Popup Content
  };
}

export interface MapSceneData {
  backgroundUrl: string;
  objects: MapObject[];
}

// --- Mind Map Types ---

export type NodeType = 'text' | 'image' | 'map';

export interface MapDrawing {
  id: string;
  points: { x: number; y: number }[];
  color: string;
  width: number;
  type: 'pen' | 'eraser';
}

export interface MapToken {
  id: string;
  x: number;
  y: number; // Percentage 0-100 relative to container
  label: string;
  color: string;
}

export interface MapPortal {
  id: string;
  x: number; // Percentage 0-100
  y: number; // Percentage 0-100
  width: number; // Percentage 0-100
  height: number; // Percentage 0-100
  targetNodeId?: string; // The ID of the map this portal links to
}

export interface NodeData {
  id: string;
  type: NodeType;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  zIndex: number;
  text: string;
  
  // Link to a FileSystemItem (Scene)
  linkedFileId?: string;
  linkedFileType?: FileType;

  // Image/Map specific
  imageUrl?: string;
  aspectRatio?: number; // width / height

  // Text specific
  fontSize?: number;
  textAlign?: 'left' | 'center' | 'right';
  fontFamily?: string;
  
  // Map specific props
  title?: string;
  gridSize?: number;
  gridColor?: string;
  gridOpacity?: number;
  
  // Map Interaction State
  mapTool?: 'view' | 'draw' | 'erase' | 'token' | 'portal';
  brushColor?: string;
  brushSize?: number;
  activeTokenLabel?: string;
  drawings?: MapDrawing[];
  tokens?: MapToken[];
  portals?: MapPortal[];
}

export interface ConnectionData {
  from: string;
  to: string;
  fromHandle: 'top' | 'right' | 'bottom' | 'left';
  toHandle: 'top' | 'right' | 'bottom' | 'left';
}

export interface Guide {
  type: 'vertical' | 'horizontal';
  x?: number;
  y?: number;
  start: number;
  end: number;
}

export type ResizeHandle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

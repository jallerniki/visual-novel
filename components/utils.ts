
import { FileSystemState, FileType, MapSceneData } from './types';

export const generateId = () => Math.random().toString(36).substr(2, 9);

const sampleMapData: MapSceneData = {
    backgroundUrl: 'https://chakun-psy.ru/wp-content/uploads/2025/12/127314-art-priroda-fantasticheskoe_iskusstvo-zhivopis-lesistaya_mestnost-x750.jpg',
    objects: [
        {
            id: 'obj-1',
            name: 'Mysterious Sign',
            x: 50,
            y: 70,
            width: 100,
            height: 100,
            imageUrl: 'https://cdn-icons-png.flaticon.com/512/3209/3209931.png', // Placeholder sign icon
            interaction: {
                type: 'dialogue',
                value: 'Warning: Do not enter the dark woods without a light.'
            }
        }
    ]
};

export const INITIAL_DATA: FileSystemState = {
  items: {
    'folder-1': { 
      id: 'folder-1', 
      name: 'Plot', 
      type: FileType.FOLDER, 
      parentId: null, 
      collapsed: false,
      children: ['file-mm-1']
    },
    'folder-2': { 
      id: 'folder-2', 
      name: 'Scenes', 
      type: FileType.FOLDER, 
      parentId: null, 
      collapsed: false,
      children: ['file-1', 'file-2', 'file-map-1']
    },
    'file-1': { 
      id: 'file-1', 
      name: 'Scene 1: The Meeting', 
      type: FileType.FILE, 
      parentId: 'folder-2', 
      content: '/bg https://chakun-psy.ru/wp-content/uploads/2025/12/les_fentezi_svechenie_164368_1280x720.jpg\n\n/rahna normal r\nRahna: I can\'t believe I\'m finally here at the magic academy.\n\n/rahna angry r\nRahna: But why is it so quiet?\n\n/lila normal l\nLila: BOO!\n\n/rahna shocked r\nRahna: AHH! You scared me!\n\n/lila shocked l\nLila: Sorry! I didn\'t mean to scare you that bad!' 
    },
    'file-2': { 
      id: 'file-2', 
      name: 'Scene 2: The Forest', 
      type: FileType.FILE, 
      parentId: 'folder-2', 
      content: '/bg https://chakun-psy.ru/wp-content/uploads/2025/12/127314-art-priroda-fantasticheskoe_iskusstvo-zhivopis-lesistaya_mestnost-x750.jpg\n\n/lila normal c\nLila: Look at these ancient trees...' 
    },
    'file-map-1': {
        id: 'file-map-1',
        name: 'Map: Forest Entrance',
        type: FileType.MAP,
        parentId: 'folder-2',
        content: JSON.stringify(sampleMapData)
    },
    'file-mm-1': { 
        id: 'file-mm-1', 
        name: 'Story Flow', 
        type: FileType.MIND_MAP, 
        parentId: 'folder-1', 
        content: JSON.stringify({
            nodes: [
                { id: '1', type: 'text', x: 0, y: 0, width: 200, height: 100, color: '#facc15', zIndex: 1, text: 'Scene 1: Academy Entrance', fontSize: 16, textAlign: 'center', linkedFileId: 'file-1' },
                { id: '2', type: 'text', x: 300, y: 0, width: 200, height: 100, color: '#fb923c', zIndex: 2, text: 'Scene 2: Dark Forest', fontSize: 16, textAlign: 'center', linkedFileId: 'file-2' },
                { id: '3', type: 'text', x: 150, y: 150, width: 200, height: 100, color: '#86efac', zIndex: 3, text: 'Exploration Map', fontSize: 16, textAlign: 'center', linkedFileId: 'file-map-1' }
            ],
            connections: [
                { from: '1', to: '2', fromHandle: 'right', toHandle: 'left' }
            ]
        })
    },
  },
  rootIds: ['folder-1', 'folder-2'],
  characters: {
    'rahna': {
      id: 'rahna',
      name: 'Rahna',
      color: '#e91e63',
      defaultTransition: 'fade',
      transitionDuration: 300,
      anchors: {},
      sprites: {
        'normal': 'https://chakun-psy.ru/wp-content/uploads/2025/12/24.png',
        'angry': 'https://chakun-psy.ru/wp-content/uploads/2025/12/23.png',
        'shocked': 'https://chakun-psy.ru/wp-content/uploads/2025/12/22.png'
      }
    },
    'lila': {
      id: 'lila',
      name: 'Lila',
      color: '#2196f3',
      defaultTransition: 'slide',
      transitionDuration: 500,
      anchors: {},
      sprites: {
        'normal': 'https://chakun-psy.ru/wp-content/uploads/2025/12/Layer-0-copy.png',
        'shocked': 'https://chakun-psy.ru/wp-content/uploads/2025/12/Lila_shocked.png'
      }
    }
  },
  anchors: {
    'l': { id: 'l', x: 15, y: 100 },
    'c': { id: 'c', x: 50, y: 100 },
    'r': { id: 'r', x: 85, y: 100 },
    'left': { id: 'left', x: 15, y: 100 },
    'center': { id: 'center', x: 50, y: 100 },
    'right': { id: 'right', x: 85, y: 100 },
  },
  assets: {
    'folder-bg': {
      id: 'folder-bg',
      name: 'Backgrounds',
      type: 'folder',
      parentId: null,
      children: ['bg-1', 'bg-2']
    },
    'bg-1': {
      id: 'bg-1',
      name: 'Academy',
      type: 'image',
      parentId: 'folder-bg',
      content: 'https://chakun-psy.ru/wp-content/uploads/2025/12/les_fentezi_svechenie_164368_1280x720.jpg'
    },
    'bg-2': {
      id: 'bg-2',
      name: 'Forest',
      type: 'image',
      parentId: 'folder-bg',
      content: 'https://chakun-psy.ru/wp-content/uploads/2025/12/127314-art-priroda-fantasticheskoe_iskusstvo-zhivopis-lesistaya_mestnost-x750.jpg'
    },
    'item-1': {
        id: 'item-1',
        name: 'Radio',
        type: 'image',
        parentId: null,
        content: 'https://cdn-icons-png.flaticon.com/512/3659/3659898.png'
    },
    'item-circle': {
        id: 'item-circle',
        name: 'Circle',
        type: 'image',
        parentId: null,
        content: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/Circle_-_black_simple.svg/64px-Circle_-_black_simple.svg.png'
    }
  },
  dialogueStyle: {
    width: 90,
    height: 140,
    bottomOffset: 32,
    sidePadding: 24,
    backgroundColor: '#000000',
    opacity: 0.8,
    textColor: '#ffffff',
    nameColor: '#ffffff',
    borderRadius: 12
  }
};

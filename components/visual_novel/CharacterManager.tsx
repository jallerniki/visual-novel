import React, { useState } from 'react';
import { VNCharacter } from '../../types';
import { Icons } from '../Icons';

interface CharacterManagerProps {
  characters: Record<string, VNCharacter>;
  onSave: (chars: Record<string, VNCharacter>) => void;
  onClose: () => void;
}

const CharacterManager: React.FC<CharacterManagerProps> = ({ characters, onSave, onClose }) => {
  const [localChars, setLocalChars] = useState<Record<string, VNCharacter>>(characters);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(Object.keys(characters)[0] || null);

  const handleAddChar = () => {
    const id = prompt("Enter variable name (e.g. maria):");
    if (id && !localChars[id]) {
      setLocalChars(prev => ({
        ...prev,
        [id]: { id, name: id.charAt(0).toUpperCase() + id.slice(1), color: '#ffffff', sprites: { 'normal': '' } }
      }));
      setSelectedCharId(id);
    }
  };

  const updateChar = (id: string, updates: Partial<VNCharacter>) => {
    setLocalChars(prev => ({
      ...prev,
      [id]: { ...prev[id], ...updates }
    }));
  };

  const addSprite = (charId: string) => {
    const emotion = prompt("Enter emotion name (e.g. angry):");
    if (emotion) {
      setLocalChars(prev => ({
        ...prev,
        [charId]: {
          ...prev[charId],
          sprites: { ...prev[charId].sprites, [emotion]: '' }
        }
      }));
    }
  };

  const updateSprite = (charId: string, emotion: string, url: string) => {
    setLocalChars(prev => ({
      ...prev,
      [charId]: {
        ...prev[charId],
        sprites: { ...prev[charId].sprites, [emotion]: url }
      }
    }));
  };

  const handleSave = () => {
    onSave(localChars);
    onClose();
  };

  const selectedChar = selectedCharId ? localChars[selectedCharId] : null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-8 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden">
        
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
           <h2 className="text-lg font-bold text-gray-800">Variable & Character Manager</h2>
           <button onClick={onClose} className="p-1 hover:bg-gray-200 rounded"><Icons.Close /></button>
        </div>

        <div className="flex flex-grow overflow-hidden">
          {/* Sidebar List */}
          <div className="w-64 bg-gray-50 border-r border-gray-200 overflow-y-auto p-2">
            <button 
              onClick={handleAddChar}
              className="w-full mb-2 py-2 px-3 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center justify-center gap-2 font-medium"
            >
              <Icons.NewNote size={16} /> Add Character
            </button>
            <div className="space-y-1">
              {Object.values(localChars).map((char: VNCharacter) => (
                <div 
                  key={char.id}
                  onClick={() => setSelectedCharId(char.id)}
                  className={`p-2 rounded cursor-pointer flex items-center justify-between ${selectedCharId === char.id ? 'bg-white shadow border border-blue-200' : 'hover:bg-gray-200'}`}
                >
                  <span className="font-mono text-sm font-bold text-blue-600">/{char.id}</span>
                  <span className="text-xs text-gray-500">{char.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Details Panel */}
          <div className="flex-grow p-6 overflow-y-auto bg-white">
            {selectedChar ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                   <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Display Name</label>
                      <input 
                        className="w-full border border-gray-300 rounded p-2"
                        value={selectedChar.name}
                        onChange={(e) => updateChar(selectedChar.id, { name: e.target.value })}
                      />
                   </div>
                   <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Name Color</label>
                      <div className="flex gap-2">
                        <input 
                          type="color"
                          className="h-10 w-10 border rounded cursor-pointer"
                          value={selectedChar.color}
                          onChange={(e) => updateChar(selectedChar.id, { color: e.target.value })}
                        />
                        <input 
                          type="text"
                          className="flex-grow border border-gray-300 rounded p-2 font-mono"
                          value={selectedChar.color}
                          onChange={(e) => updateChar(selectedChar.id, { color: e.target.value })}
                        />
                      </div>
                   </div>
                </div>

                <div>
                   <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold text-gray-500 uppercase">Sprites (Emotions)</label>
                      <button onClick={() => addSprite(selectedChar.id)} className="text-xs bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded">+ Add Emotion</button>
                   </div>
                   
                   <div className="grid grid-cols-1 gap-3">
                      {Object.entries(selectedChar.sprites).map(([emotion, url]) => (
                        <div key={emotion} className="flex items-start gap-4 border border-gray-100 p-3 rounded-lg hover:bg-gray-50">
                           <div className="w-16 h-24 bg-gray-200 rounded overflow-hidden flex-shrink-0 border border-gray-300">
                              {url ? <img src={url} alt={emotion} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">No Img</div>}
                           </div>
                           <div className="flex-grow">
                              <div className="flex items-center gap-2 mb-2">
                                <span className="font-mono text-sm bg-blue-100 text-blue-800 px-2 py-0.5 rounded">{emotion}</span>
                                <span className="text-xs text-gray-400">Usage: /{selectedChar.id} {emotion} [pos]</span>
                              </div>
                              <input 
                                placeholder="Image URL (https://...)"
                                className="w-full border border-gray-300 rounded p-1.5 text-sm"
                                value={url}
                                onChange={(e) => updateSprite(selectedChar.id, emotion, e.target.value)}
                              />
                           </div>
                        </div>
                      ))}
                   </div>
                </div>

              </div>
            ) : (
              <div className="text-center text-gray-400 mt-20">Select a character to edit</div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-gray-200 bg-gray-50 flex justify-end gap-2">
           <button onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded">Cancel</button>
           <button onClick={handleSave} className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 shadow-sm font-medium">Save Changes</button>
        </div>

      </div>
    </div>
  );
};

export default CharacterManager;
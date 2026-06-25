
import { VNState, VNCharacter, VNAnchor } from '../../types';

export const parseScript = (script: string, characters: Record<string, VNCharacter>, anchors: Record<string, VNAnchor>): VNState => {
  const lines = script.split('\n');
  
  // Default State
  const state: VNState = {
    background: '',
    characters: [],
    dialogue: '',
    speaker: null
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Command
    if (trimmed.startsWith('/')) {
      const parts = trimmed.substring(1).split(' ');
      const charId = parts[0]; // Case sensitive for ID lookup
      
      const command = parts[0].toLowerCase();
      
      if (command === 'bg') {
        state.background = parts[1];
      } else {
        // Character/Asset command: /maria angry r OR /item1 normal 50 50
        
        // Check if this is a hide command
        const secondArg = parts[1] ? parts[1].toLowerCase() : '';

        // Handle Hide/Exit/Gone
        if (secondArg === 'hide' || secondArg === 'exit' || secondArg === 'gone') {
             state.characters = state.characters.filter(c => c.characterId !== charId);
        } else {
              const emotion = parts[1] || 'normal';
              const posCode = parts[2] || 'center'; // Default to center if not provided
              
              let position = { x: 50, y: 100 }; // Default center
              
              // Check for explicit numeric coordinates (x y)
              const potentialX = parseFloat(parts[2]);
              const potentialY = parseFloat(parts[3]);

              if (!isNaN(potentialX) && !isNaN(potentialY)) {
                  position = { x: potentialX, y: potentialY };
              } 
              // Lookup anchor
              else if (anchors[posCode]) {
                  position = { x: anchors[posCode].x, y: anchors[posCode].y };
              } 
              // Fallback simple parsing if no anchor found but looks like standard
              else if (posCode === 'l' || posCode === 'left') position = { x: 20, y: 100 };
              else if (posCode === 'r' || posCode === 'right') position = { x: 80, y: 100 };
              else if (posCode === 'c' || posCode === 'center') position = { x: 50, y: 100 };

              // Remove existing instance of this character to update it (or add if new)
              state.characters = state.characters.filter(c => c.characterId !== charId);
              // Add new state
              state.characters.push({ characterId: charId, emotion, position });
        }
      }
    } 
    // Dialogue
    else {
      // Check for "Speaker: Message" format
      const colonIndex = trimmed.indexOf(':');
      if (colonIndex !== -1) {
        state.speaker = trimmed.substring(0, colonIndex).trim();
        state.dialogue = trimmed.substring(colonIndex + 1).trim();
      } else {
        state.speaker = null;
        state.dialogue = trimmed;
      }
    }
  }

  return state;
};

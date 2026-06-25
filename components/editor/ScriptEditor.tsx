
import React, { useRef, useState, useLayoutEffect } from 'react';
import { FileSystemItem, VNCharacter } from '../../types';

interface ScriptEditorProps {
    file: FileSystemItem;
    activeLineIndex: number;
    onChange: (content: string) => void;
    onLineChange: (line: number) => void;
    onDrop: (e: React.DragEvent) => void;
    characters: Record<string, VNCharacter>;
}

export const ScriptEditor: React.FC<ScriptEditorProps> = ({ 
    file, 
    activeLineIndex, 
    onChange, 
    onLineChange,
    onDrop,
    characters
}) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const gutterRef = useRef<HTMLDivElement>(null);
    const shadowRef = useRef<HTMLDivElement>(null);
    
    // Autocomplete State
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [suggestionPos, setSuggestionPos] = useState({ top: 0, left: 0 });
    const [filteredChars, setFilteredChars] = useState<VNCharacter[]>([]);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [lineHeights, setLineHeights] = useState<number[]>([]);

    const content = file.content || '';
    const lines = content.split('\n');

    // Strict alignment constants
    const LINE_HEIGHT = 24; // px (leading-6 is 1.5rem = 24px)
    const PADDING_TOP = 16; // px (p-4 is 1rem = 16px)

    // Calculate line heights for wrapping
    useLayoutEffect(() => {
        const textarea = textareaRef.current;
        const shadow = shadowRef.current;
        if (!textarea || !shadow) return;

        const calculateHeights = () => {
            const computedStyle = window.getComputedStyle(textarea);
            
            // Match textarea dimensions and styling exactly
            shadow.style.width = `${textarea.clientWidth}px`;
            shadow.style.font = computedStyle.font;
            shadow.style.lineHeight = `${LINE_HEIGHT}px`; // Enforce consistent line height
            shadow.style.paddingLeft = computedStyle.paddingLeft;
            shadow.style.paddingRight = computedStyle.paddingRight;
            
            // Clear and rebuild shadow content
            shadow.innerHTML = '';
            
            lines.forEach((line) => {
                const div = document.createElement('div');
                // Use non-breaking space for empty lines to ensure they have height
                div.textContent = line || '\u00A0'; 
                div.style.lineHeight = `${LINE_HEIGHT}px`;
                div.style.wordWrap = 'break-word';
                div.style.whiteSpace = 'pre-wrap';
                shadow.appendChild(div);
            });

            // Measure heights
            const heights = Array.from(shadow.children).map(child => child.getBoundingClientRect().height);
            setLineHeights(heights);
        };

        // Initial calculation
        calculateHeights();

        // Recalculate on resize
        const observer = new ResizeObserver(calculateHeights);
        observer.observe(textarea);

        return () => observer.disconnect();
    }, [content, lines.length, LINE_HEIGHT]);

    const handleScroll = () => {
        if (textareaRef.current && gutterRef.current) {
            gutterRef.current.scrollTop = textareaRef.current.scrollTop;
            setShowSuggestions(false); // Hide on scroll to prevent misalignment
        }
    };

    // --- Autocomplete Logic ---
    const checkAutocomplete = (currentContent: string, cursorIndex: number) => {
        const textBeforeCursor = currentContent.substring(0, cursorIndex);
        const linesBefore = textBeforeCursor.split('\n');
        const currentLineIndex = linesBefore.length - 1;
        const currentLineContent = linesBefore[currentLineIndex];
        
        // Trigger if line starts with '/' and hasn't been completed with a space yet
        if (currentLineContent.startsWith('/') && !currentLineContent.includes(' ')) {
            const query = currentLineContent.substring(1).toLowerCase();
            
            const matches = (Object.values(characters) as VNCharacter[]).filter(c => 
                c.id.toLowerCase().startsWith(query) || c.name.toLowerCase().startsWith(query)
            );

            if (matches.length > 0) {
                setFilteredChars(matches);
                setSelectedIndex(0);
                
                if (textareaRef.current) {
                    const scrollTop = textareaRef.current.scrollTop;
                    // Calculate Y position relative to container
                    // We need to sum up heights of previous lines for accurate position
                    let topOffset = 0;
                    for(let i=0; i<currentLineIndex; i++) {
                        topOffset += (lineHeights[i] || LINE_HEIGHT);
                    }

                    const top = PADDING_TOP + topOffset + LINE_HEIGHT - scrollTop;
                    // Calculate X position (Approximate for monospace font ~8.5px per char)
                    const left = 70 + (currentLineContent.length * 8.5); 
                    
                    setSuggestionPos({ top, left });
                    setShowSuggestions(true);
                }
            } else {
                setShowSuggestions(false);
            }
        } else {
            setShowSuggestions(false);
        }
    };

    const insertSuggestion = (charId: string) => {
        if (!textareaRef.current) return;
        
        const cursorPosition = textareaRef.current.selectionStart;
        const textBeforeCursor = content.substring(0, cursorPosition);
        const textAfterCursor = content.substring(cursorPosition);
        
        const lastNewLine = textBeforeCursor.lastIndexOf('\n');
        const currentLineStart = lastNewLine === -1 ? 0 : lastNewLine + 1;
        
        const contentBeforeLine = content.substring(0, currentLineStart);
        
        // Replace everything after the newline until cursor with the new command
        const newContent = contentBeforeLine + `/${charId} ` + textAfterCursor;
        
        onChange(newContent);
        setShowSuggestions(false);
        
        setTimeout(() => {
            if(textareaRef.current) {
                textareaRef.current.focus();
                const newCursorPos = contentBeforeLine.length + charId.length + 2; // +2 for '/' and ' '
                textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
            }
        }, 0);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (showSuggestions) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex(prev => (prev + 1) % filteredChars.length);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex(prev => (prev - 1 + filteredChars.length) % filteredChars.length);
            } else if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault();
                insertSuggestion(filteredChars[selectedIndex].id);
            } else if (e.key === 'Escape') {
                setShowSuggestions(false);
            }
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const val = e.target.value;
        onChange(val);
        checkAutocomplete(val, e.target.selectionStart);
    };

    const handleLineClick = (e: React.MouseEvent<HTMLTextAreaElement> | React.KeyboardEvent<HTMLTextAreaElement>) => {
        const val = e.currentTarget.value;
        const idx = e.currentTarget.selectionStart;
        const lineNum = val.substring(0, idx).split('\n').length;
        onLineChange(lineNum);
        checkAutocomplete(val, idx);
    };

    return (
      <div className="flex flex-col h-full relative text-sm font-mono">
        <div className="flex-grow overflow-hidden relative flex bg-white">
            {/* Hidden Shadow Div for measurements */}
            <div 
                ref={shadowRef}
                className="absolute top-0 left-0 invisible -z-50 pointer-events-none text-sm font-mono"
                aria-hidden="true"
            />

            {/* Gutter */}
            <div 
                ref={gutterRef}
                className="flex-shrink-0 w-16 bg-[#f9fafb] border-r border-gray-200 select-none overflow-hidden text-right"
                style={{ paddingTop: `${PADDING_TOP}px`, paddingBottom: `${PADDING_TOP}px` }}
            >
                {lines.map((line, i) => {
                    const trimmed = line.trim();
                    let charColor = null;
                    if (trimmed.startsWith('/')) {
                        const parts = trimmed.substring(1).split(' ');
                        const charId = parts[0];
                        if (characters[charId]) {
                            charColor = characters[charId].color;
                        }
                    }

                    // Use calculated height or fallback
                    const height = lineHeights[i] || LINE_HEIGHT;

                    return (
                        <div 
                            key={i} 
                            className="flex justify-end pr-3 gap-2 relative"
                            style={{ height: `${height}px`, alignItems: height > LINE_HEIGHT ? 'flex-start' : 'center', paddingTop: height > LINE_HEIGHT ? '2px' : 0 }}
                        >
                            {/* Larger Indicator Circle to the left of the number */}
                            {charColor && (
                                <div 
                                    className="w-2.5 h-2.5 rounded-full shadow-sm flex-shrink-0 mt-[6px]" // manual optical alignment
                                    style={{ backgroundColor: charColor }}
                                    title={`Character: ${trimmed.split(' ')[0]}`}
                                />
                            )}
                            
                            <span className={`${i + 1 === activeLineIndex ? 'text-gray-900 font-bold' : 'text-gray-400'}`}>
                                {i + 1}
                            </span>
                        </div>
                    );
                })}
                {/* Spacer to match scroll height */}
                <div className="h-[60vh]"></div>
            </div>

            {/* Editor Textarea */}
            <textarea
                ref={textareaRef}
                className="flex-grow resize-none outline-none whitespace-pre-wrap text-gray-800 bg-white"
                style={{ 
                    lineHeight: `${LINE_HEIGHT}px`, 
                    padding: `${PADDING_TOP}px 1rem` // 16px top/bottom, 1rem left/right
                }}
                value={content}
                onChange={handleChange}
                onClick={handleLineClick}
                onKeyUp={handleLineClick}
                onKeyDown={handleKeyDown}
                onScroll={handleScroll}
                onDrop={onDrop}
                placeholder="Write your story here... Use /character to add commands."
                spellCheck={false}
            />

            {/* Autocomplete Dropdown */}
            {showSuggestions && (
                <div 
                    className="absolute z-50 bg-white border border-gray-200 shadow-xl rounded-md overflow-hidden min-w-[180px] flex flex-col"
                    style={{ 
                        top: `${suggestionPos.top}px`, 
                        left: `${suggestionPos.left}px` 
                    }}
                >
                    {filteredChars.map((char, idx) => (
                        <button
                            key={char.id}
                            className={`px-3 py-2 text-left text-sm flex items-center gap-2 transition-colors ${idx === selectedIndex ? 'bg-blue-100 text-blue-900' : 'hover:bg-gray-50 text-gray-700'}`}
                            onClick={() => insertSuggestion(char.id)}
                            onMouseDown={(e) => e.preventDefault()} // Prevent losing focus
                        >
                            <span className="w-2.5 h-2.5 rounded-full border border-black/10" style={{ backgroundColor: char.color }}></span>
                            <span className="font-bold">/{char.id}</span>
                            <span className="text-xs text-gray-400 ml-auto">{char.name}</span>
                        </button>
                    ))}
                    <div className="px-2 py-1 bg-gray-50 text-[10px] text-gray-400 border-t border-gray-100 flex justify-between">
                        <span>Tab/Enter to select</span>
                        <span>Esc to close</span>
                    </div>
                </div>
            )}

        </div>
        
        {/* Status Bar */}
        <div className="h-7 bg-[#f0f0f0] border-t border-gray-300 flex items-center justify-between px-3 text-xs text-gray-500 flex-shrink-0">
            <div>Ln {activeLineIndex}</div>
            <div>Visual Novel Script</div>
        </div>
      </div>
    );
};

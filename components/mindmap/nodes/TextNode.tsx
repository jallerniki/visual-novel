import React, { useState, useRef, useEffect } from 'react';
import { NodeData } from '../../../types';

interface TextNodeProps {
  data: NodeData;
  onUpdate: (id: string, updates: Partial<NodeData>) => void;
  isEditingParent: boolean;
  setIsEditingParent: (editing: boolean) => void;
}

const TextNode: React.FC<TextNodeProps> = ({ data, onUpdate, isEditingParent, setIsEditingParent }) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isEditingParent && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, [isEditingParent]);

  useEffect(() => {
    if (isEditingParent && textareaRef.current) {
      const textarea = textareaRef.current;
      textarea.style.height = 'auto';
      const scrollHeight = textarea.scrollHeight;
      const verticalPadding = 32;
      const newHeight = Math.max(data.height, scrollHeight + verticalPadding);
      textarea.style.height = '';
      if (Math.abs(data.height - newHeight) > 1) {
        onUpdate(data.id, { height: newHeight });
      }
    }
  }, [isEditingParent, data.text, data.height, onUpdate, data.id]);

  const textAlignClasses: { [key: string]: string } = {
    left: 'items-center justify-start text-left',
    center: 'items-center justify-center text-center',
    right: 'items-center justify-end text-right'
  };
  const textContainerClasses = data.textAlign ? textAlignClasses[data.textAlign] : textAlignClasses.center;

  return (
    <div 
        className={`w-full h-full flex p-4 ${textContainerClasses}`}
        onDoubleClick={() => setIsEditingParent(true)}
    >
      {isEditingParent ? (
        <textarea
          ref={textareaRef}
          value={data.text}
          onChange={(e) => onUpdate(data.id, { text: e.target.value })}
          onBlur={() => setIsEditingParent(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              setIsEditingParent(false);
            }
          }}
          className="w-full h-full bg-transparent text-black resize-none border-none focus:outline-none overflow-hidden"
          style={{
            fontFamily: data.fontFamily || 'Arial',
            fontSize: data.fontSize ? `${data.fontSize}px` : '16px',
            textAlign: data.textAlign || 'center'
          }}
          onMouseDown={(e) => e.stopPropagation()}
        />
      ) : (
        <p 
            className="text-black break-words select-none pointer-events-none w-full whitespace-pre-wrap"
            style={{
                fontFamily: data.fontFamily || 'Arial',
                fontSize: data.fontSize ? `${data.fontSize}px` : '16px',
            }}
        >
          {data.text}
        </p>
      )}
    </div>
  );
};

export default TextNode;
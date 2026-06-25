
import React, { useLayoutEffect, useRef, useState } from 'react';
import { ContextMenuItem } from '../types';

interface ContextMenuProps {
  x: number;
  y: number;
  visible: boolean;
  items: ContextMenuItem[];
  onClose: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({ 
  x, y, visible, items, onClose
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: y, left: x });

  // Use layout effect to calculate position before paint to avoid flicker
  useLayoutEffect(() => {
    if (visible && menuRef.current) {
        const { offsetWidth, offsetHeight } = menuRef.current;
        let newTop = y;
        let newLeft = x;

        // Check vertical overflow
        if (y + offsetHeight > window.innerHeight) {
            newTop = Math.max(0, y - offsetHeight);
        }

        // Check horizontal overflow
        if (x + offsetWidth > window.innerWidth) {
            newLeft = Math.max(0, x - offsetWidth);
        }

        setPosition({ top: newTop, left: newLeft });
    }
  }, [x, y, visible, items]);

  // Click outside listener
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    if (visible) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [visible, onClose]);

  if (!visible) return null;

  return (
    <div 
      ref={menuRef}
      className="fixed z-[9999] min-w-[160px] bg-white border border-gray-200 shadow-xl rounded-md py-1 text-sm text-gray-700 select-none"
      style={{ top: position.top, left: position.left }}
      onClick={(e) => e.stopPropagation()}
    >
      {items.map((item, index) => (
          <div 
            key={index}
            className={`px-3 py-2 hover:bg-gray-100 cursor-pointer flex items-center gap-2 ${item.className || ''}`}
            onClick={() => { 
                item.action(); 
                onClose(); 
            }}
          >
            {item.icon && <span className="text-gray-500">{item.icon}</span>}
            <span>{item.label}</span>
          </div>
      ))}
      
      {items.length === 0 && <div className="px-3 py-2 text-gray-400 text-xs italic">No actions</div>}
    </div>
  );
};

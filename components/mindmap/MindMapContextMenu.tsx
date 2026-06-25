
import React, { useLayoutEffect, useRef, useState } from 'react';

interface ContextMenuItem {
  label: string;
  action: () => void;
}

interface ContextMenuProps {
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
}

const MindMapContextMenu: React.FC<ContextMenuProps> = ({ x, y, items, onClose }) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: y, left: x });

  useLayoutEffect(() => {
    if (menuRef.current) {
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
  }, [x, y, items]);

  // Click outside listener
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    // Use timeout to avoid closing the menu on the same click that opened it
    setTimeout(() => document.addEventListener('mousedown', handleClickOutside), 0);
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      className="fixed bg-slate-100 text-slate-800 rounded-md shadow-2xl py-1 min-w-[160px] z-[9999] animate-fade-in-fast"
      style={{ top: `${position.top}px`, left: `${position.left}px` }}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <ul>
        {items.map((item, index) => (
          <li
            key={index}
            className="px-3 py-1.5 text-sm hover:bg-slate-300 cursor-pointer rounded-sm mx-1 whitespace-nowrap"
            onClick={() => {
              item.action();
              onClose();
            }}
          >
            {item.label}
          </li>
        ))}
      </ul>
       <style>{`
        @keyframes fade-in-fast {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in-fast {
          animation: fade-in-fast 0.1s ease-out;
        }
      `}</style>
    </div>
  );
};

export default MindMapContextMenu;

import React from 'react';
import { NodeData } from '../../../types';

interface ImageNodeProps {
  data: NodeData;
}

const ImageNode: React.FC<ImageNodeProps> = ({ data }) => {
  return (
    <div className="w-full h-full relative group overflow-hidden rounded-lg">
      <img
        src={data.imageUrl}
        alt="User content"
        className="w-full h-full object-cover select-none pointer-events-none"
      />
      {/* Darken overlay on hover */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors pointer-events-none" />
    </div>
  );
};

export default ImageNode;
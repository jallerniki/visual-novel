

import React from 'react';
import { Icons } from './Icons';
import { Project } from '../types';

interface DashboardProps {
  projects: Project[];
  onSelectProject: (project: Project) => void;
  onCreateProject: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ projects, onSelectProject, onCreateProject }) => {
  return (
    <div className="bg-[#fafafa] h-screen w-screen flex flex-col font-sans text-gray-800 overflow-hidden">
      {/* Sidebar / Navigation (Simulated) */}
      <div className="flex flex-1 overflow-hidden">
        <div className="w-64 bg-white border-r border-gray-200 flex flex-col pt-6 px-4">
           <div className="flex items-center gap-2 mb-8 px-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">VN</div>
              <span className="font-bold text-lg tracking-tight">Visual Novel</span>
           </div>
           
           <div className="space-y-1">
              <div className="flex items-center gap-3 px-3 py-2 bg-blue-50 text-blue-600 rounded-md font-medium cursor-pointer">
                 <Icons.File size={18} />
                 <span>Drafts</span>
              </div>
              <div className="flex items-center gap-3 px-3 py-2 text-gray-500 hover:bg-gray-100 rounded-md font-medium cursor-pointer transition-colors">
                 <Icons.Search size={18} />
                 <span>Recents</span>
              </div>
              <div className="flex items-center gap-3 px-3 py-2 text-gray-500 hover:bg-gray-100 rounded-md font-medium cursor-pointer transition-colors">
                 <Icons.Settings size={18} />
                 <span>Settings</span>
              </div>
           </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
            {/* Header */}
            <div className="h-16 border-b border-gray-200 bg-white flex items-center justify-between px-8">
                <div className="flex items-center text-gray-400 gap-2 text-sm">
                   <span>Drafts</span>
                </div>
                <div className="flex items-center gap-4">
                   <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-400 to-blue-500 border border-white shadow-sm"></div>
                </div>
            </div>

            {/* Grid */}
            <div className="flex-1 overflow-y-auto p-8">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold">All files</h2>
                    <div className="flex gap-2">
                        <button className="p-2 hover:bg-gray-200 rounded text-gray-500"><Icons.LayoutGrid size={18} /></button>
                    </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                   {/* New Project Card */}
                   <div 
                      onClick={onCreateProject} 
                      className="group h-60 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center text-gray-400 hover:border-blue-500 hover:text-blue-500 hover:bg-blue-50 cursor-pointer transition-all"
                   >
                      <div className="bg-white p-3 rounded-full shadow-sm group-hover:shadow-md mb-3 border border-gray-100">
                         <Icons.Plus size={24} />
                      </div>
                      <span className="font-medium">New design file</span>
                   </div>

                   {/* Project Cards */}
                   {projects.map(p => (
                     <div key={p.id} onClick={() => onSelectProject(p)} className="flex flex-col group cursor-pointer">
                        <div className="h-44 bg-white border border-gray-200 rounded-xl overflow-hidden relative shadow-sm group-hover:shadow-md transition-shadow group-hover:-translate-y-1 transition-transform duration-300">
                            {/* Preview (Mock) */}
                            {p.thumbnail ? (
                                <img src={p.thumbnail} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full bg-gray-100 flex items-center justify-center relative">
                                    <div className="absolute inset-x-4 top-4 bottom-0 bg-white shadow rounded-t-lg mx-auto w-3/4 opacity-80" />
                                    <div className="absolute inset-x-8 top-8 bottom-0 bg-white shadow-md rounded-t-lg mx-auto w-4/5" />
                                </div>
                            )}
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors" />
                        </div>
                        <div className="mt-3 px-1">
                           <h3 className="font-medium text-gray-900 truncate">{p.name}</h3>
                           <p className="text-xs text-gray-500 mt-0.5">Edited {p.lastEdited}</p>
                        </div>
                     </div>
                   ))}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};
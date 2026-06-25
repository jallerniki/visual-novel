

import React, { useState } from 'react';
import { Project } from './types';
import { Dashboard } from './components/Dashboard';
import { ProjectEditor } from './components/ProjectEditor';

const INITIAL_PROJECTS: Project[] = [
  { id: 'p1', name: 'visual novel', lastEdited: '1 day ago', thumbnail: 'https://images.unsplash.com/photo-1562613531-a1e13dd7d29a?q=80&w=400&auto=format&fit=crop' },
  { id: 'p2', name: 'The Lost Kingdom', lastEdited: '2 days ago', thumbnail: 'https://images.unsplash.com/photo-1448375240586-dfd8d395ea6c?q=80&w=400&auto=format&fit=crop' },
  { id: 'p3', name: 'Sci-Fi Adventure', lastEdited: '1 week ago' },
];

export default function App() {
  const [currentView, setCurrentView] = useState<'dashboard' | 'editor'>('dashboard');
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);

  const handleSelectProject = (project: Project) => {
    setActiveProject(project);
    setCurrentView('editor');
  };

  const handleCreateProject = () => {
    const newProject: Project = {
      id: Date.now().toString(),
      name: 'Untitled Project',
      lastEdited: 'Just now'
    };
    setProjects([newProject, ...projects]);
    handleSelectProject(newProject);
  };

  const handleExitEditor = () => {
    setActiveProject(null);
    setCurrentView('dashboard');
  };

  if (currentView === 'editor' && activeProject) {
    return (
      <ProjectEditor 
        project={activeProject} 
        onExit={handleExitEditor} 
      />
    );
  }

  return (
    <Dashboard 
      projects={projects} 
      onSelectProject={handleSelectProject} 
      onCreateProject={handleCreateProject}
    />
  );
}
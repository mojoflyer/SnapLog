import React from 'react';
import { useProjects } from './hooks/useProjects';
import HomePage from './components/HomePage';
import ProjectPage from './components/ProjectPage';
import { SnapLogIcon } from './components/icons/Icons';
import { Log, Project } from './types';
import PwaInstallBanner from './components/PwaInstallBanner';
import OrientationLock from './components/OrientationLock';

const App: React.FC = () => {
  const { 
    projects,
    activeProject,
    isLoading,
    selectProject,
    createProject, 
    deleteProject, 
    addLog, 
    updateLog, 
    deleteLog,
    importProject,
    updateProjectName
  } = useProjects();

  const logActions = {
    add: (logData: Omit<Log, 'id' | 'timestamp'>) => addLog(activeProject!.id, logData),
    update: (log: Log) => updateLog(activeProject!.id, log),
    delete: (logId: string) => deleteLog(activeProject!.id, logId),
  };

  React.useEffect(() => {
    // Programmatically lock the orientation to portrait mode for a consistent experience.
    const lockOrientation = async () => {
      try {
        // FIX: Cast screen.orientation to `any` to access the 'lock' method,
        // which might not be present in all TypeScript lib definitions. The runtime
        // check for the function's existence handles browser compatibility.
        if (screen.orientation && typeof (screen.orientation as any).lock === 'function') {
          await (screen.orientation as any).lock('portrait-primary');
        }
      } catch (error) {
        // This can happen if the user has a device-level orientation lock.
        // It's not a critical error, so we just log it.
        console.warn("Could not lock screen orientation:", error);
      }
    };
    lockOrientation();
  }, []);

  React.useEffect(() => {
    // Store the correct URL when the user visits the app in the browser.
    // This URL will be used by the script in index.html to correct the path
    // if the PWA is launched to the wrong address.
    if (!window.matchMedia('(display-mode: standalone)').matches) {
      try {
        localStorage.setItem('correctAppUrl', window.location.href);
      } catch (e) {
        console.error('Failed to save correct app URL to localStorage:', e);
      }
    }
  }, []);
  
  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center h-64">
          <div className="w-12 h-12 border-4 border-t-brand-action border-brand-accent rounded-full animate-spin mb-4"></div>
          <p className="text-lg text-brand-light">Loading data...</p>
        </div>
      );
    }

    if (activeProject) {
      return (
        <ProjectPage 
          project={activeProject} 
          onBack={() => selectProject(null)}
          logActions={logActions}
          onUpdateProjectName={(newName) => updateProjectName(activeProject.id, newName)}
        />
      );
    }
    
    return (
      <HomePage 
        projects={projects} 
        onSelectProject={selectProject}
        onCreateProject={createProject}
        onDeleteProject={deleteProject}
        onImportProject={importProject}
        onUpdateProjectName={updateProjectName}
      />
    );
  };

  return (
    <div className="min-h-[100svh] bg-brand-primary font-sans">
       <header 
         className="bg-brand-secondary p-4 sticky top-0 z-10 border-b border-brand-accent"
         style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))' }}
       >
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <SnapLogIcon className="w-8 h-8" />
            <h1 className="text-2xl font-bold text-brand-text tracking-wide">
              SnapLog
            </h1>
          </div>
        </div>
      </header>
      
      <main className="container mx-auto p-4 md:p-6 pb-20">
        {renderContent()}
      </main>

      <PwaInstallBanner />
      <OrientationLock />
    </div>
  );
};

export default App;

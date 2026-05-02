import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { createProject, deleteProject, getConversations, createConversation, pickFolder } from '../services/api';
import { FolderPlus, LogOut, Settings, MessageSquarePlus, Trash2, FolderOpen } from 'lucide-react';
import './Sidebar.css';

function Sidebar({ onAwsSetup }) {
  const [showNewProject, setShowNewProject] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [folderPath, setFolderPath] = useState('');
  const [projectDescription, setProjectDescription] = useState('');

  const user = useStore((state) => state.user);
  const logout = useStore((state) => state.logout);
  const projects = useStore((state) => state.projects);
  const currentProject = useStore((state) => state.currentProject);
  const setCurrentProject = useStore((state) => state.setCurrentProject);
  const addProject = useStore((state) => state.addProject);
  const deleteProjectFromStore = useStore((state) => state.deleteProject);
  const conversations = useStore((state) => state.conversations);
  const setConversations = useStore((state) => state.setConversations);
  const setCurrentConversation = useStore((state) => state.setCurrentConversation);
  const addConversation = useStore((state) => state.addConversation);
  const currentConversation = useStore((state) => state.currentConversation);

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      const response = await createProject(projectName, folderPath, projectDescription);
      addProject(response.data);
      setProjectName('');
      setFolderPath('');
      setProjectDescription('');
      setShowNewProject(false);
    } catch (error) {
      alert('Failed to create project: ' + error.message);
    }
  };

  const handleBrowseFolder = async () => {
    try {
      const chosen = await pickFolder({
        title: 'Select project folder',
        defaultPath: folderPath || undefined,
      });
      if (chosen) setFolderPath(chosen);
    } catch (error) {
      alert('Failed to open folder picker: ' + error.message);
    }
  };

  const handleSelectProject = async (project) => {
    setCurrentProject(project);
    try {
      const response = await getConversations(project.id);
      setConversations(response.data);
      if (response.data.length > 0) {
        setCurrentConversation(response.data[0]);
      } else {
        setCurrentConversation(null);
      }
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  };

  const handleNewConversation = async () => {
    if (!currentProject) return;

    try {
      const response = await createConversation(currentProject.id, 'New Chat');
      addConversation(response.data);
      setCurrentConversation(response.data);
    } catch (error) {
      alert('Failed to create conversation: ' + error.message);
    }
  };

  const handleDeleteProject = async (projectId, e) => {
    e.stopPropagation();
    if (!confirm('Delete this project? This will remove all conversations.')) return;

    try {
      await deleteProject(projectId);
      deleteProjectFromStore(projectId);
    } catch (error) {
      alert('Failed to delete project: ' + error.message);
    }
  };

  const handleLogout = () => {
    logout();
    localStorage.removeItem('token');
    window.location.reload();
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2>Claude Code UI</h2>
        <div className="header-actions">
          <button onClick={onAwsSetup} title="AWS Settings">
            <Settings size={18} />
          </button>
          <button onClick={handleLogout} title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </div>

      <div className="sidebar-section">
        <div className="section-header">
          <h3>Projects</h3>
          <button onClick={() => setShowNewProject(!showNewProject)} className="icon-button">
            <FolderPlus size={18} />
          </button>
        </div>

        {showNewProject && (
          <form onSubmit={handleCreateProject} className="new-project-form">
            <input
              type="text"
              placeholder="Project name"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              required
            />
            <div className="folder-picker">
              <input
                type="text"
                placeholder="Folder path"
                value={folderPath}
                onChange={(e) => setFolderPath(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={handleBrowseFolder}
                className="icon-button browse-button"
                title="Browse for folder"
              >
                <FolderOpen size={16} />
              </button>
            </div>
            <textarea
              placeholder="Description (optional)"
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              rows={2}
            />
            <div className="form-buttons">
              <button type="submit" className="create-button">Create</button>
              <button type="button" onClick={() => setShowNewProject(false)} className="cancel-button">
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="projects-list">
          {projects.map((project) => (
            <div
              key={project.id}
              className={`project-item ${currentProject?.id === project.id ? 'active' : ''}`}
              onClick={() => handleSelectProject(project)}
            >
              <div className="project-info">
                <div className="project-name">{project.name}</div>
                <div className="project-path">{project.folder_path}</div>
              </div>
              <button
                className="delete-button"
                onClick={(e) => handleDeleteProject(project.id, e)}
                title="Delete project"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {currentProject && (
        <div className="sidebar-section">
          <div className="section-header">
            <h3>Conversations</h3>
            <button onClick={handleNewConversation} className="icon-button">
              <MessageSquarePlus size={18} />
            </button>
          </div>

          <div className="conversations-list">
            {conversations.map((conv) => (
              <div
                key={conv.id}
                className={`conversation-item ${currentConversation?.id === conv.id ? 'active' : ''}`}
                onClick={() => setCurrentConversation(conv)}
              >
                {conv.title}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="sidebar-footer">
        <div className="user-info">
          Logged in as <strong>{user?.username}</strong>
        </div>
      </div>
    </div>
  );
}

export default Sidebar;

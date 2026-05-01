import React, { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import Sidebar from './Sidebar';
import ChatInterface from './ChatInterface';
import AwsSetup from './AwsSetup';
import { getAwsCredentials, getProjects } from '../services/api';
import './Dashboard.css';

function Dashboard() {
  const [showAwsSetup, setShowAwsSetup] = useState(false);
  const hasAwsCredentials = useStore((state) => state.hasAwsCredentials);
  const setHasAwsCredentials = useStore((state) => state.setHasAwsCredentials);
  const currentProject = useStore((state) => state.currentProject);
  const setProjects = useStore((state) => state.setProjects);

  useEffect(() => {
    checkAwsCredentials();
    loadProjects();
  }, []);

  const checkAwsCredentials = async () => {
    try {
      const response = await getAwsCredentials();
      setHasAwsCredentials(response.data.hasCredentials);
    } catch (error) {
      console.error('Failed to check AWS credentials:', error);
    }
  };

  const loadProjects = async () => {
    try {
      const response = await getProjects();
      setProjects(response.data);
    } catch (error) {
      console.error('Failed to load projects:', error);
    }
  };

  if (!hasAwsCredentials) {
    return <AwsSetup onComplete={() => setHasAwsCredentials(true)} />;
  }

  return (
    <div className="dashboard">
      <Sidebar onAwsSetup={() => setShowAwsSetup(true)} />
      <div className="main-content">
        {currentProject ? (
          <ChatInterface />
        ) : (
          <div className="no-project">
            <h2>Welcome to Claude Code UI</h2>
            <p>Select or create a project from the sidebar to get started</p>
          </div>
        )}
      </div>
      {showAwsSetup && (
        <AwsSetup onComplete={() => setShowAwsSetup(false)} onClose={() => setShowAwsSetup(false)} />
      )}
    </div>
  );
}

export default Dashboard;

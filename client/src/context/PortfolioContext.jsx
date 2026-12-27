import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';
import { getSocket } from '../services/socket.js';
import { useTheme } from './ThemeContext.jsx';

const PortfolioContext = createContext(null);

export function PortfolioProvider({ children }) {
  const { syncThemeConfig } = useTheme();
  const [settings, setSettings] = useState(null);
  const [projects, setProjects] = useState([]);
  const [education, setEducation] = useState([]);
  const [certifications, setCertifications] = useState([]);
  const [experience, setExperience] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [realtimeStatus, setRealtimeStatus] = useState('connecting');
  const refetchTimer = useRef(null);

  const fetchSettings = useCallback(async () => {
    const res = await api.get('/settings');
    if (res.data?.item) {
      setSettings(res.data.item);
    }
  }, []);

  const fetchProjects = useCallback(async () => {
    const res = await api.get('/projects', { params: { limit: 50 } });
    setProjects(Array.isArray(res.data?.items) ? res.data.items : []);
  }, []);

  const fetchEducation = useCallback(async () => {
    const res = await api.get('/education');
    setEducation(Array.isArray(res.data?.items) ? res.data.items : []);
  }, []);

  const fetchCertifications = useCallback(async () => {
    const res = await api.get('/certifications');
    setCertifications(Array.isArray(res.data?.items) ? res.data.items : []);
  }, []);

  const fetchExperience = useCallback(async () => {
    const res = await api.get('/experience');
    setExperience(Array.isArray(res.data?.items) ? res.data.items : []);
  }, []);

  const refreshAll = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        await Promise.all([
          fetchSettings(),
          fetchProjects(),
          fetchEducation(),
          fetchCertifications(),
          fetchExperience(),
        ]);
        setError(null);
      } catch (err) {
        setError(
          err?.response?.data?.message ||
            'Unable to load live portfolio data. Please verify the API server and MongoDB connection.'
        );
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [fetchSettings, fetchProjects, fetchEducation, fetchCertifications, fetchExperience]
  );

  // Apply dynamic themeConfig (dark/light palettes + fonts) from MongoDB settings
  useEffect(() => {
    if (settings?.themeConfig) {
      syncThemeConfig(settings.themeConfig);
    }
  }, [settings?.themeConfig, syncThemeConfig]);

  // Initial fetch
  useEffect(() => {
    refreshAll(false);
  }, [refreshAll]);

  // Socket.IO live synchronization (MongoDB remains source of truth)
  useEffect(() => {
    let socket;
    try {
      socket = getSocket();
    } catch {
      setRealtimeStatus('offline');
      return undefined;
    }
    if (!socket) {
      setRealtimeStatus('offline');
      return undefined;
    }

    const handleConnect = () => {
      setRealtimeStatus('live');
    };

    const handleReconnect = () => {
      setRealtimeStatus('live');
      // Refetch to catch any missed events during disconnect
      refreshAll(true);
    };

    const handleDisconnect = () => {
      setRealtimeStatus('offline');
    };

    const handleUpdate = (event) => {
      const resource = event?.resource;
      clearTimeout(refetchTimer.current);
      refetchTimer.current = setTimeout(() => {
        if (resource === 'projects') fetchProjects().catch(() => {});
        else if (resource === 'education') fetchEducation().catch(() => {});
        else if (resource === 'certifications') fetchCertifications().catch(() => {});
        else if (resource === 'experience') fetchExperience().catch(() => {});
        else if (resource === 'settings') fetchSettings().catch(() => {});
        else refreshAll(true);
      }, 120);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('reconnect', handleReconnect);
    socket.on('portfolio:updated', handleUpdate);

    return () => {
      clearTimeout(refetchTimer.current);
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('reconnect', handleReconnect);
      socket.off('portfolio:updated', handleUpdate);
    };
  }, [fetchProjects, fetchEducation, fetchCertifications, fetchExperience, fetchSettings, refreshAll]);

  return (
    <PortfolioContext.Provider
      value={{
        settings,
        projects,
        education,
        certifications,
        experience,
        loading,
        error,
        realtimeStatus,
        refreshAll,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  return useContext(PortfolioContext);
}


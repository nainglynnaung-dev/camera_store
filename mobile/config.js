import Constants from 'expo-constants';

const getBackendUrl = () => {
  // If we're on simulator/emulator, use 10.0.2.2 or localhost
  // If we're on physical device, we should ideally use the computer's IP
  const { debuggerHost } = Constants.expoConfig?.hostUri ? Constants : { debuggerHost: null };
  const ip = debuggerHost ? debuggerHost.split(':')[0] : 'localhost';
  
  return `http://${ip}:8080/api/media`;
};

export const API_URL = getBackendUrl();
export const UPLOAD_URL = `${API_URL}/upload`;
export const LIST_URL = `${API_URL}/list`;
export const VIEW_URL = (id) => `${API_URL}/${id}`;

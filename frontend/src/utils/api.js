export const API_BASE_URL = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000/api`;
const BASE_URL = `${API_BASE_URL}`;

// Helper function to handle fetch requests easily
export const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem('token');
  
  // Set headers
  const headers = {
    ...options.headers,
  };

  // If we are sending a JSON payload, set Content-Type header
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  // Set Auth token if present
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, config);
    
    // Auto logout if unauthenticated
    if (response.status === 401 && endpoint !== '/auth/login') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new Event('auth-change'));
      return { error: 'Session expired. Please login again.' };
    }

    const data = await response.json();
    if (!response.ok) {
      return { error: data.error || 'Something went wrong.' };
    }
    return { data };
  } catch (error) {
    console.error('API Request Error:', error);
    return { error: 'Network error. Make sure the server is running.' };
  }
};

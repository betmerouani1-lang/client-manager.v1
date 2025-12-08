// src/utils/auth.js

/**
 * Retrieves the JWT token from localStorage.
 * @returns {string|null} The token or null if not found.
 */
export const getToken = () => {
  return localStorage.getItem('authToken');
};

/**
 * Checks if a token exists and is not expired.
 * @param {string} token The JWT token.
 * @returns {boolean} True if valid, false otherwise.
 */
export const isTokenValid = token => {
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    // Optional: Check expiration (exp is usually in seconds)
    const currentTime = Math.floor(Date.now() / 1000);
    return payload.exp > currentTime;
  } catch (e) {
    console.error('Invalid token format:', e);
    return false;
  }
};

/**
 * Generates the Authorization header object for fetch requests.
 * @returns {Object} Headers object with Authorization if token is valid.
 */
export const getAuthHeaders = () => {
  const token = getToken();
  if (isTokenValid(token)) {
    return { Authorization: `Bearer ${token}` };
  } else {
    // Optional: Clear invalid token
    // localStorage.removeItem("authToken");
    return {};
  }
};

/**
 * Helper to handle common 401 errors in fetch responses.
 * @param {Response} response The fetch response object.
 * @param {Function} navigate The React Router navigate function (if available).
 */
export const handleUnauthorized = (response, navigate = null) => {
  if (response.status === 401) {
    console.warn('Received 401 Unauthorized. Clearing token.');
    localStorage.removeItem('authToken');
    if (navigate) {
      navigate('/login');
    } else {
      window.location.href = '/login'; // Fallback
    }
  }
};

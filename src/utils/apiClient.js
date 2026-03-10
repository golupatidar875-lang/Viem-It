const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const parseJsonSafely = async (response) => {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
};

export const requestJson = async (path, options = {}) => {
  const response = await fetch(`${API_BASE_URL}${path}`, options);
  const data = await parseJsonSafely(response);

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.code = data?.code;
    error.data = data;
    throw error;
  }

  return data;
};

export const getReadableApiError = (error, fallbackMessage) => {
  if (error?.code === "DB_UNAVAILABLE" || error?.status === 503) {
    return "Database offline. Start MongoDB and try again.";
  }

  if (error?.status === 400 && error?.message) {
    return error.message;
  }

  if (error instanceof TypeError) {
    return "Cannot connect to server. Make sure backend is running on port 5000.";
  }

  return error?.message || fallbackMessage;
};

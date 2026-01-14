import React, { useState } from 'react';
import ChatInput from './components/ChatInput';
import Dashboard from './components/Dashboard';
import api from './api/api';

function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSearch = async (query) => {
    setLoading(true);
    setError(null);
    setData(null);

    try {
      const response = await api.post('/analyze', { query });
      setData(response.data);
    } catch (err) {
      console.error("Error fetching data:", err);
      if (err.response && err.response.data && err.response.data.error) {
        setError(err.response.data.error);
      } else {
        setError("Failed to analyze. Please ensure the backend is running and try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex flex-column">
      <div className="flex-grow-1 py-5">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-xl-10">
              <ChatInput onSearch={handleSearch} loading={loading} />

              {error && (
                <div className="alert alert-danger shadow-sm border-0 rounded-3" role="alert">
                  <i className="bi bi-exclamation-triangle-fill me-2"></i>
                  {error}
                </div>
              )}

              {data && <Dashboard data={data} />}
            </div>
          </div>
        </div>
      </div>

      <footer className="py-4 text-center text-secondary">
        <small>&copy; 2025 Real Estate Chatbot. Built with Django & React.</small>
      </footer>
    </div>
  );
}

export default App;

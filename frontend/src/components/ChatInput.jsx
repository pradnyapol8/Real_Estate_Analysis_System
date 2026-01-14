import React, { useState, useRef } from 'react';
import { uploadFile } from '../api/api';

const ChatInput = ({ onSearch, loading }) => {
    const [query, setQuery] = useState('');
    const [uploading, setUploading] = useState(false);
    const [fileName, setFileName] = useState('');
    const fileInputRef = useRef(null);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (query.trim()) {
            onSearch(query);
        }
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setUploading(true);
        try {
            await uploadFile(file);
            setFileName(file.name);
            alert(`File ${file.name} uploaded successfully! The bot will now analyze this file.`);
        } catch (error) {
            console.error("Upload failed", error);
            alert("Failed to upload file.");
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="text-center mb-5 fade-in">
            <div className="mb-5">
                <div className="d-inline-block p-2 px-3 rounded-pill bg-white shadow-sm mb-3 border">
                    <small className="text-primary fw-bold text-uppercase tracking-wider">
                        <i className="bi bi-stars me-2"></i>AI-Powered Real Estate Analytics
                    </small>
                </div>
                <h1 className="display-4 fw-bold mb-3 text-dark">
                    Market Insights, <span className="text-primary">Instantly.</span>
                </h1>
                <p className="lead text-muted mx-auto" style={{ maxWidth: '600px' }}>
                    Analyze property trends, price growth, and demand indices. Upload your own data or query the default dataset.
                </p>
            </div>

            <div className="mx-auto" style={{ maxWidth: '750px' }}>
                <div className="glass-card p-2">
                    <form onSubmit={handleSubmit} className="d-flex align-items-center bg-white rounded-3 p-1">
                        <div className="ps-3 text-muted">
                            <i className="bi bi-search fs-5"></i>
                        </div>
                        <input
                            type="text"
                            className="form-control border-0 shadow-none fs-5 py-3"
                            placeholder="Ask 'Analyze Wakad' or 'Compare Aundh prices'..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            disabled={loading}
                        />

                        {/* Upload Button */}
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            style={{ display: 'none' }}
                            accept=".csv, .xlsx"
                        />
                        <button
                            type="button"
                            className="btn btn-light text-secondary border-0 me-2"
                            onClick={() => fileInputRef.current.click()}
                            title="Upload CSV/Excel"
                            disabled={uploading || loading}
                        >
                            {uploading ? <span className="spinner-border spinner-border-sm"></span> : <i className="bi bi-paperclip fs-5"></i>}
                        </button>

                        <button
                            type="submit"
                            className="btn btn-primary px-4 py-2 m-1"
                            disabled={loading}
                        >
                            {loading ? (
                                <span><span className="spinner-border spinner-border-sm me-2"></span>Processing</span>
                            ) : (
                                <span>Analyze</span>
                            )}
                        </button>
                    </form>
                </div>
                {fileName && (
                    <div className="mt-2 text-success small">
                        <i className="bi bi-check-circle-fill me-1"></i> Using file: <strong>{fileName}</strong>
                    </div>
                )}
                <div className="mt-3 text-muted small">
                    <span className="me-2">Try:</span>
                    <button className="btn btn-sm btn-light rounded-pill me-2 border" onClick={() => setQuery('Analyze Wakad')}>Analyze Wakad</button>
                    <button className="btn btn-sm btn-light rounded-pill me-2 border" onClick={() => setQuery('Show trends for Aundh')}>Trends for Aundh</button>
                </div>
            </div>
        </div>
    );
};

export default ChatInput;

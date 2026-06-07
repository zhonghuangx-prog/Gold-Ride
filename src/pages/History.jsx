import React, { useState, useEffect } from 'react';
import { formatTime, formatDate } from '../utils/geo';
import { MapPin, Clock, Calendar } from 'lucide-react';
import './History.css';

const History = () => {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const data = JSON.parse(localStorage.getItem('cycling_history') || '[]');
    setHistory(data);
  }, []);

  return (
    <div className="history-page">
      <header className="history-header">
        <h1>My Rides</h1>
        <div className="history-stats">
          <div className="h-stat">
            <span className="h-label">TOTAL DISTANCE</span>
            <span className="h-value gold-gradient-text">
              {history.reduce((acc, curr) => acc + parseFloat(curr.distance), 0).toFixed(1)} km
            </span>
          </div>
          <div className="h-stat">
            <span className="h-label">TOTAL RIDES</span>
            <span className="h-value">{history.length}</span>
          </div>
        </div>
      </header>

      <div className="history-list">
        {history.length === 0 ? (
          <div className="empty-state">
            <div className="empty-circle"></div>
            <p>No rides yet. Start your first journey.</p>
          </div>
        ) : (
          history.map((record) => (
            <div key={record.id} className="history-card glass-panel">
              <div className="card-top">
                <div className="card-date">
                  <Calendar size={14} className="card-icon" />
                  {formatDate(new Date(record.date))}
                </div>
              </div>
              <div className="card-body">
                <div className="card-metric">
                  <span className="metric-val">{record.distance}</span>
                  <span className="metric-unit">km</span>
                </div>
                <div className="card-divider"></div>
                <div className="card-details">
                  <div className="detail-item">
                    <Clock size={14} className="card-icon" />
                    {formatTime(record.duration)}
                  </div>
                  <div className="detail-item">
                    <MapPin size={14} className="card-icon" />
                    {record.duration > 0 ? (parseFloat(record.distance) / (record.duration / 3600)).toFixed(1) : '0.0'} km/h
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default History;

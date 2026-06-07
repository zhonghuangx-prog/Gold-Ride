import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import BottomNav from './components/BottomNav';
import Ride from './pages/Ride';
import History from './pages/History';

function App() {
  return (
    <Router>
      <div className="app-container">
        <Routes>
          <Route path="/" element={<Ride />} />
          <Route path="/history" element={<History />} />
        </Routes>
        <BottomNav />
      </div>
    </Router>
  );
}

export default App;

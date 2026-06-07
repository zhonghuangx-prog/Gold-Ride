import React from 'react';
import { NavLink } from 'react-router-dom';
import { Bike, History } from 'lucide-react';
import './BottomNav.css';

const BottomNav = () => {
  return (
    <nav className="bottom-nav glass-panel">
      <NavLink 
        to="/" 
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        end
      >
        <Bike className="nav-icon" />
        <span>Ride</span>
      </NavLink>
      
      <NavLink 
        to="/history" 
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
      >
        <History className="nav-icon" />
        <span>History</span>
      </NavLink>
    </nav>
  );
};

export default BottomNav;

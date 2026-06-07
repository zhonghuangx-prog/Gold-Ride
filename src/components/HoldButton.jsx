import React, { useState, useRef, useEffect } from 'react';
import { motion, useAnimation } from 'framer-motion';
import './HoldButton.css';

const HoldButton = ({ onComplete, duration = 1500, children, className = '' }) => {
  const [isHolding, setIsHolding] = useState(false);
  const controls = useAnimation();
  const timerRef = useRef(null);

  const startHold = () => {
    setIsHolding(true);
    controls.start({
      pathLength: 1,
      transition: { duration: duration / 1000, ease: 'linear' }
    });

    timerRef.current = setTimeout(() => {
      onComplete();
      resetHold();
    }, duration);
  };

  const resetHold = () => {
    setIsHolding(false);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    controls.stop();
    controls.set({ pathLength: 0 });
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // Prevent default context menu (especially on mobile)
  const handleContextMenu = (e) => {
    e.preventDefault();
  };

  return (
    <div 
      className={`hold-btn-wrapper ${className}`}
      onPointerDown={startHold}
      onPointerUp={resetHold}
      onPointerLeave={resetHold}
      onContextMenu={handleContextMenu}
      style={{ touchAction: 'none' }}
    >
      <svg className="hold-progress-ring" viewBox="0 0 100 100">
        <circle
          className="ring-bg"
          cx="50" cy="50" r="46"
        />
        <motion.circle
          className="ring-progress"
          cx="50" cy="50" r="46"
          initial={{ pathLength: 0 }}
          animate={controls}
          style={{ rotate: -90, transformOrigin: '50% 50%' }}
        />
      </svg>
      <div className={`hold-btn-content ${isHolding ? 'holding' : ''}`}>
        {children}
      </div>
    </div>
  );
};

export default HoldButton;

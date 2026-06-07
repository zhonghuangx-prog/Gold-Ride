import React, { useState, useEffect, useRef } from 'react';
import AMapLoader from '@amap/amap-jsapi-loader';
import { Play, Pause, Square, LocateFixed } from 'lucide-react';
import HoldButton from '../components/HoldButton';
import { calculateDistance, formatTime, wgs84togcj02 } from '../utils/geo';
import './Ride.css';

// Set security code for AMap
window._AMapSecurityConfig = {
  securityJsCode: 'e5c5cc15555f98c2c2943b299960ed0d',
};

const Ride = () => {
  const [status, setStatus] = useState('idle'); // idle, riding, paused
  const [distance, setDistance] = useState(0); // in km
  const [elapsedTime, setElapsedTime] = useState(0); // in seconds
  
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const polylineRef = useRef(null);

  const currentPositionRef = useRef(null);
  const pathRef = useRef([]);

  const watchIdRef = useRef(null);
  const timerRef = useRef(null);
  const wakeLockRef = useRef(null);

  const requestWakeLock = async () => {
    try {
      if ('wakeLock' in navigator) {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
        console.log('Wake Lock is active');
      }
    } catch (err) {
      console.error(`${err.name}, ${err.message}`);
    }
  };

  const releaseWakeLock = async () => {
    if (wakeLockRef.current !== null) {
      await wakeLockRef.current.release();
      wakeLockRef.current = null;
      console.log('Wake Lock has been released');
    }
  };

  // Re-acquire WakeLock if page becomes visible again while riding
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (wakeLockRef.current !== null && document.visibilityState === 'visible') {
        await requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Initialize Map
  useEffect(() => {
    AMapLoader.load({
      key: '44a27f2291f27c2dd0967c258b89a666', // Web JS API Key
      version: '2.0',
      plugins: ['AMap.Polyline', 'AMap.Marker'],
    }).then((AMap) => {
      if (!mapContainerRef.current) return;
      
      mapRef.current = new AMap.Map(mapContainerRef.current, {
        zoom: 15,
        center: [116.4074, 39.9042], // Default Beijing
        showLabel: true,
      });

      // Setup custom marker
      const markerContent = '<div class="custom-gold-marker"><div class="gold-dot"></div><div class="gold-pulse"></div></div>';
      
      markerRef.current = new AMap.Marker({
        content: markerContent,
        anchor: 'center',
        offset: new AMap.Pixel(0, 0)
      });
      mapRef.current.add(markerRef.current);

      // Setup Polyline
      polylineRef.current = new AMap.Polyline({
        path: [],
        isOutline: false,
        strokeColor: '#000000',
        strokeWeight: 5,
        strokeOpacity: 0.9,
        lineJoin: 'round',
        lineCap: 'round',
      });
      mapRef.current.add(polylineRef.current);

      // Get initial position
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            const gcj02 = wgs84togcj02(longitude, latitude);
            mapRef.current.setCenter(gcj02);
            markerRef.current.setPosition(gcj02);
            currentPositionRef.current = gcj02;
          },
          (err) => console.error("Geolocation error:", err),
          { enableHighAccuracy: true }
        );
      }
    }).catch((e) => {
      console.error(e);
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.destroy();
      }
    };
  }, []);

  // Timer logic
  useEffect(() => {
    if (status === 'riding') {
      timerRef.current = setInterval(() => {
        setElapsedTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status]);

  // Tracking logic
  useEffect(() => {
    if (status === 'riding') {
      if ('geolocation' in navigator) {
        watchIdRef.current = navigator.geolocation.watchPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            const gcj02 = wgs84togcj02(longitude, latitude);
            
            currentPositionRef.current = gcj02;
            if (markerRef.current) {
              markerRef.current.setPosition(gcj02);
            }
            
            const prevPath = pathRef.current;
            if (prevPath.length > 0) {
              const lastPos = prevPath[prevPath.length - 1];
              // gcj02 is [lng, lat], calculateDistance needs lat, lon
              const dist = calculateDistance(lastPos[1], lastPos[0], gcj02[1], gcj02[0]);
              if (dist > 0.005) { // Only update if moved more than 5 meters
                setDistance(prevDist => prevDist + dist);
                pathRef.current = [...prevPath, gcj02];
                if (polylineRef.current) {
                  polylineRef.current.setPath(pathRef.current);
                }
              }
            } else {
              pathRef.current = [gcj02];
              if (polylineRef.current) {
                polylineRef.current.setPath(pathRef.current);
              }
            }
          },
          (err) => console.error("Watch error:", err),
          { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
        );
      }
    } else {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    }

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [status]);

  const handleStart = async () => {
    if (status === 'idle') {
      pathRef.current = currentPositionRef.current ? [currentPositionRef.current] : [];
      if (polylineRef.current) {
        polylineRef.current.setPath(pathRef.current);
      }
      setDistance(0);
      setElapsedTime(0);
    }
    setStatus('riding');
    await requestWakeLock();
  };

  const handlePause = async () => {
    setStatus('paused');
    await releaseWakeLock();
  };

  const handleEnd = async () => {
    setStatus('idle');
    await releaseWakeLock();
    // Save to history
    if (distance > 0 || elapsedTime > 0) {
      const historyRecord = {
        id: Date.now(),
        date: new Date().toISOString(),
        distance: distance.toFixed(2),
        duration: elapsedTime,
        path: pathRef.current
      };
      const existingHistory = JSON.parse(localStorage.getItem('cycling_history') || '[]');
      localStorage.setItem('cycling_history', JSON.stringify([historyRecord, ...existingHistory]));
    }
    
    // Reset state
    pathRef.current = [];
    if (polylineRef.current) {
      polylineRef.current.setPath([]);
    }
    setDistance(0);
    setElapsedTime(0);
  };

  const handleLocate = () => {
    if (currentPositionRef.current && mapRef.current) {
      mapRef.current.panTo(currentPositionRef.current);
    }
  };

  return (
    <div className="ride-page">
      <div className="map-wrapper">
        <div 
          ref={mapContainerRef} 
          style={{ height: '100%', width: '100%' }}
          className="amap-container-custom"
        />
      </div>

      {/* Top Overlay for Map fading */}
      <div className="map-overlay-top"></div>
      {/* Bottom Overlay for Map fading */}
      <div className="map-overlay-bottom"></div>

      <div className="stats-panel">
        <div className="stat-main gold-gradient-text">
          {distance.toFixed(2)} <span className="stat-unit">km</span>
        </div>
        <div className="stat-sub">
          <div className="stat-item">
            <span className="stat-label">TIME</span>
            <span className="stat-value">{formatTime(elapsedTime)}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">AVG SPEED</span>
            <span className="stat-value">
              {elapsedTime > 0 ? ((distance / (elapsedTime / 3600)).toFixed(1)) : '0.0'} <span className="stat-unit-small">km/h</span>
            </span>
          </div>
        </div>
      </div>

      <button className="locate-btn glass-panel" onClick={handleLocate}>
        <LocateFixed color="var(--accent-gold)" size={24} />
      </button>

      <div className="controls-panel glass-panel">
        {status === 'idle' && (
          <button className="control-btn primary-btn" onClick={handleStart}>
            <Play fill="currentColor" size={28} />
          </button>
        )}

        {status === 'riding' && (
          <div className="active-controls">
            <button className="control-btn secondary-btn" onClick={handlePause}>
              <Pause fill="currentColor" size={24} />
            </button>
            <HoldButton onComplete={handleEnd} className="end-btn-wrapper">
              <Square fill="currentColor" size={20} className="end-icon" />
              <span className="end-text">Hold to End</span>
            </HoldButton>
          </div>
        )}

        {status === 'paused' && (
          <div className="active-controls">
            <button className="control-btn primary-btn" onClick={handleStart}>
              <Play fill="currentColor" size={28} />
            </button>
            <HoldButton onComplete={handleEnd} className="end-btn-wrapper">
              <Square fill="currentColor" size={20} className="end-icon" />
              <span className="end-text">Hold to End</span>
            </HoldButton>
          </div>
        )}
      </div>
    </div>
  );
};

export default Ride;

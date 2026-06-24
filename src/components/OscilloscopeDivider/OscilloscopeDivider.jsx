import { useState, useRef, useEffect } from 'react';
import { useScroll, useTransform } from 'framer-motion';
import './OscilloscopeDivider.css';

function isDarkLogo(url) {
  if (!url) return false;
  if (url.includes('000000') || url.includes('181717')) return true;
  
  const parts = url.split('/');
  const lastPart = parts[parts.length - 1];
  const hexPart = lastPart.split('?')[0];
  
  if (hexPart && hexPart.length === 6) {
    const r = parseInt(hexPart.substring(0, 2), 16);
    const g = parseInt(hexPart.substring(2, 4), 16);
    const b = parseInt(hexPart.substring(4, 6), 16);
    if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
      const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
      return luminance < 80;
    }
  }
  return false;
}

export default function OscilloscopeDivider({ theme, isMobile, skillsData }) {
  const containerRef = useRef(null);
  const pathRef1 = useRef(null);
  const skillRefs = useRef([]);
  
  // Custom Benchtop Generator State
  const [waveType, setWaveType] = useState('sine');
  const [freqMult, setFreqMult] = useState(1.0);
  const [ampMult, setAmpMult] = useState(1.0);
  const [speedMult, setSpeedMult] = useState(1.0);
  const [noise, setNoise] = useState(0.0); // 0.0 (clean) to 1.5 (heavy noise)

  const waveTypeRef = useRef(waveType);
  const freqMultRef = useRef(freqMult);
  const ampMultRef = useRef(ampMult);
  const speedMultRef = useRef(speedMult);
  const noiseRef = useRef(noise);

  useEffect(() => {
    waveTypeRef.current = waveType;
    freqMultRef.current = freqMult;
    ampMultRef.current = ampMult;
    speedMultRef.current = speedMult;
    noiseRef.current = noise;
  }, [waveType, freqMult, ampMult, speedMult, noise]);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });

  const amplitude = useTransform(scrollYProgress, [0, 1], [12, 38]);
  const frequency = useTransform(scrollYProgress, [0, 1], [2.5, 6]);

  const amplitudeRef = useRef(amplitude);
  const frequencyRef = useRef(frequency);
  const isMobileRef = useRef(isMobile);

  useEffect(() => {
    amplitudeRef.current = amplitude;
    frequencyRef.current = frequency;
    isMobileRef.current = isMobile;
  }); // runs on every render to sync refs

  const skills = [];
  const skillIcons = {};

  skillsData.forEach(category => {
    category.items.forEach(item => {
      skills.push(item.name);
      skillIcons[item.name] = item.logoUrl;
    });
  });

  const skillsRef = useRef(skills);
  const skillIconsRef = useRef(skillIcons);

  useEffect(() => {
    skillsRef.current = skills;
    skillIconsRef.current = skillIcons;
  }); // runs on every render to sync refs

  useEffect(() => {
    let animationId;
    let time = 0;

    const updateWave = () => {
      time += 0.035 * speedMultRef.current;
      const rawAmp = amplitudeRef.current.get() * ampMultRef.current;
      // Mathematically scale and clamp amplitude to prevent clipping on the 100px viewBox (midY = 50)
      const amp = Math.min(46, rawAmp * 0.45);
      const freq = frequencyRef.current.get() * freqMultRef.current;
      const type = waveTypeRef.current;
      const noiseVal = noiseRef.current;
      
      const width = 1200;
      const height = 100;
      const midY = height / 2;

      let d1 = `M 0 ${midY}`;

      for (let x = 0; x <= width; x += 10) {
        const angle = (x / width) * Math.PI * freq - time;
        
        let waveVal1 = 0;

        if (type === 'sine') {
          waveVal1 = Math.sin(angle);
        } else if (type === 'square') {
          waveVal1 = Math.sign(Math.sin(angle));
        } else if (type === 'triangle') {
          waveVal1 = (2 / Math.PI) * Math.asin(Math.sin(angle));
        }

        // Apply high-frequency analog noise jitter
        if (noiseVal > 0) {
          const jitter1 = (Math.random() - 0.5) * noiseVal * 1.6;
          waveVal1 += jitter1;
        }

        const y1 = midY + waveVal1 * amp;
        
        d1 += ` L ${x} ${y1}`;
      }

      if (pathRef1.current) pathRef1.current.setAttribute('d', d1);

      // Animate flowing skill elements from left to right
      const currentSkills = skillsRef.current;
      const spacingPct = 14; 
      const totalWidthPct = currentSkills.length * spacingPct;
      // Responsive speed (slower on laptop/desktop screen sizes)
      const speedFactor = isMobileRef.current ? 3.2 : 1.2;
      const flowOffsetPct = (time * speedFactor) % totalWidthPct;

      currentSkills.forEach((skill, i) => {
        const el = skillRefs.current[i];
        if (!el) return;

        const basePosPct = i * spacingPct;
        let posPct = (basePosPct + flowOffsetPct) % totalWidthPct;
        if (posPct < 0) posPct += totalWidthPct;

        let displayPct = posPct;
        if (displayPct >= totalWidthPct - 15) {
          displayPct -= totalWidthPct;
        }

        const isVisible = displayPct >= -15 && displayPct <= 115;

        if (isVisible) {
          const wavePct = Math.max(0, Math.min(100, displayPct));
          const x = (wavePct / 100) * width;
          const angle = (x / width) * Math.PI * freq - time;
          
          let waveVal = 0;
          if (type === 'sine') {
            waveVal = Math.sin(angle);
          } else if (type === 'square') {
            waveVal = Math.sign(Math.sin(angle));
          } else if (type === 'triangle') {
            waveVal = (2 / Math.PI) * Math.asin(Math.sin(angle));
          }

          if (noiseVal > 0) {
            waveVal += (Math.random() - 0.5) * noiseVal * 1.6;
          }

          const y = midY + waveVal * amp;

          const scaleY = 70 / 100;
          const pixelY = (y - midY) * scaleY;

          el.style.left = `${displayPct}%`;
          el.style.transform = `translate(-50%, -50%) translateY(${pixelY}px)`;
          if (el.style.opacity !== '0.85') el.style.opacity = '0.85';
          if (el.style.visibility !== 'visible') el.style.visibility = 'visible';
        } else {
          if (el.style.opacity !== '0') {
            el.style.opacity = '0';
            el.style.visibility = 'hidden';
          }
        }
      });

      animationId = requestAnimationFrame(updateWave);
    };

    animationId = requestAnimationFrame(updateWave);
    return () => cancelAnimationFrame(animationId);
  }, []);

  return (
    <div ref={containerRef} className="oscilloscope-section-container container">
      <div className="signal-generator-panel">
        <div className="panel-header">
          <div className="panel-title">Benchtop Signal Generator</div>
        </div>
        
        <div className="panel-lcd">
          <div className="lcd-grid">
            <div className="lcd-item">
              <span className="lcd-label">FUNC:</span>
              <span className="lcd-val glowing-text">ACTIVE</span>
            </div>
            <div className="lcd-item">
              <span className="lcd-label">FREQ:</span>
              <span className="lcd-val">{(2.5 * freqMult).toFixed(1)} Hz</span>
            </div>
            <div className="lcd-item">
              <span className="lcd-label">AMP:</span>
              <span className="lcd-val">{(12 * ampMult).toFixed(1)} Vpp</span>
            </div>
            <div className="lcd-item">
              <span className="lcd-label">TYPE:</span>
              <span className="lcd-val text-uppercase">{waveType}</span>
            </div>
          </div>
        </div>

        <div className="panel-controls">
          <div className="panel-control-group">
            <label className="control-label">Waveform</label>
            <div className="wave-btn-group">
              {['sine', 'square', 'triangle'].map(type => (
                <button
                  key={type}
                  className={`wave-btn ${waveType === type ? 'active' : ''}`}
                  onClick={() => setWaveType(type)}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="panel-control-group">
            <label className="control-label">Frequency (x{freqMult.toFixed(1)})</label>
            <input
              type="range"
              min="0.2"
              max="2.5"
              step="0.1"
              value={freqMult}
              onChange={(e) => setFreqMult(parseFloat(e.target.value))}
              className="panel-range-slider"
            />
          </div>

          <div className="panel-control-group">
            <label className="control-label">Amplitude (x{ampMult.toFixed(1)})</label>
            <input
              type="range"
              min="0.2"
              max="2.5"
              step="0.1"
              value={ampMult}
              onChange={(e) => setAmpMult(parseFloat(e.target.value))}
              className="panel-range-slider"
            />
          </div>

          <div className="panel-control-group">
            <label className="control-label">EMI Noise Jitter ({(noise * 100).toFixed(0)}%)</label>
            <input
              type="range"
              min="0"
              max="1.5"
              step="0.1"
              value={noise}
              onChange={(e) => setNoise(parseFloat(e.target.value))}
              className="panel-range-slider"
            />
          </div>
        </div>
      </div>

      <div className="oscilloscope-divider">
        <svg viewBox="0 0 1200 100" width="100%" height="70" fill="none" preserveAspectRatio="none">
          <defs>
            <filter id="wave-glow" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="1.2" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>
          
          <path ref={pathRef1} stroke="var(--border-hover)" strokeWidth="2.2" filter="url(#wave-glow)" opacity="0.85" />
        </svg>
        {skills.map((skill, idx) => {
          const iconUrl = skillIcons[skill];
          const isInverted = theme === 'dark' && isDarkLogo(iconUrl);
          return (
            <span
              key={skill}
              ref={el => skillRefs.current[idx] = el}
              className="oscilloscope-floating-icon-card"
              title={skill}
              style={{
                position: 'absolute',
                transform: 'translate(-50%, -50%)',
                pointerEvents: 'auto',
                visibility: 'hidden',
                opacity: 0
              }}
            >
              {iconUrl ? (
                <img 
                  src={iconUrl} 
                  alt={skill} 
                  style={{ 
                    filter: isInverted ? 'invert(1)' : 'none' 
                  }} 
                />
              ) : (
                skill
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}

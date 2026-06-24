import { useState, useRef } from 'react';
import './LEDMatrix.css';

export default function LEDMatrix() {
  const [grid, setGrid] = useState(Array(8).fill().map(() => Array(8).fill(false)));
  const [ledColor, setLedColor] = useState('red'); // 'red', 'green', 'blue', 'amber'
  const isDrawing = useRef(false);
  const drawMode = useRef(true); // true to turn on, false to turn off

  const PRESETS = {
    clear: Array(8).fill().map(() => Array(8).fill(false)),
    heart: [
      [false, false, false, false, false, false, false, false],
      [false, true,  true,  false, false, true,  true,  false],
      [true,  true,  true,  true,  true,  true,  true,  true ],
      [true,  true,  true,  true,  true,  true,  true,  true ],
      [false, true,  true,  true,  true,  true,  true,  false],
      [false, false, true,  true,  true,  true,  false, false],
      [false, false, false, true,  true,  false, false, false],
      [false, false, false, false, false, false, false, false]
    ],
    initials: [
      [true,  true,  true,  false, false,  true,  true,  true ],
      [true,  false, true,  false, true,   false, false, false],
      [true,  true,  true,  false, false,  true,  true,  false],
      [true,  false, false, false, false,  false, true,  true ],
      [true,  false, false, false, true,   true,  true,  true ],
      [false, false, false, false, false,  false, false, false],
      [false, false, false, false, false,  false, false, false],
      [false, false, false, false, false,  false, false, false]
    ],
    eceWave: [
      [false, false, false, false, false, false, false, false],
      [false, false, true,  false, false, false, true,  false],
      [false, true,  false, true,  false, true,  false, true ],
      [true,  false, false, false, true,  false, false, false],
      [false, false, false, false, false, false, false, false],
      [false, false, false, false, false, false, false, false],
      [false, false, false, false, false, false, false, false],
      [false, false, false, false, false, false, false, false]
    ]
  };

  const applyPreset = (presetName) => {
    if (PRESETS[presetName]) {
      setGrid(PRESETS[presetName]);
    }
  };

  const invertGrid = () => {
    setGrid(prev => prev.map(row => row.map(cell => !cell)));
  };

  const handleCellInteraction = (row, col) => {
    setGrid(prev => {
      const next = prev.map(r => [...r]);
      next[row][col] = drawMode.current;
      return next;
    });
  };

  const handleMouseDown = (row, col, e) => {
    e.preventDefault();
    isDrawing.current = true;
    drawMode.current = !grid[row][col];
    handleCellInteraction(row, col);
  };

  const handleMouseEnter = (row, col) => {
    if (isDrawing.current) {
      handleCellInteraction(row, col);
    }
  };

  const handleGlobalMouseUp = () => {
    isDrawing.current = false;
  };

  // Touch Support for Mobile Drawing
  const handleTouchStart = (row, col, e) => {
    isDrawing.current = true;
    drawMode.current = !grid[row][col];
    handleCellInteraction(row, col);
  };

  const handleTouchMove = (e) => {
    if (!isDrawing.current) return;
    const touch = e.touches[0];
    const element = document.elementFromPoint(touch.clientX, touch.clientY);
    if (!element) return;
    
    const row = element.getAttribute('data-row');
    const col = element.getAttribute('data-col');
    if (row !== null && col !== null) {
      handleCellInteraction(parseInt(row), parseInt(col));
    }
  };

  const handleTouchEnd = () => {
    isDrawing.current = false;
  };

  return (
    <div 
      className="led-matrix-wrapper"
      onMouseUp={handleGlobalMouseUp}
      onMouseLeave={handleGlobalMouseUp}
    >
      <div className="led-matrix-container">
        {/* Hardware Module Pins Header */}
        <div className="matrix-pins pin-top">
          {['VCC', 'GND', 'DIN', 'CS', 'CLK'].map((pin, i) => (
            <div key={i} className="pin-item">
              <span className="pin-label">{pin}</span>
              <div className="pin-connector"></div>
            </div>
          ))}
        </div>

        {/* LED 8x8 Grid */}
        <div className="led-matrix-grid">
          {grid.map((row, rIdx) => (
            <div className="matrix-row" key={rIdx}>
              {row.map((cell, cIdx) => (
                <div
                  key={cIdx}
                  data-row={rIdx}
                  data-col={cIdx}
                  className={`matrix-led ${cell ? 'active' : ''} color-${ledColor}`}
                  onMouseDown={(e) => handleMouseDown(rIdx, cIdx, e)}
                  onMouseEnter={() => handleMouseEnter(rIdx, cIdx)}
                  onTouchStart={(e) => handleTouchStart(rIdx, cIdx, e)}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                >
                  <div className="led-diode"></div>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Hardware Module Pins Footer */}
        <div className="matrix-pins pin-bottom">
          {['VCC', 'GND', 'DOUT', 'CS', 'CLK'].map((pin, i) => (
            <div key={i} className="pin-item">
              <div className="pin-connector"></div>
              <span className="pin-label">{pin}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Control Console */}
      <div className="matrix-control-console">
        <h4 className="console-title">MAX7219 Display Lab</h4>
        <p className="console-subtitle">Draw on the matrix grid or select function presets to simulate LED logic.</p>

        {/* Color Select */}
        <div className="console-section">
          <label className="console-label">LED Emission Color</label>
          <div className="color-btn-group">
            {['red', 'green', 'blue', 'amber'].map(color => (
              <button
                key={color}
                onClick={() => setLedColor(color)}
                className={`color-select-btn color-${color} ${ledColor === color ? 'active' : ''}`}
                title={`Select ${color} emission`}
              >
                {color}
              </button>
            ))}
          </div>
        </div>

        {/* Preset Select */}
        <div className="console-section">
          <label className="console-label">Function Presets</label>
          <div className="presets-btn-grid">
            <button className="preset-btn" onClick={() => applyPreset('initials')}>Initials (P.S.)</button>
            <button className="preset-btn" onClick={() => applyPreset('eceWave')}>ECE Wave</button>
            <button className="preset-btn" onClick={() => applyPreset('heart')}>Pulsing Heart</button>
            <button className="preset-btn" onClick={invertGrid}>Invert Logic</button>
            <button className="preset-btn btn-danger" onClick={() => applyPreset('clear')}>Clear Matrix</button>
          </div>
        </div>
      </div>
    </div>
  );
}

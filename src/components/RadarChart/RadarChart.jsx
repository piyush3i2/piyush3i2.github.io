import { useState } from 'react';
import './RadarChart.css';

const projectRadarFocus = {
  "Custom-Dev-Board": { "Hardware Design": 95, "Embedded C/C++": 90, "IoT & Wireless": 85, "Signal Processing": 30, "Analog Circuits": 75, "Python (SciPy/DSP)": 20 },
  "DIY-Optical-SpO-Heart-Rate-Sensor": { "Hardware Design": 80, "Embedded C/C++": 85, "IoT & Wireless": 50, "Signal Processing": 95, "Analog Circuits": 90, "Python (SciPy/DSP)": 40 },
  "microPad": { "Hardware Design": 70, "Embedded C/C++": 75, "IoT & Wireless": 60, "Signal Processing": 20, "Analog Circuits": 40, "Python (SciPy/DSP)": 95 }
};

const radarAxes = [
  { name: "Hardware Design", key: "Hardware Design" },
  { name: "Embedded C/C++", key: "Embedded C/C++" },
  { name: "IoT & Wireless", key: "IoT & Wireless" },
  { name: "Signal Processing", key: "Signal Processing" },
  { name: "Analog Circuits", key: "Analog Circuits" },
  { name: "Python (SciPy/DSP)", key: "Python (SciPy/DSP)" }
];

const coreSkillsFocus = {
  "Hardware Design": 90,
  "Embedded C/C++": 90,
  "IoT & Wireless": 80,
  "Signal Processing": 85,
  "Analog Circuits": 80,
  "Python (SciPy/DSP)": 85
};

export function RadarChart({ activeProject }) {
  const [hoveredAxis, setHoveredAxis] = useState(null);

  const cx = 200;
  const cy = 200;
  const r = 130;
  const axesCount = radarAxes.length;

  const getCoordinates = (values) => {
    return radarAxes.map((axis, i) => {
      const angle = (i * 2 * Math.PI) / axesCount - Math.PI / 2;
      const val = values[axis.key] || 0;
      const x = cx + r * (val / 100) * Math.cos(angle);
      const y = cy + r * (val / 100) * Math.sin(angle);
      return { x, y, name: axis.name, val };
    });
  };

  const coreCoords = getCoordinates(coreSkillsFocus);
  const corePointsStr = coreCoords.map(p => `${p.x},${p.y}`).join(' ');

  let projectCoords = null;
  let projectPointsStr = '';
  if (activeProject && projectRadarFocus[activeProject]) {
    projectCoords = getCoordinates(projectRadarFocus[activeProject]);
    projectPointsStr = projectCoords.map(p => `${p.x},${p.y}`).join(' ');
  }

  const gridLevels = [25, 50, 75, 100];

  const axisSkillsList = {
    "Hardware Design": ["PCB Design (KiCad)", "Altium Designer", "Schematic Capture", "Gerber Verification", "Power Supply Routing"],
    "Embedded C/C++": ["RP2040 Microcontrollers", "ESP32 Firmware", "Bare-metal Programming", "Memory-efficient Coding"],
    "IoT & Wireless": ["Wi-Fi & Bluetooth integration", "MQTT & HTTP Protocols", "UART / SPI / I2C Buses", "Client-Server Telemetry"],
    "Signal Processing": ["PPG Sensor Algorithms", "Digital Filter Design", "Analog Conditioning", "Frequency Analysis"],
    "Analog Circuits": ["Simulation (LTspice)", "Op-Amp Signal Conditioning", "ADC & DAC Conversion", "Passive Filter Networks"],
    "Python (SciPy/DSP)": ["Data Visualization", "SciPy Signal Processing", "Automation Scripts", "Hardware Validation Frameworks"]
  };

  return (
    <div className="radar-chart-wrapper">
      <svg className="radar-svg" viewBox="0 0 400 400">
        {gridLevels.map((level, i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={r * (level / 100)}
            className="radar-grid-circle"
          />
        ))}
        {gridLevels.map((level, i) => {
          const angle = -Math.PI / 2;
          const x = cx + r * (level / 100) * Math.cos(angle);
          const y = cy + r * (level / 100) * Math.sin(angle);
          return (
            <text
              key={`label-${i}`}
              x={x + 8}
              y={y + 4}
              fill="var(--text-secondary)"
              fontSize="9px"
              fontFamily="monospace"
            >
              {level}%
            </text>
          );
        })}

        {radarAxes.map((axis, i) => {
          const angle = (i * 2 * Math.PI) / axesCount - Math.PI / 2;
          const xLine = cx + r * Math.cos(angle);
          const yLine = cy + r * Math.sin(angle);
          const xLabel = cx + (r + 25) * Math.cos(angle);
          const yLabel = cy + (r + 12) * Math.sin(angle);

          return (
            <g key={i}>
              <line
                x1={cx}
                y1={cy}
                x2={xLine}
                y2={yLine}
                className="radar-grid-line"
              />
              <text
                x={xLabel}
                y={yLabel}
                className="radar-axis-label"
              >
                {axis.name}
              </text>
            </g>
          );
        })}

        <polygon
          points={corePointsStr}
          className={projectCoords ? "radar-polygon-filled" : "radar-polygon-highlight"}
        />

        {projectCoords && (
          <polygon
            points={projectPointsStr}
            className="radar-polygon-highlight"
            style={{ stroke: '#f59e0b', fill: 'rgba(245, 158, 11, 0.15)' }}
          />
        )}

        {coreCoords.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={4.5}
            className="radar-data-point"
            onMouseEnter={() => setHoveredAxis(p.name)}
            onMouseLeave={() => setHoveredAxis(null)}
          />
        ))}
      </svg>

      <div style={{ marginTop: '1rem', minHeight: '75px', width: '100%', textAlign: 'left', padding: '0 0.5rem' }}>
        {hoveredAxis ? (
          <div>
            <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--accent-color)' }}>
              {hoveredAxis} Proficiency: {coreSkillsFocus[hoveredAxis]}%
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              {axisSkillsList[hoveredAxis].join(' • ')}
            </div>
          </div>
        ) : activeProject ? (
          <div>
            <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: '#f59e0b' }}>
              {activeProject} Focus Area
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Showing target tech stack weights relative to your core proficiencies.
            </div>
          </div>
        ) : (
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Hover over any axis point to view specific core skills.
          </div>
        )}
      </div>

      <div className="radar-legend">
        {activeProject && (
          <div className="legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#f59e0b' }}></span>
            <span>Project Focus</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function TechStackConfigurator({ activeProject, setActiveProject, projects }) {
  return (
    <div className="tech-configurator-card">
      <h3 className="configurator-title">Architect Configurator</h3>
      <p className="configurator-desc">
        Click a repository to map its engineering dependencies and highlight specific skill integrations on the Radar Chart.
      </p>
      <div className="configurator-projects-list">
        {projects.filter(project => project.title !== "IITGN.AI").map((project, idx) => (
          <div
            key={idx}
            className={`configurator-project-item ${activeProject === project.title ? 'active' : ''}`}
            onClick={() => setActiveProject(activeProject === project.title ? null : project.title)}
          >
            <div>
              <div className="configurator-project-name">{project.title}</div>
              <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                {project.stack.slice(0, 3).map((s, i) => (
                  <span key={i} style={{ fontSize: '0.65rem', background: 'rgba(255,255,255,0.04)', padding: '1px 5px', borderRadius: '4px', color: 'var(--text-secondary)' }}>{s}</span>
                ))}
                {project.stack.length > 3 && <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)' }}>+{project.stack.length - 3} more</span>}
              </div>
            </div>
            <div className="configurator-project-tag">
              {project.title.includes('Board') ? 'Hardware' : project.title.includes('Sensor') ? 'Signals' : 'Script'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

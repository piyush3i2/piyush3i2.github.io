import { useState, useEffect } from 'react';
import './GithubExplorer.css';

export default function GithubExplorer() {
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('All');

  useEffect(() => {
    let active = true;
    fetch('https://api.github.com/users/piyush3i2/repos?sort=updated&per_page=100')
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch');
        return res.json();
      })
      .then(data => {
        if (active) {
          const sorted = data
            .filter(r => !r.fork)
            .sort((a, b) => b.stargazers_count - a.stargazers_count);
          setRepos(sorted);
          setLoading(false);
        }
      })
      .catch(err => {
        console.warn('GitHub API failed, loading local fallback repos', err);
        if (active) {
          setLoading(false);
          setRepos([
            { name: 'Custom-Dev-Board', description: 'A custom development board combining Raspberry Pi RP2040 and Espressif ESP32 microcontrollers on a single PCB for IoT applications.', html_url: 'https://github.com/piyush3i2/Custom-Dev-Board', language: 'C++', stargazers_count: 5, forks_count: 1 },
            { name: 'DIY-Optical-SpO-Heart-Rate-Sensor', description: 'DIY pulse oximeter that measures blood oxygen saturation and heart rate using red and infrared LEDs and optical PPG signals.', html_url: 'https://github.com/piyush3i2/DIY-Optical-SpO-Heart-Rate-Sensor', language: 'C++', stargazers_count: 4, forks_count: 0 },
            { name: 'microPad', description: 'A macropad integration script and automation tool for improving productivity and hardware interfacing.', html_url: 'https://github.com/piyush3i2/microPad', language: 'Python', stargazers_count: 3, forks_count: 0 }
          ]);
        }
      });
    return () => { active = false; };
  }, []);

  const languages = ['All', ...new Set(repos.map(r => r.language).filter(Boolean))];

  const filteredRepos = repos.filter(repo => {
    const matchesSearch = repo.name.toLowerCase().includes(search.toLowerCase()) ||
      (repo.description && repo.description.toLowerCase().includes(search.toLowerCase()));
    const matchesLanguage = selectedLanguage === 'All' || repo.language === selectedLanguage;
    return matchesSearch && matchesLanguage;
  });

  return (
    <div className="github-explorer-section">
      <div className="explorer-header">
        <h3 className="explorer-title">Public Repository Explorer</h3>
        <p className="explorer-desc">Search, filter, and review live repository telemetry from my GitHub account.</p>
      </div>

      <div className="explorer-controls">
        <input
          type="text"
          placeholder="Search repositories..."
          className="explorer-search-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="explorer-lang-select"
          value={selectedLanguage}
          onChange={(e) => setSelectedLanguage(e.target.value)}
        >
          {languages.map(lang => (
            <option key={lang} value={lang}>{lang}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="explorer-loader">Synchronizing telemetry from api.github.com...</div>
      ) : (
        <div className="github-explorer-grid">
          {filteredRepos.map(repo => (
            <a
              href={repo.html_url}
              target="_blank"
              rel="noreferrer"
              className="repo-card"
              key={repo.name}
            >
              <div className="repo-card-header">
                <h4 className="repo-card-name">{repo.name}</h4>
                {repo.language && <span className="repo-lang-badge">{repo.language}</span>}
              </div>
              <p className="repo-card-desc">{repo.description || "No description provided."}</p>
              <div className="repo-card-stats">
                <span className="repo-stat-item">★ {repo.stargazers_count}</span>
                <span className="repo-stat-item">⌥ {repo.forks_count}</span>
              </div>
            </a>
          ))}
          {filteredRepos.length === 0 && (
            <div className="explorer-no-results">No public repositories match your search filters.</div>
          )}
        </div>
      )}
    </div>
  );
}

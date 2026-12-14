import { RELEASE_NOTES } from '../data/releaseNotes';

export default function ReleaseNotes({ onClose }) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="release-notes-title"
      onClick={onClose}
    >
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h2 id="release-notes-title" className="panel-title">
            {RELEASE_NOTES.version} Release Notes
          </h2>
          <button type="button" className="px-btn sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="modal-body">
          <div className="notes-card" style={{ background: '#fff9f0' }}>
            <strong style={{ fontSize: '0.96rem' }}>{RELEASE_NOTES.subtitle}</strong>
          </div>

          <div className="notes-card">
            <h3>New Features</h3>
            <ul>
              {RELEASE_NOTES.newFeatures.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="notes-card">
            <h3>Bug Fixes</h3>
            <ul>
              {RELEASE_NOTES.bugFixes.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="notes-card">
            <h3>Known Issues</h3>
            <ul>
              {RELEASE_NOTES.knownIssues.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

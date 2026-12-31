interface StatusBarProps {
  wordCount: number;
  charCount: number;
  readingTimeMinutes: number;
  zoom: number;
  onZoomChange: (zoom: number) => void;
}

const ZOOM_LEVELS = [75, 90, 100, 125, 150];

export function StatusBar({
  wordCount,
  charCount,
  readingTimeMinutes,
  zoom,
  onZoomChange,
}: StatusBarProps) {
  return (
    <footer className="status-bar">
      <div className="status-stats">
        <span>{wordCount} words</span>
        <span>{charCount} characters</span>
        <span>
          {readingTimeMinutes === 0 ? '0 min read' : `${readingTimeMinutes} min read`}
        </span>
      </div>

      <div className="zoom-control">
        <label htmlFor="zoom-select">Zoom</label>
        <select
          id="zoom-select"
          className="toolbar-select"
          value={zoom}
          onChange={(event) => onZoomChange(Number(event.target.value))}
        >
          {ZOOM_LEVELS.map((level) => (
            <option key={level} value={level}>
              {level}%
            </option>
          ))}
        </select>
      </div>
    </footer>
  );
}

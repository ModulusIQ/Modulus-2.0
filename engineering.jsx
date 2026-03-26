import { useState, useRef, useEffect, useCallback } from "react";

// Bid scope master list
const BID_SCOPE = [
  { id: "B1", label: "Base Cabinet", width: 36, depth: 24, height: 34.5, doors: 2 },
  { id: "B2", label: "Base Cabinet", width: 30, depth: 24, height: 34.5, doors: 2 },
  { id: "B3", label: "Sink Base", width: 36, depth: 24, height: 34.5, doors: 2 },
  { id: "B4", label: "Base Cabinet", width: 24, depth: 24, height: 34.5, doors: 1 },
  { id: "U1", label: "Upper Cabinet", width: 36, depth: 12, height: 30, doors: 2 },
  { id: "U2", label: "Upper Cabinet", width: 30, depth: 12, height: 30, doors: 2 },
  { id: "U3", label: "Upper Cabinet", width: 24, depth: 12, height: 30, doors: 1 },
  { id: "U4", label: "Upper Cabinet", width: 18, depth: 12, height: 30, doors: 1 },
  { id: "T1", label: "Tall Pantry", width: 24, depth: 24, height: 84, doors: 2 },
  { id: "T2", label: "Tall Utility", width: 18, depth: 24, height: 84, doors: 1 },
  { id: "DB1", label: "Drawer Bank", width: 18, depth: 24, height: 34.5, doors: 0 },
  { id: "DB2", label: "Drawer Bank", width: 24, depth: 24, height: 34.5, doors: 0 },
];

const STATUSES = {
  none: { color: "#546e7a", label: "Unreviewed", bg: "#263238" },
  rfi: { color: "#ef5350", label: "Waiting on RFI", bg: "#3e1f1f" },
  field: { color: "#ffc107", label: "Field Dims Needed", bg: "#3e3518" },
  ready: { color: "#4caf50", label: "Ready for Production", bg: "#1e3a1e" },
};

// 3D Cabinet Renderer using canvas
function Cabinet3D({ w, d, h }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const cw = canvas.width;
    const ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    // Normalize dims for display
    const maxDim = Math.max(w, d, h);
    const scale = 140 / maxDim;
    const sw = w * scale;
    const sd = d * scale;
    const sh = h * scale;

    // Iso projection offsets
    const isoX = 0.7;
    const isoY = 0.35;
    const ox = cw / 2 - sw / 2 + sd * isoX / 2;
    const oy = ch / 2 + sh / 2 - 10;

    // Front face
    ctx.fillStyle = "#4a6274";
    ctx.strokeStyle = "#1a2a36";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + sw, oy);
    ctx.lineTo(ox + sw, oy - sh);
    ctx.lineTo(ox, oy - sh);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top face
    ctx.fillStyle = "#5e7a8a";
    ctx.beginPath();
    ctx.moveTo(ox, oy - sh);
    ctx.lineTo(ox + sw, oy - sh);
    ctx.lineTo(ox + sw + sd * isoX, oy - sh - sd * isoY);
    ctx.lineTo(ox + sd * isoX, oy - sh - sd * isoY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right face
    ctx.fillStyle = "#3a5264";
    ctx.beginPath();
    ctx.moveTo(ox + sw, oy);
    ctx.lineTo(ox + sw + sd * isoX, oy - sd * isoY);
    ctx.lineTo(ox + sw + sd * isoX, oy - sh - sd * isoY);
    ctx.lineTo(ox + sw, oy - sh);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Door lines on front face
    ctx.strokeStyle = "#2a3e4e";
    ctx.lineWidth = 1;
    const doorGap = 2;
    const doorTop = oy - sh + 8;
    const doorBot = oy - 6;
    if (w >= 28) {
      // two doors
      const mid = ox + sw / 2;
      ctx.strokeRect(ox + doorGap + 3, doorTop, sw / 2 - doorGap * 2, doorBot - doorTop);
      ctx.strokeRect(mid + doorGap, doorTop, sw / 2 - doorGap * 2 - 3, doorBot - doorTop);
    } else {
      ctx.strokeRect(ox + doorGap + 3, doorTop, sw - doorGap * 2 - 6, doorBot - doorTop);
    }

    // Dimension labels
    ctx.fillStyle = "#90caf9";
    ctx.font = "bold 11px 'SF Mono', Consolas, monospace";
    ctx.textAlign = "center";
    // Width
    ctx.fillText(`${w}"`, ox + sw / 2, oy + 18);
    // Height
    ctx.save();
    ctx.translate(ox - 14, oy - sh / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(`${h}"`, 0, 0);
    ctx.restore();
    // Depth
    ctx.save();
    ctx.translate(ox + sw + sd * isoX / 2 + 14, oy - sd * isoY / 2 - 4);
    ctx.rotate(-0.46);
    ctx.fillText(`${d}"`, 0, 0);
    ctx.restore();
  }, [w, d, h]);

  return <canvas ref={canvasRef} width={360} height={300} style={{ width: "100%", maxWidth: 360, height: "auto" }} />;
}

// Dim Editor
function DimInput({ label, value, onChange }) {
  const [editing, setEditing] = useState(false);
  const [temp, setTemp] = useState(String(value));

  const commit = () => {
    const n = parseFloat(temp);
    if (!isNaN(n) && n > 0 && n < 200) onChange(n);
    else setTemp(String(value));
    setEditing(false);
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <span style={{ fontSize: 11, color: "#78909c", width: 14, textAlign: "right" }}>{label}</span>
      <button onClick={() => onChange(Math.max(1, value - 0.5))} style={btnSmall}>−</button>
      {editing ? (
        <input
          autoFocus
          value={temp}
          onChange={e => setTemp(e.target.value)}
          onBlur={commit}
          onKeyDown={e => e.key === "Enter" && commit()}
          style={{ ...dimBox, background: "#1a2f3f", border: "1px solid #4fc3f7", outline: "none" }}
        />
      ) : (
        <div onClick={() => { setEditing(true); setTemp(String(value)); }} style={dimBox}>
          {value}"
        </div>
      )}
      <button onClick={() => onChange(value + 0.5)} style={btnSmall}>+</button>
    </div>
  );
}

const btnSmall = {
  width: 22, height: 22, border: "1px solid #37474f", borderRadius: 3,
  background: "#1e2d3a", color: "#90caf9", fontSize: 13, cursor: "pointer",
  display: "flex", alignItems: "center", justifyContent: "center", padding: 0,
};

const dimBox = {
  width: 52, height: 22, background: "#0d1b2a", border: "1px solid #37474f",
  borderRadius: 3, color: "#e0e0e0", fontSize: 12, textAlign: "center",
  fontFamily: "'SF Mono', Consolas, monospace", cursor: "pointer",
  display: "flex", alignItems: "center", justifyContent: "center",
};

// Production Report
function ProductionReport({ queue, onClose }) {
  const totalVol = queue.reduce((s, c) => s + (c.width * c.depth * c.height) / 1728, 0);
  const totalDoors = queue.reduce((s, c) => s + c.doors, 0);
  const modified = queue.filter(c => c.widthOrig !== c.width || c.depthOrig !== c.depth || c.heightOrig !== c.height);

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
      <div style={{ background: "#1a2636", border: "1px solid #37474f", borderRadius: 8, padding: 24, width: 480, maxHeight: "80vh", overflow: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, color: "#4caf50", margin: 0 }}>Production Report</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#78909c", fontSize: 18, cursor: "pointer" }}>✕</button>
        </div>
        <div style={{ display: "flex", gap: 20, marginBottom: 16 }}>
          <div style={{ background: "#0d1b2a", borderRadius: 6, padding: 12, flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: 22, color: "#e0e0e0", fontWeight: 700 }}>{queue.length}</div>
            <div style={{ fontSize: 11, color: "#78909c" }}>Total Cabinets</div>
          </div>
          <div style={{ background: "#0d1b2a", borderRadius: 6, padding: 12, flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: 22, color: "#e0e0e0", fontWeight: 700 }}>{totalDoors}</div>
            <div style={{ fontSize: 11, color: "#78909c" }}>Total Doors</div>
          </div>
          <div style={{ background: "#0d1b2a", borderRadius: 6, padding: 12, flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: 22, color: "#e0e0e0", fontWeight: 700 }}>{totalVol.toFixed(1)}</div>
            <div style={{ fontSize: 11, color: "#78909c" }}>Cu. Ft.</div>
          </div>
        </div>
        {modified.length > 0 && (
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, color: "#ffc107", fontWeight: 600, marginBottom: 6 }}>⚠ Modified from Bid Dims</div>
            {modified.map(c => (
              <div key={c.id} style={{ fontSize: 11, color: "#b0bec5", fontFamily: "monospace", marginBottom: 3 }}>
                {c.id}: {c.widthOrig}×{c.depthOrig}×{c.heightOrig} → {c.width}×{c.depth}×{c.height}
              </div>
            ))}
          </div>
        )}
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #37474f" }}>
              <th style={thStyle}>ID</th><th style={thStyle}>Type</th><th style={thStyle}>W</th><th style={thStyle}>D</th><th style={thStyle}>H</th><th style={thStyle}>Doors</th>
            </tr>
          </thead>
          <tbody>
            {queue.map(c => (
              <tr key={c.id} style={{ borderBottom: "1px solid #1e2d3a" }}>
                <td style={tdStyle}>{c.id}</td><td style={tdStyle}>{c.label}</td>
                <td style={tdStyle}>{c.width}"</td><td style={tdStyle}>{c.depth}"</td><td style={tdStyle}>{c.height}"</td>
                <td style={tdStyle}>{c.doors}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const thStyle = { textAlign: "left", padding: "6px 8px", color: "#78909c", fontWeight: 600 };
const tdStyle = { padding: "5px 8px", color: "#cfd8dc" };

// Main App
export default function Engineering() {
  const [queue, setQueue] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showImport, setShowImport] = useState(false);
  const [showReport, setShowReport] = useState(false);

  const importedIds = new Set(queue.map(c => c.id));
  const sel = queue.find(c => c.id === selected);
  const allReady = queue.length > 0 && queue.every(c => c.status === "ready");

  const counts = { none: 0, rfi: 0, field: 0, ready: 0 };
  queue.forEach(c => counts[c.status]++);

  const importCab = (cab) => {
    if (importedIds.has(cab.id)) return;
    const newCab = { ...cab, status: "none", widthOrig: cab.width, depthOrig: cab.depth, heightOrig: cab.height };
    setQueue(prev => [...prev, newCab]);
    setSelected(cab.id);
    setShowImport(false);
  };

  const setStatus = (status) => {
    if (!selected) return;
    setQueue(prev => prev.map(c => c.id === selected ? { ...c, status } : c));
  };

  const updateDim = (dim, val) => {
    if (!selected) return;
    setQueue(prev => prev.map(c => c.id === selected ? { ...c, [dim]: val } : c));
  };

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "'JetBrains Mono', 'SF Mono', Consolas, monospace", background: "#0d1520", color: "#cfd8dc" }}>

      {/* Left Sidebar — Queue */}
      <div style={{ width: 240, borderRight: "1px solid #1e2d3a", display: "flex", flexDirection: "column", flexShrink: 0 }}>
        <div style={{ padding: "12px 14px", borderBottom: "1px solid #1e2d3a", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#90caf9", letterSpacing: 1 }}>ENG QUEUE</span>
          <button onClick={() => setShowImport(true)} style={{ background: "#0f3460", border: "1px solid #1a4a8a", borderRadius: 4, color: "#90caf9", fontSize: 11, padding: "4px 10px", cursor: "pointer", fontWeight: 600 }}>+ Import</button>
        </div>

        <div style={{ flex: 1, overflow: "auto", padding: 6 }}>
          {queue.length === 0 && (
            <div style={{ padding: 20, textAlign: "center", color: "#455a64", fontSize: 12 }}>
              No cabinets in queue.<br />Click <span style={{ color: "#90caf9" }}>+ Import</span> to start.
            </div>
          )}
          {queue.map(c => {
            const st = STATUSES[c.status];
            const isSel = c.id === selected;
            return (
              <div
                key={c.id}
                onClick={() => setSelected(c.id)}
                style={{
                  display: "flex", alignItems: "center", gap: 8, padding: "8px 10px",
                  borderRadius: 5, marginBottom: 2, cursor: "pointer",
                  background: isSel ? "#162a3a" : "transparent",
                  border: isSel ? "1px solid #1a4a8a" : "1px solid transparent",
                }}
              >
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: st.color, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: isSel ? "#e0e0e0" : "#90a4ae" }}>{c.id}</div>
                  <div style={{ fontSize: 10, color: "#546e7a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.label}</div>
                </div>
                <span style={{ fontSize: 9, color: "#546e7a" }}>{c.width}×{c.depth}×{c.height}</span>
              </div>
            );
          })}
        </div>

        {/* Scoreboard */}
        <div style={{ borderTop: "1px solid #1e2d3a", padding: "10px 14px" }}>
          <div style={{ fontSize: 10, color: "#546e7a", marginBottom: 6, fontWeight: 600, letterSpacing: 0.5 }}>STATUS</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
            {Object.entries(STATUSES).map(([key, s]) => (
              <div key={key} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: s.color }} />
                <span style={{ fontSize: 10, color: "#78909c" }}>{counts[key]}</span>
                <span style={{ fontSize: 9, color: "#455a64" }}>{s.label.split(" ")[0]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Area */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>

        {/* Toolbar */}
        <div style={{ padding: "8px 16px", borderBottom: "1px solid #1e2d3a", display: "flex", alignItems: "center", gap: 10, background: "#0f1a28" }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: "#e94560", letterSpacing: 1 }}>ENG</span>
          <span style={{ fontSize: 11, color: "#455a64" }}>v1.2</span>
          <div style={{ width: 1, height: 20, background: "#1e2d3a", margin: "0 4px" }} />

          {sel && Object.entries(STATUSES).filter(([k]) => k !== "none").map(([key, s]) => (
            <button
              key={key}
              onClick={() => setStatus(key)}
              style={{
                padding: "5px 12px", borderRadius: 4, fontSize: 11, fontWeight: 600, cursor: "pointer",
                background: sel.status === key ? s.color : "transparent",
                color: sel.status === key ? "#0d1520" : s.color,
                border: `1px solid ${s.color}`,
                opacity: sel.status === key ? 1 : 0.7,
              }}
            >
              {s.label}
            </button>
          ))}

          {!sel && <span style={{ fontSize: 11, color: "#455a64" }}>Select a cabinet to set status</span>}

          <div style={{ marginLeft: "auto" }} />

          {allReady && (
            <button
              onClick={() => setShowReport(true)}
              style={{
                padding: "6px 16px", borderRadius: 4, fontSize: 12, fontWeight: 700, cursor: "pointer",
                background: "#4caf50", color: "#0d1520", border: "none",
                animation: "pulse 2s infinite",
              }}
            >
              Production Report
            </button>
          )}
        </div>

        {/* Viewer */}
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
          {sel ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
              <div style={{ background: STATUSES[sel.status].bg, borderRadius: 10, padding: "20px 30px", border: `1px solid ${STATUSES[sel.status].color}22` }}>
                <Cabinet3D w={sel.width} d={sel.depth} h={sel.height} />
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, color: "#e0e0e0" }}>
                {sel.id} — {sel.label}
              </div>
              <div style={{ display: "flex", gap: 16 }}>
                <DimInput label="W" value={sel.width} onChange={v => updateDim("width", v)} />
                <DimInput label="D" value={sel.depth} onChange={v => updateDim("depth", v)} />
                <DimInput label="H" value={sel.height} onChange={v => updateDim("height", v)} />
              </div>
              <div style={{ fontSize: 11, color: STATUSES[sel.status].color, fontWeight: 600 }}>
                ● {STATUSES[sel.status].label}
              </div>
              {(sel.widthOrig !== sel.width || sel.depthOrig !== sel.depth || sel.heightOrig !== sel.height) && (
                <div style={{ fontSize: 10, color: "#ffc107" }}>
                  Modified from bid: {sel.widthOrig}×{sel.depthOrig}×{sel.heightOrig}
                </div>
              )}
            </div>
          ) : (
            <div style={{ textAlign: "center", color: "#37474f" }}>
              <div style={{ fontSize: 48, marginBottom: 8 }}>⬡</div>
              <div style={{ fontSize: 13 }}>Import cabinets and select one to begin engineering review</div>
            </div>
          )}
        </div>
      </div>

      {/* Import Modal */}
      {showImport && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "#1a2636", border: "1px solid #37474f", borderRadius: 8, padding: 20, width: 360, maxHeight: "70vh", overflow: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 14, color: "#90caf9" }}>Import from Bid Scope</h3>
              <button onClick={() => setShowImport(false)} style={{ background: "none", border: "none", color: "#78909c", fontSize: 16, cursor: "pointer" }}>✕</button>
            </div>
            {BID_SCOPE.map(cab => {
              const done = importedIds.has(cab.id);
              return (
                <div
                  key={cab.id}
                  onClick={() => !done && importCab(cab)}
                  style={{
                    display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
                    marginBottom: 4, borderRadius: 5, cursor: done ? "default" : "pointer",
                    border: done ? "1px solid #2a3a55" : "1px solid rgba(76,175,80,0.2)",
                    background: done ? "#0d1520" : "#0d1b2a",
                    opacity: done ? 0.4 : 1,
                  }}
                >
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: done ? "#37474f" : "#4caf50", flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "#cfd8dc" }}>{cab.id} — {cab.label}</div>
                    <div style={{ fontSize: 10, color: "#546e7a" }}>{cab.width}"W × {cab.depth}"D × {cab.height}"H • {cab.doors} door{cab.doors !== 1 ? "s" : ""}</div>
                  </div>
                  <span style={{ fontSize: 10, color: done ? "#37474f" : "#4caf50", fontWeight: 600 }}>{done ? "ADDED" : "IMPORT"}</span>
                </div>
              );
            })}
            <button
              onClick={() => {
                BID_SCOPE.forEach(cab => { if (!importedIds.has(cab.id)) importCab(cab); });
              }}
              style={{ marginTop: 10, width: "100%", padding: 8, background: "#0f3460", border: "1px solid #1a4a8a", borderRadius: 6, color: "#90caf9", fontSize: 12, cursor: "pointer", fontWeight: 600 }}
            >
              Import All
            </button>
          </div>
        </div>
      )}

      {showReport && <ProductionReport queue={queue} onClose={() => setShowReport(false)} />}

      <style>{`
        @keyframes pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(76,175,80,0.4); }
          50% { box-shadow: 0 0 12px 4px rgba(76,175,80,0.2); }
        }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #0d1520; }
        ::-webkit-scrollbar-thumb { background: #1e2d3a; border-radius: 3px; }
      `}</style>
    </div>
  );
}

import { useState, useRef, useCallback, useEffect } from "react";

const PAGE_W = 560;
const PAGE_H = 620;

const STATUSES = {
  red: {
    fill: "rgba(229,57,53,0.15)", stroke: "#e53935",
    on: "#e53935", off: "#4a2020", glow: "rgba(229,57,53,0.5)",
    label: "Excluded", icon: "✕",
    bidNote: "Excluded from scope — not carried in this bid.",
  },
  yellow: {
    fill: "rgba(245,180,0,0.18)", stroke: "#f5b400",
    on: "#fdd835", off: "#3d3a1a", glow: "rgba(253,216,53,0.5)",
    label: "Qualified", icon: "⚠",
    bidNote: "",
  },
  purple: {
    fill: "rgba(156,39,176,0.15)", stroke: "#9c27b0",
    on: "#ba68c8", off: "#3a1a40", glow: "rgba(186,104,200,0.5)",
    label: "RFI", icon: "?",
    bidNote: "",
  },
  green: {
    fill: "rgba(56,142,60,0.15)", stroke: "#388e3c",
    on: "#4caf50", off: "#1a3a1c", glow: "rgba(76,175,80,0.5)",
    label: "In Scope", icon: "✓",
    bidNote: "",
  },
};

const STATUS_ORDER = ["red", "yellow", "purple", "green"];

const CAB_Y = 260;
const CAB_H = 230;
const CT_H = 16;
const CT_OVERHANG = 14;
const DOOR_GAP = 6;

const CABS = [
  { id: "CAB-01", label: '18" 1-Door Base', width: 110, doors: 1, drawers: 0, spec: '18"W × 34.5"H × 24"D' },
  { id: "CAB-02", label: '30" 2-Door Base', width: 150, doors: 2, drawers: 0, spec: '30"W × 34.5"H × 24"D' },
  { id: "CAB-03", label: '36" 2-Door/1-Drawer', width: 170, doors: 2, drawers: 1, spec: '36"W × 34.5"H × 24"D' },
];

const TOTAL_CAB_W = CABS.reduce((s, c) => s + c.width, 0);
const START_X = 40;

const QUAL_NOTES = {
  0: "Carrying as 18\" per drawing — if width changes per RFI, price will adjust.",
  1: "Solid surface countertop — carrying allowance at $45/SF installed.",
  2: "Assuming soft-close hardware — will adjust if standard is confirmed.",
};
const RFI_QUESTIONS = {
  0: "Drawing shows 18\" base but spec schedule calls out 21\" — please confirm correct width.",
  1: "Solid surface material — carrying allowance at $45/SF installed. Please confirm acceptable or provide alternate spec.",
  2: "Confirm drawer slide spec — soft-close or standard? Need hardware selection before final pricing.",
};

function getCabX(i) {
  let x = START_X;
  for (let j = 0; j < i; j++) x += CABS[j].width;
  return x;
}

function drawCabinet(ctx, cab, x, y, h) {
  const gray = "#bdbdbd", stroke = "#9e9e9e", fill = "#e8e8e8";
  const w = cab.width, pad = 5, innerW = w - pad * 2;
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h);
  let contentY = y + pad;
  const drawerH = 42;
  if (cab.drawers > 0) {
    ctx.fillStyle = gray; ctx.fillRect(x + pad, contentY, innerW, drawerH);
    ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.strokeRect(x + pad, contentY, innerW, drawerH);
    ctx.lineWidth = 2;
    const hw = Math.min(28, innerW * 0.35);
    ctx.beginPath(); ctx.moveTo(x + w / 2 - hw / 2, contentY + drawerH / 2);
    ctx.lineTo(x + w / 2 + hw / 2, contentY + drawerH / 2); ctx.stroke();
    contentY += drawerH + DOOR_GAP;
  }
  const doorH = y + h - pad - contentY;
  if (cab.doors === 1) {
    ctx.fillStyle = gray; ctx.fillRect(x + pad, contentY, innerW, doorH);
    ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.strokeRect(x + pad, contentY, innerW, doorH);
    ctx.fillStyle = stroke; ctx.beginPath();
    ctx.arc(x + pad + innerW - 12, contentY + doorH / 2, 3, 0, Math.PI * 2); ctx.fill();
  } else if (cab.doors === 2) {
    const doorW = (innerW - DOOR_GAP) / 2;
    for (let d = 0; d < 2; d++) {
      const dx = x + pad + d * (doorW + DOOR_GAP);
      ctx.fillStyle = gray; ctx.fillRect(dx, contentY, doorW, doorH);
      ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.strokeRect(dx, contentY, doorW, doorH);
      const knobX = d === 0 ? dx + doorW - 10 : dx + 10;
      ctx.fillStyle = stroke; ctx.beginPath();
      ctx.arc(knobX, contentY + doorH / 2, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawScene(ctx) {
  ctx.fillStyle = "#333"; ctx.font = "bold 16px -apple-system, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("BASE CABINET ELEVATION", PAGE_W / 2, 36);
  ctx.font = "11px -apple-system, sans-serif"; ctx.fillStyle = "#888";
  ctx.fillText("Click a cabinet, then set status from toolbar", PAGE_W / 2, 54);

  const ctY = CAB_Y - CT_H;
  ctx.fillStyle = "#a1887f";
  ctx.fillRect(START_X - CT_OVERHANG, ctY, TOTAL_CAB_W + CT_OVERHANG * 2, CT_H);
  ctx.strokeStyle = "#795548"; ctx.lineWidth = 1;
  ctx.strokeRect(START_X - CT_OVERHANG, ctY, TOTAL_CAB_W + CT_OVERHANG * 2, CT_H);
  ctx.fillStyle = "#8d6e63";
  ctx.fillRect(START_X - CT_OVERHANG, ctY + CT_H - 3, TOTAL_CAB_W + CT_OVERHANG * 2, 3);

  CABS.forEach((cab, i) => {
    const x = getCabX(i);
    drawCabinet(ctx, cab, x, CAB_Y, CAB_H);
    ctx.fillStyle = "#777"; ctx.font = "bold 10px -apple-system, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(cab.id, x + cab.width / 2, CAB_Y + CAB_H + 16);
    ctx.font = "9px -apple-system, sans-serif"; ctx.fillStyle = "#999";
    ctx.fillText(cab.label, x + cab.width / 2, CAB_Y + CAB_H + 28);
  });

  ctx.strokeStyle = "#ccc"; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(START_X - CT_OVERHANG - 10, CAB_Y + CAB_H + 4);
  ctx.lineTo(START_X + TOTAL_CAB_W + CT_OVERHANG + 10, CAB_Y + CAB_H + 4);
  ctx.stroke(); ctx.setLineDash([]);

  ctx.strokeStyle = "#aaa"; ctx.fillStyle = "#999";
  ctx.font = "9px -apple-system, sans-serif"; ctx.lineWidth = 0.5;
  const dimY = CAB_Y + CAB_H + 42;
  CABS.forEach((cab, i) => {
    const x = getCabX(i);
    ctx.beginPath(); ctx.moveTo(x, dimY); ctx.lineTo(x + cab.width, dimY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, dimY - 4); ctx.lineTo(x, dimY + 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + cab.width, dimY - 4); ctx.lineTo(x + cab.width, dimY + 4); ctx.stroke();
    ctx.textAlign = "center"; ctx.fillText(cab.spec.split("×")[0].trim(), x + cab.width / 2, dimY + 14);
  });
}

function StatusLight({ status, cabX, cabW }) {
  return (
    <div style={{
      position: "absolute", left: cabX, top: 68, width: cabW,
      display: "flex", flexDirection: "column", alignItems: "center", gap: 3, pointerEvents: "none",
    }}>
      <div style={{
        background: "#2a2a2a", border: "2px solid #444", borderRadius: 8,
        padding: "5px", display: "flex", gap: 4, alignItems: "center",
        boxShadow: "inset 0 2px 6px rgba(0,0,0,0.5)",
      }}>
        {STATUS_ORDER.map((color) => {
          const sc = STATUSES[color]; const isOn = status === color;
          return (<div key={color} style={{
            width: 16, height: 16, borderRadius: "50%",
            background: isOn ? sc.on : sc.off, border: `2px solid ${isOn ? sc.on : "#555"}`,
            boxShadow: isOn ? `0 0 8px ${sc.glow}, 0 0 16px ${sc.glow}` : "inset 0 1px 3px rgba(0,0,0,0.5)",
            transition: "all 0.25s",
          }} />);
        })}
      </div>
      <div style={{
        fontSize: 8, fontWeight: 600, color: STATUSES[status]?.on || "#666",
        textTransform: "uppercase", letterSpacing: 0.5,
        textShadow: `0 0 6px ${STATUSES[status]?.glow || "transparent"}`,
      }}>{STATUSES[status]?.label || "Unset"}</div>
    </div>
  );
}

function BidFormModal({ statuses, onClose }) {
  const sections = {
    green: { title: "IN SCOPE", items: [] },
    yellow: { title: "QUALIFIED / CONDITIONAL", items: [] },
    purple: { title: "RFI — PENDING RESPONSE", items: [] },
    red: { title: "EXCLUDED FROM SCOPE", items: [] },
  };

  CABS.forEach((cab, i) => {
    const s = statuses[i];
    if (s && sections[s]) sections[s].items.push({ cab, idx: i });
  });

  const sectionColors = {
    green: { bg: "rgba(76,175,80,0.08)", border: "#388e3c", dot: "#4caf50", text: "#66bb6a" },
    yellow: { bg: "rgba(245,180,0,0.08)", border: "#f5b400", dot: "#fdd835", text: "#fdd835" },
    purple: { bg: "rgba(156,39,176,0.08)", border: "#9c27b0", dot: "#ba68c8", text: "#ba68c8" },
    red: { bg: "rgba(229,57,53,0.08)", border: "#e53935", dot: "#e53935", text: "#ef5350" },
  };

  return (
    <div style={{
      position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
      background: "rgba(0,0,0,0.75)", display: "flex",
      alignItems: "center", justifyContent: "center", zIndex: 1000,
      overflowY: "auto", padding: 20,
    }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{
        background: "#1e2a45", border: "1px solid #2a3a55", borderRadius: 12,
        padding: "28px 32px", maxWidth: 520, width: "100%",
        boxShadow: "0 8px 40px rgba(0,0,0,0.5)",
        maxHeight: "90vh", overflowY: "auto",
      }}>
        <div style={{ fontSize: 11, color: "#546e7a", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>
          Bid Takeoff Form
        </div>
        <div style={{ fontSize: 20, fontWeight: 700, color: "#fff", marginBottom: 4 }}>
          Base Cabinet Package
        </div>
        <div style={{ fontSize: 12, color: "#78909c", marginBottom: 20, paddingBottom: 14, borderBottom: "1px solid #2a3a55" }}>
          Generated from elevation review • {new Date().toLocaleDateString()}
        </div>

        {STATUS_ORDER.filter(s => s !== "red").concat(["red"]).map((status) => {
          const sec = sections[status];
          const sc = sectionColors[status];
          if (sec.items.length === 0) return null;
          return (
            <div key={status} style={{ marginBottom: 20 }}>
              <div style={{
                fontSize: 11, fontWeight: 700, color: sc.text,
                letterSpacing: 1, marginBottom: 8, display: "flex", alignItems: "center", gap: 6,
              }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: sc.dot, boxShadow: `0 0 6px ${STATUSES[status].glow}` }} />
                {sec.title}
                <div style={{ flex: 1, height: 1, background: `${sc.border}33`, marginLeft: 4 }} />
              </div>

              {sec.items.map(({ cab, idx }) => (
                <div key={idx} style={{
                  padding: "12px 14px", marginBottom: 6,
                  background: sc.bg, border: `1px solid ${sc.border}33`, borderRadius: 6,
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#e0e0e0" }}>
                        {cab.id} — {cab.label}
                      </div>
                      <div style={{ fontSize: 11, color: "#90a4ae", marginTop: 2 }}>
                        {cab.spec} • {cab.doors} door{cab.doors > 1 ? "s" : ""}{cab.drawers > 0 ? ` • ${cab.drawers} drawer` : ""}
                      </div>
                    </div>
                    <span style={{
                      fontSize: 9, fontWeight: 700, color: sc.text,
                      textTransform: "uppercase", padding: "2px 8px",
                      background: `${sc.border}22`, borderRadius: 3,
                    }}>{STATUSES[status].label}</span>
                  </div>

                  {status === "green" && (
                    <div style={{ fontSize: 11, color: "#81c784", marginTop: 6, fontStyle: "italic" }}>
                      Carry in bid — standard specification.
                    </div>
                  )}
                  {status === "yellow" && QUAL_NOTES[idx] && (
                    <div style={{ fontSize: 11, color: "#fdd835", marginTop: 6, padding: "6px 8px", background: "rgba(245,180,0,0.06)", borderRadius: 4, borderLeft: "3px solid #f5b400" }}>
                      <strong>Qualification:</strong> {QUAL_NOTES[idx]}
                    </div>
                  )}
                  {status === "yellow" && !QUAL_NOTES[idx] && (
                    <div style={{ fontSize: 11, color: "#fdd835", marginTop: 6, fontStyle: "italic" }}>
                      Carried with qualification — see notes.
                    </div>
                  )}
                  {status === "purple" && RFI_QUESTIONS[idx] && (
                    <div style={{ fontSize: 11, color: "#ce93d8", marginTop: 6, padding: "6px 8px", background: "rgba(156,39,176,0.06)", borderRadius: 4, borderLeft: "3px solid #9c27b0" }}>
                      <strong>RFI:</strong> {RFI_QUESTIONS[idx]}
                    </div>
                  )}
                  {status === "purple" && !RFI_QUESTIONS[idx] && (
                    <div style={{ fontSize: 11, color: "#ce93d8", marginTop: 6, fontStyle: "italic" }}>
                      Pending RFI — awaiting clarification before pricing.
                    </div>
                  )}
                  {status === "red" && (
                    <div style={{ fontSize: 11, color: "#ef9a9a", marginTop: 6, fontStyle: "italic" }}>
                      {STATUSES.red.bidNote}
                    </div>
                  )}
                </div>
              ))}
            </div>
          );
        })}

        {/* Summary */}
        <div style={{ padding: "12px 14px", background: "#0d1b36", borderRadius: 6, fontSize: 12, color: "#78909c", marginTop: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            <span>In Scope:</span><span style={{ color: "#66bb6a", fontWeight: 600 }}>{sections.green.items.length}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            <span>Qualified:</span><span style={{ color: "#fdd835", fontWeight: 600 }}>{sections.yellow.items.length}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            <span>RFI Pending:</span><span style={{ color: "#ba68c8", fontWeight: 600 }}>{sections.purple.items.length}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Excluded:</span><span style={{ color: "#ef5350", fontWeight: 600 }}>{sections.red.items.length}</span>
          </div>
        </div>

        <button onClick={onClose} style={{
          marginTop: 18, width: "100%", padding: "10px", background: "#1e88e5",
          border: "none", borderRadius: 6, color: "#fff", fontSize: 14, fontWeight: 600, cursor: "pointer",
        }}>Close</button>
      </div>
    </div>
  );
}

export default function App() {
  const canvasRef = useRef(null);
  const pageRef = useRef(null);

  const [statuses, setStatuses] = useState([null, null, null]);
  const [selectedCab, setSelectedCab] = useState(-1);
  const [info, setInfo] = useState("Click a cabinet to select it");
  const [showModal, setShowModal] = useState(false);
  const [showRFIModal, setShowRFIModal] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    canvas.width = PAGE_W * dpr; canvas.height = PAGE_H * dpr;
    canvas.style.width = PAGE_W + "px"; canvas.style.height = PAGE_H + "px";
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    drawScene(ctx);
  }, []);

  const getPos = useCallback((e) => {
    const el = pageRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  const hitCab = useCallback((mx, my) => {
    if (my < CAB_Y || my > CAB_Y + CAB_H) return -1;
    for (let i = 0; i < CABS.length; i++) {
      const x = getCabX(i);
      if (mx >= x && mx <= x + CABS[i].width) return i;
    }
    return -1;
  }, []);

  const onPointerDown = useCallback((e) => {
    e.preventDefault(); e.stopPropagation();
    const p = getPos(e);
    const ci = hitCab(p.x, p.y);
    if (ci >= 0) {
      setSelectedCab(ci);
      const s = statuses[ci];
      setInfo(`${CABS[ci].id} selected — ${s ? STATUSES[s].label : "No status set"}`);
    } else {
      setSelectedCab(-1);
      setInfo("Click a cabinet to select it");
    }
  }, [getPos, hitCab, statuses]);

  const setStatus = useCallback((color) => {
    if (selectedCab < 0) return;
    setStatuses((prev) => {
      const next = [...prev];
      next[selectedCab] = color;
      return next;
    });
    setInfo(`${CABS[selectedCab].id} → ${STATUSES[color].label}`);
  }, [selectedCab]);

  const anySet = statuses.some((s) => s !== null);
  const allSet = statuses.every((s) => s !== null);
  const hasRFI = statuses.some((s) => s === "purple");
  const canSend = anySet && !hasRFI;

  const statusCounts = { red: 0, yellow: 0, purple: 0, green: 0 };
  statuses.forEach((s) => { if (s) statusCounts[s]++; });

  return (
    <div style={{
      height: "100vh", display: "flex", flexDirection: "column",
      background: "#1a1a2e", overflow: "hidden", userSelect: "none", WebkitUserSelect: "none",
    }}>
      {/* Toolbar */}
      <div style={{
        display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap",
        padding: "8px 14px", background: "#16213e", borderBottom: "1px solid #0f3460", flexShrink: 0,
      }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: "#e94560", marginRight: 6 }}>SCOPE v1.0</span>

        {/* Status buttons */}
        <div style={{ display: "flex", gap: 3, alignItems: "center", background: "#0d1b36", padding: "4px 6px", borderRadius: 6 }}>
          <span style={{ fontSize: 10, color: "#546e7a", marginRight: 4 }}>STATUS:</span>
          {STATUS_ORDER.map((color) => {
            const sc = STATUSES[color];
            const isDisabled = selectedCab < 0;
            const isActive = selectedCab >= 0 && statuses[selectedCab] === color;
            return (
              <button key={color}
                onPointerDown={(e) => { e.stopPropagation(); if (!isDisabled) setStatus(color); }}
                style={{
                  padding: "4px 10px", borderRadius: 4, fontSize: 11, fontWeight: 600,
                  cursor: isDisabled ? "not-allowed" : "pointer",
                  border: isActive ? `2px solid ${sc.on}` : "2px solid transparent",
                  background: isActive ? `${sc.on}33` : isDisabled ? "#1a2240" : "#162040",
                  color: isDisabled ? "#3a4560" : sc.on,
                  opacity: isDisabled ? 0.4 : 1,
                  boxShadow: isActive ? `0 0 8px ${sc.glow}` : "none",
                  transition: "all 0.15s",
                  display: "flex", alignItems: "center", gap: 4,
                }}
              >
                <span style={{ fontSize: 10 }}>{sc.icon}</span>
                {sc.label}
              </button>
            );
          })}
        </div>

        {/* RFI Review — only when purple exists */}
        {anySet && hasRFI && (
          <button onPointerDown={(e) => {
            e.stopPropagation();
            setShowRFIModal(true);
            setInfo("RFI form opened");
          }} style={{
            padding: "5px 16px", borderRadius: 4, fontSize: 12, fontWeight: 700, cursor: "pointer",
            border: "2px solid #9c27b0",
            background: "#4a148c",
            color: "#e1bee7",
            boxShadow: "0 0 12px rgba(156,39,176,0.4)",
          }}>
            Open RFI
          </button>
        )}

        {/* Send for Bid — only when NO purple */}
        {anySet && !hasRFI && (
          <button onPointerDown={(e) => {
            e.stopPropagation();
            setShowModal(true);
            setInfo("Bid form generated");
          }} style={{
            padding: "5px 16px", borderRadius: 4, fontSize: 12, fontWeight: 700, cursor: "pointer",
            border: allSet ? "2px solid #1e88e5" : "2px solid #546e7a",
            background: allSet ? "#1565c0" : "#263238",
            color: allSet ? "#fff" : "#90a4ae",
            boxShadow: allSet ? "0 0 12px rgba(30,136,229,0.4)" : "none",
          }}>
            Send for Bid
          </button>
        )}

        {/* Reset */}
        <button onPointerDown={(e) => {
          e.stopPropagation();
          setStatuses([null, null, null]); setSelectedCab(-1);
          setInfo("Reset"); setShowModal(false); setShowRFIModal(false);
        }} style={{
          padding: "5px 10px", border: "1px solid #1a4a8a", borderRadius: 4,
          background: "#0f3460", color: "#a0c4ff", fontSize: 11, cursor: "pointer",
        }}>Reset</button>

        {/* Scoreboard */}
        <div style={{
          marginLeft: "auto", display: "flex", gap: 8, alignItems: "center",
          background: "#0d1b36", padding: "4px 10px", borderRadius: 4,
        }}>
          {STATUS_ORDER.map((key) => (
            <div key={key} style={{ display: "flex", alignItems: "center", gap: 3 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: STATUSES[key].on, boxShadow: `0 0 3px ${STATUSES[key].glow}` }} />
              <span style={{ fontSize: 10, color: "#a0c4ff", fontFamily: "monospace" }}>{statusCounts[key]}</span>
            </div>
          ))}
        </div>

        <span style={{
          fontSize: 10, color: "#a0c4ff", fontFamily: "monospace",
          background: "#0d1b36", padding: "3px 8px", borderRadius: 3,
        }}>{info}</span>
      </div>

      {/* Page */}
      <div style={{
        flex: 1, overflow: "auto", display: "flex",
        justifyContent: "center", alignItems: "flex-start", padding: 16, background: "#12121f",
      }}>
        <div ref={pageRef}
          onPointerDown={onPointerDown}
          style={{
            position: "relative", width: PAGE_W, height: PAGE_H,
            boxShadow: "0 4px 24px rgba(0,0,0,0.5)", cursor: "pointer", touchAction: "none",
          }}>
          <canvas ref={canvasRef} style={{
            position: "absolute", top: 0, left: 0, width: PAGE_W, height: PAGE_H, pointerEvents: "none",
          }} />

          {/* Status lights */}
          {CABS.map((_, i) => (
            statuses[i] ? <StatusLight key={i} cabIdx={i} status={statuses[i]} cabX={getCabX(i)} cabW={CABS[i].width} /> : null
          ))}

          {/* Overlay boxes */}
          {CABS.map((cab, i) => {
            const s = statuses[i];
            if (!s) return null;
            const sc = STATUSES[s];
            const x = getCabX(i);
            return (
              <div key={`box-${i}`} style={{
                position: "absolute", left: x - 4, top: CAB_Y - 4,
                width: cab.width + 8, height: CAB_H + 8,
                background: sc.fill, border: `1.5px solid ${sc.stroke}`,
                pointerEvents: "none", boxSizing: "border-box",
                transition: "all 0.2s",
              }} />
            );
          })}

          {/* Selection highlight */}
          {selectedCab >= 0 && (
            <div style={{
              position: "absolute", left: getCabX(selectedCab) - 6, top: CAB_Y - 6,
              width: CABS[selectedCab].width + 12, height: CAB_H + 12,
              border: "2px dashed #42a5f5",
              pointerEvents: "none", boxSizing: "border-box",
              boxShadow: "0 0 12px rgba(66,165,245,0.3)",
            }} />
          )}
        </div>
      </div>

      {showModal && <BidFormModal statuses={statuses} onClose={() => setShowModal(false)} />}
      {showRFIModal && <RFIModal statuses={statuses} onClose={() => setShowRFIModal(false)} />}
    </div>
  );
}

function RFIModal({ statuses, onClose }) {
  const rfiItems = CABS.map((cab, i) => ({ cab, idx: i })).filter(({ idx }) => statuses[idx] === "purple");
  const today = new Date().toLocaleDateString();
  const rfiNum = `RFI-${String(Math.floor(Math.random() * 9000) + 1000)}`;

  return (
    <div style={{
      position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
      background: "rgba(0,0,0,0.75)", display: "flex",
      alignItems: "center", justifyContent: "center", zIndex: 1000,
      overflowY: "auto", padding: 20,
    }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{
        background: "#1e2a45", border: "2px solid #9c27b0", borderRadius: 12,
        padding: "28px 32px", maxWidth: 520, width: "100%",
        boxShadow: "0 8px 40px rgba(156,39,176,0.3)",
        maxHeight: "90vh", overflowY: "auto",
      }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
          <div>
            <div style={{ fontSize: 11, color: "#7b1fa2", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>
              Request for Information
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: "#fff" }}>
              {rfiNum}
            </div>
          </div>
          <div style={{ textAlign: "right", fontSize: 11, color: "#78909c" }}>
            <div>Date: {today}</div>
            <div style={{ marginTop: 2 }}>Items: {rfiItems.length}</div>
          </div>
        </div>

        {/* To / From */}
        <div style={{
          marginTop: 14, marginBottom: 18, padding: "12px 14px",
          background: "#0d1b36", borderRadius: 6, fontSize: 12,
          display: "flex", gap: 24,
        }}>
          <div>
            <div style={{ color: "#546e7a", fontSize: 10, textTransform: "uppercase", marginBottom: 2 }}>To</div>
            <div style={{ color: "#e0e0e0", fontWeight: 600 }}>Architect of Record</div>
          </div>
          <div>
            <div style={{ color: "#546e7a", fontSize: 10, textTransform: "uppercase", marginBottom: 2 }}>From</div>
            <div style={{ color: "#e0e0e0", fontWeight: 600 }}>General Contractor</div>
          </div>
          <div>
            <div style={{ color: "#546e7a", fontSize: 10, textTransform: "uppercase", marginBottom: 2 }}>Re</div>
            <div style={{ color: "#e0e0e0", fontWeight: 600 }}>Base Cabinet Package</div>
          </div>
        </div>

        <div style={{
          fontSize: 12, color: "#b0bec5", marginBottom: 18, paddingBottom: 14,
          borderBottom: "1px solid #2a3a55", lineHeight: 1.5,
        }}>
          The following items require clarification from the design team before we can include them in our bid.
          Please respond at your earliest convenience so we can finalize pricing.
        </div>

        {/* Questions */}
        {rfiItems.map(({ cab, idx }, qNum) => (
          <div key={idx} style={{
            marginBottom: 14, padding: "14px 16px",
            background: "rgba(156,39,176,0.06)",
            border: "1px solid rgba(156,39,176,0.2)",
            borderRadius: 8,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <div style={{
                width: 22, height: 22, borderRadius: "50%",
                background: "#7b1fa2", color: "#fff",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 11, fontWeight: 700, flexShrink: 0,
              }}>
                {qNum + 1}
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#e0e0e0" }}>
                  {cab.id} — {cab.label}
                </div>
                <div style={{ fontSize: 10, color: "#78909c" }}>
                  {cab.spec} • {cab.doors} door{cab.doors > 1 ? "s" : ""}{cab.drawers > 0 ? ` • ${cab.drawers} drawer` : ""}
                </div>
              </div>
            </div>

            <div style={{
              fontSize: 12, color: "#ce93d8", padding: "10px 12px",
              background: "rgba(156,39,176,0.08)", borderRadius: 6,
              borderLeft: "3px solid #9c27b0", lineHeight: 1.5,
            }}>
              <div style={{ fontWeight: 600, color: "#ba68c8", marginBottom: 4, fontSize: 10, textTransform: "uppercase" }}>
                Question for Architect:
              </div>
              {RFI_QUESTIONS[idx] || "Please clarify specification for this item — unable to price as currently documented."}
            </div>

            <div style={{
              marginTop: 8, padding: "8px 12px",
              background: "rgba(255,255,255,0.03)",
              border: "1px dashed rgba(156,39,176,0.2)",
              borderRadius: 4, fontSize: 11, color: "#546e7a", fontStyle: "italic",
            }}>
              Response: _______________________________________________
            </div>
          </div>
        ))}

        {/* Footer note */}
        <div style={{
          marginTop: 8, padding: "10px 14px", background: "#0d1b36",
          borderRadius: 6, fontSize: 11, color: "#78909c", lineHeight: 1.5,
        }}>
          This RFI must be resolved before the affected items can be moved to bid status.
          Upon receipt of response, items will be re-categorized as In Scope, Qualified, or Excluded.
        </div>

        <button onClick={onClose} style={{
          marginTop: 18, width: "100%", padding: "10px", background: "#7b1fa2",
          border: "none", borderRadius: 6, color: "#fff", fontSize: 14, fontWeight: 600, cursor: "pointer",
        }}>Close</button>
      </div>
    </div>
  );
}

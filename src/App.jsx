import { useState, useMemo, useEffect } from "react";
import { Beaker, Droplet, Info } from "lucide-react";

const COLORS = ["#2A9D8F", "#E9C46A", "#E76F51", "#6D8CC7"];

const STORAGE_KEY = "peptide-calculator-state-v1";
const APP_VERSION = "1.1.0";

const DEFAULT_STATE = {
  compounds: [
    { name: "BPC-157", mgPerVial: "10", targetDoseValue: "330", targetDoseUnit: "mcg" },
    { name: "TB-500", mgPerVial: "10", targetDoseValue: "330", targetDoseUnit: "mcg" },
    { name: "GHK-Cu", mgPerVial: "50", targetDoseValue: "1670", targetDoseUnit: "mcg" },
    { name: "KPV", mgPerVial: "10", targetDoseValue: "330", targetDoseUnit: "mcg" },
  ],
  bacWaterMl: "3",
  units: 10,
};

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.compounds)) return null;
    return parsed;
  } catch {
    return null;
  }
}

const DEFAULT_COMPOUND = () => ({ name: "", mgPerVial: "", targetDoseMg: "" });

export default function PeptideCalculator() {
  const saved = useMemo(() => loadSavedState(), []);

  const [compounds, setCompounds] = useState(saved?.compounds ?? DEFAULT_STATE.compounds);
  const [bacWaterMl, setBacWaterMl] = useState(saved?.bacWaterMl ?? DEFAULT_STATE.bacWaterMl);
  const [units, setUnits] = useState(saved?.units ?? DEFAULT_STATE.units);
  const [justReset, setJustReset] = useState(false);

  // Persist to localStorage whenever any input changes
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ compounds, bacWaterMl, units })
      );
    } catch {
      // localStorage unavailable (e.g. private browsing) — silently skip
    }
  }, [compounds, bacWaterMl, units]);

  const resetToDefaults = () => {
    setCompounds(DEFAULT_STATE.compounds);
    setBacWaterMl(DEFAULT_STATE.bacWaterMl);
    setUnits(DEFAULT_STATE.units);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setJustReset(true);
    setTimeout(() => setJustReset(false), 1500);
  };

  const updateCompound = (idx, field, value) => {
    setCompounds((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c))
    );
  };

  const water = parseFloat(bacWaterMl) || 0;

  const rows = useMemo(() => {
    return compounds.map((c, i) => {
      const mg = parseFloat(c.mgPerVial) || 0;
      const rawTarget = parseFloat(c.targetDoseValue) || 0;
      const targetMcg = c.targetDoseUnit === "mg" ? rawTarget * 1000 : rawTarget;
      const concPerMl = water > 0 ? mg / water : 0; // mg/mL
      const concPerUnit = concPerMl / 100; // mg per unit, U-100 syringe: 100 units = 1mL
      const doseAtUnitsMg = concPerUnit * units;
      const doseAtUnitsMcg = doseAtUnitsMg * 1000;
      const unitsForTarget = concPerUnit > 0 ? targetMcg / 1000 / concPerUnit : 0;
      const pct = targetMcg > 0 ? (doseAtUnitsMcg / targetMcg) * 100 : 0;
      return {
        ...c,
        idx: i,
        mg,
        target: targetMcg,
        concPerMl,
        concPerUnit,
        doseAtUnits: doseAtUnitsMcg,
        unitsForTarget,
        pct,
        color: COLORS[i],
      };
    });
  }, [compounds, water, units]);

  const activeRows = rows.filter((r) => r.name.trim() && r.mg > 0);
  const maxUnitsForTarget = activeRows.length
    ? Math.max(...activeRows.map((r) => r.unitsForTarget || 0))
    : 0;

  const fmt = (n, d = 2) =>
    Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: d }) : "—";

  return (
    <div
      style={{
        fontFamily: "'Inter', system-ui, sans-serif",
        background: "#F5F6F3",
        minHeight: "100%",
        padding: "32px 20px",
        color: "#1B2430",
      }}
    >
      <style>{`
        .mono { font-family: 'JetBrains Mono', 'IBM Plex Mono', monospace; }
        input[type="range"] {
          -webkit-appearance: none;
          height: 6px;
          border-radius: 3px;
          background: #D8DCD3;
          outline: none;
        }
        input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #1B2430;
          cursor: pointer;
          border: 3px solid #F5F6F3;
          box-shadow: 0 0 0 1px #1B2430;
        }
        .field-input {
          width: 100%;
          padding: 8px 10px;
          border: 1px solid #D8DCD3;
          border-radius: 6px;
          background: #FFFFFF;
          font-size: 14px;
          color: #1B2430;
        }
        .field-input:focus {
          outline: 2px solid #2A9D8F;
          outline-offset: 1px;
          border-color: #2A9D8F;
        }
        .card {
          background: #FFFFFF;
          border: 1px solid #E5E7E0;
          border-radius: 10px;
        }
      `}</style>

      <div style={{ maxWidth: 920, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Beaker size={22} color="#2A9D8F" />
            <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.01em", margin: 0 }}>
              Blend Reconstitution Calculator
            </h1>
            <span
              className="mono"
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: "#8A9199",
                background: "#EEF0EA",
                border: "1px solid #D8DCD3",
                borderRadius: 20,
                padding: "2px 8px",
              }}
            >
              v{APP_VERSION}
            </span>
          </div>
          <button
            onClick={resetToDefaults}
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: justReset ? "#2A9D8F" : "#8A9199",
              background: "transparent",
              border: "1px solid #D8DCD3",
              borderRadius: 6,
              padding: "6px 12px",
              cursor: "pointer",
            }}
          >
            {justReset ? "Reset ✓" : "Reset to defaults"}
          </button>
        </div>
        <p style={{ color: "#5B6570", fontSize: 12.5, margin: "4px 0 28px" }}>
          Your entries are saved automatically in this browser and will be restored next time you
          open the app. Assumes a standard U-100 syringe (100 units = 1 mL).
        </p>

        {/* Compound inputs */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: 14,
            marginBottom: 20,
          }}
        >
          {compounds.map((c, i) => (
            <div key={i} className="card" style={{ padding: 14 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 10,
                }}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: COLORS[i],
                    display: "inline-block",
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: 12, fontWeight: 600, color: "#5B6570" }}>
                  Compound {i + 1}
                </span>
              </div>
              <input
                className="field-input"
                placeholder="Name (e.g. BPC-157)"
                value={c.name}
                onChange={(e) => updateCompound(i, "name", e.target.value)}
                style={{ marginBottom: 8 }}
              />
              <label style={{ fontSize: 11, color: "#8A9199", display: "block", marginBottom: 3 }}>
                mg in vial / blend
              </label>
              <input
                className="field-input mono"
                type="number"
                min="0"
                step="any"
                placeholder="0"
                value={c.mgPerVial}
                onChange={(e) => updateCompound(i, "mgPerVial", e.target.value)}
                style={{ marginBottom: 8 }}
              />
              <label style={{ fontSize: 11, color: "#8A9199", display: "block", marginBottom: 3 }}>
                target dose per draw
              </label>
              <div style={{ display: "flex", gap: 6 }}>
                <input
                  className="field-input mono"
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={c.targetDoseValue}
                  onChange={(e) => updateCompound(i, "targetDoseValue", e.target.value)}
                  style={{ flex: 1 }}
                />
                <select
                  className="field-input"
                  value={c.targetDoseUnit}
                  onChange={(e) => updateCompound(i, "targetDoseUnit", e.target.value)}
                  style={{ width: 76, flexShrink: 0, cursor: "pointer" }}
                >
                  <option value="mcg">mcg</option>
                  <option value="mg">mg</option>
                </select>
              </div>
            </div>
          ))}
        </div>

        {/* BAC water input */}
        <div
          className="card"
          style={{
            padding: 16,
            marginBottom: 24,
            display: "flex",
            alignItems: "center",
            gap: 14,
            flexWrap: "wrap",
          }}
        >
          <Droplet size={18} color="#6D8CC7" />
          <label style={{ fontSize: 14, fontWeight: 600 }}>BAC water added</label>
          <input
            className="field-input mono"
            type="number"
            min="0"
            step="any"
            value={bacWaterMl}
            onChange={(e) => setBacWaterMl(e.target.value)}
            style={{ width: 100 }}
          />
          <span style={{ fontSize: 13, color: "#8A9199" }}>mL total</span>
        </div>

        {/* Syringe / unit selector */}
        <div className="card" style={{ padding: 20, marginBottom: 24 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              marginBottom: 14,
            }}
          >
            <span style={{ fontSize: 14, fontWeight: 600 }}>Units drawn</span>
            <span className="mono" style={{ fontSize: 24, fontWeight: 700, color: "#1B2430" }}>
              {units}
              <span style={{ fontSize: 13, color: "#8A9199", fontWeight: 500 }}> units</span>
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={units}
            onChange={(e) => setUnits(parseInt(e.target.value, 10))}
            style={{ width: "100%", marginBottom: 6 }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#B0B6AE", marginBottom: 18 }}>
            <span>0</span>
            <span>25</span>
            <span>50 (0.5 mL)</span>
            <span>75</span>
            <span>100 (1 mL)</span>
          </div>

          {/* Syringe barrel visualization */}
          <div
            style={{
              position: "relative",
              height: 46,
              borderRadius: 8,
              background: "#EEF0EA",
              border: "1px solid #D8DCD3",
              overflow: "hidden",
              display: "flex",
            }}
          >
            {activeRows.map((r) => {
              const widthPct = units > 0 ? (r.doseAtUnits / (activeRows.reduce((s, x) => s + x.doseAtUnits, 0) || 1)) * 100 : 0;
              return (
                <div
                  key={r.idx}
                  title={`${r.name}: ${fmt(r.doseAtUnits, 0)} mcg`}
                  style={{
                    width: `${widthPct}%`,
                    background: r.color,
                    height: "100%",
                    transition: "width 0.15s ease",
                  }}
                />
              );
            })}
            {/* tick marks */}
            {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((t) => (
              <div
                key={t}
                style={{
                  position: "absolute",
                  left: `${t}%`,
                  top: 0,
                  bottom: 0,
                  width: 1,
                  background: "rgba(27,36,48,0.15)",
                }}
              />
            ))}
          </div>
          {maxUnitsForTarget > 0 && (
            <p style={{ fontSize: 12, color: "#8A9199", marginTop: 10, display: "flex", gap: 6, alignItems: "flex-start" }}>
              <Info size={14} style={{ flexShrink: 0, marginTop: 1 }} />
              To fully hit every compound's target simultaneously, the highest single requirement is{" "}
              <span className="mono" style={{ color: "#1B2430", fontWeight: 600 }}>
                {fmt(maxUnitsForTarget, 1)} units
              </span>{" "}
              — blends rarely let every compound land at 100% at the same draw unless the ratios match.
            </p>
          )}

          {water > 0 && units > 0 && (
            <div
              style={{
                marginTop: 16,
                paddingTop: 16,
                borderTop: "1px solid #EDEEE9",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <span style={{ fontSize: 13, color: "#5B6570" }}>
                Total shots in vial at {units} units/draw
              </span>
              <span className="mono" style={{ fontSize: 20, fontWeight: 700 }}>
                {Math.floor((water * 100) / units)}
                <span style={{ fontSize: 12, color: "#8A9199", fontWeight: 500 }}> shots</span>
              </span>
            </div>
          )}
        </div>

        {/* Results table */}
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#F0F1EC", textAlign: "left" }}>
                <th style={{ padding: "10px 14px" }}>Compound</th>
                <th style={{ padding: "10px 14px" }}>Conc. / mL</th>
                <th style={{ padding: "10px 14px" }}>Dose @ {units}u</th>
                <th style={{ padding: "10px 14px" }}>Target</th>
                <th style={{ padding: "10px 14px" }}>Units for 100%</th>
                <th style={{ padding: "10px 14px", textAlign: "right" }}>% of goal</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const hasData = r.name.trim() && r.mg > 0;
                if (!hasData) return null;
                const over = r.pct > 105;
                const near = r.pct >= 95 && r.pct <= 105;
                return (
                  <tr key={r.idx} style={{ borderTop: "1px solid #EDEEE9" }}>
                    <td style={{ padding: "10px 14px", fontWeight: 600 }}>
                      <span
                        style={{
                          display: "inline-block",
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: r.color,
                          marginRight: 8,
                        }}
                      />
                      {r.name}
                    </td>
                    <td className="mono" style={{ padding: "10px 14px" }}>
                      {fmt(r.concPerMl, 2)} mg/mL
                    </td>
                    <td className="mono" style={{ padding: "10px 14px" }}>
                      {fmt(r.doseAtUnits, 0)} mcg
                    </td>
                    <td className="mono" style={{ padding: "10px 14px", color: "#8A9199" }}>
                      {r.target > 0 ? `${fmt(r.target, 0)} mcg` : "—"}
                    </td>
                    <td className="mono" style={{ padding: "10px 14px", color: "#8A9199" }}>
                      {r.target > 0 ? fmt(r.unitsForTarget, 1) : "—"}
                    </td>
                    <td
                      className="mono"
                      style={{
                        padding: "10px 14px",
                        textAlign: "right",
                        fontWeight: 700,
                        color: !r.target ? "#B0B6AE" : over ? "#E76F51" : near ? "#2A9D8F" : "#1B2430",
                      }}
                    >
                      {r.target > 0 ? `${fmt(r.pct, 0)}%` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p style={{ fontSize: 11.5, color: "#B0B6AE", marginTop: 18, lineHeight: 1.5 }}>
          This tool performs reconstitution and dilution math only — it does not provide medical,
          dosing, or safety guidance. Figures assume complete, even mixing across all compounds in
          the shared solution and a U-100 (100 units/mL) syringe.
        </p>
      </div>
    </div>
  );
}

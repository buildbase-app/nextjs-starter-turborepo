"use client";

import React from "react";

// ─── Shared styles ────────────────────────────────────────────────────────────

export const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 11,
  fontWeight: 600,
  color: "#94A3B8",
  marginBottom: 4,
  textTransform: "uppercase",
  letterSpacing: "0.06em",
};

export const inputStyle: React.CSSProperties = {
  width: "100%",
  background: "#0A0A0F",
  border: "1px solid #1E293B",
  borderRadius: 6,
  color: "#F8FAFC",
  fontSize: 13,
  padding: "6px 10px",
  outline: "none",
  boxSizing: "border-box",
};

export const selectStyle: React.CSSProperties = {
  ...inputStyle,
  appearance: "none",
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394A3B8' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 8px center",
  paddingRight: 28,
};

export const sectionHeader: React.CSSProperties = {
  fontSize: 10,
  fontWeight: 700,
  color: "#6366F1",
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  marginTop: 16,
  marginBottom: 8,
  paddingBottom: 4,
  borderBottom: "1px solid #1E293B",
};

// ─── Reusable field components ────────────────────────────────────────────────

interface FieldProps {
  label: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

export function Field({ label, children, style }: FieldProps) {
  return (
    <div style={{ marginBottom: 10, ...style }}>
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  );
}

interface ColorFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
}

export function ColorField({ label, value, onChange }: ColorFieldProps) {
  return (
    <Field label={label}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input
          type="color"
          value={value}
          onChange={e => onChange(e.target.value)}
          style={{
            width: 32,
            height: 32,
            padding: 2,
            borderRadius: 6,
            border: "1px solid #1E293B",
            cursor: "pointer",
            background: "none",
          }}
        />
        <input value={value} onChange={e => onChange(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
      </div>
    </Field>
  );
}

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}

export function NumberField({ label, value, onChange, min, max, step, suffix }: NumberFieldProps) {
  return (
    <Field label={label}>
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <input
          type="number"
          value={value}
          onChange={e => onChange(Number(e.target.value))}
          min={min}
          max={max}
          step={step}
          style={{ ...inputStyle, flex: 1 }}
        />
        {suffix && <span style={{ fontSize: 11, color: "#64748B" }}>{suffix}</span>}
      </div>
    </Field>
  );
}

interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}

export function SelectField({ label, value, onChange, options }: SelectFieldProps) {
  return (
    <Field label={label}>
      <select value={value} onChange={e => onChange(e.target.value)} style={selectStyle}>
        {options.map(o => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
}

export function TextField({ label, value, onChange, placeholder, multiline, rows }: TextFieldProps) {
  return (
    <Field label={label}>
      {multiline ? (
        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          rows={rows ?? 3}
          style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }}
        />
      ) : (
        <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={inputStyle} />
      )}
    </Field>
  );
}

interface PaddingFieldProps {
  label?: string;
  top: number;
  right: number;
  bottom: number;
  left: number;
  onChange: (side: "paddingTop" | "paddingRight" | "paddingBottom" | "paddingLeft", v: number) => void;
}

export function PaddingField({ label, top, right, bottom, left, onChange }: PaddingFieldProps) {
  return (
    <div style={{ marginBottom: 10 }}>
      <label style={labelStyle}>{label ?? "Padding"}</label>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 4 }}>
        {(
          [
            ["paddingTop", top, "↑"],
            ["paddingRight", right, "→"],
            ["paddingBottom", bottom, "↓"],
            ["paddingLeft", left, "←"],
          ] as const
        ).map(([key, val, icon]) => (
          <div key={key} style={{ textAlign: "center" }}>
            <span style={{ fontSize: 10, color: "#64748B" }}>{icon}</span>
            <input
              type="number"
              value={val}
              onChange={e => onChange(key, Number(e.target.value))}
              min={0}
              max={100}
              style={{ ...inputStyle, textAlign: "center", padding: "4px 2px", fontSize: 12 }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

interface ToggleFieldProps {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}

export function ToggleField({ label, value, onChange }: ToggleFieldProps) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
      <label style={{ ...labelStyle, marginBottom: 0 }}>{label}</label>
      <button
        type="button"
        onClick={() => onChange(!value)}
        style={{
          width: 36,
          height: 20,
          borderRadius: 10,
          border: "none",
          cursor: "pointer",
          background: value ? "#6366F1" : "#1E293B",
          position: "relative",
          transition: "background 0.15s",
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 2,
            left: value ? 18 : 2,
            width: 16,
            height: 16,
            borderRadius: 8,
            background: "#F8FAFC",
            transition: "left 0.15s",
          }}
        />
      </button>
    </div>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <div style={sectionHeader}>{children}</div>;
}

"use client";

import type { EmailNode, DividerProps } from "@/types/email-editor";
import { DEFAULT_DIVIDER_PROPS } from "@/types/email-editor";
import { ColorField, NumberField, SelectField, TextField, SectionTitle } from "./shared";

interface Props {
  node: EmailNode;
  onUpdate: (props: Partial<DividerProps>) => void;
}

const STYLE_OPTIONS = [
  { value: "solid", label: "Solid" },
  { value: "dashed", label: "Dashed" },
  { value: "dotted", label: "Dotted" },
];

export function DividerProperties({ node, onUpdate }: Props) {
  const p = { ...DEFAULT_DIVIDER_PROPS, ...node.props } as DividerProps;

  return (
    <>
      <SectionTitle>Divider</SectionTitle>
      <ColorField label="Color" value={p.color} onChange={v => onUpdate({ color: v })} />
      <NumberField
        label="Thickness"
        value={p.thickness}
        onChange={v => onUpdate({ thickness: v })}
        min={1}
        max={10}
        suffix="px"
      />
      <TextField label="Width" value={p.width} onChange={v => onUpdate({ width: v })} placeholder="e.g. 100% or 80%" />
      <SelectField
        label="Style"
        value={p.style}
        onChange={v => onUpdate({ style: v as DividerProps["style"] })}
        options={STYLE_OPTIONS}
      />

      <SectionTitle>Spacing</SectionTitle>
      <NumberField
        label="Margin top"
        value={p.marginTop}
        onChange={v => onUpdate({ marginTop: v })}
        min={0}
        max={100}
        suffix="px"
      />
      <NumberField
        label="Margin bottom"
        value={p.marginBottom}
        onChange={v => onUpdate({ marginBottom: v })}
        min={0}
        max={100}
        suffix="px"
      />
    </>
  );
}

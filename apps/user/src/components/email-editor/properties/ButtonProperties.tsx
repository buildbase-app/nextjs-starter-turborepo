"use client";

import type { EmailNode, ButtonProps } from "@/types/email-editor";
import { DEFAULT_BUTTON_PROPS } from "@/types/email-editor";
import { TextField, ColorField, NumberField, SelectField, PaddingField, ToggleField, SectionTitle } from "./shared";

interface Props {
  node: EmailNode;
  onUpdate: (props: Partial<ButtonProps>) => void;
}

const ALIGN_OPTIONS = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

const FONT_WEIGHT_OPTIONS = [
  { value: "normal", label: "Normal" },
  { value: "600", label: "Semi-bold" },
  { value: "bold", label: "Bold" },
];

export function ButtonProperties({ node, onUpdate }: Props) {
  const p = { ...DEFAULT_BUTTON_PROPS, ...node.props } as ButtonProps;

  return (
    <>
      <SectionTitle>Button</SectionTitle>
      <TextField label="Label" value={p.label} onChange={v => onUpdate({ label: v })} />
      <TextField label="Link URL" value={p.href} onChange={v => onUpdate({ href: v })} placeholder="https://..." />

      <SectionTitle>Style</SectionTitle>
      <ColorField label="Background" value={p.backgroundColor} onChange={v => onUpdate({ backgroundColor: v })} />
      <ColorField label="Text color" value={p.textColor} onChange={v => onUpdate({ textColor: v })} />
      <NumberField
        label="Font size"
        value={p.fontSize}
        onChange={v => onUpdate({ fontSize: v })}
        min={10}
        max={32}
        suffix="px"
      />
      <SelectField
        label="Font weight"
        value={p.fontWeight}
        onChange={v => onUpdate({ fontWeight: v as ButtonProps["fontWeight"] })}
        options={FONT_WEIGHT_OPTIONS}
      />
      <NumberField
        label="Border radius"
        value={p.borderRadius}
        onChange={v => onUpdate({ borderRadius: v })}
        min={0}
        max={50}
        suffix="px"
      />
      <SelectField
        label="Alignment"
        value={p.align}
        onChange={v => onUpdate({ align: v as ButtonProps["align"] })}
        options={ALIGN_OPTIONS}
      />
      <ToggleField label="Full width" value={p.fullWidth} onChange={v => onUpdate({ fullWidth: v })} />

      <SectionTitle>Spacing</SectionTitle>
      <PaddingField
        top={p.paddingTop}
        right={p.paddingRight}
        bottom={p.paddingBottom}
        left={p.paddingLeft}
        onChange={(side, v) => onUpdate({ [side]: v })}
      />
    </>
  );
}

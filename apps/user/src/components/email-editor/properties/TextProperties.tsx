"use client";

import type { EmailNode, TextProps } from "@/types/email-editor";
import { DEFAULT_TEXT_PROPS } from "@/types/email-editor";
import { TextField, ColorField, NumberField, SelectField, PaddingField, SectionTitle } from "./shared";

interface Props {
  node: EmailNode;
  onUpdate: (props: Partial<TextProps>) => void;
}

const FONT_WEIGHT_OPTIONS = [
  { value: "normal", label: "Normal" },
  { value: "300", label: "Light (300)" },
  { value: "500", label: "Medium (500)" },
  { value: "600", label: "Semi-bold (600)" },
  { value: "bold", label: "Bold" },
  { value: "700", label: "Bold (700)" },
];

const ALIGN_OPTIONS = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
  { value: "justify", label: "Justify" },
];

const FONT_FAMILY_OPTIONS = [
  { value: "Arial, sans-serif", label: "Arial" },
  { value: "Helvetica, sans-serif", label: "Helvetica" },
  { value: "Georgia, serif", label: "Georgia" },
  { value: "Times New Roman, serif", label: "Times New Roman" },
  { value: "Courier New, monospace", label: "Courier New" },
  { value: "Verdana, sans-serif", label: "Verdana" },
  { value: "Tahoma, sans-serif", label: "Tahoma" },
];

export function TextProperties({ node, onUpdate }: Props) {
  const p = { ...DEFAULT_TEXT_PROPS, ...node.props } as TextProps;

  return (
    <>
      <SectionTitle>Content</SectionTitle>
      <TextField label="Text content" value={p.content} onChange={v => onUpdate({ content: v })} multiline rows={4} />

      <SectionTitle>Typography</SectionTitle>
      <SelectField
        label="Font family"
        value={p.fontFamily}
        onChange={v => onUpdate({ fontFamily: v })}
        options={FONT_FAMILY_OPTIONS}
      />
      <NumberField
        label="Font size"
        value={p.fontSize}
        onChange={v => onUpdate({ fontSize: v })}
        min={8}
        max={72}
        suffix="px"
      />
      <SelectField
        label="Font weight"
        value={p.fontWeight}
        onChange={v => onUpdate({ fontWeight: v as TextProps["fontWeight"] })}
        options={FONT_WEIGHT_OPTIONS}
      />
      <NumberField
        label="Line height"
        value={p.lineHeight}
        onChange={v => onUpdate({ lineHeight: v })}
        min={0.8}
        max={3}
        step={0.1}
      />
      <SelectField
        label="Text align"
        value={p.textAlign}
        onChange={v => onUpdate({ textAlign: v as TextProps["textAlign"] })}
        options={ALIGN_OPTIONS}
      />

      <SectionTitle>Colors</SectionTitle>
      <ColorField label="Text color" value={p.color} onChange={v => onUpdate({ color: v })} />
      <ColorField label="Link color" value={p.linkColor} onChange={v => onUpdate({ linkColor: v })} />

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

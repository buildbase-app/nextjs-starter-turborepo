"use client";

import type { EmailNode, HeadingProps } from "@/types/email-editor";
import { DEFAULT_HEADING_PROPS } from "@/types/email-editor";
import { TextField, ColorField, NumberField, SelectField, PaddingField, SectionTitle } from "./shared";

interface Props {
  node: EmailNode;
  onUpdate: (props: Partial<HeadingProps>) => void;
}

const LEVEL_OPTIONS = [
  { value: "1", label: "H1" },
  { value: "2", label: "H2" },
  { value: "3", label: "H3" },
  { value: "4", label: "H4" },
];

const FONT_WEIGHT_OPTIONS = [
  { value: "bold", label: "Bold" },
  { value: "700", label: "700" },
  { value: "800", label: "800" },
  { value: "900", label: "900" },
];

const ALIGN_OPTIONS = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

const FONT_FAMILY_OPTIONS = [
  { value: "Arial, sans-serif", label: "Arial" },
  { value: "Helvetica, sans-serif", label: "Helvetica" },
  { value: "Georgia, serif", label: "Georgia" },
  { value: "Times New Roman, serif", label: "Times New Roman" },
  { value: "Verdana, sans-serif", label: "Verdana" },
];

export function HeadingProperties({ node, onUpdate }: Props) {
  const p = { ...DEFAULT_HEADING_PROPS, ...node.props } as HeadingProps;

  return (
    <>
      <SectionTitle>Content</SectionTitle>
      <TextField label="Heading text" value={p.content} onChange={v => onUpdate({ content: v })} />
      <SelectField
        label="Level"
        value={String(p.level)}
        onChange={v => onUpdate({ level: Number(v) as HeadingProps["level"] })}
        options={LEVEL_OPTIONS}
      />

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
        min={12}
        max={72}
        suffix="px"
      />
      <SelectField
        label="Font weight"
        value={p.fontWeight}
        onChange={v => onUpdate({ fontWeight: v as HeadingProps["fontWeight"] })}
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
        onChange={v => onUpdate({ textAlign: v as HeadingProps["textAlign"] })}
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

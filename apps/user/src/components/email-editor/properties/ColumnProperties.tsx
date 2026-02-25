"use client";

import type { EmailNode, ColumnProps } from "@/types/email-editor";
import { DEFAULT_COLUMN_PROPS } from "@/types/email-editor";
import { ColorField, SelectField, TextField, PaddingField, SectionTitle } from "./shared";

interface Props {
  node: EmailNode;
  onUpdate: (props: Partial<ColumnProps>) => void;
}

const VALIGN_OPTIONS = [
  { value: "top", label: "Top" },
  { value: "middle", label: "Middle" },
  { value: "bottom", label: "Bottom" },
];

export function ColumnProperties({ node, onUpdate }: Props) {
  const p = { ...DEFAULT_COLUMN_PROPS, ...node.props } as ColumnProps;

  return (
    <>
      <SectionTitle>Column</SectionTitle>
      <TextField
        label="Width"
        value={p.width ?? ""}
        onChange={v => onUpdate({ width: v || undefined })}
        placeholder="e.g. 50% (auto if empty)"
      />
      <SelectField
        label="Vertical align"
        value={p.verticalAlign}
        onChange={v => onUpdate({ verticalAlign: v as ColumnProps["verticalAlign"] })}
        options={VALIGN_OPTIONS}
      />

      <SectionTitle>Style</SectionTitle>
      <ColorField label="Background" value={p.backgroundColor} onChange={v => onUpdate({ backgroundColor: v })} />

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

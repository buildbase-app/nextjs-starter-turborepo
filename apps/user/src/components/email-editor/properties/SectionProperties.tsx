"use client";

import type { EmailNode, SectionProps } from "@/types/email-editor";
import { DEFAULT_SECTION_PROPS } from "@/types/email-editor";
import { ColorField, NumberField, SelectField, TextField, PaddingField, SectionTitle } from "./shared";

interface Props {
  node: EmailNode;
  onUpdate: (props: Partial<SectionProps>) => void;
}

const COLUMN_OPTIONS = [
  { value: "1", label: "1 Column" },
  { value: "2", label: "2 Columns" },
  { value: "3", label: "3 Columns" },
];

const RATIO_OPTIONS = [
  { value: "", label: "Equal" },
  { value: "1:2", label: "1:2 (narrow left)" },
  { value: "2:1", label: "2:1 (wide left)" },
  { value: "1:3", label: "1:3" },
  { value: "3:1", label: "3:1" },
];

export function SectionProperties({ node, onUpdate }: Props) {
  const p = { ...DEFAULT_SECTION_PROPS, ...node.props } as SectionProps;

  return (
    <>
      <SectionTitle>Section layout</SectionTitle>
      <SelectField
        label="Columns"
        value={String(p.columns)}
        onChange={v => onUpdate({ columns: Number(v) as 1 | 2 | 3 })}
        options={COLUMN_OPTIONS}
      />
      {p.columns > 1 && (
        <SelectField
          label="Column ratio"
          value={p.columnRatio ?? ""}
          onChange={v => onUpdate({ columnRatio: v || undefined })}
          options={RATIO_OPTIONS}
        />
      )}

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

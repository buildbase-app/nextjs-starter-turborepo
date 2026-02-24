"use client";

import type { EmailNode, SpacerProps } from "@/types/email-editor";
import { DEFAULT_SPACER_PROPS } from "@/types/email-editor";
import { NumberField, SectionTitle } from "./shared";

interface Props {
  node: EmailNode;
  onUpdate: (props: Partial<SpacerProps>) => void;
}

export function SpacerProperties({ node, onUpdate }: Props) {
  const p = { ...DEFAULT_SPACER_PROPS, ...node.props } as SpacerProps;

  return (
    <>
      <SectionTitle>Spacer</SectionTitle>
      <NumberField
        label="Height"
        value={p.height}
        onChange={v => onUpdate({ height: v })}
        min={4}
        max={200}
        suffix="px"
      />
    </>
  );
}

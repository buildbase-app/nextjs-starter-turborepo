"use client";

import type { EmailNode, HtmlProps } from "@/types/email-editor";
import { TextField, PaddingField, SectionTitle } from "./shared";

interface Props {
  node: EmailNode;
  onUpdate: (props: Partial<HtmlProps>) => void;
}

export function HtmlProperties({ node, onUpdate }: Props) {
  const p = node.props as Partial<HtmlProps>;

  return (
    <>
      <SectionTitle>Raw HTML</SectionTitle>
      <TextField
        label="HTML content"
        value={p.content ?? ""}
        onChange={v => onUpdate({ content: v })}
        multiline
        rows={8}
      />

      <SectionTitle>Spacing</SectionTitle>
      <PaddingField
        top={p.paddingTop ?? 0}
        right={p.paddingRight ?? 0}
        bottom={p.paddingBottom ?? 0}
        left={p.paddingLeft ?? 0}
        onChange={(side, v) => onUpdate({ [side]: v })}
      />
    </>
  );
}

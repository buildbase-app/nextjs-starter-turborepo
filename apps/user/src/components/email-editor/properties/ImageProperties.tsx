"use client";

import type { EmailNode, ImageProps } from "@/types/email-editor";
import { DEFAULT_IMAGE_PROPS } from "@/types/email-editor";
import { TextField, NumberField, PaddingField, SectionTitle } from "./shared";

interface Props {
  node: EmailNode;
  onUpdate: (props: Partial<ImageProps>) => void;
}

export function ImageProperties({ node, onUpdate }: Props) {
  const p = { ...DEFAULT_IMAGE_PROPS, ...node.props } as ImageProps;

  return (
    <>
      <SectionTitle>Image</SectionTitle>
      <TextField label="Image URL" value={p.src} onChange={v => onUpdate({ src: v })} placeholder="https://..." />
      <TextField label="Alt text" value={p.alt} onChange={v => onUpdate({ alt: v })} placeholder="Describe the image" />
      <TextField
        label="Link URL"
        value={p.linkUrl ?? ""}
        onChange={v => onUpdate({ linkUrl: v || undefined })}
        placeholder="Optional link"
      />

      <SectionTitle>Dimensions</SectionTitle>
      <TextField
        label="Width"
        value={String(p.width)}
        onChange={v => {
          const num = Number(v);
          onUpdate({ width: isNaN(num) ? v : num });
        }}
        placeholder="e.g. 100% or 300"
      />
      <NumberField
        label="Border radius"
        value={p.borderRadius}
        onChange={v => onUpdate({ borderRadius: v })}
        min={0}
        max={50}
        suffix="px"
      />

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

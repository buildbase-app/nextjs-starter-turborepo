/**
 * ReactEmailRenderer
 *
 * Converts an EmailNode tree to @react-email/components JSX,
 * which can then be rendered to HTML via @react-email/render.
 *
 * This is the "output" path. The editor canvas uses EditorNodeRenderer.tsx
 * for visual preview. This module is used for:
 *   - HTML export (Day 6-7, #169)
 *   - Preview pane (Day 5, #167)
 *   - Send test email
 *
 * Sprint: Phase 1, Day 2-3 (#164)
 */

import React from "react";
import {
  Html,
  Head,
  Preview,
  Body,
  Container,
  Section,
  Row,
  Column,
  Text,
  Heading,
  Button,
  Img,
  Hr,
  Html as RawHtml,
  Font,
} from "@react-email/components";

import type {
  EmailNode,
  RootProps,
  TextProps,
  HeadingProps,
  ButtonProps,
  ImageProps,
  DividerProps,
  SpacerProps,
  SectionProps,
  ColumnProps,
} from "@/types/email-editor";

// ─── Root document ────────────────────────────────────────────────────────────

function RootRenderer({ node }: { node: EmailNode }) {
  const p = (node.props ?? {}) as Partial<RootProps>;

  return (
    <Html lang="en">
      <Head>
        <Font
          fontFamily={p.fontFamily ?? "Arial"}
          fallbackFontFamily="Helvetica"
          webFont={undefined}
          fontWeight={400}
          fontStyle="normal"
        />
      </Head>
      {p.previewText && <Preview>{p.previewText}</Preview>}
      <Body
        style={{
          backgroundColor: p.backgroundColor ?? "#f9fafb",
          fontFamily: p.fontFamily ?? "Arial, sans-serif",
          margin: 0,
          padding: 0,
        }}
      >
        <Container
          style={{
            maxWidth: `${p.contentWidth ?? 600}px`,
            margin: "0 auto",
          }}
        >
          {node.children.map(child => (
            <EmailNodeToReact key={child.id} node={child} />
          ))}
        </Container>
      </Body>
    </Html>
  );
}

// ─── Section (layout) ─────────────────────────────────────────────────────────

function SectionToReact({ node }: { node: EmailNode }) {
  const p = (node.props ?? {}) as Partial<SectionProps>;
  const cols = p.columns ?? 1;

  const sectionStyle = {
    backgroundColor: p.backgroundColor ?? "transparent",
    paddingTop: `${p.paddingTop ?? 16}px`,
    paddingRight: `${p.paddingRight ?? 24}px`,
    paddingBottom: `${p.paddingBottom ?? 16}px`,
    paddingLeft: `${p.paddingLeft ?? 24}px`,
  };

  if (cols === 1) {
    return (
      <Section style={sectionStyle}>
        {node.children.map(child => (
          <EmailNodeToReact key={child.id} node={child} />
        ))}
      </Section>
    );
  }

  // Multi-column: distribute children across columns evenly
  const colWidth = `${Math.floor(100 / cols)}%`;

  return (
    <Section style={sectionStyle}>
      <Row>
        {Array.from({ length: cols }).map((_, ci) => {
          const colNodes = node.children.filter((_, i) => i % cols === ci);

          // If the sole child for this column slot is a `column` node, merge its
          // styles into the outer <Column> wrapper to avoid double-nesting
          // <Column><Column>…</Column></Column> (WARN-2).
          const singleCol = colNodes.length === 1 && colNodes[0]?.type === "column" ? colNodes[0] : null;
          const colProps = singleCol ? ((singleCol.props ?? {}) as Partial<ColumnProps>) : null;

          const mergedStyle: React.CSSProperties = {
            width: colWidth,
            verticalAlign: "top",
            ...(colProps?.backgroundColor ? { backgroundColor: colProps.backgroundColor } : {}),
            ...(colProps?.paddingTop ? { paddingTop: `${colProps.paddingTop}px` } : {}),
            ...(colProps?.paddingRight ? { paddingRight: `${colProps.paddingRight}px` } : {}),
            ...(colProps?.paddingBottom ? { paddingBottom: `${colProps.paddingBottom}px` } : {}),
            ...(colProps?.paddingLeft ? { paddingLeft: `${colProps.paddingLeft}px` } : {}),
          };

          // Determine children: unwrap column nodes to avoid double-nesting
          const renderChildren = singleCol ? singleCol.children : colNodes;

          return (
            <Column key={ci} style={mergedStyle}>
              {renderChildren.map(child => (
                <EmailNodeToReact key={child.id} node={child} />
              ))}
            </Column>
          );
        })}
      </Row>
    </Section>
  );
}

// ─── Text block ───────────────────────────────────────────────────────────────

function TextToReact({ node }: { node: EmailNode }) {
  const p = (node.props ?? {}) as Partial<TextProps>;

  return (
    <Text
      style={{
        fontSize: `${p.fontSize ?? 14}px`,
        fontFamily: p.fontFamily ?? "Arial, sans-serif",
        fontWeight: p.fontWeight ?? "normal",
        color: p.color ?? "#374151",
        textAlign: p.textAlign ?? "left",
        lineHeight: String(p.lineHeight ?? 1.6),
        margin: 0,
        paddingTop: `${p.paddingTop ?? 8}px`,
        paddingRight: `${p.paddingRight ?? 0}px`,
        paddingBottom: `${p.paddingBottom ?? 8}px`,
        paddingLeft: `${p.paddingLeft ?? 0}px`,
      }}
      dangerouslySetInnerHTML={{ __html: p.content ?? "" }}
    />
  );
}

// ─── Heading block ────────────────────────────────────────────────────────────

function HeadingToReact({ node }: { node: EmailNode }) {
  const p = (node.props ?? {}) as Partial<HeadingProps>;
  const level = p.level ?? 2;
  // @react-email Heading accepts as prop
  return (
    <Heading
      as={`h${level}` as "h1" | "h2" | "h3" | "h4"}
      style={{
        fontSize: `${p.fontSize ?? 24}px`,
        fontFamily: p.fontFamily ?? "Arial, sans-serif",
        fontWeight: p.fontWeight ?? "700",
        color: p.color ?? "#111827",
        textAlign: p.textAlign ?? "left",
        lineHeight: String(p.lineHeight ?? 1.2),
        margin: `${p.paddingTop ?? 16}px 0 ${p.paddingBottom ?? 8}px`,
        padding: 0,
      }}
    >
      {p.content ?? "Heading"}
    </Heading>
  );
}

// ─── Button block ─────────────────────────────────────────────────────────────

function ButtonToReact({ node }: { node: EmailNode }) {
  const p = (node.props ?? {}) as Partial<ButtonProps>;

  return (
    <Section style={{ textAlign: p.align ?? "center", paddingTop: "16px", paddingBottom: "16px" }}>
      <Button
        href={p.href ?? "#"}
        style={{
          display: "inline-block",
          backgroundColor: p.backgroundColor ?? "#6366F1",
          color: p.textColor ?? "#ffffff",
          fontSize: `${p.fontSize ?? 14}px`,
          fontWeight: p.fontWeight ?? "600",
          paddingTop: `${p.paddingTop ?? 12}px`,
          paddingRight: `${p.paddingRight ?? 24}px`,
          paddingBottom: `${p.paddingBottom ?? 12}px`,
          paddingLeft: `${p.paddingLeft ?? 24}px`,
          borderRadius: `${p.borderRadius ?? 6}px`,
          textDecoration: "none",
          boxSizing: "border-box",
          ...(p.fullWidth ? { width: "100%", textAlign: "center" } : {}),
        }}
      >
        {p.label ?? "Click here"}
      </Button>
    </Section>
  );
}

// ─── Image block ──────────────────────────────────────────────────────────────

function ImageToReact({ node }: { node: EmailNode }) {
  const p = (node.props ?? {}) as Partial<ImageProps>;
  const widthValue = typeof p.width === "number" ? p.width : undefined;
  const widthStr = typeof p.width === "string" ? p.width : undefined;

  return (
    <Section
      style={{
        paddingTop: `${p.paddingTop ?? 0}px`,
        paddingRight: `${p.paddingRight ?? 0}px`,
        paddingBottom: `${p.paddingBottom ?? 0}px`,
        paddingLeft: `${p.paddingLeft ?? 0}px`,
      }}
    >
      <Img
        src={p.src ?? "https://placehold.co/600x200"}
        alt={p.alt ?? ""}
        width={widthValue ?? (widthStr ? undefined : 600)}
        style={{
          display: "block",
          maxWidth: "100%",
          borderRadius: p.borderRadius ? `${p.borderRadius}px` : undefined,
          ...(widthStr === "100%" ? { width: "100%" } : {}),
        }}
      />
    </Section>
  );
}

// ─── Divider block ────────────────────────────────────────────────────────────

function DividerToReact({ node }: { node: EmailNode }) {
  const p = (node.props ?? {}) as Partial<DividerProps>;

  return (
    <Hr
      style={{
        borderColor: p.color ?? "#e5e7eb",
        borderTopWidth: `${p.thickness ?? 1}px`,
        borderTopStyle: p.style ?? "solid",
        width: p.width ?? "100%",
        marginTop: `${p.marginTop ?? 16}px`,
        marginBottom: `${p.marginBottom ?? 16}px`,
      }}
    />
  );
}

// ─── Spacer block ─────────────────────────────────────────────────────────────

function SpacerToReact({ node }: { node: EmailNode }) {
  const p = (node.props ?? {}) as Partial<SpacerProps>;
  return <div style={{ height: `${p.height ?? 32}px` }} />;
}

// ─── Column block ─────────────────────────────────────────────────────────────

function ColumnToReact({ node }: { node: EmailNode }) {
  const p = (node.props ?? {}) as Partial<ColumnProps>;

  return (
    <Column
      style={{
        verticalAlign: "top",
        ...(p.backgroundColor ? { backgroundColor: p.backgroundColor } : {}),
        paddingTop: `${p.paddingTop ?? 0}px`,
        paddingRight: `${p.paddingRight ?? 0}px`,
        paddingBottom: `${p.paddingBottom ?? 0}px`,
        paddingLeft: `${p.paddingLeft ?? 0}px`,
      }}
    >
      {node.children.map(child => (
        <EmailNodeToReact key={child.id} node={child} />
      ))}
    </Column>
  );
}

// ─── Container block ──────────────────────────────────────────────────────────

function ContainerToReact({ node }: { node: EmailNode }) {
  const p = node.props as {
    backgroundColor?: string;
    paddingTop?: number;
    paddingRight?: number;
    paddingBottom?: number;
    paddingLeft?: number;
    borderRadius?: number;
    borderColor?: string;
    borderWidth?: number;
    maxWidth?: number;
  };

  return (
    <Container
      style={{
        backgroundColor: p.backgroundColor ?? "transparent",
        paddingTop: `${p.paddingTop ?? 16}px`,
        paddingRight: `${p.paddingRight ?? 16}px`,
        paddingBottom: `${p.paddingBottom ?? 16}px`,
        paddingLeft: `${p.paddingLeft ?? 16}px`,
        ...(p.borderRadius ? { borderRadius: `${p.borderRadius}px` } : {}),
        ...(p.borderWidth ? { border: `${p.borderWidth}px solid ${p.borderColor ?? "#e5e7eb"}` } : {}),
        ...(p.maxWidth ? { maxWidth: `${p.maxWidth}px` } : {}),
      }}
    >
      {node.children.map(child => (
        <EmailNodeToReact key={child.id} node={child} />
      ))}
    </Container>
  );
}

// ─── Raw HTML block ───────────────────────────────────────────────────────────

function HtmlToReact({ node }: { node: EmailNode }) {
  const p = node.props as {
    content?: string;
    paddingTop?: number;
    paddingRight?: number;
    paddingBottom?: number;
    paddingLeft?: number;
  };
  return (
    <Section
      style={{
        paddingTop: `${p.paddingTop ?? 0}px`,
        paddingRight: `${p.paddingRight ?? 0}px`,
        paddingBottom: `${p.paddingBottom ?? 0}px`,
        paddingLeft: `${p.paddingLeft ?? 0}px`,
      }}
      dangerouslySetInnerHTML={{ __html: p.content ?? "" }}
    />
  );
}

// ─── Main dispatcher ──────────────────────────────────────────────────────────

export function EmailNodeToReact({ node }: { node: EmailNode }): React.ReactElement | null {
  switch (node.type) {
    case "root":
      return <RootRenderer node={node} />;
    case "section":
      return <SectionToReact node={node} />;
    case "text":
      return <TextToReact node={node} />;
    case "heading":
      return <HeadingToReact node={node} />;
    case "button":
      return <ButtonToReact node={node} />;
    case "image":
      return <ImageToReact node={node} />;
    case "divider":
      return <DividerToReact node={node} />;
    case "spacer":
      return <SpacerToReact node={node} />;
    case "html":
      return <HtmlToReact node={node} />;
    case "column":
      return <ColumnToReact node={node} />;
    case "container":
      return <ContainerToReact node={node} />;
    default:
      return null;
  }
}

// ─── Exported render function (server-side) ───────────────────────────────────

/**
 * Render an EmailNode tree to an HTML string using @react-email/render.
 * Use this server-side for: HTML export, send test, template preview.
 *
 * @example
 * const html = await renderEmailTree(nodes);
 * // → '<!DOCTYPE html><html>...</html>'
 */
export async function renderEmailTree(nodes: EmailNode[]): Promise<string> {
  const { render } = await import("@react-email/render");
  const root = nodes.find(n => n.id === "root");
  if (!root) throw new Error("Email tree has no root node");
  const element = <EmailNodeToReact node={root} />;
  return render(element, { pretty: false });
}

/**
 * Render a plain-text version (for email clients that don't support HTML).
 */
export async function renderEmailTreeText(nodes: EmailNode[]): Promise<string> {
  const { render } = await import("@react-email/render");
  const root = nodes.find(n => n.id === "root");
  if (!root) return "";
  const element = <EmailNodeToReact node={root} />;
  return render(element, { plainText: true });
}

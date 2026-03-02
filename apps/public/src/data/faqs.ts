export interface FAQQuestionProps {
  question: string;
  answer: string;
}

const DUMMY_FAQS: FAQQuestionProps[] = [
  {
    question: "What is this email editor?",
    answer:
      "It's an open-source, drag-and-drop email template builder that outputs clean, cross-client HTML using react-email components. You design visually and get production-ready code — no more fighting with table layouts or Outlook quirks.",
  },
  {
    question: "Is it free to use?",
    answer:
      "Yes! The core editor is free with generous limits. Build, preview, and export email templates at no cost. Paid plans unlock team collaboration, API access, and higher usage limits.",
  },
  {
    question: "What email clients are supported?",
    answer:
      "Our editor is built on react-email's battle-tested rendering engine. Templates work across Gmail, Outlook (desktop & web), Apple Mail, Yahoo Mail, and all major email clients — including dark mode support.",
  },
  {
    question: "Can I export as react-email JSX?",
    answer:
      "Absolutely. Every template can be exported as clean, copy-pasteable react-email TSX components. Drop them directly into your Next.js or Node.js project. You can also export as raw HTML or plain text.",
  },
  {
    question: "Do I need to know how to code?",
    answer:
      "Not at all. The drag-and-drop editor is designed for non-technical users — marketers, designers, and founders. Developers get the bonus of JSX export and API access for programmatic template management.",
  },
  {
    question: "Can I use template variables?",
    answer:
      "Yes. Insert dynamic variables like {{firstName}}, {{companyName}}, or {{resetLink}} into any text block. Preview with sample data in the editor, and they'll be replaced at send time by your email service.",
  },
  {
    question: "Is there an API?",
    answer:
      "Yes. Our REST API lets you manage templates programmatically — create, update, render to HTML, and send emails via your configured provider (Resend, SendGrid, SES, etc.). API keys are managed from your dashboard.",
  },
  {
    question: "Can I self-host this?",
    answer:
      "Yes — it's open source. The entire platform runs as a Turborepo monorepo with Next.js apps. Clone the repo, configure your database and email provider, and deploy to Vercel, Railway, or your own infrastructure.",
  },
];

export default DUMMY_FAQS;

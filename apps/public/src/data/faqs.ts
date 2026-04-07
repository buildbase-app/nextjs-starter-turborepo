import { SiteConfig } from "@/config";

export interface FAQQuestionProps {
  question: string;
  answer: string;
}

const DUMMY_FAQS: FAQQuestionProps[] = [
  {
    question: `What is ${SiteConfig.name}?`,
    answer:
      `${SiteConfig.name} is a visual drag-and-drop email editor and sending platform. Design beautiful, cross-client emails without coding, send them through any major email provider, and track opens, clicks, and unsubscribes — all from one dashboard.`,
  },
  {
    question: "Is it free to use?",
    answer:
      "Yes! The core editor is free with generous limits. Build, preview, and export email templates at no cost. Paid plans unlock team collaboration, API access, campaign automation, and higher usage limits.",
  },
  {
    question: "What email clients are supported?",
    answer:
      `Templates built with ${SiteConfig.name} work across Gmail, Outlook (desktop & web), Apple Mail, Yahoo Mail, and all major email clients — including dark mode support. Our rendering engine ensures cross-client compatibility.`,
  },
  {
    question: "Which email providers can I send through?",
    answer:
      `${SiteConfig.name} supports multiple providers including Resend, SendGrid, Amazon SES, Mailgun, and SMTP. You can configure different providers for different use cases — for example, transactional via SES and marketing via SendGrid.`,
  },
  {
    question: "Do I need to know how to code?",
    answer:
      "Not at all. The drag-and-drop editor is designed for non-technical users — marketers, designers, and founders. Developers can also use the REST API for programmatic template management and email sending.",
  },
  {
    question: "Can I use template variables?",
    answer:
      "Yes. Insert dynamic variables like {{firstName}}, {{companyName}}, or {{resetLink}} into any text block. Preview with sample data in the editor, and they'll be replaced at send time automatically.",
  },
  {
    question: "Is there an API?",
    answer:
      "Yes. Our REST API lets you send emails, manage templates, render HTML, and track delivery programmatically. API keys are managed from your dashboard — perfect for transactional emails from your app.",
  },
  {
    question: "Can I track email performance?",
    answer:
      `Absolutely. ${SiteConfig.name} automatically tracks email opens, link clicks, bounces, and unsubscribes. View analytics per campaign or per template from your dashboard to optimize your email performance.`,
  },
];

export default DUMMY_FAQS;

# PRD: QR Code Generator Application

## Introduction

Build a comprehensive QR Code Generator web application that allows users to create, customize, and download QR codes for various use cases. The application will support multiple QR code types (URL, Text, Email, Phone, SMS, vCard, etc.), customization options (colors, styles, logos), and multiple download formats (PNG, SVG, PDF).

This PRD is designed for autonomous AI execution using the Ralph pattern.

---

## Goals

- Create a user-friendly QR code generator accessible on the public app
- Support multiple QR code content types (URL, Text, Email, Phone, SMS, vCard, WiFi, App Store)
- Provide real-time QR code preview as users input data
- Allow customization of QR code appearance (colors, patterns, corners, logo)
- Support multiple download formats (PNG, SVG, PDF)
- Implement responsive design for mobile and desktop
- Build reusable components in the shared packages

---

## User Stories

### Phase 1: Core QR Generation (Foundation)

#### US-001: Add QR code generation library to packages
**Description:** As a developer, I need a shared QR code generation utility that can be used across apps.

**Acceptance Criteria:**
- [ ] Create `packages/qr-generator` package with proper package.json
- [ ] Install and configure `qrcode` npm package for generation
- [ ] Export utility functions: `generateQRCode(data, options)` returning base64/SVG
- [ ] Support options: size, errorCorrectionLevel, margin
- [ ] Add TypeScript types for all exports
- [ ] Typecheck passes

---

#### US-002: Create basic QR code generator page route
**Description:** As a user, I want to access the QR code generator from the public app.

**Acceptance Criteria:**
- [ ] Create route at `apps/public/src/app/generator/page.tsx`
- [ ] Add "Generator" link to main navigation header
- [ ] Page has proper SEO metadata (title, description)
- [ ] Basic layout with header "QR Code Generator"
- [ ] Typecheck passes
- [ ] Verify in browser

---

#### US-003: Implement URL input form with real-time preview
**Description:** As a user, I want to enter a URL and see a QR code generated in real-time.

**Acceptance Criteria:**
- [ ] Text input field for URL with placeholder "Enter URL"
- [ ] QR code preview updates as user types (debounced 300ms)
- [ ] Shows placeholder/empty state when no input
- [ ] Validates URL format and shows error for invalid URLs
- [ ] QR code displays at 200x200px default size
- [ ] Typecheck passes
- [ ] Verify in browser

---

#### US-004: Add download button for PNG format
**Description:** As a user, I want to download my QR code as a PNG image.

**Acceptance Criteria:**
- [ ] "Download PNG" button below QR code preview
- [ ] Button disabled when no QR code generated
- [ ] Downloads file as `qrcode.png`
- [ ] PNG size is 1024x1024px (high resolution)
- [ ] Typecheck passes
- [ ] Verify in browser

---

### Phase 2: Multiple QR Code Types

#### US-005: Create QR type selector tabs
**Description:** As a user, I want to choose what type of QR code to create.

**Acceptance Criteria:**
- [ ] Horizontal tab bar with icons: URL, Text, Email, Phone, SMS, vCard
- [ ] Each tab shows appropriate icon and label
- [ ] Active tab is visually highlighted
- [ ] URL tab selected by default
- [ ] Tab selection persists in URL params (?type=url)
- [ ] Typecheck passes
- [ ] Verify in browser

---

#### US-006: Implement Plain Text QR code type
**Description:** As a user, I want to create a QR code containing plain text.

**Acceptance Criteria:**
- [ ] Textarea input for plain text (max 500 characters)
- [ ] Character counter showing "X/500 characters"
- [ ] QR code preview updates in real-time
- [ ] Works offline (no URL validation needed)
- [ ] Typecheck passes
- [ ] Verify in browser

---

#### US-007: Implement Email QR code type
**Description:** As a user, I want to create a QR code that opens an email compose window.

**Acceptance Criteria:**
- [ ] Input fields: Email address (required), Subject (optional), Body (optional)
- [ ] Generates `mailto:` URI format
- [ ] Email validation with error message
- [ ] Preview shows QR for mailto link
- [ ] Typecheck passes
- [ ] Verify in browser

---

#### US-008: Implement Phone QR code type
**Description:** As a user, I want to create a QR code that initiates a phone call.

**Acceptance Criteria:**
- [ ] Phone number input with country code selector
- [ ] Generates `tel:` URI format
- [ ] Basic phone number validation
- [ ] Preview updates on input
- [ ] Typecheck passes
- [ ] Verify in browser

---

#### US-009: Implement SMS QR code type
**Description:** As a user, I want to create a QR code that opens SMS with pre-filled text.

**Acceptance Criteria:**
- [ ] Input fields: Phone number (required), Message (optional)
- [ ] Generates `sms:` URI format
- [ ] Message limited to 160 characters
- [ ] Preview updates in real-time
- [ ] Typecheck passes
- [ ] Verify in browser

---

#### US-010: Implement vCard (Contact) QR code type
**Description:** As a user, I want to create a QR code containing contact information.

**Acceptance Criteria:**
- [ ] Form fields: Name, Phone, Email, Company, Title, Website, Address
- [ ] All fields optional except Name
- [ ] Generates vCard 3.0 format string
- [ ] Preview shows QR code
- [ ] Typecheck passes
- [ ] Verify in browser

---

### Phase 3: Customization Options

#### US-011: Add foreground color picker
**Description:** As a user, I want to change the QR code foreground (dots) color.

**Acceptance Criteria:**
- [ ] Color picker input for foreground color
- [ ] Default is black (#000000)
- [ ] Preview updates when color changes
- [ ] Supports hex color input
- [ ] Typecheck passes
- [ ] Verify in browser

---

#### US-012: Add background color picker
**Description:** As a user, I want to change the QR code background color.

**Acceptance Criteria:**
- [ ] Color picker input for background color
- [ ] Default is white (#FFFFFF)
- [ ] "Transparent" checkbox option
- [ ] Preview updates when color changes
- [ ] Typecheck passes
- [ ] Verify in browser

---

#### US-013: Add QR code corner style options
**Description:** As a user, I want to customize the corner squares of my QR code.

**Acceptance Criteria:**
- [ ] Style selector: Square (default), Rounded, Dots, Extra-rounded
- [ ] Visual preview of each style option
- [ ] Applied to finder patterns (3 corners)
- [ ] Preview updates on selection
- [ ] Typecheck passes
- [ ] Verify in browser

---

#### US-014: Add QR code dot style options
**Description:** As a user, I want to customize the dot pattern of my QR code.

**Acceptance Criteria:**
- [ ] Style selector: Square, Rounded, Dots, Classy, Classy-rounded
- [ ] Visual preview icons for each style
- [ ] Applied to data modules
- [ ] Preview updates on selection
- [ ] Typecheck passes
- [ ] Verify in browser

---

#### US-015: Add logo/image upload to QR code center
**Description:** As a user, I want to add my logo to the center of the QR code.

**Acceptance Criteria:**
- [ ] File upload button for image (PNG, JPG, SVG)
- [ ] Image preview before applying
- [ ] Logo displayed at center of QR code (max 25% of QR size)
- [ ] "Remove logo" button
- [ ] Error correction automatically set to High (H) when logo added
- [ ] Typecheck passes
- [ ] Verify in browser

---

### Phase 4: Download Options & Export

#### US-016: Add SVG download option
**Description:** As a user, I want to download my QR code as an SVG file.

**Acceptance Criteria:**
- [ ] "Download SVG" button alongside PNG
- [ ] Downloads vector SVG file
- [ ] SVG includes all customizations (colors, styles)
- [ ] Filename: `qrcode.svg`
- [ ] Typecheck passes
- [ ] Verify in browser

---

#### US-017: Add size selector for downloads
**Description:** As a user, I want to choose the download size of my QR code.

**Acceptance Criteria:**
- [ ] Dropdown: Small (256px), Medium (512px), Large (1024px), XL (2048px)
- [ ] Default is Large (1024px)
- [ ] Size applies to PNG downloads
- [ ] SVG is always vector (scalable)
- [ ] Typecheck passes
- [ ] Verify in browser

---

#### US-018: Add copy to clipboard functionality
**Description:** As a user, I want to copy my QR code image to clipboard.

**Acceptance Criteria:**
- [ ] "Copy" button with clipboard icon
- [ ] Copies QR code as PNG to clipboard
- [ ] Shows toast notification "Copied to clipboard!"
- [ ] Button shows checkmark briefly after copy
- [ ] Typecheck passes
- [ ] Verify in browser

---

### Phase 5: WiFi & App Store Types

#### US-019: Implement WiFi QR code type
**Description:** As a user, I want to create a QR code for WiFi network credentials.

**Acceptance Criteria:**
- [ ] Input fields: Network Name (SSID), Password, Security Type (WPA/WEP/None)
- [ ] "Hidden Network" checkbox
- [ ] Generates WiFi config string format
- [ ] Password field has show/hide toggle
- [ ] Typecheck passes
- [ ] Verify in browser

---

#### US-020: Implement App Store QR code type
**Description:** As a user, I want to create a QR code linking to an app in app stores.

**Acceptance Criteria:**
- [ ] Toggle: iOS App Store / Google Play Store
- [ ] URL input for app link
- [ ] Validates app store URL format
- [ ] Shows appropriate store icon
- [ ] Typecheck passes
- [ ] Verify in browser

---

### Phase 6: UI Polish & Mobile

#### US-021: Implement responsive layout for mobile
**Description:** As a user, I want to use the QR generator on my mobile device.

**Acceptance Criteria:**
- [ ] QR preview stacks above form on mobile
- [ ] Tab bar scrolls horizontally on small screens
- [ ] All inputs are touch-friendly (min 44px tap targets)
- [ ] Download buttons are full-width on mobile
- [ ] Typecheck passes
- [ ] Verify in browser at mobile viewport

---

#### US-022: Add loading states and error handling
**Description:** As a user, I want clear feedback when generating QR codes.

**Acceptance Criteria:**
- [ ] Spinner shown while QR generates (for large data)
- [ ] Error message displayed for invalid inputs
- [ ] Empty state with instructions when no input
- [ ] Toast notifications for success/error actions
- [ ] Typecheck passes
- [ ] Verify in browser

---

#### US-023: Add keyboard shortcuts
**Description:** As a power user, I want keyboard shortcuts for common actions.

**Acceptance Criteria:**
- [ ] Ctrl/Cmd + S: Download PNG
- [ ] Ctrl/Cmd + Shift + S: Download SVG
- [ ] Ctrl/Cmd + C: Copy to clipboard
- [ ] Shortcuts shown in button tooltips
- [ ] Typecheck passes
- [ ] Verify in browser

---

## Functional Requirements

- FR-1: QR codes must be scannable by standard QR readers
- FR-2: Support error correction levels: L, M, Q, H
- FR-3: Generated QR codes must work offline (no server dependency for basic generation)
- FR-4: Maximum data capacity: 4,296 alphanumeric characters
- FR-5: Logo overlay must not exceed 25% of QR area to maintain scannability
- FR-6: All downloads must be high-resolution and print-ready

---

## Non-Goals (Out of Scope for MVP)

- User accounts and saved QR codes (Phase 2 feature)
- Dynamic QR codes with analytics tracking
- Bulk QR code generation
- QR code scanning feature
- API access for programmatic generation
- Team collaboration features
- Payment/subscription integration

---

## Technical Considerations

- Use `qrcode` or `qrcode-generator` npm package for generation
- Use `html-to-image` or canvas for custom styling export
- Store customization state in URL params for shareability
- Implement proper debouncing for real-time preview (300ms)
- Use React Query for any async operations
- Follow existing monorepo patterns from cms-monorepo-template

---

## Success Metrics

- QR codes generate in under 200ms
- All generated QR codes are scannable
- Page loads in under 2 seconds
- Mobile usability score > 90 (Lighthouse)
- Zero JavaScript errors in production

---

## Open Questions

1. Should we support QR code templates (pre-designed styles)?
2. Should we add a "history" feature using localStorage?
3. What's the maximum file size for logo uploads?

---

## Implementation Phases Summary

| Phase | Stories | Focus |
|-------|---------|-------|
| **Phase 1** | US-001 to US-004 | Core generation & URL type |
| **Phase 2** | US-005 to US-010 | Multiple QR types (Text, Email, Phone, SMS, vCard) |
| **Phase 3** | US-011 to US-015 | Customization (colors, styles, logo) |
| **Phase 4** | US-016 to US-018 | Download options & clipboard |
| **Phase 5** | US-019 to US-020 | WiFi & App Store types |
| **Phase 6** | US-021 to US-023 | Mobile & polish |

**Total Stories:** 23
**Estimated Ralph Iterations:** 25-30 (buffer for retries)

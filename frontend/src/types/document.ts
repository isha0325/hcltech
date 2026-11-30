export type DocumentCategoryId =
  | "aadhaar_card"
  | "pan_card"
  | "income_certificate"
  | "bank_statement"
  | "address_proof"
  | "agreement"
  | "passport"
  | "academic_certificate";

export interface DocumentCategoryOption {
  id: DocumentCategoryId;
  label: string;
  description: string;
  requiredHints: string[];
}

export const DOCUMENT_CATEGORIES: DocumentCategoryOption[] = [
  {
    id: "aadhaar_card",
    label: "Aadhaar Card",
    description: "12-digit UIDAI identity card with photo and address",
    requiredHints: ["Full Name", "12-digit Aadhaar Number", "Clear Portrait", "Address"],
  },
  {
    id: "pan_card",
    label: "PAN Card",
    description: "Permanent Account Number card issued by Income Tax Dept",
    requiredHints: ["10-char PAN", "Full Name", "Father's Name", "Date of Birth", "Signature"],
  },
  {
    id: "income_certificate",
    label: "Income Certificate",
    description: "Official income certificate with authority seal & signature",
    requiredHints: ["Authority Signature", "Official Stamp/Seal", "Issue Date", "Annual Income"],
  },
  {
    id: "bank_statement",
    label: "Bank Statement",
    description: "Continuous 3–6 month bank statement with account details",
    requiredHints: ["Account Holder Name", "Account Number", "Date Range", "All Pages"],
  },
  {
    id: "address_proof",
    label: "Address Proof",
    description: "Utility bill, Aadhaar, or Passport (PAN Card not accepted)",
    requiredHints: ["Full Residential Address", "Customer Name", "Issue Date (<= 90 days)"],
  },
  {
    id: "agreement",
    label: "Agreement",
    description: "Signed legal agreement with all pages and declaration",
    requiredHints: ["All Pages", "Mandatory Signatures", "Declaration Clause"],
  },
  {
    id: "passport",
    label: "Passport",
    description: "Valid passport showing photo, MRZ, and expiry date",
    requiredHints: ["Passport Number", "MRZ Lines", "Photograph", "Expiry Date"],
  },
  {
    id: "academic_certificate",
    label: "Academic Certificate",
    description: "Degree or marksheet with institution seal and authorization",
    requiredHints: ["Institution Name", "Candidate Name", "Marks/Grades", "Registrar Seal"],
  },
];

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "application/pdf",
] as const;

export const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".pdf"] as const;

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export type DocumentRecordStatus =
  | "UPLOADED"
  | "PROCESSING"
  | "ACCEPTED"
  | "REVIEW"
  | "REJECTED";

export interface DocumentItem {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  category: DocumentCategoryId;
  categoryLabel: string;
  uploadedAt: string;
  status: DocumentRecordStatus;
  readinessScore: number | null;
  verificationId?: string;
  previewUrl?: string;
}

export function getCategoryLabel(category: string): string {
  const found = DOCUMENT_CATEGORIES.find(
    (c) => c.id === category || c.label.toLowerCase() === category.toLowerCase()
  );
  return found ? found.label : category;
}


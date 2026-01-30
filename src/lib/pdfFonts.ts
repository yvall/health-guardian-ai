import { jsPDF } from "jspdf";

// Cache for loaded fonts
let arabicFontBase64: string | null = null;

// Function to load and add Arabic font to jsPDF
export async function loadArabicFont(doc: jsPDF): Promise<void> {
  try {
    // If we already have the font cached, just add it to the document
    if (arabicFontBase64) {
      doc.addFileToVFS("Amiri-Regular.ttf", arabicFontBase64);
      doc.addFont("Amiri-Regular.ttf", "Amiri", "normal");
      doc.setFont("Amiri", "normal");
      return;
    }

    // Fetch the Amiri Arabic font from public folder
    const response = await fetch("/fonts/Amiri-Regular.ttf");
    
    if (!response.ok) {
      throw new Error(`Failed to fetch font: ${response.status}`);
    }

    const fontArrayBuffer = await response.arrayBuffer();
    
    // Convert ArrayBuffer to base64
    const fontBase64 = arrayBufferToBase64(fontArrayBuffer);

    // Cache the font for future use
    arabicFontBase64 = fontBase64;

    // Add the font to jsPDF
    doc.addFileToVFS("Amiri-Regular.ttf", fontBase64);
    doc.addFont("Amiri-Regular.ttf", "Amiri", "normal");
    doc.setFont("Amiri", "normal");
  } catch (error) {
    console.error("Failed to load Arabic font:", error);
    throw error;
  }
}

// Helper function to convert ArrayBuffer to base64
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Function to configure jsPDF for Arabic RTL text
export function configureArabicPDF(doc: jsPDF): void {
  // Note: jsPDF doesn't have native RTL support
  // Arabic text needs to be reversed or use a library like arabic-reshaper
  // For now, we ensure the font is set correctly
  doc.setFont("Amiri", "normal");
}

// Function to check if a language is RTL
export function isRTLLanguage(lang: string): boolean {
  return ["ar", "he", "fa", "ur"].includes(lang);
}

// Reverse Arabic text for RTL display (simple approach)
// Note: For proper Arabic shaping, consider using 'arabic-reshaper' library
export function prepareArabicText(text: string): string {
  // Simple character reversal for RTL display
  // This is a basic approach - complex Arabic text may need proper reshaping
  return text.split("").reverse().join("");
}

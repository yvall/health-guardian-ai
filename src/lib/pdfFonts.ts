import { jsPDF } from "jspdf";

// Cache for loaded fonts
let arabicFontLoaded = false;

// Function to load and add Arabic font to jsPDF
export async function loadArabicFont(doc: jsPDF): Promise<void> {
  try {
    // If we already have the font cached in jsPDF's VFS, just set it
    if (arabicFontLoaded) {
      doc.setFont("Amiri", "normal");
      return;
    }

    // Fetch the Amiri Arabic font from public folder
    const response = await fetch("/fonts/Amiri-Regular.ttf");
    
    if (!response.ok) {
      throw new Error(`Failed to fetch font: ${response.status}`);
    }

    const fontArrayBuffer = await response.arrayBuffer();
    
    // Convert ArrayBuffer to binary string (not base64)
    const fontBinaryString = arrayBufferToBinaryString(fontArrayBuffer);

    // Add the font to jsPDF
    doc.addFileToVFS("Amiri-Regular.ttf", fontBinaryString);
    doc.addFont("Amiri-Regular.ttf", "Amiri", "normal");
    doc.setFont("Amiri", "normal");

    arabicFontLoaded = true;
    console.log("Arabic font loaded successfully");
  } catch (error) {
    console.error("Failed to load Arabic font:", error);
    throw error;
  }
}

// Helper function to convert ArrayBuffer to binary string
function arrayBufferToBinaryString(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 8192; // Process in chunks to avoid call stack issues
  
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(chunk));
  }
  
  return binary;
}

// Function to check if a language is RTL
export function isRTLLanguage(lang: string): boolean {
  return ["ar", "he", "fa", "ur"].includes(lang);
}

// Generate PDF from HTML content using html2pdf (better for Arabic/RTL)
export async function generatePDFFromHTML(
  htmlContent: string,
  filename: string,
  isRTL: boolean = false
): Promise<Blob> {
  // Dynamically import html2pdf
  const html2pdf = (await import("html2pdf.js")).default;
  
  // Create a container element
  const container = document.createElement("div");
  container.innerHTML = htmlContent;
  container.style.position = "absolute";
  container.style.left = "-9999px";
  container.style.top = "0";
  container.style.width = "210mm"; // A4 width
  container.style.fontFamily = "'Amiri', 'Arial', sans-serif";
  
  if (isRTL) {
    container.style.direction = "rtl";
    container.style.textAlign = "right";
  }
  
  document.body.appendChild(container);

  try {
    const opt = {
      margin: 10,
      filename: filename,
      image: { type: "jpeg" as const, quality: 0.98 },
      html2canvas: { 
        scale: 2,
        useCORS: true,
        letterRendering: true,
      },
      jsPDF: { 
        unit: "mm" as const, 
        format: "a4" as const, 
        orientation: "portrait" as const
      },
    };

    const pdfBlob = await html2pdf().set(opt).from(container).outputPdf("blob");
    return pdfBlob;
  } finally {
    document.body.removeChild(container);
  }
}

// Build HTML content for health summary
export function buildHealthSummaryHTML(data: {
  title: string;
  generatedDate: string;
  personalInfo: {
    name: string;
    dateOfBirth: string;
    height: string;
    weight: string;
  };
  allergiesTitle: string;
  allergies: Array<{ allergen: string; reaction?: string; severity?: string }>;
  noAllergiesText: string;
  medicationsTitle: string;
  medications: Array<{ name: string; dosage?: string; frequency?: string }>;
  noMedicationsText: string;
  medicalHistoryTitle: string;
  records: Array<{ 
    date: string; 
    title: string; 
    type: string; 
    description?: string; 
    doctor?: string;
  }>;
  noRecordsText: string;
  doctorLabel: string;
  footer: string;
  pageLabel: string;
  ofLabel: string;
  isRTL: boolean;
  labels: {
    name: string;
    dateOfBirth: string;
    height: string;
    weight: string;
  };
}): string {
  const direction = data.isRTL ? "rtl" : "ltr";
  const textAlign = data.isRTL ? "right" : "left";
  
  const allergiesList = data.allergies.length > 0
    ? data.allergies.map(a => 
        `<li>${a.allergen}${a.reaction ? ` - ${a.reaction}` : ""}${a.severity ? ` (${a.severity})` : ""}</li>`
      ).join("")
    : `<li>${data.noAllergiesText}</li>`;
    
  const medicationsList = data.medications.length > 0
    ? data.medications.map(m => 
        `<li>${m.name}${m.dosage ? ` - ${m.dosage}` : ""}${m.frequency ? ` (${m.frequency})` : ""}</li>`
      ).join("")
    : `<li>${data.noMedicationsText}</li>`;

  const recordsList = data.records.length > 0
    ? data.records.map(r => `
        <div style="margin-bottom: 12px; padding: 8px; background: #f5f5f5; border-radius: 4px;">
          <div style="font-weight: bold; margin-bottom: 4px;">${r.date} - ${r.title} (${r.type})</div>
          ${r.description ? `<div style="color: #666; font-size: 12px; margin-bottom: 4px;">${r.description}</div>` : ""}
          ${r.doctor ? `<div style="color: #888; font-size: 11px;">${data.doctorLabel}: ${r.doctor}</div>` : ""}
        </div>
      `).join("")
    : `<p>${data.noRecordsText}</p>`;

  return `
    <!DOCTYPE html>
    <html dir="${direction}" lang="${data.isRTL ? "ar" : "en"}">
    <head>
      <meta charset="UTF-8">
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap');
        
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }
        
        body {
          font-family: 'Amiri', 'Arial', sans-serif;
          font-size: 14px;
          line-height: 1.6;
          color: #333;
          direction: ${direction};
          text-align: ${textAlign};
          padding: 20px;
        }
        
        h1 {
          font-size: 24px;
          text-align: center;
          margin-bottom: 8px;
          color: #1a1a1a;
        }
        
        .date {
          text-align: center;
          color: #666;
          font-size: 12px;
          margin-bottom: 24px;
        }
        
        h2 {
          font-size: 18px;
          margin-top: 24px;
          margin-bottom: 12px;
          color: #2563eb;
          border-bottom: 1px solid #e5e5e5;
          padding-bottom: 4px;
        }
        
        ul {
          list-style-type: disc;
          padding-${data.isRTL ? "right" : "left"}: 24px;
          margin-bottom: 16px;
        }
        
        li {
          margin-bottom: 4px;
        }
        
        .personal-info {
          background: #f9fafb;
          padding: 16px;
          border-radius: 8px;
          margin-bottom: 16px;
        }
        
        .personal-info p {
          margin-bottom: 4px;
        }
        
        .footer {
          text-align: center;
          color: #888;
          font-size: 10px;
          margin-top: 32px;
          padding-top: 16px;
          border-top: 1px solid #e5e5e5;
        }
      </style>
    </head>
    <body>
      <h1>${data.title}</h1>
      <div class="date">${data.generatedDate}</div>
      
      <h2>${data.labels.name.split(":")[0] || "Personal Information"}</h2>
      <div class="personal-info">
        <p><strong>${data.labels.name}:</strong> ${data.personalInfo.name}</p>
        <p><strong>${data.labels.dateOfBirth}:</strong> ${data.personalInfo.dateOfBirth}</p>
        <p><strong>${data.labels.height}:</strong> ${data.personalInfo.height}</p>
        <p><strong>${data.labels.weight}:</strong> ${data.personalInfo.weight}</p>
      </div>
      
      <h2>${data.allergiesTitle}</h2>
      <ul>${allergiesList}</ul>
      
      <h2>${data.medicationsTitle}</h2>
      <ul>${medicationsList}</ul>
      
      <h2>${data.medicalHistoryTitle}</h2>
      ${recordsList}
      
      <div class="footer">${data.footer}</div>
    </body>
    </html>
  `;
}
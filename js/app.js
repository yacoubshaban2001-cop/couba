const pdfActions = document.getElementById("pdf-actions");
const pdfViewerBox = document.getElementById("pdf-viewer-box");
const pdfFrame = document.getElementById("pdf-frame");

if (pdfActions && product.pdfUrl) {
  pdfActions.innerHTML = `
    <a href="${product.pdfUrl}" target="_blank" rel="noopener noreferrer">فتح ملف PDF</a>
    <button type="button" id="toggle-pdf-preview">معاينة داخل الصفحة</button>
  `;

  const toggleBtn = document.getElementById("toggle-pdf-preview");
  if (toggleBtn && pdfViewerBox && pdfFrame) {
    toggleBtn.addEventListener("click", () => {
      const isHidden = pdfViewerBox.style.display === "none";
      pdfViewerBox.style.display = isHidden ? "block" : "none";
      if (isHidden && !pdfFrame.src.endsWith(product.pdfUrl)) {
        pdfFrame.src = product.pdfUrl;
      }
    });
  }
}

import React, { useState } from "react";
import { PDFDocument, rgb } from "pdf-lib";
import { ReactSortable } from "react-sortablejs";

export default function MergePDFApp() {
  const [files, setFiles] = useState([]);
  const [downloadUrl, setDownloadUrl] = useState("");
  const [isMerging, setIsMerging] = useState(false);

  const handleFiles = async (e) => {
    const selectedFiles = Array.from(e.target.files);

    const filesWithPages = await Promise.all(
      selectedFiles.map(async (file) => {
        let pages = 1;
        try {
          if (file.type === "application/pdf") {
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await PDFDocument.load(arrayBuffer);
            pages = pdf.getPageCount();
          }
        } catch {
          console.warn(`Error leyendo ${file.name} como PDF`);
        }

        return {
          file,
          name: file.name,
          pages,
        };
      })
    );

    setFiles(filesWithPages);
    setDownloadUrl("");
  };

  const mergePDFs = async () => {
    if (files.length === 0) return alert("Selecciona al menos un archivo (PDF o imagen)");
    setIsMerging(true);
    setDownloadUrl("");

    try {
      const mergedPdf = await PDFDocument.create();

      for (const item of files) {
        const file = item.file;
        const arrayBuffer = await file.arrayBuffer();

        if (file.type === "application/pdf") {
         
          const pdf = await PDFDocument.load(arrayBuffer);
          const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
          copiedPages.forEach((page) => mergedPdf.addPage(page));
        } else if (file.type.startsWith("image/")) {
          
          const imgPdf = await PDFDocument.create();
          let image;
          if (file.type === "image/jpeg" || file.type === "image/jpg") {
            image = await imgPdf.embedJpg(arrayBuffer);
          } else {
            image = await imgPdf.embedPng(arrayBuffer);
          }

          const page = imgPdf.addPage([image.width, image.height]);
          page.drawImage(image, {
            x: 0,
            y: 0,
            width: image.width,
            height: image.height,
          });

          const imgPdfBytes = await imgPdf.save();
          const pdfToAdd = await PDFDocument.load(imgPdfBytes);
          const copiedPages = await mergedPdf.copyPages(pdfToAdd, [0]);
          mergedPdf.addPage(copiedPages[0]);
        }
      }

      const mergedPdfFile = await mergedPdf.save();
      const blob = new Blob([mergedPdfFile], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
    } catch (error) {
      console.error("Error al unir archivos:", error);
      alert("Ocurrió un error al unir los archivos.");
    } finally {
      setIsMerging(false);
    }
  };

  const resetApp = () => {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setFiles([]);
    setDownloadUrl("");
    setIsMerging(false);
  };

  return (
    <div className="min-h-screen bg-gradient-br from-[#0f172a] to-[#1e293b] flex items-center justify-center p-6">
      <div className="w-full max-w-3xl bg-[#1e293b]/80 backdrop-blur-lg border border-gray-700 rounded-2xl shadow-2xl p-8">
        <h1 className="text-3xl font-bold text-center mb-6 text-gray-100 tracking-wide">
          🧩 Unir Archivos PDF o Imágenes
        </h1>

        <div className="mb-6">
          <label
            htmlFor="pdfFiles"
            className="cursor-pointer block w-full p-6 border-2 border-dashed border-gray-600 rounded-xl text-center text-gray-300 hover:border-blue-500 hover:bg-[#0f172a]/60 transition"
          >
            <p className="font-medium text-gray-200">
              Arrastra tus PDFs o Imágenes aquí o haz clic para seleccionarlos
            </p>
            <input
              id="pdfFiles"
              type="file"
              multiple
              accept="application/pdf,image/*"
              onChange={handleFiles}
              className="hidden"
            />
          </label>
        </div>

        {files.length > 0 && (
          <div className="mb-6">
            <h2 className="font-semibold text-gray-300 mb-3">
              Archivos seleccionados ({files.length}):
            </h2>
            <ReactSortable
              list={files}
              setList={setFiles}
              className="space-y-2"
              animation={200}
            >
              {files.map((item, index) => (
                <div
                  key={index}
                  className="p-3 bg-[#334155]/70 rounded-lg shadow-sm flex justify-between items-center hover:bg-[#475569]/80 transition"
                >
                  <div>
                    <p className="font-medium text-gray-100">{item.name}</p>
                    <p className="text-sm text-gray-400">
                      {item.file.type.startsWith("image/")
                        ? "Imagen convertida a PDF"
                        : `${item.pages} página${item.pages > 1 ? "s" : ""}`}
                    </p>
                  </div>
                  <span className="text-gray-400 cursor-move text-lg">☰</span>
                </div>
              ))}
            </ReactSortable>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={mergePDFs}
            disabled={isMerging}
            className={`flex-1 font-semibold px-4 py-3 rounded-lg transition ${
              isMerging
                ? "bg-gray-600 text-gray-300 cursor-not-allowed"
                : "bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-500/20"
            }`}
          >
            {isMerging ? "Uniendo archivos..." : "Unir archivos"}
          </button>

          {downloadUrl && (
            <a
              href={downloadUrl}
              download="documento_unido.pdf"
              className="flex-1 text-center bg-emerald-600 text-white font-semibold px-4 py-3 rounded-lg hover:bg-emerald-500 transition shadow-lg shadow-emerald-500/20"
            >
              Descargar PDF
            </a>
          )}
        </div>

        {downloadUrl && (
          <button
            onClick={resetApp}
            className="w-full mt-4 bg-gray-700 text-gray-200 font-semibold px-4 py-3 rounded-lg hover:bg-gray-600 transition"
          >
            🔄 Nuevo proyecto
          </button>
        )}

        <p className="mt-6 text-gray-400 text-sm text-center">
          Puedes subir hasta 10 archivos PDF o imágenes y reorganizarlos antes de unirlos.
        </p>
      </div>
    </div>
  );
}

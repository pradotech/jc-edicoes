import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.js?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

/**
 * Renderiza a 1ª página de um PDF (File local ou URL pública) em uma imagem JPEG leve
 * para usar como capa rápida no portal do leitor.
 */
export async function gerarCapaDoPdf(fonte: File | string): Promise<File> {
  const objectUrl = typeof fonte === 'string' ? fonte : URL.createObjectURL(fonte);
  const loadingTask = pdfjsLib.getDocument({ url: objectUrl });

  try {
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);

    const viewportBase = page.getViewport({ scale: 1 });
    const larguraAlvo = 640;
    const escala = larguraAlvo / viewportBase.width;
    const viewport = page.getViewport({ scale: escala });

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Contexto 2D indisponível para gerar capa.');
    }

    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);

    await page.render({
      canvasContext: context,
      viewport,
    }).promise;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (resultado) => {
          if (resultado) resolve(resultado);
          else reject(new Error('Falha ao converter capa para JPEG.'));
        },
        'image/jpeg',
        0.84,
      );
    });

    return new File([blob], 'capa.jpg', { type: 'image/jpeg' });
  } finally {
    await loadingTask.destroy();
    if (typeof fonte !== 'string') {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

/**
 * Image Utilities for Canvas Manipulation
 */

export const drawToCanvas = (image, canvas) => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    canvas.width = image.width;
    canvas.height = image.height;
    ctx.drawImage(image, 0, 0);
};

export const applyFilters = (canvas, originalImage, settings) => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const { brightness, contrast, grayscale } = settings;

    // Ensure canvas dimensions match the current state image
    canvas.width = originalImage.width;
    canvas.height = originalImage.height;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Apply filters directly to the context
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) grayscale(${grayscale ? 100 : 0}%)`;
    ctx.drawImage(originalImage, 0, 0);
};

export const rotateCanvas = (canvas, degrees) => {
    return new Promise((resolve) => {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        tempCtx.drawImage(canvas, 0, 0);

        if (Math.abs(degrees) === 90) {
            canvas.width = tempCanvas.height;
            canvas.height = tempCanvas.width;
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((degrees * Math.PI) / 180);
        ctx.drawImage(tempCanvas, -tempCanvas.width / 2, -tempCanvas.height / 2);
        ctx.restore();

        const updatedImage = new Image();
        updatedImage.onload = () => resolve(updatedImage);
        updatedImage.src = canvas.toDataURL();
    });
};

export const cropCanvas = (canvas, originalImage, cropSettings) => {
    return new Promise((resolve) => {
        const { left, right, top, bottom } = cropSettings;
        
        const x = (left / 100) * originalImage.width;
        const y = (top / 100) * originalImage.height;
        const width = originalImage.width * (1 - (left + right) / 100);
        const height = originalImage.height * (1 - (top + bottom) / 100);

        if (width <= 0 || height <= 0) {
            resolve(originalImage);
            return;
        }

        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        canvas.width = width;
        canvas.height = height;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(originalImage, x, y, width, height, 0, 0, width, height);

        const updatedImage = new Image();
        updatedImage.onload = () => resolve(updatedImage);
        updatedImage.src = canvas.toDataURL();
    });
};

// Helper for OCR to get clean image from canvas
export const getCanvasBlob = (canvas) => {
    return new Promise((resolve) => {
        canvas.toBlob((blob) => {
            resolve(blob);
        }, 'image/png');
    });
};

import * as imageUtils from './utils/imageUtils.js';

// DOM Elements
const tabBtns = document.querySelectorAll('.tab-btn');
const tabPanels = document.querySelectorAll('.tab-panel');
const imageUpload = document.getElementById('imageUpload');
const editorSection = document.getElementById('editorSection');
const closeEditor = document.getElementById('closeEditor');
const mainCanvas = document.getElementById('mainCanvas');
const brightnessRange = document.getElementById('brightnessRange');
const contrastRange = document.getElementById('contrastRange');
const rotateLeft = document.getElementById('rotateLeft');
const rotateRight = document.getElementById('rotateRight');
const resetEditorBtn = document.getElementById('resetEditorBtn');
const processBtn = document.getElementById('processBtn');
const ocrLoading = document.getElementById('ocrLoading');
const ocrResultContainer = document.getElementById('ocrResultContainer');
const ocrText = document.getElementById('ocrText');
const analyzeBtn = document.getElementById('analyzeBtn');
const aiLoading = document.getElementById('aiLoading');
const aiResultContainer = document.getElementById('aiResultContainer');
const aiText = document.getElementById('aiText');
const aiError = document.getElementById('aiError');
const cropOverlay = document.getElementById('cropOverlay');

// Crop Sliders
const cropLeft = document.getElementById('cropLeft');
const cropRight = document.getElementById('cropRight');
const cropTop = document.getElementById('cropTop');
const cropBottom = document.getElementById('cropBottom');

// State
let baseImage = null; // The original uploaded image (never changes unless new upload)
let workingImage = null; // The image after cumulative crops and rotations

// --- Tab Switching ---
tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        tabBtns.forEach(b => b.classList.remove('active'));
        tabPanels.forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(target).classList.add('active');
    });
});

// --- Image Loading ---
imageUpload.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
            baseImage = img;
            workingImage = img;
            resetAllEditorStates();
            imageUtils.drawToCanvas(img, mainCanvas);
            editorSection.classList.remove('hidden');
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
});

closeEditor.addEventListener('click', () => {
    editorSection.classList.add('hidden');
    imageUpload.value = '';
    resetUIResults();
});

function resetUIResults() {
    ocrResultContainer.classList.add('hidden');
    aiResultContainer.classList.add('hidden');
    ocrText.textContent = '';
    aiText.textContent = '';
    aiError.classList.add('hidden');
    ocrLoading.classList.add('hidden');
    aiLoading.classList.add('hidden');
}

function resetAllEditorStates() {
    brightnessRange.value = 100;
    contrastRange.value = 100;
    cropLeft.value = 0;
    cropRight.value = 100;
    cropTop.value = 0;
    cropBottom.value = 100;
    resetUIResults();
}

resetEditorBtn.addEventListener('click', () => {
    workingImage = baseImage;
    resetAllEditorStates();
    imageUtils.drawToCanvas(workingImage, mainCanvas);
});

// --- Image Editing ---
function updateEffects() {
    if (!workingImage) return;
    imageUtils.applyFilters(mainCanvas, workingImage, {
        brightness: brightnessRange.value,
        contrast: contrastRange.value,
    });
    updateCropOverlay();
}

function updateCropOverlay() {
    const canvasWidth = mainCanvas.offsetWidth;
    const canvasHeight = mainCanvas.offsetHeight;

    cropOverlay.classList.remove('hidden');

    const leftPx = (cropLeft.value / 100) * canvasWidth;
    const topPx = (cropTop.value / 100) * canvasHeight;
    const widthPx = ((cropRight.value - cropLeft.value) / 100) * canvasWidth;
    const heightPx = ((cropBottom.value - cropTop.value) / 100) * canvasHeight;

    cropOverlay.style.left = `${leftPx}px`;
    cropOverlay.style.top = `${topPx}px`;
    cropOverlay.style.width = `${Math.max(0, widthPx)}px`;
    cropOverlay.style.height = `${Math.max(0, heightPx)}px`;
}

[brightnessRange, contrastRange, cropLeft, cropRight, cropTop, cropBottom].forEach(el => {
    el.addEventListener('input', updateEffects);
});

rotateLeft.addEventListener('click', async () => {
    rotateLeft.disabled = true;
    workingImage = await imageUtils.rotateCanvas(mainCanvas, -90);
    updateEffects();
    rotateLeft.disabled = false;
});

rotateRight.addEventListener('click', async () => {
    rotateRight.disabled = true;
    workingImage = await imageUtils.rotateCanvas(mainCanvas, 90);
    updateEffects();
    rotateRight.disabled = false;
});

async function handleCrop() {
    if (!workingImage) return;

    const hasCrop = parseInt(cropLeft.value) > 0 || parseInt(cropRight.value) < 100 ||
        parseInt(cropTop.value) > 0 || parseInt(cropBottom.value) < 100;

    if (!hasCrop) return;

    workingImage = await imageUtils.cropCanvas(mainCanvas, workingImage, {
        left: parseInt(cropLeft.value),
        right: 100 - parseInt(cropRight.value),
        top: parseInt(cropTop.value),
        bottom: 100 - parseInt(cropBottom.value)
    });

    cropLeft.value = 0;
    cropRight.value = 100;
    cropTop.value = 0;
    cropBottom.value = 100;
    updateEffects();
    cropOverlay.classList.add('hidden');
}

// --- OCR Processing ---
processBtn.addEventListener('click', async () => {
    processBtn.disabled = true;
    try {
        await handleCrop();

        ocrLoading.classList.remove('hidden');
        ocrResultContainer.classList.add('hidden');
        aiResultContainer.classList.add('hidden');

        const imageData = mainCanvas.toDataURL('image/png');
        const { data: { text } } = await Tesseract.recognize(imageData, 'eng');

        ocrText.textContent = text.trim() || "No text detected.";
        ocrResultContainer.classList.remove('hidden');
    } catch (error) {
        console.error("OCR Error:", error);
        ocrText.textContent = "Error processing image.";
        ocrResultContainer.classList.remove('hidden');
    } finally {
        ocrLoading.classList.add('hidden');
        processBtn.disabled = false;
    }
});

// --- AI Analysis ---
analyzeBtn.addEventListener('click', async () => {
    analyzeBtn.disabled = true;
    aiLoading.classList.remove('hidden');
    aiResultContainer.classList.remove('hidden');
    aiText.textContent = '';
    aiError.classList.add('hidden');
    aiError.textContent = '';

    try {
        const fileInput = document.getElementById('imageUpload');
        const filename = fileInput.files[0] ? fileInput.files[0].name : "unknown_file";
        // Consistent format: YYYY-MM-DD HH:MM:SS
        const dateScanned = new Date().toISOString().replace('T', ' ').split('.')[0];

        const response = await fetch('/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                filename: filename,
                text: ocrText.textContent,
                date_scanned: dateScanned
            })
        });

        const result = await response.json();

        if (response.ok) {
            aiText.innerHTML = `<strong>Classification:</strong> ${result.classification}<br><strong>Summary:</strong> ${result.summary}`;
            aiText.classList.remove('hidden');
        } else {
            throw new Error(`Error 500: the server could not do ai analysis`);
        }
    } catch (error) {
        aiText.classList.add('hidden');
        aiError.textContent = error.message;
        aiError.classList.remove('hidden');
    } finally {
        aiLoading.classList.add('hidden');
        analyzeBtn.disabled = false;
    }
});

// --- Results Dashboard ---
let currentPage = 1;

async function loadResults(page = 1) {
    const applyFiltersBtn = document.getElementById('applyFiltersBtn');
    const pageBtns = document.querySelectorAll('.page-btn');
    
    if (applyFiltersBtn) applyFiltersBtn.disabled = true;
    pageBtns.forEach(btn => btn.disabled = true);

    const resultsBody = document.getElementById('resultsBody');
    resultsBody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 40px;">Loading results...</td></tr>';

    const filters = {
        filename: document.getElementById('filterFilename').value,
        date: document.getElementById('filterDate').value,
        classification: document.getElementById('filterClassification').value,
        text: document.getElementById('filterText').value,
        summary: document.getElementById('filterSummary').value,
        sort: document.getElementById('sortOrder').value
    };

    const queryParams = new URLSearchParams({
        page: page,
        ...filters
    });

    try {
        const response = await fetch(`/scans?${queryParams}`);
        const data = await response.json();

        renderResults(data.items);
        renderPagination(data.total_pages, data.current_page);
        currentPage = data.current_page;
    } catch (error) {
        console.error("Error loading results:", error);
        resultsBody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 40px; color: red;">Error loading results. Please try again.</td></tr>';
    } finally {
        if (applyFiltersBtn) applyFiltersBtn.disabled = false;
        pageBtns.forEach(btn => {
            // Only re-enable if it's still in document (though not strictly necessary)
            if (document.body.contains(btn)) {
                btn.disabled = false;
            }
        });
    }
}

function renderResults(items) {
    const resultsBody = document.getElementById('resultsBody');
    resultsBody.innerHTML = '';

    if (items.length === 0) {
        resultsBody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 40px;">No results found.</td></tr>';
        return;
    }

    items.forEach(item => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${item.filename}</td>
            <td>${item.date_scanned}</td>
            <td>${item.extracted_text}</td>
            <td>${item.classification}</td>
            <td>${item.summary}</td>
        `;
        resultsBody.appendChild(row);
    });
}

function renderPagination(totalPages, currentPage) {
    const containers = [document.getElementById('paginationTop'), document.getElementById('paginationBottom')];

    containers.forEach(container => {
        container.innerHTML = '';
        if (totalPages <= 1) return;

        // Prev
        const prevBtn = document.createElement('button');
        prevBtn.className = 'page-btn';
        prevBtn.textContent = 'Prev';
        prevBtn.disabled = currentPage === 1;
        prevBtn.onclick = () => loadResults(currentPage - 1);
        container.appendChild(prevBtn);

        // Page numbers
        for (let i = 1; i <= totalPages; i++) {
            const pageBtn = document.createElement('button');
            pageBtn.className = `page-btn ${i === currentPage ? 'active' : ''}`;
            pageBtn.textContent = i;
            pageBtn.onclick = () => loadResults(i);
            container.appendChild(pageBtn);
        }

        // Next
        const nextBtn = document.createElement('button');
        nextBtn.className = 'page-btn';
        nextBtn.textContent = 'Next';
        nextBtn.disabled = currentPage === totalPages;
        nextBtn.onclick = () => loadResults(currentPage + 1);
        container.appendChild(nextBtn);
    });
}

// Tab click enhancement: Load results when switching to results tab
tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        if (btn.dataset.tab === 'results') {
            loadResults(1);
        }
    });
});

document.getElementById('applyFiltersBtn').addEventListener('click', () => {
    loadResults(1);
});



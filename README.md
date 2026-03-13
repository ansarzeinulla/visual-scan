# Visual Scan

**Visual Scan** is a sophisticated document management and analysis platform that leverages OCR and AI to help users digitize, categorize, and summarize their documents instantly.

---

## 🎯 Project Objective

The primary goal of Visual Scan is to provide a seamless bridge between physical documents and digital insights. By combining browser-based OCR with powerful Large Language Models (LLMs), it enables users to transform raw document images into structured, searchable data with meaningful summaries.

### Key Features
- **OCR Engine**: Utilizes Tesseract.js for fast, client-side text extraction.
- **AI-Powered Analysis**: Integrates with Groq's high-performance LLMs for instant document classification and summarization.
- **Persistent Scan History**: Automatically logs every scan for future reference.
- **Advanced Dashboard**: Filter, sort, and paginate through your document history.
- **Error Resilient**: Robust handling of API rate limits, authentication issues, and corrupted data files.

---

## 📂 Project Structure

```text
visual-scan/
├── backend/
│   ├── main.py          # FastAPI application entry point
│   ├── routes/
│   │   └── ai.py        # AI Analysis and Scans history endpoints
│   ├── models/
│   │   └── document.py  # Data persistence and filtering logic
│   └── logs/
│       └── scans.json   # JSON "database" for scan history
├── frontend/
│   ├── index.html       # Main UI structure
│   ├── styles.css       # Premium responsive design
│   ├── app.js           # Frontend logic and API integration
│   └── utils/           # Helper scripts (OCR, Image processing)
├── requirements.txt     # Python dependencies
└── .env                 # Environment variables (API Keys)
```

---

## 🚀 Setup Instructions

### Backend Setup
1. **Create a Virtual Environment** (Optional but recommended):
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```
2. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```
3. **Configure Environment Variables**:
   Create a `.env` file in the root directory:
   ```env
   GROQ_API_KEY=your_actual_groq_api_key
   ```

### Frontend Setup
- The frontend is served directly by FastAPI. No separate server or build step is required. Ensure all files in `frontend/` and `public/` are present.

---

## 🏃 Commands to Run Locally

To start the application, run the following command from the project root:

```bash
uvicorn backend.main:app --host 0.0.0.0 --port 3000 --reload
```
Once started, open your browser at [http://localhost:3000](http://localhost:3000).

---

## 📖 API Documentation

### 1. `POST /analyze`
Analyzes extracted text using AI and logs the result.

**Request Body:**
```json
{
  "filename": "invoice_123.pdf",
  "text": "Extracted text content...",
  "date_scanned": "2024-03-21T10:00:00"
}
```

**Response Payload (Success):**
```json
{
  "status": "success",
  "classification": "Invoice",
  "summary": "This document appears to be an invoice from Company X for $500."
}
```

**Common Error Responses:**
- `401 Unauthorized`: Invalid API Key.
- `429 Too Many Requests`: AI service rate limit reached.
- `500 Internal Server Error`: General AI processing failure.

### 2. `GET /scans`
Retrieves paginated and filtered scan history.

**Query Parameters:**
- `page` (int): Page number (default: 1)
- `filename` (str): Filter by name
- `classification` (str): Filter by type
- `sort` (str): "asc" or "desc"

**Response Payload:**
```json
{
  "items": [...],
  "total_pages": 5,
  "current_page": 1,
  "total_items": 100
}
```

---

## 🛠 Usage Instructions

1. **Upload**: Drag and drop or click to select an image (PNG, JPG) in the "Upload Document" section.
2. **Scan**: Wait for the OCR process to extract text from the image. You will see the text appear in the extraction preview.
3. **Analyze**: Click "AI Analyze" to send the text to the backend. The AI will categorize the document and provide a summary.
4. **View Results**: Scroll down to the "Scan History" table to see all your previous scans. Use the search bars and sorting headers to find specific documents.

---

## ✨ Bonus Features
- **Data Integrity Guard**: The backend automatically recovers from corrupted `scans.json` files by defaulting to an empty list rather than crashing.
- **Glassmorphism UI**: A modern, premium design with blur effects and smooth transitions.
- **Client-Side OCR**: No need to upload large images to the server for text extraction, saving bandwidth and improving privacy.
- **Responsive Dashboard**: Fully functional on mobile and desktop devices.

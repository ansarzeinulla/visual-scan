# Visual Scan

Visual Scan is a web application that allows users to upload images of documents, perform OCR (Optical Character Recognition) to extract text, and then use AI (Groq API) to classify and summarize the document content.

## Features

- **Document Scanning**: Upload images (PNG, JPG) and extract text using Tesseract.js.
- **AI Analysis**: Get instant document classification and summaries using Groq's `llama-3.3-70b-versatile` model.
- **Results Dashboard**: A filterable and sortable history of all scanned documents with pagination.
- **Privacy First**: Local OCR processing and transparent AI analysis logging.

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript, Tesseract.js
- **Backend**: Python 3, FastAPI, Uvicorn, Groq API SDK
- **Data Persistence**: JSON-based logging for scan history

## Prerequisites

- Python 3.8+
- [Groq API Key](https://console.groq.com/)

## Installation

1.  **Clone the repository**:
    ```bash
    git clone https://01.tomorrow-school.ai/git/azeinulla/visual-scan.git
    cd visual-scan
    ```

2.  **Install dependencies**:
    ```bash
    pip install -r requirements.txt
    ```

## Configuration

1.  Create a `.env` file in the root directory:
    ```bash
    touch .env
    ```

2.  Add your Groq API key to the `.env` file:
    ```env
    GROQ_API_KEY=your_groq_api_key_here
    ```

## Running the Project

1.  **Start the Backend Server**:
    ```bash
    uvicorn backend.main:app --port 3000 --reload
    ```

2.  **Access the Application**:
    Open your browser and navigate to `http://localhost:3000`.

## Directory Structure

- `frontend/`: Contains the user interface (HTML, CSS, JS).
- `backend/`: Fastapi application and AI route logic.
- `backend/logs/scans.json`: Persistent storage for scan history.

## Development

- The backend uses FastAPI with auto-reload enabled (via `--reload`).
- The frontend interacts with the `/analyze` and `/scans` endpoints.

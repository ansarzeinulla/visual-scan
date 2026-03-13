from fastapi import APIRouter, HTTPException
import random
import asyncio
from pydantic import BaseModel, Field
import json
import os
from datetime import datetime
from groq import Groq
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

router = APIRouter()

LOG_FILE = os.path.join("backend", "logs", "scans.json")
client = Groq(api_key=os.getenv("GROQ_API_KEY"))

class AnalysisRequest(BaseModel):
    filename: str
    text: str
    date_scanned: str

class AnalysisResponse(BaseModel):
    status: str = Field(..., description="Success or error status")
    classification: str = Field(..., description="The type of document (e.g., Invoice, Receipt, Report)")
    summary: str = Field(..., description="A concise summary of the document content")

def log_scan(filename, date_scanned, extracted_text, classification, summary):
    try:
        if not os.path.exists(LOG_FILE):
            os.makedirs(os.path.dirname(LOG_FILE), exist_ok=True)
            with open(LOG_FILE, "w") as f:
                json.dump([], f)
        
        with open(LOG_FILE, "r") as f:
            logs = json.load(f)
        
        new_entry = {
            "filename": filename,
            "date_scanned": date_scanned,
            "extracted_text": extracted_text,
            "classification": classification,
            "summary": summary
        }
        
        logs.append(new_entry)
        
        with open(LOG_FILE, "w") as f:
            json.dump(logs, f, indent=4)
            
    except Exception as e:
        print(f"Error logging scan: {e}")

@router.post("/analyze", response_model=AnalysisResponse)
async def analyze_text(request: AnalysisRequest):
    print(f"Analyzing text from: {request.filename} using Groq")
    
    if not request.text.strip():
        return AnalysisResponse(
            status="success",
            classification="Empty Document",
            summary="No text was provided for analysis."
        )

    try:
        # Prompt for Groq
        prompt = f"""
        Analyze the following text extracted from a document named '{request.filename}'.
        
        TEXT:
        {request.text[:5000]}  # Limit text to avoid token overflow
        
        Provide your analysis in JSON format with two keys:
        1. 'classification': A short string representing the document type.
        2. 'summary': A concise summary (1-2 sentences) of the content.
        
        Return ONLY the JSON object.
        """

        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": "You are a specialized document analysis AI. You respond only in valid JSON."},
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"}
        )

        response_data = json.loads(completion.choices[0].message.content)
        classification = response_data.get("classification", "Unknown")
        summary = response_data.get("summary", "No summary provided.")

        # Log the scan
        log_scan(
            request.filename,
            request.date_scanned,
            request.text,
            classification,
            summary
        )
        
        return AnalysisResponse(
            status="success",
            classification=classification,
            summary=summary
        )
    except Exception as e:
        print(f"Groq API Error: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Internal Server Error: AI Model failed to process the request. {str(e)}"
        )
        
@router.get("/scans")
async def get_scans(
    page: int = 1,
    filename: str = "",
    date: str = "",
    classification: str = "",
    text: str = "",
    summary: str = "",
    sort: str = "desc"
):
    try:
        if not os.path.exists(LOG_FILE):
            return {"items": [], "total_pages": 0, "current_page": page}
            
        with open(LOG_FILE, "r") as f:
            logs = json.load(f)
        
        # Filtering logic
        filtered_logs = logs
        if filename:
            filtered_logs = [l for l in filtered_logs if filename.lower() in l["filename"].lower()]
        if date:
            # datetime-local sends YYYY-MM-DDTHH:MM, normalize to YYYY-MM-DD HH:MM
            norm_filter_date = date.replace("T", " ")
            # Also normalize stored dates for matching if they are in a different format
            filtered_logs = [l for l in filtered_logs if l["date_scanned"].replace("T", " ").startswith(norm_filter_date)]
        if classification:
            filtered_logs = [l for l in filtered_logs if classification.lower() in l["classification"].lower()]
        if text:
            filtered_logs = [l for l in filtered_logs if text.lower() in l["extracted_text"].lower()]
        if summary:
            filtered_logs = [l for l in filtered_logs if summary.lower() in l["summary"].lower()]
            
        # Sort by date
        is_reverse = sort.lower() == "desc"
        filtered_logs.sort(key=lambda x: x["date_scanned"], reverse=is_reverse)
        
        # Pagination
        limit = 20
        total_items = len(filtered_logs)
        total_pages = (total_items + limit - 1) // limit
        
        start = (page - 1) * limit
        end = start + limit
        
        paginated_logs = filtered_logs[start:end]
        
        return {
            "items": paginated_logs,
            "total_pages": total_pages,
            "current_page": page,
            "total_items": total_items
        }
        
    except Exception as e:
        print(f"Error fetching scans: {e}")
        raise HTTPException(status_code=500, detail="Error fetching scan results.")

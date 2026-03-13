from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
import json
import os
from groq import Groq, AuthenticationError as GroqAuthError, RateLimitError as GroqRateLimitError
from dotenv import load_dotenv
from backend.models.document import log_scan, get_scans_data

load_dotenv()


router = APIRouter()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

class AnalysisRequest(BaseModel):
    filename: str
    text: str
    date_scanned: str

class AnalysisResponse(BaseModel):
    status: str = Field(..., description="Success or error status")
    classification: str = Field(..., description="The type of document (e.g., Invoice, Receipt, Report)")
    summary: str = Field(..., description="A concise summary of the document content")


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
    except (GroqAuthError) as e:
        print(f"Authentication Error: {e}")
        raise HTTPException(
            status_code=401,
            detail="AI Service Authentication failed. Please check the API key."
        )
    except (GroqRateLimitError) as e:
        print(f"Rate Limit Error: {e}")
        raise HTTPException(
            status_code=429,
            detail="AI Service Rate Limit exceeded. Please try again later."
        )
    except Exception as e:
        print(f"AI API Error: {e}")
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
    result = get_scans_data(page, filename, date, classification, text, summary, sort)
    if result is None:
        raise HTTPException(status_code=500, detail="Error fetching scan results.")
    return result

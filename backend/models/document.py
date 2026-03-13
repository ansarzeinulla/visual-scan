import json
import os

LOG_FILE = os.path.join("backend", "logs", "scans.json")

def log_scan(filename, date_scanned, extracted_text, classification, summary):
    try:
        if not os.path.exists(LOG_FILE):
            os.makedirs(os.path.dirname(LOG_FILE), exist_ok=True)
            with open(LOG_FILE, "w") as f:
                json.dump([], f)
        
        try:
            with open(LOG_FILE, "r") as f:
                logs = json.load(f)
        except (json.JSONDecodeError, ValueError):
            logs = []
        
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

def get_scans_data(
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
            return {"items": [], "total_pages": 0, "current_page": page, "total_items": 0}
            
        try:
            with open(LOG_FILE, "r") as f:
                logs = json.load(f)
        except (json.JSONDecodeError, ValueError):
            logs = []
        
        # Filtering logic
        filtered_logs = logs
        if filename:
            filtered_logs = [l for l in filtered_logs if filename.lower() in l["filename"].lower()]
        if date:
            norm_filter_date = date.replace("T", " ")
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
        return None

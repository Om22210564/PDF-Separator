import threading
import uuid
from pathlib import Path

from fastapi import BackgroundTasks, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from app.detector import classify_pdf_pages
from app.splitter import split_pdf

# ── Storage directories ───────────────────────────────────────────────────────
UPLOAD_DIR = Path("storage/uploads")
OUTPUT_DIR = Path("storage/outputs")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="PDF Page Separator",
    description="Splits PDF pages into Color and B&W PDFs",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── In-memory job store ───────────────────────────────────────────────────────
# Maps job_id (str) -> job data (dict)
# For production scale, replace with Redis.
jobs: dict = {}
jobs_lock = threading.Lock()

MAX_FILE_SIZE = 50 * 1024 * 1024  # 50 MB


# ── Background processing ─────────────────────────────────────────────────────

def process_pdf(job_id: str, pdf_path: str) -> None:
    """
    Background task: classify pages, split PDF, update job state.
    Runs in a thread managed by FastAPI BackgroundTasks.
    """
    output_dir = OUTPUT_DIR / job_id
    output_dir.mkdir(parents=True, exist_ok=True)

    try:
        with jobs_lock:
            jobs[job_id]["status"] = "processing"
            jobs[job_id]["progress"] = 0

        def on_progress(current: int, total: int) -> None:
            # Detection phase maps to 0–80% of total progress
            pct = int((current / total) * 80)
            with jobs_lock:
                jobs[job_id]["progress"] = pct

        classifications = classify_pdf_pages(pdf_path, progress_callback=on_progress)

        color_pages = [p["page_number"] for p in classifications if p["is_color"]]
        bw_pages = [p["page_number"] for p in classifications if not p["is_color"]]

        with jobs_lock:
            jobs[job_id]["progress"] = 85  # splitting phase

        split_result = split_pdf(
            input_path=pdf_path,
            color_page_numbers=color_pages,
            bw_page_numbers=bw_pages,
            output_color_path=str(output_dir / "color.pdf"),
            output_bw_path=str(output_dir / "bw.pdf"),
        )

        with jobs_lock:
            jobs[job_id].update({
                "status": "done",
                "progress": 100,
                "total_pages": len(classifications),
                "color_pages": color_pages,
                "bw_pages": bw_pages,
                "has_color_pdf": split_result["color_count"] > 0,
                "has_bw_pdf": split_result["bw_count"] > 0,
            })

    except Exception as exc:
        with jobs_lock:
            jobs[job_id].update({
                "status": "error",
                "error": str(exc),
            })


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/health")
def health_check():
    return {"status": "ok", "version": "1.0.0"}


@app.post("/upload")
async def upload_pdf(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted.")

    content = await file.read()

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large. Maximum size is 50 MB.")

    if not content.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Invalid PDF file.")

    job_id = str(uuid.uuid4())
    upload_path = UPLOAD_DIR / job_id
    upload_path.mkdir(parents=True, exist_ok=True)
    pdf_path = upload_path / "input.pdf"

    with open(pdf_path, "wb") as f:
        f.write(content)

    with jobs_lock:
        jobs[job_id] = {
            "job_id": job_id,
            "status": "pending",
            "filename": file.filename,
            "progress": 0,
        }

    background_tasks.add_task(process_pdf, job_id, str(pdf_path))

    return {"job_id": job_id, "filename": file.filename}


@app.get("/status/{job_id}")
def get_status(job_id: str):
    with jobs_lock:
        job = jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    return job


@app.get("/download/{job_id}/{file_type}")
def download_pdf(job_id: str, file_type: str):
    if file_type not in ("color", "bw"):
        raise HTTPException(status_code=400, detail="file_type must be 'color' or 'bw'.")

    with jobs_lock:
        job = jobs.get(job_id)

    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    if job["status"] != "done":
        raise HTTPException(status_code=400, detail="Job is not complete yet.")

    file_path = OUTPUT_DIR / job_id / f"{file_type}.pdf"
    if not file_path.exists():
        raise HTTPException(
            status_code=404,
            detail=f"No {file_type} pages were found in this PDF.",
        )

    original_stem = Path(job["filename"]).stem
    download_name = f"{original_stem}_{file_type}.pdf"

    return FileResponse(
        path=str(file_path),
        media_type="application/pdf",
        filename=download_name,
    )

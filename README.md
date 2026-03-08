# PDF Page Separator

Automatically split a PDF into two files — one containing **color pages** and one containing **black & white pages** — using pixel-level color analysis.

---

## How It Works

Each page is rendered to a bitmap and analyzed at the pixel level using HSV color space. Pages where more than 0.5% of pixels have a saturation above 10% are classified as **color**. Everything else is **black & white**. This approach is far more reliable than checking PDF metadata or color space declarations, which are frequently wrong.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Backend | FastAPI (Python 3.11) |
| PDF Detection | PyMuPDF (fitz) + NumPy |
| PDF Splitting | pypdf |
| Containerization | Docker + Docker Compose |

---

## Project Structure

```
pdf-separator/
├── backend/
│   ├── app/
│   │   ├── main.py        # FastAPI routes & background job runner
│   │   ├── detector.py    # Pixel-level color classification algorithm
│   │   └── splitter.py    # PDF split & merge logic
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/           # API client (typed fetch + XHR upload)
│   │   ├── hooks/         # useJobStatus — polling hook
│   │   ├── components/    # UploadZone, ProcessingState, ResultState
│   │   └── App.tsx        # Top-level state machine
│   ├── vite.config.ts
│   └── Dockerfile
└── docker-compose.yml
```

---

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 20+
- (Optional) Docker & Docker Compose

---

### Option A — Local Development

**1. Backend**

```bash
cd backend
python -m venv venv

# macOS / Linux
source venv/bin/activate

# Windows
venv\Scripts\activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API is now running at `http://localhost:8000`
Interactive docs at `http://localhost:8000/docs`

**2. Frontend**

```bash
cd frontend
npm install
npm run dev
```

App is now running at `http://localhost:5173`

---

### Option B — Docker

```bash
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost |
| Backend API | http://localhost:8000 |
| API Docs | http://localhost:8000/docs |

---

## API Reference

### `GET /health`
Returns server status.

```json
{ "status": "ok", "version": "1.0.0" }
```

---

### `POST /upload`
Upload a PDF for processing.

- **Body:** `multipart/form-data` with field `file`
- **Limit:** 50 MB
- **Returns:**

```json
{ "job_id": "uuid", "filename": "example.pdf" }
```

---

### `GET /status/{job_id}`
Poll job progress. Call every 2 seconds until `status` is `done` or `error`.

```json
{
  "job_id": "uuid",
  "status": "done",
  "filename": "example.pdf",
  "total_pages": 12,
  "color_pages": [2, 5, 8],
  "bw_pages": [1, 3, 4, 6, 7, 9, 10, 11, 12],
  "has_color_pdf": true,
  "has_bw_pdf": true,
  "progress": 100
}
```

**Status values:** `pending` → `processing` → `done` | `error`

---

### `GET /download/{job_id}/{file_type}`
Download a processed PDF. `file_type` is `color` or `bw`.

Returns the PDF file as a binary stream with `Content-Disposition: attachment`.

---

## Detection Algorithm

```
For each page:
  1. Render to RGB bitmap at 72 DPI using PyMuPDF
  2. Convert to NumPy array (H × W × 3)
  3. Compute per-pixel HSV saturation:
       saturation = (max(R,G,B) - min(R,G,B)) / max(R,G,B)
  4. Count pixels where saturation > 0.10
  5. If colored_pixels / total_pixels > 0.005 → COLOR
     Else → BLACK & WHITE
```

**Tunable thresholds in `detector.py`:**

| Parameter | Default | Effect |
|---|---|---|
| `dpi` | 72 | Render resolution. Higher = slower but more precise. |
| `saturation_threshold` | 0.10 | Minimum saturation to count a pixel as colored. |
| `color_pixel_ratio` | 0.005 | Minimum fraction of colored pixels to flag a page. |

---

## UI Flow

```
Upload Screen  →  Processing Screen  →  Results Screen
(drag & drop)     (progress bar)        (download buttons)
```

- Drag and drop or click to browse for a PDF
- Progress updates every 2 seconds via polling
- Results show which page numbers are color vs B&W
- Download color PDF, B&W PDF, or both

---

## Limitations

- Processed files are stored in memory (job state) and on disk. Files are not automatically deleted — add a cleanup cron job for production.
- Job state is in-memory only. Restarting the backend loses all job records. Replace with Redis for production.
- Large PDFs (100+ pages) may take 10–30 seconds depending on hardware.

---

## License

MIT

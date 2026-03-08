import fitz  # PyMuPDF
import numpy as np
from PIL import Image
import io
from typing import Callable, List, Optional, Tuple


def render_page_to_array(page: fitz.Page, dpi: int = 72) -> np.ndarray:
    """Render a PDF page to a numpy RGB array."""
    mat = fitz.Matrix(dpi / 72, dpi / 72)
    pix = page.get_pixmap(matrix=mat, colorspace=fitz.csRGB)
    img_data = pix.tobytes("png")
    img = Image.open(io.BytesIO(img_data)).convert("RGB")
    return np.array(img)


def compute_saturation(rgb_array: np.ndarray) -> np.ndarray:
    """
    Convert an RGB numpy array to a per-pixel saturation map.
    Saturation = (max - min) / max per pixel (HSV definition).
    Returns float array in range [0, 1].
    """
    rgb_f = rgb_array.astype(np.float32) / 255.0
    r, g, b = rgb_f[..., 0], rgb_f[..., 1], rgb_f[..., 2]

    max_c = np.maximum(np.maximum(r, g), b)
    min_c = np.minimum(np.minimum(r, g), b)
    delta = max_c - min_c

    # Avoid division by zero for pure black pixels
    saturation = np.where(max_c > 0, delta / max_c, 0.0)
    return saturation


def is_page_color(
    page: fitz.Page,
    dpi: int = 72,
    saturation_threshold: float = 0.10,
    color_pixel_ratio: float = 0.005,
) -> Tuple[bool, dict]:
    """
    Classify a single PDF page as color or B&W.

    Strategy:
    1. Render the page to a pixel bitmap.
    2. Compute HSV saturation per pixel.
    3. If more than `color_pixel_ratio` fraction of pixels exceed
       `saturation_threshold`, classify as COLOR.

    Returns:
        (is_color: bool, debug_info: dict)
    """
    # Fast pre-check: embedded image XObjects are a strong signal
    image_list = page.get_images(full=False)
    has_images = len(image_list) > 0

    # Render to RGB array
    rgb_array = render_page_to_array(page, dpi=dpi)

    # Pixel-level saturation analysis
    saturation = compute_saturation(rgb_array)
    total_pixels = saturation.size
    colored_pixels = int(np.sum(saturation > saturation_threshold))
    ratio = colored_pixels / total_pixels

    is_color = ratio > color_pixel_ratio

    debug_info = {
        "has_embedded_images": has_images,
        "colored_pixel_ratio": round(float(ratio), 6),
        "saturation_threshold": saturation_threshold,
        "color_ratio_threshold": color_pixel_ratio,
    }

    return is_color, debug_info


def classify_pdf_pages(
    pdf_path: str,
    dpi: int = 72,
    saturation_threshold: float = 0.10,
    color_pixel_ratio: float = 0.005,
    progress_callback: Optional[Callable[[int, int], None]] = None,
) -> List[dict]:
    """
    Classify all pages in a PDF as color or B&W.

    Args:
        pdf_path: Path to the input PDF file.
        dpi: Render resolution (lower = faster, 72 is sufficient for detection).
        saturation_threshold: Minimum saturation to count a pixel as "colored".
        color_pixel_ratio: Minimum fraction of colored pixels to flag page as color.
        progress_callback: Optional fn(current_page, total_pages) called per page.

    Returns:
        List of dicts: [{page_number, is_color, debug}, ...]
    """
    doc = fitz.open(pdf_path)
    results = []
    total = len(doc)

    for i, page in enumerate(doc):
        is_color, debug_info = is_page_color(
            page,
            dpi=dpi,
            saturation_threshold=saturation_threshold,
            color_pixel_ratio=color_pixel_ratio,
        )
        results.append({
            "page_number": i + 1,  # 1-indexed for human readability
            "is_color": is_color,
            "debug": debug_info,
        })
        if progress_callback:
            progress_callback(i + 1, total)

    doc.close()
    return results

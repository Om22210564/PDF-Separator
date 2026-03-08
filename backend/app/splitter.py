from pathlib import Path
from typing import List

from pypdf import PdfReader, PdfWriter


def split_pdf(
    input_path: str,
    color_page_numbers: List[int],
    bw_page_numbers: List[int],
    output_color_path: str,
    output_bw_path: str,
) -> dict:
    """
    Split a PDF into two output files based on page classifications.

    Args:
        input_path: Path to the source PDF.
        color_page_numbers: 1-indexed list of pages classified as color.
        bw_page_numbers: 1-indexed list of pages classified as B&W.
        output_color_path: Where to write the color output PDF.
        output_bw_path: Where to write the B&W output PDF.

    Returns:
        dict with keys: color_path, bw_path, color_count, bw_count
    """
    reader = PdfReader(input_path)

    color_writer = PdfWriter()
    bw_writer = PdfWriter()

    for page_num in color_page_numbers:
        color_writer.add_page(reader.pages[page_num - 1])  # pypdf is 0-indexed

    for page_num in bw_page_numbers:
        bw_writer.add_page(reader.pages[page_num - 1])

    result = {
        "color_path": None,
        "bw_path": None,
        "color_count": len(color_page_numbers),
        "bw_count": len(bw_page_numbers),
    }

    if color_page_numbers:
        with open(output_color_path, "wb") as f:
            color_writer.write(f)
        result["color_path"] = output_color_path

    if bw_page_numbers:
        with open(output_bw_path, "wb") as f:
            bw_writer.write(f)
        result["bw_path"] = output_bw_path

    return result

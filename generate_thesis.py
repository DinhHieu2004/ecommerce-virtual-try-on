# -*- coding: utf-8 -*-
"""
Script tạo tài liệu luận văn tốt nghiệp dạng Word (.docx)
Đề tài: Ứng dụng kiến trúc Microservices với Spring Boot, Apache Kafka và React
        trong xây dựng sàn thương mại điện tử
"""

from docx import Document
from docx.shared import Pt, Inches, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.section import WD_ORIENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import os

# ============================================================
# CONFIGURATION - THAY ĐỔI THÔNG TIN CÁ NHÂN Ở ĐÂY
# ============================================================
CONFIG = {
    "university": "TRƯỜNG ĐẠI HỌC [TÊN TRƯỜNG]",
    "ministry": "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
    "faculty": "KHOA CÔNG NGHỆ THÔNG TIN",
    "thesis_type": "KHOÁ LUẬN TỐT NGHIỆP",
    "title": "ỨNG DỤNG KIẾN TRÚC MICROSERVICES VỚI\nSPRING BOOT, APACHE KAFKA VÀ REACT\nTRONG XÂY DỰNG SÀN THƯƠNG MẠI ĐIỆN TỬ",
    "title_short": "Ứng dụng kiến trúc Microservices với Spring Boot, Apache Kafka và React trong xây dựng sàn thương mại điện tử",
    "major": "Công nghệ thông tin",
    "class_name": "[Tên lớp]",
    "year_range": "20XX - 20XX",
    "students": [
        {"name": "[Họ và tên SV1]", "id": "[MSSV1]"},
        {"name": "[Họ và tên SV2]", "id": "[MSSV2]"},
    ],
    "advisor": "Ts. [Họ và tên GVHD]",
    "reviewer": "Ths. [Họ và tên GV phản biện]",
    "year": "2025",
}

OUTPUT_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "Tai_lieu_luan_van_tot_nghiep.docx")


# ============================================================
# HELPER FUNCTIONS
# ============================================================

def set_cell_shading(cell, color_hex):
    """Set background color for a table cell."""
    shading = OxmlElement('w:shd')
    shading.set(qn('w:fill'), color_hex)
    shading.set(qn('w:val'), 'clear')
    cell._tc.get_or_add_tcPr().append(shading)


def set_paragraph_format(paragraph, font_name="Times New Roman", font_size=13,
                         bold=False, italic=False, alignment=None,
                         space_before=0, space_after=6, line_spacing=1.5,
                         first_line_indent=None, color=None):
    """Apply formatting to a paragraph."""
    fmt = paragraph.paragraph_format
    fmt.space_before = Pt(space_before)
    fmt.space_after = Pt(space_after)
    fmt.line_spacing = line_spacing

    if alignment is not None:
        fmt.alignment = alignment

    if first_line_indent is not None:
        fmt.first_line_indent = Cm(first_line_indent)

    for run in paragraph.runs:
        run.font.name = font_name
        run.font.size = Pt(font_size)
        run.font.bold = bold
        run.font.italic = italic
        if color:
            run.font.color.rgb = RGBColor(*color)
        # Ensure Vietnamese characters render properly
        r = run._element
        rPr = r.get_or_add_rPr()
        rFonts = OxmlElement('w:rFonts')
        rFonts.set(qn('w:eastAsia'), font_name)
        rPr.append(rFonts)


def add_paragraph(doc, text, font_size=13, bold=False, italic=False,
                  alignment=None, space_before=0, space_after=6,
                  line_spacing=1.5, first_line_indent=None, color=None):
    """Add a formatted paragraph."""
    p = doc.add_paragraph()
    run = p.add_run(text)
    set_paragraph_format(p, font_size=font_size, bold=bold, italic=italic,
                         alignment=alignment, space_before=space_before,
                         space_after=space_after, line_spacing=line_spacing,
                         first_line_indent=first_line_indent, color=color)
    return p


def add_heading_custom(doc, text, level=1):
    """Add a heading with proper formatting."""
    h = doc.add_heading(text, level=level)
    for run in h.runs:
        run.font.name = "Times New Roman"
        run.font.color.rgb = RGBColor(0, 0, 0)
        r = run._element
        rPr = r.get_or_add_rPr()
        rFonts = OxmlElement('w:rFonts')
        rFonts.set(qn('w:eastAsia'), "Times New Roman")
        rPr.append(rFonts)
    return h


def add_table_row(table, cells_data, bold=False, header=False):
    """Add a row to a table with data."""
    row = table.add_row()
    for i, data in enumerate(cells_data):
        cell = row.cells[i]
        cell.text = str(data)
        for paragraph in cell.paragraphs:
            for run in paragraph.runs:
                run.font.name = "Times New Roman"
                run.font.size = Pt(12)
                run.font.bold = bold
        if header:
            set_cell_shading(cell, "4472C4")
            for paragraph in cell.paragraphs:
                for run in paragraph.runs:
                    run.font.color.rgb = RGBColor(255, 255, 255)
                    run.font.bold = True
    return row


def add_page_break(doc):
    """Add a page break."""
    doc.add_page_break()


def create_table(doc, headers, rows, col_widths=None):
    """Create a formatted table."""
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = 'Table Grid'
    table.alignment = WD_TABLE_ALIGNMENT.CENTER

    # Header row
    hdr = table.rows[0]
    for i, header in enumerate(headers):
        cell = hdr.cells[i]
        cell.text = header
        set_cell_shading(cell, "2F5496")
        for paragraph in cell.paragraphs:
            paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
            for run in paragraph.runs:
                run.font.name = "Times New Roman"
                run.font.size = Pt(12)
                run.font.bold = True
                run.font.color.rgb = RGBColor(255, 255, 255)

    # Data rows
    for row_data in rows:
        row = table.add_row()
        for i, data in enumerate(row_data):
            cell = row.cells[i]
            cell.text = str(data)
            for paragraph in cell.paragraphs:
                for run in paragraph.runs:
                    run.font.name = "Times New Roman"
                    run.font.size = Pt(12)

    if col_widths:
        for i, width in enumerate(col_widths):
            for row in table.rows:
                row.cells[i].width = Cm(width)

    return table


# ============================================================
# DOCUMENT SECTIONS
# ============================================================

def create_cover_page(doc):
    """Trang bìa."""
    for _ in range(3):
        add_paragraph(doc, "", font_size=13)

    add_paragraph(doc, CONFIG["ministry"], font_size=14, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER)
    add_paragraph(doc, CONFIG["university"], font_size=14, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER)
    add_paragraph(doc, CONFIG["faculty"], font_size=14, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER)

    for _ in range(3):
        add_paragraph(doc, "", font_size=13)

    add_paragraph(doc, CONFIG["thesis_type"], font_size=20, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER, space_after=20)

    add_paragraph(doc, CONFIG["title"], font_size=16, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER, space_after=30,
                  line_spacing=1.5)

    for _ in range(2):
        add_paragraph(doc, "", font_size=13)

    p = add_paragraph(doc, f"Ngành: {CONFIG['major']}", font_size=14,
                      alignment=WD_ALIGN_PARAGRAPH.CENTER)
    add_paragraph(doc, f"Niên khoá: {CONFIG['year_range']}", font_size=14,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER)
    add_paragraph(doc, f"Lớp: {CONFIG['class_name']}", font_size=14,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER)

    add_paragraph(doc, "", font_size=13)

    add_paragraph(doc, "Sinh viên thực hiện:", font_size=14,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER)
    for i, sv in enumerate(CONFIG["students"], 1):
        add_paragraph(doc, f"{i}. {sv['name']}    MSSV: {sv['id']}",
                      font_size=14, alignment=WD_ALIGN_PARAGRAPH.CENTER)

    for _ in range(3):
        add_paragraph(doc, "", font_size=13)

    add_paragraph(doc, f"TP. Hồ Chí Minh, {CONFIG['year']}", font_size=14,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER)

    add_page_break(doc)


def create_inner_cover(doc):
    """Trang phụ bìa có tên GVHD."""
    for _ in range(2):
        add_paragraph(doc, "", font_size=13)

    add_paragraph(doc, CONFIG["ministry"], font_size=14, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER)
    add_paragraph(doc, CONFIG["university"], font_size=14, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER)
    add_paragraph(doc, CONFIG["faculty"], font_size=14, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER)

    for _ in range(3):
        add_paragraph(doc, "", font_size=13)

    add_paragraph(doc, CONFIG["thesis_type"], font_size=20, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER, space_after=20)

    add_paragraph(doc, CONFIG["title"], font_size=16, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER, space_after=30,
                  line_spacing=1.5)

    for _ in range(2):
        add_paragraph(doc, "", font_size=13)

    # Two-column layout for advisor and students
    table = doc.add_table(rows=1, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER

    cell_left = table.rows[0].cells[0]
    p = cell_left.paragraphs[0]
    run = p.add_run("Giảng viên hướng dẫn:")
    run.font.name = "Times New Roman"
    run.font.size = Pt(14)
    run.font.bold = True
    p = cell_left.add_paragraph()
    run = p.add_run(CONFIG["advisor"])
    run.font.name = "Times New Roman"
    run.font.size = Pt(14)

    cell_right = table.rows[0].cells[1]
    p = cell_right.paragraphs[0]
    run = p.add_run("Sinh viên thực hiện:")
    run.font.name = "Times New Roman"
    run.font.size = Pt(14)
    run.font.bold = True
    for sv in CONFIG["students"]:
        p = cell_right.add_paragraph()
        run = p.add_run(f"{sv['name']}\n{sv['id']}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(14)

    # Remove table borders
    for row in table.rows:
        for cell in row.cells:
            tc = cell._tc
            tcPr = tc.get_or_add_tcPr()
            tcBorders = OxmlElement('w:tcBorders')
            for border_name in ['top', 'left', 'bottom', 'right']:
                border = OxmlElement(f'w:{border_name}')
                border.set(qn('w:val'), 'none')
                border.set(qn('w:sz'), '0')
                tcBorders.append(border)
            tcPr.append(tcBorders)

    add_page_break(doc)


def create_completion_page(doc):
    """Trang công trình hoàn tất."""
    student_names = " – ".join([sv["name"] for sv in CONFIG["students"]])

    add_paragraph(doc, f"CÔNG TRÌNH HOÀN TẤT TẠI {CONFIG['university']}",
                  font_size=14, bold=True, alignment=WD_ALIGN_PARAGRAPH.CENTER,
                  space_before=40, space_after=30)

    add_paragraph(doc, f"Cán bộ hướng dẫn: {CONFIG['advisor']}", font_size=13,
                  space_before=20, space_after=40)

    add_paragraph(doc, f"Cán bộ phản biện: {CONFIG['reviewer']}", font_size=13,
                  space_before=20, space_after=40)

    add_paragraph(doc, "", font_size=13)
    add_paragraph(doc, "", font_size=13)

    add_paragraph(doc,
                  f"Luận văn cử nhân được bảo vệ tại HỘI ĐỒNG CHẤM LUẬN VĂN CỬ NHÂN "
                  f"{CONFIG['university']} ngày .... tháng .... năm ....",
                  font_size=13, alignment=WD_ALIGN_PARAGRAPH.CENTER)

    add_page_break(doc)


def create_review_pages(doc):
    """Trang nhận xét GVHD và phản biện."""
    for reviewer_type in ["giảng viên hướng dẫn", "giảng viên phản biện"]:
        add_paragraph(doc, f"Nhận xét của {reviewer_type}:", font_size=14,
                      bold=True, space_before=20, space_after=10)
        for _ in range(20):
            add_paragraph(doc,
                          "......................................................."
                          "......................................................."
                          "...............",
                          font_size=13, space_after=2)
        add_page_break(doc)


def create_task_assignment(doc):
    """Nhiệm vụ luận văn."""
    # Header
    table = doc.add_table(rows=1, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER

    cell_left = table.rows[0].cells[0]
    p = cell_left.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(f"{CONFIG['ministry']}\n{CONFIG['university']}")
    run.font.name = "Times New Roman"
    run.font.size = Pt(12)
    run.font.bold = True

    cell_right = table.rows[0].cells[1]
    p = cell_right.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("CỘNG HÒA XÃ HỘI CHỦ NGHĨA\nVIỆT NAM\nĐộc lập - Tự do - Hạnh phúc")
    run.font.name = "Times New Roman"
    run.font.size = Pt(12)
    run.font.bold = True

    for row in table.rows:
        for cell in row.cells:
            tc = cell._tc
            tcPr = tc.get_or_add_tcPr()
            tcBorders = OxmlElement('w:tcBorders')
            for border_name in ['top', 'left', 'bottom', 'right']:
                border = OxmlElement(f'w:{border_name}')
                border.set(qn('w:val'), 'none')
                border.set(qn('w:sz'), '0')
                tcBorders.append(border)
            tcPr.append(tcBorders)

    add_paragraph(doc, "", font_size=8)
    add_paragraph(doc, "I. NHIỆM VỤ LUẬN VĂN CỬ NHÂN", font_size=14,
                  bold=True)

    for sv in CONFIG["students"]:
        add_paragraph(doc, f"Họ tên sinh viên: {sv['name']}    MSSV: {sv['id']}",
                      font_size=13)

    add_paragraph(doc, f"Chuyên ngành: {CONFIG['major']}    Ngành: {CONFIG['major']}",
                  font_size=13)

    add_paragraph(doc, "", font_size=8)
    add_paragraph(doc, f"II. TÊN ĐỀ TÀI: {CONFIG['title'].replace(chr(10), ' ')}",
                  font_size=13, bold=True)

    add_paragraph(doc, "III. NHIỆM VỤ VÀ NỘI DUNG", font_size=13, bold=True)
    add_paragraph(doc,
                  "• Nhiệm vụ: Tìm hiểu kiến trúc Microservices, Spring Boot, Apache Kafka, "
                  "React và các công nghệ liên quan để xây dựng sàn thương mại điện tử.",
                  font_size=13)
    add_paragraph(doc,
                  "• Nội dung: Tìm hiểu về công nghệ back-end (Spring Boot, Spring Cloud, "
                  "Spring Security), công nghệ front-end (React, TypeScript, Vite), kiến trúc "
                  "Microservices và Event-Driven Architecture, phân tích và thiết kế hệ thống, "
                  "triển khai phát triển phần mềm.",
                  font_size=13)

    add_paragraph(doc, "IV. NGÀY GIAO NHIỆM VỤ: .../.../.....", font_size=13)
    add_paragraph(doc, "V. NGÀY HOÀN THÀNH NHIỆM VỤ: .../.../.....", font_size=13)
    add_paragraph(doc, f"VI. HỌ VÀ TÊN CÁN BỘ HƯỚNG DẪN: {CONFIG['advisor']}",
                  font_size=13)

    add_paragraph(doc, "", font_size=13)

    # Signature table
    sig_table = doc.add_table(rows=2, cols=3)
    sig_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    headers = ["CÁN BỘ HƯỚNG DẪN", "CÁN BỘ PHẢN BIỆN", f"{CONFIG['faculty']}"]
    for i, h in enumerate(headers):
        cell = sig_table.rows[0].cells[i]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(h)
        run.font.name = "Times New Roman"
        run.font.size = Pt(12)
        run.font.bold = True

    subs = ["(Ký và ghi rõ họ tên)", "(Ký và ghi rõ họ tên)", "(Ký và ghi rõ họ tên)"]
    for i, s in enumerate(subs):
        cell = sig_table.rows[1].cells[i]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(s)
        run.font.name = "Times New Roman"
        run.font.size = Pt(11)
        run.font.italic = True

    for row in sig_table.rows:
        for cell in row.cells:
            tc = cell._tc
            tcPr = tc.get_or_add_tcPr()
            tcBorders = OxmlElement('w:tcBorders')
            for border_name in ['top', 'left', 'bottom', 'right']:
                border = OxmlElement(f'w:{border_name}')
                border.set(qn('w:val'), 'none')
                border.set(qn('w:sz'), '0')
                tcBorders.append(border)
            tcPr.append(tcBorders)

    add_page_break(doc)


def create_declaration(doc):
    """Lời cam đoan."""
    add_paragraph(doc, "LỜI CAM ĐOAN", font_size=16, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER, space_after=20)

    add_paragraph(doc,
                  f'Chúng em xin cam đoan đề tài "{CONFIG["title_short"]}" '
                  f'là một công trình nghiên cứu độc lập, không sao chép các đề tài khác.',
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Đề tài là một sản phẩm do nhóm đã nỗ lực nghiên cứu, trong bài có sự "
                  "tham khảo của một số tài liệu có nguồn gốc rõ ràng. Đề tài được nghiên cứu "
                  "đảm bảo theo đúng mục tiêu đã được thuyết minh trước Hội đồng Khoa học nhà "
                  "trường. Nhóm nghiên cứu cam đoan chịu hoàn toàn trách nhiệm về bản quyền.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    for _ in range(3):
        add_paragraph(doc, "", font_size=13)

    sig_table = doc.add_table(rows=2, cols=len(CONFIG["students"]))
    sig_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, sv in enumerate(CONFIG["students"]):
        cell = sig_table.rows[0].cells[i]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(f"Sinh viên thực hiện {i + 1}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        run.font.bold = True

        cell = sig_table.rows[1].cells[i]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(f"\n\n\n{sv['name']}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)

    for row in sig_table.rows:
        for cell in row.cells:
            tc = cell._tc
            tcPr = tc.get_or_add_tcPr()
            tcBorders = OxmlElement('w:tcBorders')
            for border_name in ['top', 'left', 'bottom', 'right']:
                border = OxmlElement(f'w:{border_name}')
                border.set(qn('w:val'), 'none')
                border.set(qn('w:sz'), '0')
                tcBorders.append(border)
            tcPr.append(tcBorders)

    add_page_break(doc)


def create_acknowledgment(doc):
    """Lời cảm ơn."""
    add_paragraph(doc, "LỜI CẢM ƠN", font_size=16, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER, space_after=20)

    add_paragraph(doc,
                  f"Lời nói đầu, chúng em xin gửi lời cảm ơn chân thành đến quý Thầy, Cô "
                  f"{CONFIG['faculty']}, {CONFIG['university']} đã truyền dạy kiến thức "
                  f"trong suốt thời gian học tập tại trường. Đây là hành trang không thể thiếu "
                  f"giúp chúng em hoàn thành khóa luận và tự tin lập nghiệp sau này.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  f"Xin tỏ lòng biết ơn và gửi lời tri ân sâu sắc đến {CONFIG['advisor']} "
                  f"đã luôn kiên nhẫn, chỉ bảo, hướng dẫn chúng em trong suốt quá trình "
                  f"thực hiện khóa luận tốt nghiệp.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc, "", font_size=13)
    add_paragraph(doc, "Xin chân thành cảm ơn!", font_size=14, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER)

    add_page_break(doc)


def create_abbreviation_list(doc):
    """Danh sách chữ viết tắt."""
    add_paragraph(doc, "DANH SÁCH CHỮ VIẾT TẮT", font_size=16, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER, space_after=20)

    abbrevs = [
        ("API", "Application Programming Interface", "Giao diện lập trình ứng dụng"),
        ("TMĐT", "Thương mại điện tử", ""),
        ("SOA", "Service-Oriented Architecture", "Kiến trúc hướng dịch vụ"),
        ("JWT", "JSON Web Token", ""),
        ("HTTP/HTTPS", "HyperText Transfer Protocol (Secure)", ""),
        ("REST", "Representational State Transfer", ""),
        ("URL", "Uniform Resource Locator", ""),
        ("UI/UX", "User Interface / User Experience", "Giao diện / Trải nghiệm người dùng"),
        ("JPA", "Java Persistence API", ""),
        ("ORM", "Object-Relational Mapping", ""),
        ("DTO", "Data Transfer Object", ""),
        ("CRUD", "Create, Read, Update, Delete", ""),
        ("EDA", "Event-Driven Architecture", "Kiến trúc hướng sự kiện"),
        ("RBAC", "Role-Based Access Control", "Kiểm soát truy cập dựa trên vai trò"),
        ("CI/CD", "Continuous Integration / Continuous Deployment", ""),
        ("SPA", "Single Page Application", "Ứng dụng trang đơn"),
        ("SSR", "Server-Side Rendering", ""),
        ("CSDL", "Cơ sở dữ liệu", ""),
    ]

    create_table(doc,
                 ["STT", "Chữ viết tắt", "Nội dung"],
                 [[i + 1, a[0], f"{a[1]}" + (f"\n{a[2]}" if a[2] else "")] for i, a in enumerate(abbrevs)],
                 col_widths=[1.5, 3, 12])

    add_page_break(doc)


def create_abstract(doc):
    """Tóm tắt."""
    add_paragraph(doc, "TÓM TẮT", font_size=16, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER, space_after=20)

    add_paragraph(doc,
                  f'Đề tài "{CONFIG["title_short"]}" nghiên cứu về kiến trúc Microservices '
                  f'bao gồm: định nghĩa và sự phát triển của kiến trúc Microservices, nghiên cứu '
                  f'về cách triển khai, so sánh kiến trúc Microservices và kiến trúc Monolithic '
                  f'truyền thống. Đề tài đã tìm hiểu các nguyên lý tích hợp kiến trúc '
                  f'Microservices và các công nghệ đi cùng như Spring Boot, Apache Kafka, '
                  f'Elasticsearch, Redis, Docker,... để tối ưu hoá quá trình hiện thực khi triển '
                  f'khai hệ thống. Đồng thời, đề tài áp dụng những kiến thức đã nghiên cứu để '
                  f'xây dựng thành công một sàn thương mại điện tử với đầy đủ các chức năng '
                  f'cần thiết cho người mua, người bán và quản trị viên.',
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Hệ thống được xây dựng trên nền tảng Java 21 với Spring Boot 3.2.5 cho "
                  "backend, React 19 với TypeScript cho frontend, Apache Kafka cho giao tiếp "
                  "bất đồng bộ giữa các service, PostgreSQL làm cơ sở dữ liệu chính, Redis "
                  "cho caching và Elasticsearch cho chức năng tìm kiếm hiệu suất cao. Kiến "
                  "trúc Event-Driven với Outbox Pattern đảm bảo tính nhất quán dữ liệu trong "
                  "hệ thống phân tán.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_page_break(doc)


def create_toc_placeholder(doc):
    """Mục lục (placeholder)."""
    add_paragraph(doc, "MỤC LỤC", font_size=16, bold=True,
                  alignment=WD_ALIGN_PARAGRAPH.CENTER, space_after=20)

    add_paragraph(doc,
                  "[Lưu ý: Mục lục sẽ được tạo tự động trong Microsoft Word. "
                  "Sau khi mở file, chọn References > Table of Contents > Automatic Table "
                  "để tạo mục lục tự động dựa trên các Heading styles.]",
                  font_size=12, italic=True, color=(128, 128, 128))

    toc_items = [
        "LỜI CAM ĐOAN",
        "DANH MỤC HÌNH ẢNH",
        "DANH MỤC BẢNG",
        "DANH SÁCH CHỮ VIẾT TẮT",
        "TÓM TẮT",
        "MỤC LỤC",
        "MỞ ĐẦU",
        "  1. Lý do chọn đề tài",
        "  2. Mục tiêu và phạm vi nghiên cứu",
        "  3. Kết quả dự kiến đạt được",
        "  4. Ý nghĩa khoa học và thực tiễn",
        "CHƯƠNG 1. TỔNG QUAN ĐỀ TÀI",
        "  1.1 Phân tích các công trình nghiên cứu liên quan",
        "  1.2 Những vấn đề còn tồn tại",
        "  1.3 Nội dung nghiên cứu",
        "CHƯƠNG 2. PHƯƠNG PHÁP VÀ NỘI DUNG NGHIÊN CỨU",
        "  2.1 Kiến trúc Microservices",
        "  2.2 API Gateway và RESTful API",
        "  2.3 Spring Boot Framework",
        "  2.4 Apache Kafka",
        "  2.5 React với TypeScript và Vite",
        "  2.6 Các công nghệ tối ưu hiệu suất",
        "  2.7 Docker và Container hóa",
        "CHƯƠNG 3. GIẢI PHÁP VÀ HIỆN THỰC",
        "  3.1 Khảo sát các mô hình có sẵn",
        "  3.2 Phát biểu bài toán",
        "  3.3 Kiến trúc hệ thống",
        "  3.4 Hiện thực giải pháp",
        "CHƯƠNG 4. KẾT QUẢ, KẾT LUẬN VÀ KIẾN NGHỊ",
        "  4.1 Kết quả đạt được",
        "  4.2 Kết luận",
        "  4.3 Kiến nghị",
        "PHỤ LỤC",
        "TÀI LIỆU THAM KHẢO",
    ]

    for item in toc_items:
        indent = 1.27 if item.startswith("  ") else 0
        add_paragraph(doc, item.strip(), font_size=13,
                      first_line_indent=indent if indent else None)

    add_page_break(doc)


# ============================================================
# MỞ ĐẦU
# ============================================================

def create_introduction(doc):
    """Mở đầu."""
    add_heading_custom(doc, "MỞ ĐẦU", level=1)

    # 1. Lý do chọn đề tài
    add_heading_custom(doc, "1. LÝ DO CHỌN ĐỀ TÀI", level=2)

    add_paragraph(doc,
                  "Thương mại điện tử đã và đang là xu hướng kinh doanh nằm trong top tăng "
                  "trưởng trên thế giới, với quy mô và phạm vi trên gần như toàn bộ các lĩnh "
                  "vực trong thương mại. Cuộc cách mạng về công nghệ thông tin đã làm thay đổi "
                  "cuộc chơi về thương mại nói riêng cũng như các lĩnh vực khác nói chung.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Khoảng những năm 2000 – 2010, việc sở hữu một thiết bị kết nối mạng internet "
                  "đã bắt đầu phổ biến. Qua đến giai đoạn từ 2010 đến nay, sự bùng nổ của các "
                  "thiết bị di động cầm tay tiện lợi, và sự thay đổi chóng mặt của công nghệ "
                  "internet giúp việc kết nối trở nên thuận tiện hơn, luôn sẵn sàng mọi lúc mọi nơi.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Với nền tảng công nghệ thông tin phát triển cộng với việc các thiết bị kết nối "
                  "mạng trở nên phổ biến trong khoảng 2 thập kỉ vừa qua đã tác động tích cực lên "
                  "ngành bán lẻ, giúp thay đổi thói quen của người tiêu dùng. Người tiêu dùng đã "
                  "bắt đầu hình thành thói quen mua hàng trực tuyến trên các trang bán hàng điện "
                  "tử hoặc các sàn thương mại điện tử.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Hiện nay, không khó để tìm thấy một sàn thương mại điện tử trên internet. "
                  "Shopee, Lazada hay TikTok Shop ngay chính tại Việt Nam chính là ví dụ điển hình "
                  "cho sự phát triển của ngành thương mại điện tử. Theo số liệu thống kê, thị "
                  "trường thương mại điện tử Việt Nam năm 2024 đạt doanh thu hơn 25 tỷ USD, "
                  "tăng trưởng khoảng 20% so với năm trước. Điều này chứng minh cho xu hướng "
                  "không thể phủ nhận – Dịch chuyển từ thương mại truyền thống sang thương mại "
                  "điện tử.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Dù hiện tại, thương mại điện tử vẫn đang phát triển và đã đạt được nhiều bước "
                  "tiến lớn, vẫn còn tồn đọng rất nhiều vấn đề khi tăng trưởng quá nhanh. Đầu "
                  "tiên, khi lượng khách hàng tăng cao, vấn đề đảm bảo khả năng sử dụng khi có "
                  "một lượng lớn khách hàng truy cập vào cùng một thời điểm vẫn còn nhiều hạn "
                  "chế. Bên cạnh đó, các yếu tố về xây dựng hệ thống dữ liệu, kiến trúc hệ thống "
                  "làm sao để đảm bảo tốc độ thực thi, sự chính xác của dữ liệu và đưa ra các "
                  "con số thống kê cũng là một thách thức lớn.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Để giải quyết những vấn đề đó, chúng em đã bắt tay vào nghiên cứu giải pháp "
                  "để xây dựng một sàn thương mại điện tử. Kiến trúc Microservices được lựa chọn "
                  "vì có nhiều ưu điểm vượt trội cho hệ thống thương mại điện tử:",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    benefits = [
        ("Kiểm soát lỗi và khả năng chịu lỗi",
         "Cho phép quản lý các lỗi phát sinh, bao gồm khả năng phát hiện và xử lý lỗi "
         "mà không làm ảnh hưởng đến toàn bộ hệ thống."),
        ("Khả năng mở rộng và thu nhỏ dịch vụ",
         "Hỗ trợ việc mở rộng hoặc giảm quy mô của các dịch vụ mà không làm giảm hiệu "
         "suất của hệ thống."),
        ("Cập nhật phiên bản của service",
         "Cho phép cập nhật hoặc nâng cấp phiên bản của một dịch vụ mà không làm gián "
         "đoạn hoạt động của các dịch vụ khác."),
        ("Giao tiếp bất đồng bộ",
         "Sử dụng Apache Kafka làm message broker, các service có thể giao tiếp một cách "
         "không đồng bộ, giảm thiểu sự phụ thuộc lẫn nhau."),
    ]

    for title, desc in benefits:
        p = doc.add_paragraph()
        run = p.add_run(f"❖ {title}: ")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        run.font.bold = True
        run = p.add_run(desc)
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5
        p.paragraph_format.space_after = Pt(4)

    add_paragraph(doc,
                  f'Chính nhờ những ưu điểm bên trên, nhóm em đã đi đến quyết định thực hiện đề '
                  f'tài "{CONFIG["title_short"]}" để hiện thực kết quả từ những nghiên cứu trên.',
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # 2. Mục tiêu và phạm vi nghiên cứu
    add_heading_custom(doc, "2. MỤC TIÊU VÀ PHẠM VI NGHIÊN CỨU", level=2)

    add_paragraph(doc,
                  "Nhóm em tập trung vào mục tiêu ứng dụng kiến trúc Microservices và các công "
                  "nghệ như Spring Boot, Spring Cloud Gateway, Apache Kafka và React để xây dựng "
                  "một sàn thương mại điện tử có khả năng chịu tải cao, đồng thời có thể mở rộng "
                  "các service một cách hiệu quả.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Đầu tiên, đề tài sẽ nghiên cứu sâu về kiến trúc Microservices, các khái niệm "
                  "cơ bản, ưu điểm vượt trội như tính module hóa, khả năng mở rộng linh hoạt, "
                  "khả năng phục hồi tốt cùng những thách thức đi kèm. Việc nắm vững kiến thức "
                  "này sẽ tạo nền tảng vững chắc cho quá trình triển khai.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Về phía Front End, đề tài sử dụng React 19 với TypeScript và Vite để hiện thực "
                  "hóa giao diện và các chức năng giúp cho người dùng cuối như khách hàng, chủ "
                  "cửa hàng và quản trị viên hệ thống có thể tương tác với hệ thống. Giao diện "
                  "được xây dựng với Tailwind CSS 4.0 và hỗ trợ đa ngôn ngữ thông qua i18next.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Về phần Back End, đề tài sử dụng Java 21 với Spring Boot 3.2.5, Spring Data "
                  "JPA với PostgreSQL để xây dựng nên hệ thống RESTful API. Áp dụng Apache Kafka "
                  "làm message broker để các service có thể giao tiếp bất đồng bộ với nhau. Đồng "
                  "thời để cải thiện tốc độ xử lý, nhóm em sử dụng các công nghệ hiện đại như "
                  "Redis cho caching, Elasticsearch cho tìm kiếm hiệu suất cao, và MapStruct "
                  "cho DTO-Entity mapping.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Front End và Back End giao tiếp với nhau thông qua Spring Cloud API Gateway. "
                  "API Gateway sẽ làm trung gian để điều hướng các request từ Frontend đến đúng "
                  "service tương ứng, đồng thời thực hiện xác thực JWT và phân quyền truy cập.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # 3. Kết quả dự kiến đạt được
    add_heading_custom(doc, "3. KẾT QUẢ DỰ KIẾN ĐẠT ĐƯỢC", level=2)

    add_paragraph(doc,
                  "Xây dựng sàn thương mại điện tử có khả năng chịu tải cao, mở rộng linh hoạt, "
                  "cùng lúc có thể đáp ứng được số lượng user với các chức năng đáp ứng được các "
                  "nhu cầu cơ bản của một sàn thương mại điện tử.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # 3.1
    add_heading_custom(doc, "3.1 Về phía Người mua hàng", level=3)
    add_paragraph(doc,
                  "Người mua hàng có thể đăng nhập, đăng ký, đăng xuất tài khoản, khôi phục "
                  "mật khẩu và thay đổi thông tin cá nhân. Khi đã đăng nhập, người mua hàng có "
                  "thể dễ dàng tìm kiếm sản phẩm thông qua Elasticsearch với các bộ lọc nâng "
                  "cao. Họ có thể thêm sản phẩm vào giỏ hàng (Redis-backed), xem giỏ hàng, áp "
                  "dụng voucher/mã khuyến mãi và tiến hành đặt hàng. Sau khi đặt hàng, người "
                  "mua có thể theo dõi trạng thái đơn hàng, thực hiện đổi trả, khiếu nại và đánh "
                  "giá sản phẩm sau khi hoàn thành.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # 3.2
    add_heading_custom(doc, "3.2 Về phía Chủ cửa hàng", level=3)
    add_paragraph(doc,
                  "Chủ cửa hàng có thể quản lý toàn diện cửa hàng của mình bao gồm: quản lý "
                  "sản phẩm (CRUD với biến thể, hình ảnh, thuộc tính), quản lý đơn hàng (xem, "
                  "cập nhật trạng thái), quản lý voucher/mã khuyến mãi, tham gia chương trình "
                  "Flash Sale, quản lý nhân viên và phân quyền, xem thống kê bán hàng.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # 3.3
    add_heading_custom(doc, "3.3 Về phía Quản trị viên hệ thống", level=3)
    add_paragraph(doc,
                  "Quản trị viên có thể quản lý người dùng (RBAC - Role-Based Access Control), "
                  "quản lý cửa hàng, quản lý danh mục sản phẩm, tạo chương trình khuyến mãi "
                  "toàn sàn (Site-Wide Discount), quản lý Flash Sale và giám sát hoạt động hệ thống.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # 3.4
    add_heading_custom(doc, "3.4 Đánh giá hiệu năng", level=3)
    add_paragraph(doc,
                  "Hệ thống được thiết kế để có thể đáp ứng được lượng lớn người dùng truy cập "
                  "cùng một lúc, với tốc độ phản hồi nhanh và đảm bảo các chức năng thực hiện "
                  "đúng. Kiến trúc Event-Driven với Outbox Pattern đảm bảo không mất message "
                  "và tính nhất quán dữ liệu. Redis caching giúp tăng tốc truy vấn, đặc biệt "
                  "trong các tình huống Flash Sale với số lượng request đồng thời lớn.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # 4. Ý nghĩa khoa học và thực tiễn
    add_heading_custom(doc, "4. Ý NGHĨA KHOA HỌC VÀ THỰC TIỄN", level=2)

    add_paragraph(doc,
                  f'Đề tài "{CONFIG["title_short"]}" mang ý nghĩa khoa học trong việc nghiên '
                  f'cứu kỹ thuật phát triển phần mềm theo hướng Microservices kết hợp Event-Driven '
                  f'Architecture, và mang ý nghĩa thực tiễn khi áp dụng những nghiên cứu đó thành '
                  f'một sản phẩm hoàn chỉnh.',
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Việc nghiên cứu và triển khai kiến trúc Microservices cho phép phân tách các "
                  "dịch vụ độc lập, tăng cường khả năng quản lý, bảo trì và mở rộng hệ thống, "
                  "đồng thời giảm thiểu sự phụ thuộc lẫn nhau giữa các thành phần. Kết hợp với "
                  "Apache Kafka cho giao tiếp bất đồng bộ và Outbox Pattern cho độ tin cậy, "
                  "đề tài cung cấp một mô hình tham khảo cho việc xây dựng hệ thống phân tán "
                  "trong thực tế.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_page_break(doc)


# ============================================================
# CHƯƠNG 1: TỔNG QUAN ĐỀ TÀI
# ============================================================

def create_chapter1(doc):
    """Chương 1: Tổng quan đề tài."""
    add_heading_custom(doc, "CHƯƠNG 1. TỔNG QUAN ĐỀ TÀI", level=1)

    # 1.1
    add_heading_custom(doc, "1.1 Phân tích, đánh giá các công trình nghiên cứu đã có liên quan", level=2)

    add_paragraph(doc,
                  'Trong "Designing microservice architectures for scalability and reliability '
                  'in e-commerce" của nhóm tác giả Asrowardi đã giới thiệu sự phát triển nhanh '
                  'chóng của công nghệ thông tin và truyền thông (ICT) và tác động của nó đến '
                  'thương mại điện tử. Bài báo nhấn mạnh rằng các công ty e-commerce phải đối '
                  'mặt với nhu cầu cung cấp các dịch vụ có thể tái sử dụng, triển khai nhanh chóng '
                  'và mở rộng quy mô hiệu quả. Kiến trúc Microservices được đề xuất như một giải '
                  'pháp tối ưu cho những thách thức này.',
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  'Trong "Microservices: architecture, container, and challenges", nhóm tác giả '
                  'đã đề cập đến kiến trúc Microservices trong những năm gần đây đã trở thành '
                  'kiến trúc xu thế lập trình ứng dụng hiện đại. Amazon, Netflix, Twitter, PayPal '
                  'đã bắt đầu sử dụng hệ thống phần mềm Microservices. Netflix sử dụng hơn 500 '
                  'microservices, liên quan đến hơn 5 tỷ lượt tương tác mỗi ngày.',
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  'Trong "Event-Driven Microservices Architecture" của tác giả Mark Richards, '
                  'bài báo đã phân tích chi tiết về Event-Driven Architecture (EDA) và cách nó '
                  'giải quyết vấn đề giao tiếp giữa các microservices. Bài báo chỉ ra rằng EDA '
                  'giúp giảm coupling giữa các service, tăng khả năng mở rộng và cải thiện '
                  'resilience của hệ thống. Apache Kafka được đề xuất như một nền tảng message '
                  'broker phù hợp nhất cho EDA nhờ khả năng xử lý throughput cao và tính năng '
                  'replay events.',
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  'Trong "Spring Boot Microservices in Action" của John Carnell, tác giả trình '
                  'bày chi tiết cách xây dựng hệ thống microservices sử dụng Spring Boot và '
                  'Spring Cloud. Cuốn sách đề cập đến các pattern quan trọng như Service Discovery, '
                  'API Gateway, Circuit Breaker và Distributed Configuration. Đây là nguồn tham '
                  'khảo quan trọng cho việc triển khai backend của đề tài.',
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # 1.2
    add_heading_custom(doc, "1.2 Những vấn đề còn tồn tại", level=2)

    add_paragraph(doc,
                  "Các công trình trên chưa cung cấp đủ chi tiết về cách thức thực hiện các thử "
                  "nghiệm. Cụ thể, không có thông tin rõ ràng về môi trường thử nghiệm, cấu hình "
                  "hệ thống, và các công cụ cụ thể được sử dụng. Điều này khiến cho việc tái lập "
                  "kết quả trở nên khó khăn.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Thêm vào đó, các bài báo chưa đề cập đủ rõ về chi phí và nguồn lực cần thiết "
                  "để triển khai và duy trì hệ thống microservices. Mặc dù microservices mang lại "
                  "nhiều lợi ích, việc chuyển đổi từ kiến trúc monolithic sang microservices đòi "
                  "hỏi đầu tư lớn về tài chính và nhân lực.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Ngoài ra, vấn đề đảm bảo tính nhất quán dữ liệu (data consistency) trong hệ "
                  "thống phân tán chưa được phân tích kỹ lưỡng. Đặc biệt, cách xử lý distributed "
                  "transactions, compensating transactions và idempotency trong thực tế cần được "
                  "nghiên cứu sâu hơn.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Từ những vấn đề trên, đề tài sẽ tiến hành nghiên cứu và áp dụng kiến trúc "
                  "Microservices kết hợp Event-Driven Architecture để giải quyết vấn đề mở rộng "
                  "và tính nhất quán dữ liệu. Sử dụng Outbox Pattern với Apache Kafka để đảm bảo "
                  "không mất message và at-least-once delivery.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # 1.3
    add_heading_custom(doc, "1.3 Nội dung nghiên cứu", level=2)

    add_paragraph(doc,
                  "Nghiên cứu này tập trung vào việc áp dụng kiến trúc Microservices để phát "
                  "triển hệ thống sàn thương mại điện tử hoàn chỉnh. Mục tiêu chính của nghiên "
                  "cứu bao gồm:",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    contents = [
        "Phân tích và so sánh kiến trúc Microservices với Monolithic Architecture, đánh giá "
        "ưu nhược điểm của từng kiến trúc trong bối cảnh thương mại điện tử.",
        "Nghiên cứu Event-Driven Architecture (EDA) và cách áp dụng Apache Kafka làm "
        "message broker cho giao tiếp bất đồng bộ giữa các service.",
        "Tìm hiểu Outbox Pattern để đảm bảo tính nhất quán dữ liệu trong hệ thống phân tán, "
        "đảm bảo at-least-once delivery cho các event.",
        "Nghiên cứu các công nghệ tối ưu hiệu suất: Redis cho caching, Elasticsearch cho "
        "full-text search, và MapStruct cho object mapping.",
        "Phát triển sàn thương mại điện tử hoàn chỉnh với 12 microservices, đáp ứng các "
        "yêu cầu nghiệp vụ của người mua, người bán và quản trị viên.",
    ]

    for content in contents:
        p = doc.add_paragraph()
        run = p.add_run(f"• {content}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.first_line_indent = Cm(1.27)

    add_page_break(doc)


# ============================================================
# CHƯƠNG 2: PHƯƠNG PHÁP VÀ NỘI DUNG NGHIÊN CỨU
# ============================================================

def create_chapter2(doc):
    """Chương 2: Phương pháp và nội dung nghiên cứu."""
    add_heading_custom(doc, "CHƯƠNG 2. PHƯƠNG PHÁP VÀ NỘI DUNG NGHIÊN CỨU", level=1)

    # ===== 2.1 Microservices =====
    add_heading_custom(doc, "2.1 Microservices", level=2)

    add_paragraph(doc,
                  "Việc lựa chọn kiến trúc để xây dựng nên sản phẩm là bước rất quan trọng. "
                  "Với đặc thù yêu cầu của một sàn thương mại điện tử cần tính ổn định, cùng "
                  "lúc đáp ứng được một lượng lớn các request mà không làm gián đoạn trải "
                  "nghiệm mua hàng. Ngoài ra, hệ thống còn phải có khả năng mở rộng, giúp tăng "
                  "quy mô cũng như khả năng chịu tải. Kiến trúc Microservices chính là kiến trúc "
                  "phù hợp để đáp ứng được những nhu cầu đó.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_heading_custom(doc, "2.1.1 Giới thiệu về Microservices", level=3)

    add_paragraph(doc,
                  "Microservice là một kỹ thuật phát triển phần mềm, là một biến thể của kiến "
                  "trúc hướng dịch vụ (SOA - xuất hiện trong những năm 1990). SOA tập trung vào "
                  "việc chia ứng dụng thành các dịch vụ nhỏ và độc lập, nhằm tạo sự linh hoạt "
                  "và tái sử dụng trong phát triển phần mềm.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Bắt đầu vào khoảng giữa những năm 2000, các công ty công nghệ lớn như "
                  "Amazon, Netflix và Twitter đã bắt đầu áp dụng kiến trúc Microservices. "
                  "Đến những năm 2010, kiến trúc Microservices đã trở nên phổ biến và trở thành "
                  "một trong những kiến trúc phổ biến nhất trong công nghiệp phát triển phần mềm.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Trong kiến trúc Microservices, các logic ứng dụng được phân chia thành các "
                  "phần riêng biệt, được gọi là các microservices. Mỗi microservice độc lập "
                  "triển khai một phần cụ thể của ứng dụng. Các microservices có thể được viết "
                  "bằng nhiều ngôn ngữ lập trình và được triển khai độc lập với nhau. Mỗi "
                  "microservice hoạt động như một ứng dụng con độc lập, giao tiếp với các "
                  "microservices khác thông qua HTTP, RPC hoặc các hàng đợi tin nhắn.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc, "[Hình 2.1: Minh họa về kiến trúc Microservices]",
                  font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER,
                  color=(128, 128, 128))

    # 2.1.2
    add_heading_custom(doc, "2.1.2 Những đặc trưng của Microservices", level=3)

    features = [
        ("2.1.2.1 Tính mở rộng độc lập",
         "Microservices cho phép từng dịch vụ mở rộng độc lập dựa trên nhu cầu. Trong "
         "những thời gian cao điểm như Flash Sale, chỉ các thành phần cần thiết như hệ "
         "thống đặt hàng mới cần mở rộng, tối ưu hóa phân bổ tài nguyên và giảm chi phí."),
        ("2.1.2.2 Tùy chọn công nghệ linh hoạt",
         "Kiến trúc Microservices hỗ trợ việc sử dụng các ngôn ngữ lập trình và công nghệ "
         "khác nhau cho các dịch vụ khác nhau. Trong dự án này, backend sử dụng Java với "
         "Spring Boot, còn các thành phần khác có thể sử dụng công nghệ phù hợp nhất."),
        ("2.1.2.3 Cách ly và chịu lỗi",
         "Bằng cách cô lập các dịch vụ, Microservices đảm bảo rằng một lỗi ở một phần "
         "của hệ thống không làm sập toàn bộ nền tảng. Sự cô lập này cải thiện độ tin "
         "cậy hệ thống và giảm thời gian chết."),
        ("2.1.2.4 Phát triển và triển khai nhanh hơn",
         "Với Microservices, các nhóm phát triển có thể làm việc trên các dịch vụ khác "
         "nhau đồng thời và triển khai các cập nhật mà không phụ thuộc vào nhau."),
        ("2.1.2.5 Dễ bảo trì hơn",
         "Các dịch vụ nhỏ hơn, phân tách ra làm cho việc bảo trì và cập nhật dễ dàng hơn "
         "so với kiến trúc monolithic."),
    ]

    for title, desc in features:
        add_paragraph(doc, title, font_size=13, bold=True, space_before=8)
        add_paragraph(doc, desc, font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # 2.1.3 So sánh
    add_heading_custom(doc, "2.1.3 So sánh kiến trúc Microservices và kiến trúc nguyên khối (Monolithic)", level=3)

    add_paragraph(doc, "[Hình 2.2: So sánh giữa Monolithic và Microservices]",
                  font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER,
                  color=(128, 128, 128))

    create_table(doc,
                 ["Tiêu chí", "Monolithic Architecture", "Microservices Architecture"],
                 [
                     ["Định nghĩa", "Tất cả các thành phần được phát triển và triển khai như một đơn thể duy nhất",
                      "Ứng dụng được chia thành nhiều dịch vụ nhỏ, hoạt động độc lập"],
                     ["Scalability", "Khó mở rộng, phải scale toàn bộ ứng dụng",
                      "Mở rộng độc lập từng service theo nhu cầu"],
                     ["Deployment", "Deploy toàn bộ ứng dụng khi có thay đổi",
                      "Deploy từng service độc lập"],
                     ["Công nghệ", "Bị ràng buộc bởi một stack duy nhất",
                      "Linh hoạt, mỗi service có thể dùng công nghệ khác"],
                     ["Chịu lỗi", "Một lỗi có thể ảnh hưởng toàn hệ thống",
                      "Lỗi được cách ly trong từng service"],
                     ["Bảo trì", "Phức tạp khi quy mô tăng",
                      "Dễ dàng hơn nhờ tính module"],
                     ["Phù hợp", "Dự án nhỏ - trung bình",
                      "Dự án lớn, yêu cầu mở rộng cao"],
                 ],
                 col_widths=[3, 6.5, 6.5])

    add_paragraph(doc, "Bảng 2.1 So sánh kiến trúc Monolithic và Microservices",
                  font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER)

    # 2.1.4
    add_heading_custom(doc, "2.1.4 Những khó khăn khi triển khai Microservices", level=3)

    difficulties = [
        ("Sự phức tạp trong quản lý và điều hành",
         "Khi chia nhỏ ứng dụng thành nhiều service, số lượng service tăng lên và có thể "
         "trở nên khó kiểm soát, đặc biệt khi phải xử lý các sự phụ thuộc giữa các service."),
        ("Tăng chi phí",
         "Giao tiếp giữa các service phải thông qua mạng, điều này có thể tăng chi phí "
         "về hạ tầng và ảnh hưởng đến hiệu suất."),
        ("Triển khai phức tạp hơn",
         "Triển khai và quản lý các service đòi hỏi sự phối hợp và quản lý phức tạp, "
         "cần đảm bảo các service hoạt động đồng nhất và tương tác tốt."),
        ("Tính nhất quán dữ liệu",
         "Trong hệ thống phân tán, việc đảm bảo tính nhất quán dữ liệu giữa các service "
         "là một thách thức lớn. Cần sử dụng các pattern như Outbox, Saga để giải quyết."),
    ]

    for title, desc in difficulties:
        add_paragraph(doc, f"• {title}", font_size=13, bold=True, space_before=4)
        add_paragraph(doc, desc, font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # 2.1.5
    add_heading_custom(doc, "2.1.5 Kết luận về Microservices", level=3)
    add_paragraph(doc,
                  "Microservices mang lại tính linh hoạt, khả năng phát triển và triển khai "
                  "độc lập, cũng như tích hợp và khả năng tái sử dụng tốt hơn so với kiến trúc "
                  "Monolithic. Trong đề tài này, hệ thống áp dụng kiến trúc Microservices để xây "
                  "dựng 12 service độc lập, mỗi service có database riêng (Database per Service "
                  "pattern), giao tiếp thông qua Apache Kafka.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # ===== 2.2 API Gateway và RESTful API =====
    add_heading_custom(doc, "2.2 API Gateway và RESTful API", level=2)

    add_heading_custom(doc, "2.2.1 API Gateway", level=3)
    add_paragraph(doc,
                  "API Gateway là một lớp trung gian giữa các client và các dịch vụ backend. "
                  "Nó hoạt động như một reverse proxy, nhận tất cả các yêu cầu API từ client, "
                  "định tuyến chúng đến các dịch vụ backend thích hợp và trả về phản hồi cho client.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc, "[Hình 2.3: Mô tả về hệ thống API Gateway]",
                  font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER,
                  color=(128, 128, 128))

    add_paragraph(doc,
                  "Trong đề tài này, Spring Cloud Gateway được sử dụng làm API Gateway. "
                  "Spring Cloud Gateway cung cấp các tính năng như routing, rate limiting, "
                  "circuit breaker và tích hợp tốt với Spring Security cho xác thực JWT.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    gateway_features = [
        "Routing và định tuyến các yêu cầu API đến đúng service",
        "Bảo mật API thông qua Spring Security OAuth2 Resource Server + JWT",
        "Quản lý lưu lượng và cân bằng tải",
        "Giám sát và ghi log tất cả request/response",
    ]

    add_paragraph(doc, "Các chức năng chính của API Gateway trong hệ thống:", font_size=13,
                  first_line_indent=1.27)
    for feat in gateway_features:
        p = doc.add_paragraph()
        run = p.add_run(f"• {feat}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5
        p.paragraph_format.first_line_indent = Cm(1.27)

    add_heading_custom(doc, "2.2.2 RESTful API", level=3)
    add_paragraph(doc,
                  "REST (Representational State Transfer) là một phong cách kiến trúc được sử "
                  "dụng để thiết kế các hệ thống mạng. RESTful API tuân theo các nguyên tắc REST, "
                  "sử dụng các phương thức HTTP để thực hiện các hoạt động CRUD trên các tài nguyên.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc, "Các nguyên tắc cơ bản của REST:", font_size=13,
                  bold=True, space_before=8)

    rest_principles = [
        ("Stateless", "Mỗi yêu cầu từ client đến server phải chứa tất cả thông tin cần thiết."),
        ("Client-Server", "Phân chia rõ ràng giữa client và server, cho phép phát triển độc lập."),
        ("Uniform Interface", "Sử dụng giao diện thống nhất để cải thiện tính tương tác."),
        ("Layered System", "Hỗ trợ hệ thống phân tầng để tăng tính linh hoạt."),
        ("Cacheable", "Các phản hồi có thể được cache để cải thiện hiệu suất."),
    ]

    for title, desc in rest_principles:
        p = doc.add_paragraph()
        run = p.add_run(f"• {title}: ")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        run.font.bold = True
        run = p.add_run(desc)
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5

    add_paragraph(doc, "Các phương thức HTTP:", font_size=13, bold=True, space_before=8)

    http_methods = [
        ("GET", "Truy xuất thông tin từ server. VD: GET /api/products"),
        ("POST", "Gửi dữ liệu để tạo mới tài nguyên. VD: POST /api/products"),
        ("PUT", "Cập nhật toàn bộ tài nguyên. VD: PUT /api/products/1"),
        ("DELETE", "Xóa tài nguyên. VD: DELETE /api/products/1"),
        ("PATCH", "Cập nhật một phần tài nguyên. VD: PATCH /api/products/1"),
    ]

    for method, desc in http_methods:
        p = doc.add_paragraph()
        run = p.add_run(f"• {method}: ")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        run.font.bold = True
        run = p.add_run(desc)
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5

    # ===== 2.3 Spring Boot =====
    add_heading_custom(doc, "2.3 Spring Boot Framework", level=2)

    add_heading_custom(doc, "2.3.1 Tổng quan về Spring Boot", level=3)
    add_paragraph(doc,
                  "Spring Boot là một framework mã nguồn mở được phát triển bởi Pivotal Team "
                  "(nay là VMware). Spring Boot giúp đơn giản hóa việc tạo các ứng dụng Spring "
                  "độc lập, sẵn sàng sản xuất với cấu hình tối thiểu. Spring Boot được xây dựng "
                  "trên nền tảng Spring Framework, cung cấp các tính năng auto-configuration, "
                  "embedded server và dependency management.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Trong đề tài này, Spring Boot 3.2.5 được sử dụng với Java 21 (OpenJDK) và "
                  "Spring Cloud 2023.0.1. Đây là phiên bản mới nhất với nhiều cải tiến về hiệu "
                  "suất, bảo mật và hỗ trợ virtual threads.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc, "Ưu điểm của Spring Boot trong xây dựng Microservices:", font_size=13,
                  bold=True, space_before=8)

    spring_benefits = [
        ("Auto-configuration", "Tự động cấu hình ứng dụng dựa trên các dependency có sẵn."),
        ("Embedded Server", "Tích hợp sẵn Tomcat, không cần cài đặt server riêng."),
        ("Spring Cloud", "Hệ sinh thái phong phú hỗ trợ service discovery, API gateway, "
         "circuit breaker, distributed tracing."),
        ("Spring Data JPA", "Đơn giản hóa việc truy cập database với Repository pattern."),
        ("Spring Security", "Bảo mật toàn diện với OAuth2, JWT, RBAC."),
        ("Dependency Injection", "Quản lý dependency hiệu quả, giảm coupling."),
    ]

    for title, desc in spring_benefits:
        p = doc.add_paragraph()
        run = p.add_run(f"• {title}: ")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        run.font.bold = True
        run = p.add_run(desc)
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5

    add_heading_custom(doc, "2.3.2 Các thành phần chính trong Spring Boot", level=3)

    components = [
        ("Controller",
         "Controller là thành phần xử lý các HTTP request từ client. Trong Spring Boot, "
         "Controller được đánh dấu bằng annotation @RestController và các endpoint được "
         "định nghĩa bằng @GetMapping, @PostMapping, @PutMapping, @DeleteMapping. "
         "Controller nhận request, gọi Service layer để xử lý logic và trả về response."),
        ("Service",
         "Service layer chứa business logic của ứng dụng. Được đánh dấu bằng @Service, "
         "Service được inject vào Controller thông qua Dependency Injection. Trong đề tài, "
         "mỗi service interface được tách riêng implementation để dễ testing và maintain."),
        ("Repository",
         "Repository layer chịu trách nhiệm truy xuất dữ liệu từ database. Spring Data JPA "
         "cung cấp JpaRepository interface với các method CRUD sẵn có. Ngoài ra, có thể "
         "định nghĩa custom query bằng @Query annotation hoặc method naming convention."),
        ("Entity",
         "Entity đại diện cho các bảng trong database. Được đánh dấu bằng @Entity và @Table, "
         "mỗi entity mapping đến một bảng PostgreSQL. JPA quản lý lifecycle của entity "
         "thông qua EntityManager."),
        ("DTO (Data Transfer Object)",
         "DTO được sử dụng để truyền dữ liệu giữa các layer mà không expose entity trực "
         "tiếp. Trong đề tài, MapStruct 1.5.5 được sử dụng để tự động mapping giữa Entity "
         "và DTO, giảm boilerplate code."),
    ]

    for title, desc in components:
        add_paragraph(doc, title, font_size=13, bold=True, space_before=8)
        add_paragraph(doc, desc, font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_heading_custom(doc, "2.3.3 Spring Security và JWT", level=3)
    add_paragraph(doc,
                  "Spring Security là framework bảo mật toàn diện cho ứng dụng Java. Trong đề "
                  "tài, Spring Security được cấu hình như OAuth2 Resource Server, sử dụng JWT "
                  "(JSON Web Token) để xác thực và phân quyền.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "JWT là một chuẩn mở (RFC 7519) cho phép truyền tải thông tin xác thực giữa "
                  "client và server dưới dạng JSON object được mã hóa. JWT gồm 3 phần: Header "
                  "(thuật toán mã hóa), Payload (dữ liệu user, roles, permissions) và Signature "
                  "(chữ ký số để verify).",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Hệ thống RBAC (Role-Based Access Control) trong Identity Service quản lý "
                  "các entity: User, Role, Permission. Mỗi user có thể có nhiều role, mỗi role "
                  "có nhiều permission. Token bị invalidate được lưu trong InvalidatedToken table.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # ===== 2.4 Apache Kafka =====
    add_heading_custom(doc, "2.4 Apache Kafka", level=2)

    add_heading_custom(doc, "2.4.1 Giới thiệu về Apache Kafka", level=3)
    add_paragraph(doc,
                  "Apache Kafka là một nền tảng streaming phân tán mã nguồn mở, được phát triển "
                  "ban đầu bởi LinkedIn và sau đó trở thành dự án top-level của Apache Software "
                  "Foundation. Kafka được thiết kế để xử lý dữ liệu streaming thời gian thực "
                  "với throughput cao, độ trễ thấp và khả năng chịu lỗi tốt.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Kafka hoạt động theo mô hình publish-subscribe, cho phép các producer gửi "
                  "message đến các topic, và các consumer đăng ký để nhận message từ các topic "
                  "đó. Kafka có khả năng xử lý hàng triệu message mỗi giây, làm cho nó trở "
                  "thành lựa chọn lý tưởng cho hệ thống Event-Driven Architecture.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_heading_custom(doc, "2.4.2 Kiến trúc Apache Kafka", level=3)

    kafka_components = [
        ("Broker", "Kafka server chịu trách nhiệm lưu trữ và phân phối message. "
         "Trong đề tài, sử dụng Kafka 3.7.0 với chế độ KRaft (không cần ZooKeeper)."),
        ("Topic", "Kênh logic để phân loại message. Mỗi loại event có một topic riêng. "
         "VD: product-created-topic, order-stock-topic, stock-result-topic."),
        ("Partition", "Topic được chia thành các partition để tăng parallelism. "
         "Message trong cùng partition được đảm bảo thứ tự."),
        ("Producer", "Ứng dụng gửi message đến Kafka topic. Trong đề tài, sử dụng "
         "spring-kafka với JsonSerializer."),
        ("Consumer", "Ứng dụng đọc message từ Kafka topic. Consumer được tổ chức "
         "thành Consumer Group để đảm bảo mỗi message chỉ được xử lý một lần trong group."),
        ("Consumer Group", "Nhóm các consumer cùng đọc từ một topic. Kafka đảm bảo "
         "mỗi partition chỉ được assign cho một consumer trong group."),
    ]

    for title, desc in kafka_components:
        p = doc.add_paragraph()
        run = p.add_run(f"• {title}: ")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        run.font.bold = True
        run = p.add_run(desc)
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5

    add_heading_custom(doc, "2.4.3 So sánh Apache Kafka với RabbitMQ", level=3)

    create_table(doc,
                 ["Tiêu chí", "Apache Kafka", "RabbitMQ"],
                 [
                     ["Mô hình", "Distributed streaming platform", "Message broker (AMQP)"],
                     ["Throughput", "Rất cao (triệu msg/s)", "Trung bình (nghìn msg/s)"],
                     ["Message storage", "Lưu trữ trên disk, replay được", "Xóa sau khi consume"],
                     ["Ordering", "Đảm bảo trong partition", "Đảm bảo trong queue"],
                     ["Scaling", "Horizontal scaling dễ dàng", "Phức tạp hơn"],
                     ["Use case", "Event streaming, log aggregation", "Task queue, RPC"],
                     ["Ecosystem", "Kafka Streams, Connect, KSQL", "Plugin-based"],
                 ],
                 col_widths=[3, 6.5, 6.5])

    add_paragraph(doc, "Bảng 2.2 So sánh Apache Kafka với RabbitMQ",
                  font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER)

    add_heading_custom(doc, "2.4.4 Outbox Pattern với Kafka", level=3)
    add_paragraph(doc,
                  "Outbox Pattern là một design pattern quan trọng trong Event-Driven Architecture, "
                  "giải quyết vấn đề dual write - khi cần đồng thời cập nhật database và gửi "
                  "event lên Kafka. Nếu một trong hai thao tác thất bại, dữ liệu sẽ không nhất quán.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Trong đề tài, Outbox Pattern được triển khai như sau:\n"
                  "1. Business logic và OutboxEvent được lưu trong cùng một database transaction.\n"
                  "2. OutboxWorker (scheduled task) poll outbox table mỗi 5 giây.\n"
                  "3. Lấy các event chưa gửi (sent = false), publish lên Kafka.\n"
                  "4. Đánh dấu event đã gửi (sent = true).\n\n"
                  "Điều này đảm bảo at-least-once delivery - event không bao giờ bị mất, "
                  "nhưng có thể bị duplicate. Consumer phải xử lý idempotent.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # ===== 2.5 React =====
    add_heading_custom(doc, "2.5 React với TypeScript và Vite", level=2)

    add_heading_custom(doc, "2.5.1 Giới thiệu về React", level=3)
    add_paragraph(doc,
                  "React là một thư viện JavaScript mã nguồn mở được phát triển bởi Facebook "
                  "(nay là Meta) để xây dựng giao diện người dùng. React sử dụng Virtual DOM "
                  "để tối ưu hiệu suất render, cho phép cập nhật UI một cách hiệu quả khi "
                  "dữ liệu thay đổi.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Trong đề tài, React 19 được sử dụng - phiên bản mới nhất với nhiều cải tiến "
                  "về performance và developer experience. React 19 giới thiệu các tính năng mới "
                  "như Actions, useOptimistic hook và improved error handling.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_heading_custom(doc, "2.5.2 TypeScript trong React", level=3)
    add_paragraph(doc,
                  "TypeScript là superset của JavaScript, thêm static type checking vào ngôn ngữ. "
                  "Sử dụng TypeScript trong React giúp phát hiện lỗi sớm trong quá trình phát "
                  "triển, cải thiện code quality và developer experience thông qua IntelliSense.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_heading_custom(doc, "2.5.3 Vite - Build Tool", level=3)
    add_paragraph(doc,
                  "Vite là build tool thế hệ mới, sử dụng native ES modules và esbuild/SWC cho "
                  "quá trình bundling. So với Webpack truyền thống, Vite cung cấp Hot Module "
                  "Replacement (HMR) gần như tức thì và thời gian build nhanh hơn đáng kể.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_heading_custom(doc, "2.5.4 Tailwind CSS", level=3)
    add_paragraph(doc,
                  "Tailwind CSS 4.0 là utility-first CSS framework, cho phép xây dựng giao diện "
                  "nhanh chóng bằng cách sử dụng các class tiện ích thay vì viết custom CSS. "
                  "Tailwind CSS giúp tạo giao diện responsive, nhất quán và dễ maintain.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # ===== 2.6 Công nghệ tối ưu =====
    add_heading_custom(doc, "2.6 Các công nghệ tối ưu hiệu suất", level=2)

    add_heading_custom(doc, "2.6.1 Redis", level=3)
    add_paragraph(doc,
                  "Redis (Remote Dictionary Server) là một in-memory data structure store, "
                  "được sử dụng như database, cache và message broker. Redis hỗ trợ nhiều cấu "
                  "trúc dữ liệu như strings, hashes, lists, sets, sorted sets.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc, "Trong đề tài, Redis được sử dụng cho:", font_size=13,
                  first_line_indent=1.27)

    redis_uses = [
        "Flash Sale Stock Management: Lưu trữ số lượng tồn kho flash sale với atomic "
        "operations (increment/decrement), đảm bảo không over-selling.",
        "User Buy Count Tracking: Theo dõi số lượng sản phẩm mỗi user đã mua trong "
        "flash sale để enforce per-user limit.",
        "Shop Information Cache: Cache thông tin shop với TTL 7 ngày, giảm tải cho "
        "PostgreSQL database.",
        "Cart Service: Lưu trữ tạm thời giỏ hàng của user.",
    ]

    for use in redis_uses:
        p = doc.add_paragraph()
        run = p.add_run(f"• {use}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5

    add_heading_custom(doc, "2.6.2 Elasticsearch", level=3)
    add_paragraph(doc,
                  "Elasticsearch là một search engine phân tán, xây dựng trên Apache Lucene. "
                  "Elasticsearch cung cấp khả năng full-text search, filtering, aggregation "
                  "với hiệu suất cao và khả năng mở rộng tốt.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Trong đề tài, Search Service sử dụng Elasticsearch để index và tìm kiếm "
                  "sản phẩm. Khi sản phẩm được tạo/cập nhật/xóa trong Product Service, một "
                  "event được publish lên Kafka (product-created/updated/deleted-topic). Search "
                  "Service consume các event này và đồng bộ search index.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_heading_custom(doc, "2.6.3 PostgreSQL", level=3)
    add_paragraph(doc,
                  "PostgreSQL là hệ quản trị cơ sở dữ liệu quan hệ mã nguồn mở, nổi tiếng "
                  "với tính ổn định, tính năng phong phú và tuân thủ chuẩn SQL. PostgreSQL hỗ "
                  "trợ ACID transactions, JSON/JSONB data types, Full-Text Search và nhiều "
                  "tính năng nâng cao khác.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Trong đề tài, mỗi microservice có database PostgreSQL riêng (Database per "
                  "Service pattern). Spring Data JPA với Hibernate được sử dụng làm ORM để "
                  "mapping giữa Java objects và database tables.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # ===== 2.7 Docker =====
    add_heading_custom(doc, "2.7 Docker và Container hóa", level=2)

    add_paragraph(doc,
                  "Docker là nền tảng container hóa phổ biến nhất hiện nay, cho phép đóng gói "
                  "ứng dụng cùng với tất cả các dependency vào một container độc lập. Docker "
                  "đảm bảo ứng dụng chạy nhất quán trên mọi môi trường.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Docker Compose được sử dụng để định nghĩa và quản lý multi-container "
                  "applications. Trong đề tài, docker-compose.yml định nghĩa các service "
                  "infrastructure như Kafka (Bitnami Kafka 3.7.0 với KRaft mode), PostgreSQL, "
                  "Redis và Elasticsearch.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_page_break(doc)


# ============================================================
# CHƯƠNG 3: GIẢI PHÁP VÀ HIỆN THỰC
# ============================================================

def create_chapter3(doc):
    """Chương 3: Giải pháp và hiện thực."""
    add_heading_custom(doc, "CHƯƠNG 3. GIẢI PHÁP VÀ HIỆN THỰC", level=1)

    # 3.1
    add_heading_custom(doc, "3.1 Khảo sát các mô hình có sẵn", level=2)

    add_heading_custom(doc, "3.1.1 Sàn thương mại điện tử Shopee", level=3)
    add_paragraph(doc,
                  "Shopee là một trong những sàn thương mại điện tử lớn nhất tại Đông Nam Á. "
                  "Shopee sử dụng kiến trúc Microservices với hàng nghìn service, giao tiếp "
                  "thông qua message queue. Shopee cũng sử dụng Redis cho caching, Elasticsearch "
                  "cho tìm kiếm sản phẩm và nhiều công nghệ tối ưu hiệu suất khác.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # 3.2
    add_heading_custom(doc, "3.2 Phát biểu bài toán", level=2)

    add_heading_custom(doc, "3.2.1 Bài toán nghiên cứu", level=3)
    add_paragraph(doc,
                  "Xây dựng một sàn thương mại điện tử hoàn chỉnh sử dụng kiến trúc "
                  "Microservices, đáp ứng các yêu cầu: (1) Hệ thống có khả năng mở rộng linh "
                  "hoạt, (2) Đảm bảo tính nhất quán dữ liệu trong hệ thống phân tán, (3) Xử lý "
                  "được lượng request lớn đặc biệt trong các sự kiện Flash Sale, (4) Cung cấp "
                  "trải nghiệm tìm kiếm sản phẩm nhanh chóng và chính xác.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_heading_custom(doc, "3.2.2 Giải pháp nghiên cứu", level=3)
    add_paragraph(doc,
                  "Sử dụng kiến trúc Microservices với Event-Driven Architecture: phân tách "
                  "hệ thống thành 12 microservices độc lập, mỗi service có database riêng. "
                  "Apache Kafka làm message broker cho giao tiếp bất đồng bộ. Outbox Pattern "
                  "đảm bảo reliability. Redis cho high-performance caching. Elasticsearch "
                  "cho full-text search.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # 3.3
    add_heading_custom(doc, "3.3 Kiến trúc hệ thống", level=2)

    add_paragraph(doc, "[Hình 3.1: Sơ đồ kiến trúc tổng thể hệ thống]",
                  font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER,
                  color=(128, 128, 128))

    add_heading_custom(doc, "3.3.1 Tổng quan kiến trúc", level=3)
    add_paragraph(doc,
                  "Hệ thống được xây dựng theo kiến trúc Microservices với các thành phần chính:",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    arch_components = [
        "API Gateway (Spring Cloud Gateway) - Cổng truy cập duy nhất, xử lý routing và authentication",
        "12 Microservices - Mỗi service đảm nhận một nghiệp vụ cụ thể",
        "Apache Kafka - Message broker cho giao tiếp bất đồng bộ",
        "PostgreSQL - Cơ sở dữ liệu cho mỗi service (Database per Service)",
        "Redis - In-memory cache và Flash Sale stock management",
        "Elasticsearch - Search engine cho tìm kiếm sản phẩm",
        "React Frontend - Single Page Application cho giao diện người dùng",
    ]

    for comp in arch_components:
        p = doc.add_paragraph()
        run = p.add_run(f"• {comp}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5

    add_paragraph(doc, "[Hình 3.2: Công nghệ sử dụng ở Frontend]",
                  font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER,
                  color=(128, 128, 128))
    add_paragraph(doc, "[Hình 3.3: Công nghệ sử dụng ở Backend]",
                  font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER,
                  color=(128, 128, 128))

    # 3.3.2 Mô tả các service
    add_heading_custom(doc, "3.3.2 Mô tả các dịch vụ trong hệ thống", level=3)

    services = [
        ["1", "Identity Service", "8080", "AuthN/AuthZ, RBAC, User Management, JWT"],
        ["2", "Product Service", "8089", "Quản lý sản phẩm, biến thể, thuộc tính, kho hàng"],
        ["3", "Order Service", "8087", "Quản lý đơn hàng, checkout, khiếu nại, đổi trả"],
        ["4", "Payment Service", "---", "Xử lý thanh toán, theo dõi giao dịch"],
        ["5", "Promotion Service", "8099", "Quản lý khuyến mãi, voucher, Flash Sale"],
        ["6", "Search Service", "8088", "Tìm kiếm sản phẩm (Elasticsearch)"],
        ["7", "Notification Service", "8082", "Gửi email, SMS, thông báo in-app"],
        ["8", "Cart Service", "8090", "Quản lý giỏ hàng (Redis-backed)"],
        ["9", "File Service", "---", "Quản lý upload/download file, hình ảnh"],
        ["10", "Vendor Service", "8086", "Quản lý shop, profile người bán"],
        ["11", "Review Service", "8091", "Quản lý đánh giá sản phẩm"],
        ["12", "Chat Service", "---", "Chat real-time giữa người mua và người bán"],
    ]

    create_table(doc,
                 ["STT", "Service", "Port", "Chức năng"],
                 services,
                 col_widths=[1.2, 3.5, 1.5, 10])

    add_paragraph(doc, "Bảng 3.1 Mô tả các dịch vụ trong hệ thống",
                  font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER)

    # 3.3.3 Event-Driven Architecture
    add_heading_custom(doc, "3.3.3 Giao tiếp giữa các Service (Event-Driven Architecture)", level=3)

    add_paragraph(doc,
                  "Hệ thống sử dụng Event-Driven Architecture với Choreography pattern - "
                  "không có central orchestrator. Mỗi service publish event lên Kafka topic, "
                  "và các service khác subscribe để xử lý. Đây là mô hình loosely coupled, "
                  "cho phép thêm/xóa service mà không ảnh hưởng đến các service khác.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc, "[Hình 3.4: Giao tiếp giữa các service qua Apache Kafka]",
                  font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER,
                  color=(128, 128, 128))

    add_paragraph(doc, "Các Kafka topic chính trong hệ thống:", font_size=13,
                  bold=True, space_before=8)

    topics = [
        ["product-created-topic", "Product Service", "Search Service, Order Service"],
        ["product-updated-topic", "Product Service", "Search Service"],
        ["product-deleted-topic", "Product Service", "Search Service"],
        ["product-price-topic", "Product Service", "Order Service"],
        ["order-stock-topic", "Order Service", "Product Service"],
        ["stock-result-topic", "Product Service", "Order Service"],
        ["promotion-sync-topic", "Promotion Service", "Order Service, Product Service"],
        ["flash-sale-purchase-topic", "Promotion Service", "Promotion Service"],
        ["review-created/updated/deleted", "Review Service", "Product Service, Vendor Service"],
        ["notification-delivery", "Identity Service", "Notification Service"],
        ["order-issue-topic", "Order Service", "Notification Service"],
        ["payment-completed/failed", "Payment Service", "Order Service"],
    ]

    create_table(doc,
                 ["Topic", "Producer", "Consumer(s)"],
                 topics,
                 col_widths=[5, 4, 7])

    add_paragraph(doc, "Bảng 3.2 Danh sách Kafka Topics trong hệ thống",
                  font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER)

    # 3.4 Hiện thực
    add_heading_custom(doc, "3.4 Hiện thực giải pháp", level=2)

    # 3.4.1 Use Case
    add_heading_custom(doc, "3.4.1 Mô hình hóa yêu cầu", level=3)
    add_paragraph(doc, "[Hình 3.5: Lược đồ Use Case tổng quát của hệ thống]",
                  font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER,
                  color=(128, 128, 128))

    add_paragraph(doc, "Hệ thống có 3 actor chính:", font_size=13, space_before=8)

    actors = [
        ("Khách hàng (Buyer)",
         "Đăng ký/đăng nhập, tìm kiếm sản phẩm, quản lý giỏ hàng, đặt hàng, "
         "theo dõi đơn hàng, đánh giá sản phẩm, khiếu nại/đổi trả."),
        ("Người bán (Seller)",
         "Quản lý cửa hàng, quản lý sản phẩm (CRUD), quản lý đơn hàng, "
         "quản lý voucher/khuyến mãi, tham gia Flash Sale, xem thống kê."),
        ("Quản trị viên (Admin)",
         "Quản lý người dùng (RBAC), quản lý cửa hàng, quản lý danh mục, "
         "tạo chương trình khuyến mãi toàn sàn, quản lý Flash Sale."),
    ]

    for title, desc in actors:
        p = doc.add_paragraph()
        run = p.add_run(f"• {title}: ")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        run.font.bold = True
        run = p.add_run(desc)
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5

    # Placeholder for diagrams
    diagrams = [
        "Lược đồ Use Case Xem sản phẩm",
        "Lược đồ Use Case Quản lý giỏ hàng",
        "Lược đồ Use Case Quản lý đơn hàng (Khách hàng)",
        "Lược đồ Use Case Quản lý sản phẩm (Người bán)",
        "Lược đồ Use Case Quản lý khuyến mãi",
        "Lược đồ Use Case Quản lý hệ thống (Admin)",
    ]

    for i, d in enumerate(diagrams, 6):
        add_paragraph(doc, f"[Hình 3.{i}: {d}]",
                      font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER,
                      color=(128, 128, 128))

    # 3.4.2 Database Design
    add_heading_custom(doc, "3.4.2 Thiết kế cơ sở dữ liệu", level=3)

    add_paragraph(doc,
                  "Hệ thống sử dụng Database per Service pattern - mỗi microservice có "
                  "database PostgreSQL riêng. Dưới đây là mô tả các entity chính trong từng service:",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    db_schemas = [
        ("Identity Service", "User, Role, Permission, InvalidatedToken"),
        ("Product Service", "Product, ProductVariant, Category, Brand, ProductAttribute, ProductImage"),
        ("Order Service", "Order, OrderItem, OrderStatus, ReceiverInfo, Complaint, ReturnRequest, "
         "ProductPriceMirror, VariantPromotionMirror"),
        ("Promotion Service", "Promotion, PromotionItem, Voucher, FlashSalePurchase, SiteWideDiscount"),
        ("Payment Service", "Payment, PaymentMethod, PaymentStatus"),
        ("Review Service", "Review"),
        ("Vendor Service", "Shop"),
        ("Cart Service", "Cart, CartItem (Redis-backed)"),
    ]

    create_table(doc,
                 ["Service", "Các Entity chính"],
                 db_schemas,
                 col_widths=[4, 12])

    add_paragraph(doc, "Bảng 3.3 Các Entity chính trong từng Service",
                  font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER)

    # Placeholder for ERD diagrams
    for service in ["Identity", "Product", "Order", "Promotion"]:
        add_paragraph(doc, f"[Hình: Lược đồ quan hệ {service} Service]",
                      font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER,
                      color=(128, 128, 128))

    # 3.4.3 Sequence Diagrams
    add_heading_custom(doc, "3.4.3 Sơ đồ tuần tự các chức năng chính", level=3)

    add_paragraph(doc, "a) Chức năng đặt hàng (Order Flow)", font_size=13,
                  bold=True, space_before=10)

    add_paragraph(doc,
                  "Quy trình đặt hàng sử dụng Event-Driven Architecture với Outbox Pattern, "
                  "đảm bảo tính nhất quán dữ liệu trong hệ thống phân tán:",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    order_steps = [
        "1. Client gửi POST /order đến API Gateway",
        "2. API Gateway xác thực JWT và chuyển tiếp đến Order Service",
        "3. Order Service tạo Order (PENDING), OrderItems và OutboxEvent trong cùng 1 transaction",
        "4. Order Service trả về response cho client",
        "5. OutboxWorker (scheduled mỗi 5s) lấy event từ outbox table",
        "6. Publish ORDER_CREATED event lên Kafka (order-stock-topic)",
        "7. Product Service consume event, kiểm tra tồn kho",
        "8. Product Service publish STOCK_RESULT event lên Kafka (stock-result-topic)",
        "9. Order Service consume STOCK_RESULT:",
        "   - Nếu IN_STOCK: Order status → CONFIRMED",
        "   - Nếu OUT_OF_STOCK: Order status → REJECTED",
    ]

    for step in order_steps:
        p = doc.add_paragraph()
        run = p.add_run(step)
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5

    add_paragraph(doc, "[Hình: Sơ đồ tuần tự chức năng đặt hàng]",
                  font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER,
                  color=(128, 128, 128))

    add_paragraph(doc, "b) Chức năng Flash Sale", font_size=13,
                  bold=True, space_before=10)

    add_paragraph(doc,
                  "Flash Sale là chức năng đặc biệt sử dụng Redis cho high-performance "
                  "stock management với compensating logic:",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    flash_steps = [
        "1. Client gửi POST /flash-sale/purchase",
        "2. Promotion Service validate Flash Sale còn active",
        "3. Increment user buy count trong Redis (atomic operation)",
        "4. Nếu vượt per-user limit → COMPENSATE: undo increment, throw LIMIT_EXCEEDED",
        "5. Decrement flash sale stock trong Redis (atomic operation)",
        "6. Nếu stock < 0 → COMPENSATE: undo cả increment và decrement, throw SOLD_OUT",
        "7. Save FlashSalePurchase vào database",
        "8. Publish FLASH_SALE_PURCHASE event lên Kafka",
        "9. Consumer update PromotionItem.soldQuantity",
        "10. OutboxWorker publish PROMOTION_SYNC event → Order Service cập nhật pricing",
    ]

    for step in flash_steps:
        p = doc.add_paragraph()
        run = p.add_run(step)
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5

    add_paragraph(doc, "[Hình: Sơ đồ tuần tự chức năng Flash Sale]",
                  font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER,
                  color=(128, 128, 128))

    add_paragraph(doc, "c) Chức năng tìm kiếm sản phẩm", font_size=13,
                  bold=True, space_before=10)

    add_paragraph(doc,
                  "Tìm kiếm sản phẩm sử dụng Elasticsearch với real-time index synchronization "
                  "thông qua Kafka:\n\n"
                  "1. Khi Product Service tạo/cập nhật/xóa sản phẩm\n"
                  "2. ProductSearchEventProducer publish event lên Kafka\n"
                  "3. Search Service (ProductEventConsumer) consume event\n"
                  "4. Đồng bộ Elasticsearch index\n"
                  "5. Khi user tìm kiếm, request đi đến Search Service\n"
                  "6. Search Service query Elasticsearch và trả về kết quả",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # 3.4.4 Giao diện
    add_heading_custom(doc, "3.4.4 Giao diện hệ thống", level=3)

    add_paragraph(doc,
                  "Giao diện người dùng được xây dựng bằng React 19 với TypeScript, sử dụng "
                  "Tailwind CSS 4.0 cho styling, React Router DOM 7.x cho routing và i18next "
                  "cho đa ngôn ngữ. Dưới đây là một số giao diện chính:",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    ui_screens = [
        "Giao diện trang chủ",
        "Giao diện tìm kiếm sản phẩm",
        "Giao diện chi tiết sản phẩm",
        "Giao diện giỏ hàng",
        "Giao diện đặt hàng / Checkout",
        "Giao diện Flash Sale",
        "Giao diện quản lý đơn hàng (Khách hàng)",
        "Giao diện quản lý sản phẩm (Người bán)",
        "Giao diện quản lý voucher",
        "Giao diện thống kê bán hàng",
        "Giao diện quản lý người dùng (Admin)",
        "Giao diện đánh giá sản phẩm",
    ]

    for i, screen in enumerate(ui_screens, 1):
        add_paragraph(doc, f"[Hình: {screen}]",
                      font_size=12, italic=True, alignment=WD_ALIGN_PARAGRAPH.CENTER,
                      color=(128, 128, 128))

    add_page_break(doc)


# ============================================================
# CHƯƠNG 4: KẾT QUẢ, KẾT LUẬN VÀ KIẾN NGHỊ
# ============================================================

def create_chapter4(doc):
    """Chương 4: Kết quả, kết luận và kiến nghị."""
    add_heading_custom(doc, "CHƯƠNG 4. KẾT QUẢ, KẾT LUẬN VÀ KIẾN NGHỊ", level=1)

    # 4.1
    add_heading_custom(doc, "4.1 Kết quả đạt được", level=2)

    add_heading_custom(doc, "4.1.1 Về mặt lý thuyết", level=3)
    add_paragraph(doc,
                  "Đề tài đã nghiên cứu và trình bày chi tiết về kiến trúc Microservices, "
                  "Event-Driven Architecture, Outbox Pattern và các công nghệ liên quan. "
                  "Cụ thể:",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    theory_results = [
        "Phân tích so sánh kiến trúc Microservices vs Monolithic, chỉ ra ưu nhược điểm "
        "của mỗi kiến trúc trong bối cảnh thương mại điện tử.",
        "Nghiên cứu sâu về Event-Driven Architecture với Choreography pattern, giải thích "
        "cách các service giao tiếp bất đồng bộ thông qua Apache Kafka.",
        "Trình bày chi tiết Outbox Pattern - giải pháp đảm bảo tính nhất quán dữ liệu "
        "trong hệ thống phân tán với at-least-once delivery guarantee.",
        "Nghiên cứu các công nghệ tối ưu hiệu suất: Redis (caching, atomic operations), "
        "Elasticsearch (full-text search), MapStruct (DTO mapping).",
    ]

    for result in theory_results:
        p = doc.add_paragraph()
        run = p.add_run(f"• {result}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5

    add_heading_custom(doc, "4.1.2 Về mặt thực tiễn", level=3)
    add_paragraph(doc,
                  "Đề tài đã xây dựng thành công sàn thương mại điện tử hoàn chỉnh với "
                  "12 microservices, đáp ứng các chức năng cơ bản và nâng cao:",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    practical_results = [
        "Hệ thống 12 microservices: Identity, Product, Order, Payment, Promotion, Search, "
        "Notification, Cart, File, Vendor, Review, Chat.",
        "Event-Driven Architecture với 40+ Kafka topics, 9 consumers, 12 producers.",
        "Outbox Pattern cho Order Service và Promotion Service đảm bảo reliability.",
        "Flash Sale với Redis atomic operations, compensating logic, per-user limit.",
        "Full-text search với Elasticsearch, real-time index sync qua Kafka.",
        "RBAC (Role-Based Access Control) với JWT authentication.",
        "Frontend React 19 với TypeScript, Tailwind CSS, đa ngôn ngữ (i18next).",
        "Quản lý sản phẩm đầy đủ: biến thể, thuộc tính, hình ảnh, danh mục, thương hiệu.",
        "Hệ thống đánh giá sản phẩm với auto-sync rating cho shop và sản phẩm.",
        "Hệ thống khuyến mãi: voucher, promotion, Flash Sale, site-wide discount.",
    ]

    for result in practical_results:
        p = doc.add_paragraph()
        run = p.add_run(f"✓ {result}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5

    add_heading_custom(doc, "4.1.3 Những điểm hạn chế", level=3)

    limitations = [
        "Hệ thống chưa triển khai Saga Pattern đầy đủ cho các workflow phức tạp "
        "nhiều hơn 3 bước. Hiện tại chỉ sử dụng Outbox Pattern và Flash Sale có "
        "compensating logic đơn giản.",
        "Chưa có monitoring và observability toàn diện (distributed tracing, metrics "
        "dashboard, alerting system).",
        "Outbox Worker poll mỗi 5 giây tạo ra eventual consistency - không phù hợp "
        "cho các yêu cầu real-time nghiêm ngặt.",
        "Chưa triển khai Dead Letter Queue (DLQ) cho xử lý message thất bại.",
        "Chưa có CI/CD pipeline hoàn chỉnh cho deployment tự động.",
    ]

    for limitation in limitations:
        p = doc.add_paragraph()
        run = p.add_run(f"• {limitation}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5

    # 4.2
    add_heading_custom(doc, "4.2 Kết luận", level=2)

    add_paragraph(doc,
                  f'Đề tài "{CONFIG["title_short"]}" đã hoàn thành các mục tiêu đề ra. '
                  f'Nhóm đã nghiên cứu và áp dụng thành công kiến trúc Microservices kết hợp '
                  f'Event-Driven Architecture để xây dựng sàn thương mại điện tử với đầy đủ '
                  f'chức năng cho người mua, người bán và quản trị viên.',
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "Hệ thống đã chứng minh rằng kiến trúc Microservices với Spring Boot và "
                  "Apache Kafka là một giải pháp phù hợp cho các ứng dụng thương mại điện tử "
                  "quy mô lớn, cần tính mở rộng và chịu lỗi cao. Outbox Pattern kết hợp với "
                  "Kafka đảm bảo tính nhất quán dữ liệu mà không cần sử dụng distributed "
                  "transaction phức tạp.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    add_paragraph(doc,
                  "React 19 với TypeScript đã tạo ra giao diện người dùng hiện đại, responsive "
                  "và dễ bảo trì. Kiến trúc feature-based của frontend giúp tổ chức code rõ ràng "
                  "và dễ mở rộng theo thời gian.",
                  font_size=13, first_line_indent=1.27, line_spacing=1.5)

    # 4.3
    add_heading_custom(doc, "4.3 Kiến nghị và hướng phát triển", level=2)

    add_paragraph(doc, "Ngắn hạn (1-2 tháng):", font_size=13, bold=True, space_before=8)
    short_term = [
        "Thêm monitoring cho outbox lag và Kafka consumer lag",
        "Implement Dead Letter Queue cho xử lý message thất bại",
        "Thêm structured logging với tracing IDs cho debugging end-to-end",
        "Implement circuit breaker pattern cho các inter-service calls",
    ]
    for item in short_term:
        p = doc.add_paragraph()
        run = p.add_run(f"• {item}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5

    add_paragraph(doc, "Trung hạn (3-6 tháng):", font_size=13, bold=True, space_before=8)
    mid_term = [
        "Triển khai CI/CD pipeline với GitHub Actions hoặc Jenkins",
        "Thêm distributed tracing với Zipkin hoặc Jaeger",
        "Implement idempotency checks cho tất cả consumers",
        "Tích hợp thanh toán trực tuyến (VNPay, Momo, ZaloPay)",
        "Thêm chức năng recommendation (gợi ý sản phẩm)",
    ]
    for item in mid_term:
        p = doc.add_paragraph()
        run = p.add_run(f"• {item}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5

    add_paragraph(doc, "Dài hạn (6+ tháng):", font_size=13, bold=True, space_before=8)
    long_term = [
        "Đánh giá và triển khai Saga Orchestrator (Axon Framework hoặc Temporal) "
        "cho các workflow phức tạp",
        "Triển khai Kubernetes cho container orchestration production",
        "Implement CQRS (Command Query Responsibility Segregation) cho các service "
        "có read/write workload khác nhau",
        "Thêm AI/ML features: chatbot, image recognition, price prediction",
    ]
    for item in long_term:
        p = doc.add_paragraph()
        run = p.add_run(f"• {item}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)
        p.paragraph_format.line_spacing = 1.5

    add_page_break(doc)


# ============================================================
# PHỤ LỤC VÀ TÀI LIỆU THAM KHẢO
# ============================================================

def create_appendix(doc):
    """Phụ lục."""
    add_heading_custom(doc, "PHỤ LỤC", level=1)

    add_heading_custom(doc, "5.1 Giao diện hệ thống", level=2)

    add_heading_custom(doc, "5.1.1 Giao diện người dùng mua hàng", level=3)
    add_paragraph(doc,
                  "[Thêm screenshot các giao diện: Trang chủ, Tìm kiếm, Chi tiết sản phẩm, "
                  "Giỏ hàng, Checkout, Đơn hàng, Đánh giá, Flash Sale]",
                  font_size=12, italic=True, color=(128, 128, 128))

    add_heading_custom(doc, "5.1.2 Giao diện người bán hàng / quản trị", level=3)
    add_paragraph(doc,
                  "[Thêm screenshot các giao diện: Quản lý sản phẩm, Quản lý đơn hàng, "
                  "Voucher, Flash Sale, Thống kê, Quản lý người dùng, Phân quyền]",
                  font_size=12, italic=True, color=(128, 128, 128))

    add_heading_custom(doc, "5.2 Hướng dẫn cài đặt hệ thống", level=2)

    add_paragraph(doc, "Yêu cầu hệ thống:", font_size=13, bold=True, space_before=8)
    requirements = [
        "Java 21 (OpenJDK)",
        "Node.js 18+ và npm",
        "Docker và Docker Compose",
        "PostgreSQL 16+",
        "Redis 7+",
        "Apache Kafka 3.7+",
        "Elasticsearch 8+",
    ]
    for req in requirements:
        p = doc.add_paragraph()
        run = p.add_run(f"• {req}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(13)

    add_paragraph(doc, "Các bước cài đặt:", font_size=13, bold=True, space_before=10)

    steps = [
        "1. Clone repository từ GitHub",
        "2. Khởi động infrastructure services bằng Docker Compose:\n"
        "   docker-compose up -d",
        "3. Tạo database cho mỗi service trong PostgreSQL",
        "4. Build và chạy từng microservice:\n"
        "   ./mvnw spring-boot:run",
        "5. Cài đặt dependencies frontend:\n"
        "   cd web_app && npm install",
        "6. Chạy frontend development server:\n"
        "   npm run dev",
    ]
    for step in steps:
        add_paragraph(doc, step, font_size=13, line_spacing=1.5)

    add_page_break(doc)


def create_references(doc):
    """Tài liệu tham khảo."""
    add_heading_custom(doc, "TÀI LIỆU THAM KHẢO", level=1)

    references = [
        '[1] Metric, "Báo cáo thị trường sàn TMĐT Quý III/2023", '
        'https://advertisingvietnam.com, 2023.',

        '[2] Asrowardi et al., "Designing microservice architectures for scalability '
        'and reliability in e-commerce", International Journal of Advanced Computer '
        'Science and Applications, 2021.',

        '[3] Mark Richards, "Software Architecture Patterns", O\'Reilly Media, 2015.',

        '[4] Chris Richardson, "Microservices Patterns: With examples in Java", '
        'Manning Publications, 2018.',

        '[5] John Carnell, "Spring Microservices in Action", Manning Publications, 2017.',

        '[6] Spring Boot Documentation, "Spring Boot 3.2.5 Reference", '
        'https://spring.io/projects/spring-boot, 2024.',

        '[7] Apache Kafka Documentation, "Apache Kafka 3.7", '
        'https://kafka.apache.org/documentation/, 2024.',

        '[8] React Documentation, "React 19", https://react.dev/, 2024.',

        '[9] PostgreSQL Documentation, "PostgreSQL 16", '
        'https://www.postgresql.org/docs/, 2024.',

        '[10] Redis Documentation, "Redis 7", https://redis.io/documentation, 2024.',

        '[11] Elasticsearch Documentation, "Elasticsearch 8", '
        'https://www.elastic.co/guide/, 2024.',

        '[12] Martin Fowler, "Microservices", '
        'https://martinfowler.com/articles/microservices.html, 2014.',

        '[13] Sam Newman, "Building Microservices: Designing Fine-Grained Systems", '
        'O\'Reilly Media, 2nd Edition, 2021.',

        '[14] Vlad Mihalcea, "High-Performance Java Persistence", '
        'https://vladmihalcea.com/, 2022.',

        '[15] MapStruct Documentation, "MapStruct 1.5", '
        'https://mapstruct.org/, 2023.',
    ]

    for ref in references:
        add_paragraph(doc, ref, font_size=13, line_spacing=1.5, space_after=8)


# ============================================================
# MAIN
# ============================================================

def main():
    """Generate the thesis document."""
    print("=" * 60)
    print("Generating thesis document...")
    print("=" * 60)

    doc = Document()

    # Set default font
    style = doc.styles['Normal']
    font = style.font
    font.name = 'Times New Roman'
    font.size = Pt(13)

    # Set margins
    for section in doc.sections:
        section.top_margin = Cm(2.5)
        section.bottom_margin = Cm(2.5)
        section.left_margin = Cm(3.5)
        section.right_margin = Cm(2)

    # Configure heading styles
    for i in range(1, 4):
        heading_style = doc.styles[f'Heading {i}']
        heading_font = heading_style.font
        heading_font.name = 'Times New Roman'
        heading_font.color.rgb = RGBColor(0, 0, 0)
        if i == 1:
            heading_font.size = Pt(16)
        elif i == 2:
            heading_font.size = Pt(14)
        else:
            heading_font.size = Pt(13)

    # Generate all sections
    print("  [1/14] Creating cover page...")
    create_cover_page(doc)

    print("  [2/14] Creating inner cover...")
    create_inner_cover(doc)

    print("  [3/14] Creating completion page...")
    create_completion_page(doc)

    print("  [4/14] Creating review pages...")
    create_review_pages(doc)

    print("  [5/14] Creating task assignment...")
    create_task_assignment(doc)

    print("  [6/14] Creating declaration...")
    create_declaration(doc)

    print("  [7/14] Creating acknowledgment...")
    create_acknowledgment(doc)

    print("  [8/14] Creating abbreviation list...")
    create_abbreviation_list(doc)

    print("  [9/14] Creating abstract...")
    create_abstract(doc)

    print("  [10/14] Creating table of contents...")
    create_toc_placeholder(doc)

    print("  [11/14] Creating Introduction (MỞ ĐẦU)...")
    create_introduction(doc)

    print("  [12/14] Creating Chapter 1...")
    create_chapter1(doc)

    print("  [13/14] Creating Chapter 2...")
    create_chapter2(doc)

    print("  [14/14] Creating Chapter 3...")
    create_chapter3(doc)

    print("  [15/14] Creating Chapter 4...")
    create_chapter4(doc)

    print("  [16/14] Creating Appendix...")
    create_appendix(doc)

    print("  [17/14] Creating References...")
    create_references(doc)

    # Save
    doc.save(OUTPUT_FILE)
    print(f"\n{'=' * 60}")
    print(f"SUCCESS! Document saved to: {OUTPUT_FILE}")
    print(f"{'=' * 60}")
    print(f"\nNOTE: Please open in Microsoft Word and:")
    print(f"  1. Update personal information (search for [...] placeholders)")
    print(f"  2. Add images/screenshots where indicated")
    print(f"  3. Generate Table of Contents: References > Table of Contents")
    print(f"  4. Review and adjust formatting as needed")


if __name__ == "__main__":
    main()

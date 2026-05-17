import os
from fpdf import FPDF
from datetime import datetime
from typing import Dict, Any

OUTPUT_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'output')

class ReportPDF(FPDF):
    def header(self):
        self.set_font('Helvetica', 'B', 16)
        self.set_text_color(25, 60, 120)
        self.cell(0, 10, 'CARDIACAGENT', align='C', new_x='LMARGIN', new_y='NEXT')
        self.set_font('Helvetica', '', 10)
        self.set_text_color(100, 100, 100)
        self.cell(0, 6, 'Diagnostic Report', align='C', new_x='LMARGIN', new_y='NEXT')
        self.line(10, self.get_y(), 200, self.get_y())
        self.ln(4)

    def footer(self):
        self.set_y(-15)
        self.set_font('Helvetica', 'I', 8)
        self.set_text_color(150, 150, 150)
        self.cell(0, 10, f'Page {self.page_no()}/{{nb}}', align='C')

    def section_title(self, title):
        self.set_font('Helvetica', 'B', 12)
        self.set_text_color(25, 60, 120)
        self.cell(0, 8, title, new_x='LMARGIN', new_y='NEXT')
        self.set_draw_color(25, 60, 120)
        self.line(10, self.get_y(), 100, self.get_y())
        self.ln(2)

    def meta_row(self, label, value):
        self.set_font('Helvetica', 'B', 9)
        self.set_text_color(80, 80, 80)
        self.cell(40, 6, label)
        self.set_font('Helvetica', '', 9)
        self.set_text_color(0, 0, 0)
        self.cell(0, 6, str(value), new_x='LMARGIN', new_y='NEXT')

    def body_text(self, text):
        self.set_font('Helvetica', '', 10)
        self.set_text_color(30, 30, 30)
        self.set_x(self.l_margin)
        self.multi_cell(0, 5, text)
        self.ln(1)

    def bullet_list(self, items):
        self.set_font('Helvetica', '', 10)
        self.set_text_color(30, 30, 30)
        for item in items:
            self.set_x(self.l_margin)
            if isinstance(item, str) and item.strip():
                self.multi_cell(0, 5, f'- {item}')
            elif isinstance(item, dict):
                parts = [f'{k}: {v}' for k, v in item.items() if isinstance(v, (str, int, float))]
                if parts:
                    self.multi_cell(0, 5, '- ' + ' | '.join(parts))
        self.ln(2)

    def status_badge(self, label, status):
        colors = {
            'auto_pass': (39, 174, 96),
            'needs_doctor': (231, 76, 60),
            'completed': (39, 174, 96),
            'pending_review': (243, 156, 18),
            'pending': (150, 150, 150),
            'unavailable': (200, 50, 50),
        }
        r, g, b = colors.get(status.lower(), (100, 100, 100))
        self.set_font('Helvetica', 'B', 10)
        self.set_text_color(r, g, b)
        self.cell(0, 6, f'{label}: {status.upper()}', new_x='LMARGIN', new_y='NEXT')

def generate_pdf(log_id: str, report_data: Dict[str, Any]) -> str:
    pdf = ReportPDF()
    pdf.alias_nb_pages()
    pdf.add_page()

    # Meta info
    pdf.set_font('Helvetica', '', 9)
    pdf.meta_row('Report ID', log_id)
    pdf.meta_row('Generated', datetime.now().strftime('%Y-%m-%d %H:%M:%S'))
    pdf.meta_row('Patient Note', (report_data.get('patient_metadata') or {}).get('note', 'N/A'))
    pdf.ln(4)

    # Status
    status = report_data.get('status', 'pending')
    audit = report_data.get('audit') or {}
    pdf.status_badge('Pipeline Status', status)
    if audit.get('status'):
        pdf.status_badge('Audit Status', audit['status'])
    pdf.ln(4)

    # Quality Summary
    quality = report_data.get('quality_summary') or {}
    if quality:
        pdf.section_title('Quality Assessment')
        pdf.meta_row('Avg Quality Index', f'{quality.get("average_quality_index", "N/A"):.3f}' if isinstance(quality.get('average_quality_index'), (int, float)) else 'N/A')
        pdf.meta_row('Lowest Quality', f'{quality.get("lowest_quality_index", "N/A"):.3f}' if isinstance(quality.get('lowest_quality_index'), (int, float)) else 'N/A')
        pdf.meta_row('Agents Ran', str(quality.get('agent_count', 0)))
        pdf.ln(4)

    # Findings
    narrative = report_data.get('validated_narrative') or {}
    findings = narrative.get('findings', [])
    if findings:
        pdf.section_title('Findings')
        pdf.bullet_list(findings)

    # Impressions
    impressions = narrative.get('impressions', [])
    if impressions:
        pdf.section_title('Impressions')
        pdf.bullet_list(impressions)

    # Recommendations
    recommendations = narrative.get('recommendations', [])
    if recommendations:
        pdf.section_title('Recommendations')
        pdf.bullet_list(recommendations)

    # Supplement note
    supp_note = narrative.get('supplement_note')
    if supp_note:
        pdf.set_font('Helvetica', 'I', 9)
        pdf.set_text_color(150, 100, 0)
        pdf.set_x(pdf.l_margin)
        pdf.multi_cell(0, 5, supp_note)
        pdf.ln(2)

    # Audit Checks
    checks = audit.get('checks', {})
    if checks:
        pdf.section_title('Audit Verification')
        pdf.meta_row('Total Values', str(checks.get('total_values', 0)))
        pdf.meta_row('Verified', str(checks.get('verified', 0)))
        pdf.meta_row('Auto-Supplemented', str(checks.get('supplemented', 0)))
        if checks.get('failed', 0) > 0:
            pdf.set_text_color(200, 50, 50)
            pdf.meta_row('Failed', str(checks.get('failed', 0)))
        pdf.ln(4)

    # Doctor Alert
    alert = audit.get('doctor_alert')
    if alert:
        pdf.set_text_color(200, 50, 50)
        pdf.section_title('Doctor Review Required')
        pdf.body_text(f'Agent: {alert.get("agent_id", "unknown")}')
        pdf.body_text(f'Quality Index: {alert.get("quality_index", 0):.2f} (threshold: {alert.get("threshold", 0.70):.2f})')
        pdf.body_text(f'Reason: {alert.get("reasoning", "N/A")}')
        features = alert.get('extracted_features', {})
        if features:
            pdf.body_text('Key Features:')
            for k, v in features.items():
                pdf.body_text(f'  {k}: {v}')
        pdf.ln(2)

    # Save
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    filepath = os.path.join(OUTPUT_DIR, f'{log_id}.pdf')
    pdf.output(filepath)
    return filepath
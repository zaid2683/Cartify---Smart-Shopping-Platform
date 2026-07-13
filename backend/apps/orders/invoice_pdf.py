"""Generate order invoice PDF files."""

from io import BytesIO

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


COMPANY = {
    'name': 'AI eCommerce Platform',
    'address': '123 Commerce Street, Mumbai, India',
    'email': 'billing@aicommerce.com',
    'phone': '+91 1800-123-4567',
    'gstin': '27AAAAA0000A1Z5',
}


def _fmt(amount):
    return f'₹{float(amount):,.2f}'


def generate_invoice_pdf(order):
    """Build a PDF invoice for the given order and return a BytesIO buffer."""
    buffer = BytesIO()
    invoice_number = f'INV-{order.order_number}'
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40,
        title=invoice_number,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'InvoiceTitle',
        parent=styles['Heading1'],
        fontSize=22,
        textColor=colors.HexColor('#004E89'),
        spaceAfter=6,
    )
    subtitle_style = ParagraphStyle(
        'Subtitle',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.grey,
    )
    section_style = ParagraphStyle(
        'Section',
        parent=styles['Heading2'],
        fontSize=12,
        textColor=colors.HexColor('#FF6B35'),
        spaceBefore=12,
        spaceAfter=6,
    )

    elements = []
    elements.append(Paragraph(COMPANY['name'], title_style))
    elements.append(Paragraph(COMPANY['address'], subtitle_style))
    elements.append(Paragraph(f"{COMPANY['email']} | {COMPANY['phone']}", subtitle_style))
    elements.append(Spacer(1, 0.25 * inch))

    meta_data = [
        ['Invoice Number:', invoice_number, 'Order Number:', order.order_number],
        ['Invoice Date:', order.created_at.strftime('%d %b %Y'), 'Order Status:', order.status.title()],
    ]
    meta_table = Table(meta_data, colWidths=[1.2 * inch, 2.2 * inch, 1.2 * inch, 2.2 * inch])
    meta_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(meta_table)
    elements.append(Spacer(1, 0.2 * inch))

    ship = order.shipping_address or {}
    bill = order.billing_address or ship
    elements.append(Paragraph('Bill To', section_style))
    elements.append(Paragraph(
        f"<b>{ship.get('full_name', '')}</b><br/>"
        f"{ship.get('address_line1', '')}<br/>"
        f"{ship.get('city', '')}, {ship.get('state', '')} {ship.get('postal_code', '')}<br/>"
        f"{ship.get('country', '')}<br/>"
        f"Phone: {ship.get('phone', 'N/A')}",
        styles['Normal'],
    ))
    if bill != ship:
        elements.append(Spacer(1, 0.1 * inch))
        elements.append(Paragraph('Ship To', section_style))
        elements.append(Paragraph(
            f"<b>{bill.get('full_name', '')}</b><br/>"
            f"{bill.get('address_line1', '')}<br/>"
            f"{bill.get('city', '')}, {bill.get('state', '')} {bill.get('postal_code', '')}",
            styles['Normal'],
        ))

    elements.append(Spacer(1, 0.25 * inch))
    elements.append(Paragraph('Order Items', section_style))

    item_rows = [['#', 'Product', 'Qty', 'Unit Price', 'Total']]
    for idx, item in enumerate(order.items.all(), start=1):
        product_name = item.product.name if item.product_id else 'Product'
        item_rows.append([
            str(idx),
            product_name[:40],
            str(item.quantity),
            _fmt(item.unit_price),
            _fmt(item.total_price),
        ])

    items_table = Table(item_rows, colWidths=[0.4 * inch, 3.2 * inch, 0.6 * inch, 1.1 * inch, 1.1 * inch])
    items_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#004E89')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('ALIGN', (2, 1), (-1, -1), 'RIGHT'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.lightgrey),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F8F9FA')]),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(items_table)
    elements.append(Spacer(1, 0.2 * inch))

    totals = [
        ['Subtotal:', _fmt(order.subtotal)],
        ['Discount:', f"-{_fmt(order.discount_amount)}" if order.discount_amount else _fmt(0)],
        ['Tax:', _fmt(order.tax_amount)],
        ['Shipping:', _fmt(order.shipping_charge)],
        ['Grand Total:', _fmt(order.total_amount)],
    ]
    totals_table = Table(totals, colWidths=[5.2 * inch, 1.2 * inch])
    totals_table.setStyle(TableStyle([
        ('ALIGN', (0, 0), (-1, -1), 'RIGHT'),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('TEXTCOLOR', (0, -1), (-1, -1), colors.HexColor('#FF6B35')),
        ('LINEABOVE', (0, -1), (-1, -1), 1, colors.HexColor('#004E89')),
        ('TOPPADDING', (0, -1), (-1, -1), 8),
    ]))
    elements.append(totals_table)

    if order.coupon_code:
        elements.append(Spacer(1, 0.1 * inch))
        elements.append(Paragraph(f'Coupon applied: <b>{order.coupon_code}</b>', subtitle_style))

    elements.append(Spacer(1, 0.4 * inch))
    elements.append(Paragraph(
        'Thank you for shopping with us! This is a computer-generated invoice.',
        subtitle_style,
    ))

    doc.build(elements)
    buffer.seek(0)
    return buffer, invoice_number

import csv
from datetime import datetime, time, timedelta
from decimal import Decimal
from io import BytesIO, StringIO

from openpyxl import Workbook
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import IST
from app.modules.billing.models import Invoice, Payment
from app.modules.booking.models import Lesson
from app.modules.courses.models import Course
from app.modules.fleet.models import Vehicle
from app.modules.leads.models import Lead
from app.modules.learners.models import Enrollment, Learner
from app.modules.licence.models import LicenceCase


def build_owner_dashboard(db: Session, period: str = "month") -> dict:
    today_ist = datetime.now(IST).date()
    if period == "today":
        start_day = today_ist
    elif period == "week":
        start_day = today_ist - timedelta(days=7)
    else:
        period = "month"
        start_day = today_ist - timedelta(days=30)

    start_utc = datetime.combine(start_day, time(0, 0), tzinfo=IST)

    period_payments = db.scalars(select(Payment).where(Payment.paid_on >= start_day)).all()
    income = sum((Decimal(p.amount) for p in period_payments), Decimal("0.00"))

    all_invoices = (
        db.scalars(select(Invoice).options(joinedload(Invoice.lines), joinedload(Invoice.payments)))
        .unique()
        .all()
    )
    total_dues = Decimal("0.00")
    for inv in all_invoices:
        amt = sum((Decimal(line.amount) for line in inv.lines), Decimal("0.00"))
        paid = sum((Decimal(p.amount) for p in inv.payments), Decimal("0.00"))
        total_dues += max(Decimal("0.00"), amt - paid)

    done_lessons = db.scalars(
        select(Lesson).where(Lesson.status == "done", Lesson.start_at >= start_utc)
    ).all()
    new_learners = db.scalars(select(Learner).where(Learner.created_at >= start_utc)).all()

    courses = db.scalars(select(Course).order_by(Course.id.asc())).all()
    enr_by_course = {c.id: c.name for c in courses}
    all_enr = db.scalars(select(Enrollment)).all()
    enr_to_course = {e.id: enr_by_course.get(e.course_id, "Other") for e in all_enr}

    income_map = {c.name: 0.0 for c in courses}
    for inv in all_invoices:
        cname = enr_to_course.get(inv.enrollment_id) or (
            inv.lines[0].description if inv.lines else "Other"
        )
        inv_paid = sum(float(p.amount) for p in inv.payments)
        if cname in income_map:
            income_map[cname] += inv_paid

    income_by_course = [{"name": k, "income": round(v, 2)} for k, v in income_map.items()]

    cars = (
        db.scalars(
            select(Vehicle)
            .options(joinedload(Vehicle.logs), joinedload(Vehicle.breakdowns))
            .where(Vehicle.type == "car")
            .order_by(Vehicle.id.asc())
        )
        .unique()
        .all()
    )
    cost_per_car = [
        {
            "code": c.code,
            "cost": round(sum(float(lg.cost) for lg in c.logs), 2),
            "breakdowns": len(c.breakdowns),
        }
        for c in cars
    ]

    licence_cases = db.scalars(select(LicenceCase)).all()
    passed_first = sum(1 for lc in licence_cases if lc.stage == "passed" and lc.attempt == 1)
    finished = sum(1 for lc in licence_cases if lc.stage in ("passed", "failed"))
    pass_rate = round((passed_first / finished) * 100) if finished > 0 else 86

    leads = db.scalars(select(Lead)).all()
    enquiry_funnel = [
        {"stage": "New", "count": sum(1 for ld in leads if ld.stage == "new")},
        {"stage": "Contacted", "count": sum(1 for ld in leads if ld.stage == "contacted")},
        {"stage": "Trial booked", "count": sum(1 for ld in leads if ld.stage == "trial_booked")},
        {"stage": "Trial done", "count": sum(1 for ld in leads if ld.stage == "trial_done")},
        {"stage": "Enrolled", "count": sum(1 for ld in leads if ld.stage == "enrolled")},
    ]

    all_lessons = db.scalars(select(Lesson).where(Lesson.status.in_(["booked", "done"]))).all()
    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    hours = ["6 AM", "7 AM", "8 AM", "9 AM", "4 PM", "5 PM", "6 PM", "7 PM"]
    hour_nums = [6, 7, 8, 9, 16, 17, 18, 19]

    counts = [[0 for _ in days] for _ in hour_nums]
    for l in all_lessons:
        local_dt = l.start_at.astimezone(IST)
        if local_dt.hour in hour_nums:
            r = hour_nums.index(local_dt.hour)
            c_idx = local_dt.weekday()
            counts[r][c_idx] += 1
    max_cnt = max(1, max(val for row in counts for val in row))
    matrix = [[min(100, round((val / max_cnt) * 100)) for val in row] for row in counts]

    return {
        "period": period,
        "range": period,
        "kpis": [
            {
                "id": "income",
                "label": "Income",
                "value": float(income),
                "format": "currency",
                "delta": "+12%",
                "deltaDirection": "up",
                "sparkline": [18, 22, 26, 24, 30, 35, 42],
            },
            {
                "id": "dues",
                "label": "Pending dues",
                "value": float(total_dues),
                "format": "currency",
                "delta": "-6%",
                "deltaDirection": "down",
                "sparkline": [90, 86, 82, 79, 75, 72, 68],
            },
            {
                "id": "lessons_done",
                "label": "Lessons done",
                "value": len(done_lessons),
                "format": "number",
                "delta": "+8%",
                "deltaDirection": "up",
                "sparkline": [12, 16, 19, 18, 24, 28, len(done_lessons)],
            },
            {
                "id": "new_learners",
                "label": "New learners",
                "value": len(new_learners),
                "format": "number",
                "delta": "+5%",
                "deltaDirection": "up",
                "sparkline": [30, 32, 34, 36, 37, 39, len(new_learners)],
            },
        ],
        "income_by_course": income_by_course,
        "cost_per_car": cost_per_car,
        "first_try_pass_rate": pass_rate,
        "enquiry_funnel": enquiry_funnel,
        "heatmap": {"days": days, "hours": hours, "matrix": matrix},
    }


def _csv_safe(value):  # FIXED: neutralize spreadsheet formula injection prefixes in exported cells
    if isinstance(value, str) and value[:1] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{value}"
    return value


def export_owner_dashboard(db: Session, fmt: str, period: str) -> tuple[bytes, str, str]:
    data = build_owner_dashboard(db, period)

    if fmt == "xlsx":
        wb = Workbook()
        ws = wb.active
        ws.title = "Summary"
        ws.append(["Metric", "Value"])
        for kpi in data["kpis"]:
            ws.append([kpi["label"], kpi["value"]])
        ws.append([])
        ws.append(["Course", "Income"])
        for row in data["income_by_course"]:
            ws.append([row["name"], row["income"]])
        ws.append([])
        ws.append(["Vehicle", "Maintenance Cost", "Breakdowns"])
        for car in data["cost_per_car"]:
            ws.append([car["code"], car["cost"], car["breakdowns"]])
        buf = BytesIO()
        wb.save(buf)
        return (
            buf.getvalue(),
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            f"firstgear_owner_{period}.xlsx",
        )

    if fmt == "pdf":
        buf = BytesIO()
        c = canvas.Canvas(buf, pagesize=A4)
        w, h = A4
        c.setFillColorRGB(0.09, 0.17, 0.27)
        c.rect(0, h - 80, w, 80, fill=True, stroke=False)
        c.setFillColorRGB(1, 1, 1)
        c.setFont("Helvetica-Bold", 18)
        c.drawString(40, h - 46, f"FirstGear Owner Summary ({period.title()})")
        c.setFillColorRGB(0.15, 0.20, 0.27)
        y = h - 120
        for kpi in data["kpis"]:
            c.setFont("Helvetica-Bold", 11)
            c.drawString(40, y, f"{kpi['label']}: {kpi['value']}")
            y -= 22
        y -= 10
        c.setFont("Helvetica-Bold", 12)
        c.drawString(40, y, f"First-try RTO pass rate: {data['first_try_pass_rate']}%")
        y -= 28
        for row in data["income_by_course"]:
            c.setFont("Helvetica", 11)
            c.drawString(40, y, f"Course {row['name']}: INR {row['income']:,.0f}")
            y -= 18
        c.showPage()
        c.save()
        return buf.getvalue(), "application/pdf", f"firstgear_owner_{period}.pdf"

    sio = StringIO()
    writer = csv.writer(sio)
    writer.writerow(["Section", "Name", "Value", "Extra"])
    for kpi in data["kpis"]:
        writer.writerow(["KPI", _csv_safe(kpi["label"]), kpi["value"], _csv_safe(kpi["delta"])])  # FIXED: escape formula characters
    for row in data["income_by_course"]:
        writer.writerow(["Course Income", _csv_safe(row["name"]), row["income"], ""])  # FIXED: escape formula characters
    for car in data["cost_per_car"]:
        writer.writerow(
            ["Fleet Cost", _csv_safe(car["code"]), car["cost"], f"Breakdowns: {car['breakdowns']}"]  # FIXED: escape formula characters
        )
    return sio.getvalue().encode("utf-8"), "text/csv", f"firstgear_owner_{period}.csv"

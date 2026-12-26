from app.core.db import Base  # noqa: F401
from app.modules.auth.models import RefreshToken, User  # noqa: F401
from app.modules.billing.models import Invoice, InvoiceLine, Payment  # noqa: F401
from app.modules.booking.models import Lesson  # noqa: F401
from app.modules.courses.models import Course  # noqa: F401
from app.modules.fleet.models import (  # noqa: F401
    Breakdown,
    Fine,
    Vehicle,
    VehicleLog,
    VehiclePaper,
)
from app.modules.leads.models import ContactMessage, Lead  # noqa: F401
from app.modules.learners.models import (  # noqa: F401
    Absence,
    Document,
    Enrollment,
    Instructor,
    Learner,
)
from app.modules.licence.models import LicenceCase  # noqa: F401
from app.modules.notifications.models import AuditLog, MessageLog  # noqa: F401
from app.modules.progress.models import LessonRating, Question, Skill, TestAttempt  # noqa: F401
from app.modules.settings.models import SchoolSettings  # noqa: F401

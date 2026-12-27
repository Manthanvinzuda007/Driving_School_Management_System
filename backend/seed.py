from datetime import UTC, date, datetime, time, timedelta
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import IST
from app.core.db import SessionLocal
from app.core.security import hash_password
from app.modules.auth.models import User
from app.modules.billing.models import Invoice, InvoiceLine, Payment
from app.modules.booking.models import Lesson
from app.modules.courses.models import Course
from app.modules.fleet.models import Breakdown, Fine, Vehicle, VehicleLog, VehiclePaper
from app.modules.leads.models import Lead
from app.modules.learners.models import Enrollment, Instructor, Learner
from app.modules.licence.models import LicenceCase
from app.modules.progress.models import LessonRating, Question, Skill, TestAttempt
from app.modules.settings.models import SchoolSettings

FIRST_NAMES = [
    "Aarav",
    "Diya",
    "Omkar",
    "Snehal",
    "Siddharth",
    "Pooja",
    "Asha",
    "Karan",
    "Tanvi",
    "Rohan",
    "Nikhil",
    "Priya",
    "Aditi",
    "Varun",
    "Shruti",
    "Harshad",
    "Gauri",
    "Pranav",
    "Mansi",
    "Tejas",
    "Neha",
    "Sanket",
    "Rutuja",
    "Akshay",
    "Komal",
    "Yash",
    "Pallavi",
    "Swapnil",
    "Ananya",
    "Mayur",
    "Sayali",
    "Vivek",
    "Bhakti",
    "Kunal",
    "Vaishnavi",
    "Sagar",
    "Manasi",
    "Chinmay",
    "Isha",
    "Tushar",
]

LAST_NAMES = [
    "Deshmukh",
    "Kulkarni",
    "Joshi",
    "Patwardhan",
    "Bhosale",
    "Shinde",
    "Patil",
    "Patil",
    "Gokhale",
    "Kulkarni",
    "Pawar",
    "Gokhale",
    "Chitale",
    "Kale",
    "Sawant",
    "More",
    "Jadhav",
    "Apte",
    "Sathe",
    "Bapat",
    "Rane",
    "Mane",
    "Kamble",
    "Salunkhe",
    "Nimbalkar",
    "Thorat",
    "Tambe",
    "Gaikwad",
    "Phadke",
    "Deodhar",
    "Sutar",
    "Bhagat",
    "Kadam",
    "Jagtap",
    "Pingle",
    "Desai",
    "Bhat",
    "Natu",
    "Godbole",
    "Mahajan",
]

PUNE_AREAS = [
    "Kothrud",
    "Baner",
    "Hadapsar",
    "Karve Nagar",
    "Aundh",
    "Viman Nagar",
    "Wakad",
    "Sinhagad Road",
    "Pashan",
    "Shivajinagar",
]

QUESTIONS_BANK = [
    (
        "stop",
        "What does an octagonal red STOP sign require?",
        [
            "Slow down and honk",
            "Come to a complete halt before the stop line",
            "Stop only for police",
            "No parking ahead",
        ],
        1,
        "Always halt completely at a STOP sign.",
    ),
    (
        "no_entry",
        "A red circular sign with a white horizontal bar means:",
        ["One-way ahead", "No entry for all vehicles", "Speed limit ends", "Give way"],
        1,
        "No vehicles may enter beyond this sign.",
    ),
    (
        "u_turn_prohibited",
        "A crossed U-turn arrow inside a red ring means:",
        ["Compulsory U-turn", "U-turn prohibited", "Right turn ahead", "Roundabout"],
        1,
        "Diagonal slash inside a red circle prohibits the manoeuvre.",
    ),
    (
        "school_ahead",
        "A red triangle showing two children walking warns of:",
        ["Pedestrian crossing only", "School ahead — slow down", "Park gate", "Cycle track"],
        1,
        "Reduce speed near schools and watch for children.",
    ),
    (
        "speed_40",
        "A white circle with red border and 40 inside means:",
        ["Minimum 40 km/h", "Maximum speed limit 40 km/h", "40 km to Pune", "Recommended speed"],
        1,
        "Mandatory maximum speed limit is 40 km/h.",
    ),
    (
        "give_way",
        "An inverted red-bordered triangle means:",
        ["Overtake left", "Give way to main road traffic", "Stop for 30s", "Sound horn"],
        1,
        "Yield right of way to crossing traffic.",
    ),
    (
        "no_parking",
        "A blue circle with red border and one diagonal slash means:",
        ["No stopping", "No parking", "15-min parking", "Two-wheelers only"],
        1,
        "Single slash means No Parking; X means No Stopping.",
    ),
    (
        "hairpin_left",
        "Before a sharp hairpin bend on a ghat road you should:",
        [
            "Shift to neutral",
            "Slow down and select a lower gear",
            "Overtake trucks",
            "Use high beam",
        ],
        1,
        "Engine braking in lower gear prevents brake fade.",
    ),
    (
        "roundabout",
        "When entering a roundabout in India, yield to:",
        [
            "Traffic from your left",
            "Traffic already inside coming from your right",
            "Heavy vehicles only",
            "Nobody if indicating",
        ],
        1,
        "Traffic approaching from your right has priority.",
    ),
    (
        "horn_prohibited",
        "Where is Horn Prohibited strictly enforced?",
        [
            "Highway toll plazas",
            "Hospital and school silence zones",
            "Rail crossings",
            "Fuel pumps",
        ],
        1,
        "Silence zones prohibit honking.",
    ),
    (
        "one_way",
        "A blue rectangular sign with an upward white arrow indicates:",
        ["No entry", "One-way traffic allowed in arrow direction", "Compulsory ahead", "Dead end"],
        1,
        "Rectangular blue signs give information.",
    ),
    (
        "compulsory_left",
        "A blue circle with white left arrow indicates:",
        ["Keep left optional", "Compulsory turn left", "One-way left", "No left turn"],
        1,
        "Blue circles indicate mandatory instructions.",
    ),
    (
        "narrow_bridge",
        "A triangular sign showing narrowing road lines indicates:",
        ["Dual carriageway ahead", "Narrow bridge or road narrows ahead", "Toll gate", "Tunnel"],
        1,
        "Slow down and yield if oncoming space is tight.",
    ),
    (
        "pedestrian",
        "When pedestrians step onto a zebra crossing you must:",
        [
            "Flash headlights and pass",
            "Stop before the stop line and let them cross",
            "Steer around them",
            "Honk twice",
        ],
        1,
        "Pedestrians on a zebra crossing have priority.",
    ),
    (
        "slippery",
        "A warning triangle with skidding tyre marks warns of:",
        ["Speed breaker", "Slippery road ahead", "Gravel quarry", "Sharp right turn"],
        1,
        "Avoid sudden braking or hard steering on slippery roads.",
    ),
    (
        "no_overtaking",
        "A circular red-bordered sign with two cars and a red slash over the left car means:",
        ["Two-lane road", "Overtaking prohibited", "No cars allowed", "Slow lane"],
        1,
        "Do not overtake in no-overtaking zones.",
    ),
    (
        "alcohol_limit",
        "What is the legal blood alcohol limit for driving in India (Section 185 MV Act)?",
        ["0.08% BAC", "30 mg per 100 ml of blood", "50 mg per 100 ml", "80 mg per 100 ml"],
        1,
        "Above 30 mg/100 ml is an offence under Section 185.",
    ),
    (
        "ll_validity",
        "How long is a Learner's Licence valid in India?",
        ["30 days", "6 months", "1 year", "5 years"],
        1,
        "An LL is valid for 6 months from issue date.",
    ),
    (
        "dl_wait",
        "Minimum waiting days after LL issue before taking the permanent driving test:",
        ["7 days", "15 days", "30 days", "60 days"],
        2,
        "You become eligible for the DL test after 30 days.",
    ),
    (
        "emergency_vehicle",
        "When an ambulance approaches with siren and flashing lights:",
        [
            "Maintain speed",
            "Pull safely to the left and give clear passage",
            "Follow closely behind it",
            "Stop in the middle lane",
        ],
        1,
        "Always yield immediately to emergency vehicles.",
    ),
    (
        "tyre_tread",
        "What happens when tyre tread depth wears below safe limits?",
        [
            "Better grip in rain",
            "Longer braking distance and aquaplaning risk",
            "Lower fuel use",
            "Higher top speed",
        ],
        1,
        "Worn treads lose water drainage and grip.",
    ),
    (
        "rearview_mirror",
        "When should you check mirrors while driving?",
        [
            "Only when parking",
            "Before signalling, changing lanes, or braking",
            "Only on highways",
            "Once per trip",
        ],
        1,
        "Mirror-signal-manoeuvre prevents blind-spot collisions.",
    ),
    (
        "headlight_beam",
        "In well-lit Pune city streets at night you should use:",
        ["High beam", "Low (dipped) beam", "Hazard lights", "Parking lights only"],
        1,
        "Low beam avoids dazzling oncoming drivers.",
    ),
    (
        "hazard_lights",
        "Hazard warning lights should be switched on when:",
        [
            "Driving fast in rain",
            "Your vehicle is stationary due to breakdown or hazard",
            "Parking in a no-parking zone",
            "Overtaking",
        ],
        1,
        "Use hazards only when stationary or warning of sudden danger.",
    ),
    (
        "hill_start",
        "On an uphill stop in a manual car, what stops rollback?",
        [
            "Pressing clutch only",
            "Holding foot or handbrake until clutch reaches bite point",
            "Releasing all pedals",
            "Shifting to reverse",
        ],
        1,
        "Coordinate bite point and brake release smoothly.",
    ),
    (
        "tailgating",
        "What is the two-second rule used for?",
        [
            "Setting tyre pressure",
            "Maintaining a safe following distance in dry weather",
            "Parking time limit",
            "Horn duration",
        ],
        1,
        "Keep at least two seconds gap behind the vehicle ahead.",
    ),
    (
        "documents",
        "Which documents must be carried while driving?",
        [
            "Birth certificate",
            "Driving licence, RC, valid insurance, and PUC",
            "Electricity bill",
            "Passport only",
        ],
        1,
        "DL, RC, Insurance, and PUC are mandatory under MV rules.",
    ),
    (
        "seatbelt",
        "Who is required to wear seatbelts in a moving car?",
        [
            "Driver only",
            "Driver and passengers where fitted",
            "Highway driving only",
            "Nobody under 40 km/h",
        ],
        1,
        "Seatbelts are mandatory for driver and passengers.",
    ),
    (
        "helmet",
        "Under MV Act rules for two-wheelers:",
        [
            "Only rider needs a helmet",
            "Both rider and pillion over 4 years must wear BIS helmets",
            "Optional below 30 km/h",
            "Required only at night",
        ],
        1,
        "ISI/BIS-marked helmets are mandatory for rider and pillion.",
    ),
    (
        "puc_meaning",
        "What does a PUC certificate verify?",
        [
            "Driver vision",
            "Vehicle exhaust emissions meet prescribed standards",
            "Insurance cover",
            "Brake fluid level",
        ],
        1,
        "Pollution Under Control certificate checks emission compliance.",
    ),
]


def _ist_dt(day: date, hour: int, minute: int = 0) -> datetime:
    return datetime.combine(day, time(hour, minute), tzinfo=IST).astimezone(UTC)


def seed_database(db: Session) -> None:
    if db.scalar(select(User.id).limit(1)):
        return

    today_ist = datetime.now(IST).date()
    current_ist_hour = datetime.now(IST).hour
    demo_hash = hash_password("demo")

    settings = SchoolSettings(
        open_hour=6,
        close_hour=20,
        cancel_window_hours=3,
        pickup_buffer_min=15,
        extra_lesson_price=Decimal("450.00"),
        gst_rate=Decimal("18.00"),
    )
    db.add(settings)

    courses_data = [
        (
            "two_wheeler",
            "Two-Wheeler",
            Decimal("3500.00"),
            10,
            30,
            "scooter",
            False,
            ["10 x 30 min scooter lessons", "Road signs class", "Scooter provided"],
        ),
        (
            "car_learner",
            "Car Learner",
            Decimal("7500.00"),
            20,
            45,
            "car",
            False,
            ["20 x 45 min lessons", "Doorstep pick-up", "Theory sessions", "4 simulator sessions"],
        ),
        (
            "car_licence",
            "Car + Licence",
            Decimal("10500.00"),
            20,
            45,
            "car",
            True,
            [
                "All Car Learner inclusions",
                "LL & DL forms handled",
                "RTO test booking",
                "School car on test day",
            ],
        ),
        (
            "refresher",
            "Refresher",
            Decimal("700.00"),
            1,
            60,
            "car",
            False,
            [
                "For licence holders",
                "1-hour focused city traffic or parking session",
                "Dual-control car",
            ],
        ),
    ]
    course_rows: dict[str, Course] = {}
    for code, name, price, cnt, dur, vtype, inc_lic, inc in courses_data:
        c = Course(
            code=code,
            name=name,
            price=price,
            lesson_count=cnt,
            duration_min=dur,
            vehicle_type=vtype,
            includes_licence=inc_lic,
            inclusions=inc,
        )
        db.add(c)
        course_rows[code] = c
    db.flush()

    # Vehicles: 12 cars + 6 scooters (Car 7 broken)
    car_models = [
        "Maruti Swift Dual-Control",
        "Hyundai i10 Nios Dual-Control",
        "Maruti Swift Dual-Control",
        "Tata Tiago Dual-Control",
        "Maruti Baleno Dual-Control",
        "Hyundai i10 Nios Dual-Control",
        "Maruti Swift Dual-Control",
        "Tata Tiago Dual-Control",
        "Maruti Alto K10 Dual-Control",
        "Maruti Swift Dual-Control",
        "Hyundai i10 Nios Dual-Control",
        "Tata Tiago Dual-Control",
    ]
    scooter_models = [
        "Honda Activa 6G",
        "TVS Jupiter",
        "Suzuki Access 125",
        "Honda Activa 6G",
        "TVS Jupiter",
        "Honda Activa 6G",
    ]
    vehicles: list[Vehicle] = []
    for i in range(1, 13):
        is_broken = i == 7
        is_service = i in (4, 10)
        v = Vehicle(
            code=f"Car {i}",
            registration_no=f"MH-12-FG-{1000 + i * 37}",
            model=car_models[i - 1],
            type="car",
            dual_control=True,
            status="breakdown" if is_broken else ("service_due" if is_service else "active"),
        )
        db.add(v)
        db.flush()
        db.add_all(
            [
                VehiclePaper(
                    vehicle_id=v.id,
                    name="Insurance",
                    due_on=today_ist + timedelta(days=18 if is_broken else 40 + i * 5),
                ),
                VehiclePaper(
                    vehicle_id=v.id,
                    name="PUC",
                    due_on=today_ist + timedelta(days=5 if is_service else 22 + i * 3),
                ),
                VehiclePaper(
                    vehicle_id=v.id,
                    name="Fitness",
                    due_on=today_ist + timedelta(days=-3 if is_broken else 60 + i * 4),
                ),
            ]
        )
        db.add(
            VehicleLog(
                vehicle_id=v.id,
                type="breakdown" if is_broken else "service",
                date=today_ist - timedelta(days=i),
                cost=Decimal("18500.00") if is_broken else Decimal(str(4200 + i * 850)),
                note="Clutch cable failure" if is_broken else "Routine dual-control inspection",
            )
        )
        vehicles.append(v)

    for i in range(1, 7):
        is_service = i == 4
        v = Vehicle(
            code=f"Scooter {i}",
            registration_no=f"MH-12-FG-{2200 + i * 19}",
            model=scooter_models[i - 1],
            type="scooter",
            dual_control=False,
            status="service_due" if is_service else "active",
        )
        db.add(v)
        db.flush()
        db.add_all(
            [
                VehiclePaper(
                    vehicle_id=v.id, name="Insurance", due_on=today_ist + timedelta(days=55 + i * 6)
                ),
                VehiclePaper(
                    vehicle_id=v.id,
                    name="PUC",
                    due_on=today_ist + timedelta(days=4 if is_service else 30 + i * 4),
                ),
            ]
        )
        db.add(
            VehicleLog(
                vehicle_id=v.id,
                type="service",
                date=today_ist - timedelta(days=i),
                cost=Decimal(str(1600 + i * 350)),
                note="Periodic check",
            )
        )
        vehicles.append(v)

    # Staff & role users
    owner_user = User(
        name="Vikramaditya Gokhale",
        mobile="9000000005",
        email="owner@firstgear.in",
        password_hash=demo_hash,
        role="owner",
    )
    office_user = User(
        name="Kavita Kulkarni",
        mobile="9000000004",
        email="office@firstgear.in",
        password_hash=demo_hash,
        role="office",
    )
    parent_user = User(
        name="Rajesh Patil",
        mobile="9000000002",
        email="parent@firstgear.in",
        password_hash=demo_hash,
        role="parent",
    )
    db.add_all([owner_user, office_user, parent_user])
    db.flush()

    # 10 Instructors (4 women)
    inst_specs = [
        (
            "Meera Joshi",
            "9000000003",
            "meera@firstgear.in",
            "female",
            "full_day",
            ["car"],
            ["Kothrud", "Karve Nagar"],
            3,
        ),
        (
            "Priya Deshpande",
            "9822010002",
            "priya@firstgear.in",
            "female",
            "full_day",
            ["car", "scooter"],
            ["Baner", "Aundh"],
            2,
        ),
        (
            "Anjali Kulkarni",
            "9822010003",
            "anjali@firstgear.in",
            "female",
            "full_day",
            ["car"],
            ["Hadapsar", "Viman Nagar"],
            4,
        ),
        (
            "Sneha Sawant",
            "9822010004",
            "sneha@firstgear.in",
            "female",
            "full_day",
            ["scooter", "car"],
            ["Kothrud", "Sinhagad Road"],
            13,
        ),
        (
            "Sandeep More",
            "9822010005",
            "sandeep@firstgear.in",
            "male",
            "full_day",
            ["car"],
            ["Kothrud", "Baner"],
            7,
        ),
        (
            "Prakash Deshmukh",
            "9822010006",
            "prakash@firstgear.in",
            "male",
            "full_day",
            ["car"],
            ["Hadapsar", "Shivajinagar"],
            5,
        ),
        (
            "Rajesh Shinde",
            "9822010007",
            "rajesh.s@firstgear.in",
            "male",
            "morning",
            ["car"],
            ["Wakad", "Baner"],
            6,
        ),
        (
            "Vikram Pawar",
            "9822010008",
            "vikram@firstgear.in",
            "male",
            "full_day",
            ["car", "scooter"],
            ["Aundh", "Pashan"],
            8,
        ),
        (
            "Amitabh Kale",
            "9822010009",
            "amitabh@firstgear.in",
            "male",
            "evening",
            ["car"],
            ["Shivajinagar", "Kothrud"],
            9,
        ),
        (
            "Nitin Chavan",
            "9822010010",
            "nitin@firstgear.in",
            "male",
            "full_day",
            ["scooter"],
            ["Baner", "Kothrud"],
            14,
        ),
    ]
    instructors: list[Instructor] = []
    for name, mob, email, gender, shift, teaches, areas, def_veh_idx in inst_specs:
        u = User(name=name, mobile=mob, email=email, password_hash=demo_hash, role="instructor")
        db.add(u)
        db.flush()
        inst = Instructor(
            user_id=u.id,
            gender=gender,
            shift=shift,
            teaches=teaches,
            areas=areas,
            default_vehicle_id=vehicles[def_veh_idx - 1].id,
            hourly_rate=Decimal("350.00"),
        )
        db.add(inst)
        db.flush()
        instructors.append(inst)

    db.add(
        Breakdown(
            vehicle_id=vehicles[6].id,
            reported_by=instructors[4].user_id,
            reason="Clutch cable snapped near Chandani Chowk",
        )
    )

    # Skills
    car_skills = [
        Skill(name="Braking", vehicle_type="car", critical=True, sort_order=1),
        Skill(name="Reverse parking", vehicle_type="car", critical=True, sort_order=2),
        Skill(name="Hill start", vehicle_type="car", critical=True, sort_order=3),
        Skill(name="Clutch control", vehicle_type="car", critical=False, sort_order=4),
        Skill(name="Mirror checks", vehicle_type="car", critical=False, sort_order=5),
        Skill(name="Lane discipline", vehicle_type="car", critical=False, sort_order=6),
    ]
    scooter_skills = [
        Skill(name="Balance", vehicle_type="scooter", critical=True, sort_order=1),
        Skill(name="Braking", vehicle_type="scooter", critical=True, sort_order=2),
        Skill(name="Turning", vehicle_type="scooter", critical=False, sort_order=3),
        Skill(name="Mirror checks", vehicle_type="scooter", critical=False, sort_order=4),
    ]
    db.add_all(car_skills + scooter_skills)
    db.flush()

    # 30 Questions
    for sign, qtext, opts, cidx, expl in QUESTIONS_BANK:
        db.add(
            Question(sign=sign, question=qtext, options=opts, correct_index=cidx, explanation=expl)
        )
    db.flush()

    # 40 Learners + Enrollments + LicenceCases + Invoices + Payments
    learners: list[Learner] = []
    enrollments: list[Enrollment] = []
    for idx in range(1, 41):
        fname = FIRST_NAMES[idx - 1]
        lname = LAST_NAMES[idx - 1]
        name = f"{fname} {lname}"
        mob = "9000000001" if idx == 7 else f"9822100{idx:03d}"
        email = "asha@firstgear.in" if idx == 7 else f"{fname.lower()}.{idx}@firstgear.test"
        area = "Kothrud" if idx in (7, 8) else PUNE_AREAS[idx % len(PUNE_AREAS)]

        u = User(name=name, mobile=mob, email=email, password_hash=demo_hash, role="learner")
        db.add(u)
        db.flush()

        lr = Learner(
            user_id=u.id,
            dob=date(1999 + (idx % 6), (idx % 12) + 1, 12),
            guardian_user_id=parent_user.id if idx in (7, 8) else None,
            address=f"{10 + idx}, {area} Main Road, Pune",
            landmark=f"Near {area} Chowk",
            preferred_time="evening" if idx % 2 == 0 else "morning",
            prefers_woman=(idx == 7 or idx % 4 == 1),
            aadhaar_last4=f"{1000 + idx * 17}"[-4:],
            consent_at=datetime.now(UTC) - timedelta(days=25),
            licence_number=f"MH12-2026-LL-{idx:04d}" if idx not in (14, 21, 28, 35) else None,
        )
        db.add(lr)
        db.flush()
        learners.append(lr)

        if idx == 7:
            c = course_rows["car_learner"]
        elif idx == 8 or idx % 5 == 0:
            c = course_rows["two_wheeler"]
        elif idx % 3 == 0:
            c = course_rows["car_licence"]
        elif idx % 11 == 0:
            c = course_rows["refresher"]
        else:
            c = course_rows["car_learner"]

        enr = Enrollment(
            learner_id=lr.id,
            course_id=c.id,
            lessons_total=c.lesson_count,
            signed_at=None if idx == 7 else datetime.now(UTC) - timedelta(days=20),
            signed_by=None if idx == 7 else name,
            status="active",
        )
        db.add(enr)
        db.flush()
        enrollments.append(enr)

        # Licence cases
        if idx == 7:
            ll_issue = today_ist - timedelta(days=25)
            stage, elig, exp, tdate = (
                "ll_issued",
                ll_issue + timedelta(days=30),
                ll_issue + timedelta(days=180),
                None,
            )
        elif idx == 8:
            ll_issue = today_ist - timedelta(days=40)
            stage, elig, exp, tdate = (
                "test_booked",
                ll_issue + timedelta(days=30),
                ll_issue + timedelta(days=180),
                today_ist + timedelta(days=4),
            )
        elif idx == 11:
            ll_issue = today_ist - timedelta(days=173)
            stage, elig, exp, tdate = (
                "ll_issued",
                ll_issue + timedelta(days=30),
                today_ist + timedelta(days=7),
                None,
            )
        elif idx % 7 == 0:
            stage, ll_issue, elig, exp, tdate = "documents", None, None, None, None
        elif idx % 6 == 0:
            stage, ll_issue, elig, exp, tdate = "ll_applied", None, None, None, None
        elif idx % 9 == 0:
            ll_issue = today_ist - timedelta(days=65)
            stage, elig, exp, tdate = (
                "passed",
                ll_issue + timedelta(days=30),
                ll_issue + timedelta(days=180),
                today_ist - timedelta(days=4),
            )
        else:
            ll_issue = today_ist - timedelta(days=35)
            stage, elig, exp, tdate = (
                "ll_issued",
                ll_issue + timedelta(days=30),
                ll_issue + timedelta(days=180),
                None,
            )

        db.add(
            LicenceCase(
                learner_id=lr.id,
                stage=stage,
                ll_number=lr.licence_number,
                ll_issue=ll_issue,
                eligible_on=elig,
                ll_expiry=exp,
                test_date=tdate,
                attempt=1,
            )
        )

        # Invoice + Payment
        inv_status = (
            "part_paid" if (idx == 7 or idx % 4 == 1) else ("not_paid" if idx % 9 == 0 else "paid")
        )
        inv = Invoice(
            number=f"INV/{idx:03d}",
            learner_id=lr.id,
            enrollment_id=enr.id,
            issued_on=today_ist - timedelta(days=20 - (idx % 12)),
            status=inv_status,
        )
        db.add(inv)
        db.flush()
        db.add(
            InvoiceLine(
                invoice_id=inv.id,
                kind="course",
                description=c.name,
                amount=c.price,
                gst_rate=Decimal("18.00"),
            )
        )
        if inv_status == "paid":
            db.add(
                Payment(
                    invoice_id=inv.id,
                    amount=c.price,
                    mode="upi",
                    reference=f"UPI-{4000 + idx}",
                    paid_on=today_ist - timedelta(days=idx % 10),
                )
            )
        elif inv_status == "part_paid":
            half = (c.price / Decimal("2")).quantize(Decimal("0.01"))
            db.add(
                Payment(
                    invoice_id=inv.id,
                    amount=half,
                    mode="cash" if idx % 2 else "upi",
                    reference=f"PART-{4000 + idx}",
                    paid_on=today_ist - timedelta(days=idx % 8),
                )
            )

    db.flush()

    # Track occupied blocks in Python while seeding so zero exclusion constraints collide
    occupied_inst: set[tuple[int, datetime]] = set()
    occupied_veh: set[tuple[int, datetime]] = set()
    occupied_lr: set[tuple[int, datetime]] = set()
    seeded_lessons: list[Lesson] = []

    def add_lesson(
        day_offset: int,
        hour: int,
        duration: int,
        status: str,
        l_idx: int,
        i_idx: int,
        v_idx: int,
        pickup: bool = True,
    ):
        day = today_ist + timedelta(days=day_offset)
        start_at = _ist_dt(day, hour, 0)
        stop_at = start_at + timedelta(minutes=duration)
        block_start = start_at - timedelta(minutes=15 if pickup else 0)
        lr = learners[l_idx - 1]
        enr = enrollments[l_idx - 1]
        inst = instructors[i_idx - 1]
        veh = vehicles[v_idx - 1]
        slot_key_i = (inst.id, start_at)
        slot_key_v = (veh.id, start_at)
        slot_key_l = (lr.id, start_at)
        if status in ("booked", "done") and (
            slot_key_i in occupied_inst or slot_key_v in occupied_veh or slot_key_l in occupied_lr
        ):
            return None
        if status in ("booked", "done"):
            occupied_inst.add(slot_key_i)
            occupied_veh.add(slot_key_v)
            occupied_lr.add(slot_key_l)
        les = Lesson(
            learner_id=lr.id,
            enrollment_id=enr.id,
            instructor_id=inst.id,
            vehicle_id=veh.id,
            start_at=start_at,
            stop_at=stop_at,
            block_start=block_start,
            pickup=pickup,
            address=lr.address,
            status=status,
            is_trial=False,
            is_extra=False,
        )
        db.add(les)
        seeded_lessons.append(les)
        return les

    # Asha Patil (learner 7): 10 done past lessons + 2 booked (so 12 of 20 used, 8 left!)
    asha_done_days = [-14, -12, -11, -10, -9, -7, -6, -5, -4, -2]
    asha_last_done = None
    for d_off in asha_done_days:
        les = add_lesson(d_off, 7, 45, "done", 7, 1, 3)
        if les:
            asha_last_done = les

    if current_ist_hour < 18:
        add_lesson(0, max(7, min(19, current_ist_hour + 2)), 45, "booked", 7, 1, 3)
    else:
        add_lesson(2, 8, 45, "booked", 7, 1, 3)
    add_lesson(1, 7, 45, "booked", 7, 1, 3)

    # Karan Patil (learner 8): 8 done on Scooter + 2 booked (2 of 10 left -> low warning)
    for d_off in [-13, -11, -10, -8, -7, -5, -3, -1]:
        add_lesson(d_off, 17, 30, "done", 8, 4, 13)
    add_lesson(2, 17, 30, "booked", 8, 4, 13)

    # Car 7 breakdown lessons tomorrow (ready for rescue preview/apply)
    add_lesson(1, 8, 45, "booked", 12, 5, 7)
    add_lesson(1, 17, 45, "booked", 15, 5, 7)

    # Meera Joshi (instructor 1) today's slots
    add_lesson(0, 7, 45, "done", 1, 1, 3)
    add_lesson(0, 8, 45, "done", 2, 1, 3)
    add_lesson(0, 9, 45, "done", 5, 2, 2)
    add_lesson(0, 10, 45, "booked", 6, 5, 5)
    add_lesson(0, 16, 45, "booked", 9, 6, 6)
    add_lesson(0, 17, 45, "booked", 3, 1, 3)
    add_lesson(0, 18, 45, "booked", 4, 1, 3)
    add_lesson(0, 19, 30, "booked", 12, 10, 14)

    # Spread 2 weeks of lessons across the remaining learners/instructors
    hours_pool = [6, 7, 8, 9, 10, 16, 17, 18, 19]
    for day_off in range(-7, 8):
        for slot_i in range(7):
            l_idx = ((day_off + 7) * 7 + slot_i) % 36 + 1
            if l_idx in (7, 8) or l_idx % 11 == 0:
                continue
            i_idx = (slot_i * 2 + day_off + 7) % 10 + 1
            inst = instructors[i_idx - 1]
            v_id = inst.default_vehicle_id
            v_idx = next((idx + 1 for idx, v in enumerate(vehicles) if v.id == v_id), 1)
            if v_idx == 7 and day_off >= 1:
                continue
            hr = hours_pool[(day_off + 7 + slot_i) % len(hours_pool)]
            status = "booked"
            if day_off < 0:
                status = "no_show" if (slot_i == 5 and day_off % 3 == 0) else "done"
            add_lesson(day_off, hr, 30 if v_idx > 12 else 45, status, l_idx, i_idx, v_idx)

    db.flush()

    # Asha's skill ratings (weak in Reverse parking=2, Hill start=2)
    if asha_last_done:
        asha_scores = [4, 2, 2, 4, 4, 5]
        asha_notes = [
            "Good early braking before speed breakers.",
            "Needs earlier left mirror check in reverse bay.",
            "Rolls back slightly on Law College slope.",
            "Smooth clutch release in traffic.",
            "",
            "Consistent stops at Kothrud Depot signal.",
        ]
        for sk, sc, nt in zip(car_skills, asha_scores, asha_notes, strict=True):
            db.add(LessonRating(lesson_id=asha_last_done.id, skill_id=sk.id, score=sc, note=nt))

        # Matched fine during Asha's done lesson + unmatched fine
        db.add(
            Fine(
                vehicle_id=asha_last_done.vehicle_id,
                offence_at=asha_last_done.start_at + timedelta(minutes=15),
                amount=Decimal("500.00"),
                reason="Stop-line violation at Nal Stop",
                lesson_id=asha_last_done.id,
                instructor_id=asha_last_done.instructor_id,
                status="unpaid",
            )
        )
    db.add(
        Fine(
            vehicle_id=vehicles[1].id,
            offence_at=_ist_dt(today_ist - timedelta(days=3), 13, 30),
            amount=Decimal("1000.00"),
            reason="No-parking zone fine near Baner High Street",
            lesson_id=None,
            instructor_id=None,
            status="unpaid",
        )
    )
    db.add(
        Fine(
            vehicle_id=vehicles[3].id,
            offence_at=_ist_dt(today_ist - timedelta(days=6), 10, 15),
            amount=Decimal("1000.00"),
            reason="Signal jump at University Circle (BBPS ref: MH12CH20260019)",
            lesson_id=None,
            instructor_id=None,
            status="paid",
        )
    )
    db.add(
        Fine(
            vehicle_id=vehicles[12].id,
            offence_at=_ist_dt(today_ist - timedelta(days=2), 17, 20),
            amount=Decimal("500.00"),
            reason="Pillion helmet check near Fergusson College Gate",
            lesson_id=None,
            instructor_id=None,
            status="unpaid",
        )
    )

    # Seed skill ratings for several learners so readiness & radar charts look rich
    for target_lrn_idx, base_score in [(0, 4), (1, 3), (2, 4), (3, 5), (4, 3), (5, 4)]:
        lrn_obj = learners[target_lrn_idx]
        lrn_done = db.scalar(
            select(Lesson)
            .where(Lesson.learner_id == lrn_obj.id, Lesson.status == "done")
            .order_by(Lesson.start_at.desc())
            .limit(1)
        )
        if lrn_done:
            for s_idx, sk in enumerate(car_skills):
                sc = max(2, min(5, base_score + (1 if s_idx % 2 == 0 else 0)))
                db.add(LessonRating(lesson_id=lrn_done.id, skill_id=sk.id, score=sc, note=""))

    # Asha's past practice test attempt
    db.add(
        TestAttempt(
            learner_id=learners[6].id,
            question_ids=list(range(1, 11)),
            answers_json={
                "1": 1,
                "2": 1,
                "3": 1,
                "4": 1,
                "5": 1,
                "6": 0,
                "7": 1,
                "8": 1,
                "9": 0,
                "10": 1,
            },
            score=8,
            total=10,
            passed=True,
        )
    )

    # Seed Leads across Kanban stages
    leads_seed = [
        (
            "FG-2026-101",
            "Rohan Kulkarni",
            "9823001101",
            "car_licence",
            "car",
            False,
            True,
            "morning",
            "Baner Road, Pune",
            "Balewadi Phata",
            False,
            "new",
            today_ist,
        ),
        (
            "FG-2026-102",
            "Mugdha Joshi",
            "9823001102",
            "two_wheeler",
            "scooter",
            True,
            True,
            "evening",
            "Dahanukar Colony, Kothrud",
            "Near Cummins",
            True,
            "contacted",
            today_ist,
        ),
        (
            "FG-2026-103",
            "Sameer Gokhale",
            "9823001103",
            "car_learner",
            "car",
            True,
            True,
            "morning",
            "Magarpatta Road, Hadapsar",
            "Seasons Mall",
            False,
            "trial_booked",
            today_ist + timedelta(days=1),
        ),
        (
            "FG-2026-104",
            "Rhea Bhosale",
            "9823001104",
            "car_licence",
            "car",
            False,
            True,
            "morning",
            "Pashan Sus Road, Pune",
            "Audi Showroom",
            True,
            "trial_done",
            today_ist,
        ),
        (
            "FG-2026-105",
            "Nikhil Patwardhan",
            "9823001105",
            "refresher",
            "car",
            True,
            False,
            "evening",
            "Law College Road, Pune",
            "FTII Gate",
            False,
            "enrolled",
            today_ist - timedelta(days=2),
        ),
        (
            "FG-2026-106",
            "Aarti Sathe",
            "9823001106",
            "two_wheeler",
            "scooter",
            False,
            False,
            "evening",
            "Viman Nagar, Pune",
            "Symbiosis",
            True,
            "lost",
            today_ist - timedelta(days=5),
        ),
        (
            "FG-2026-107",
            "Tanmay Kulkarni",
            "9823001107",
            "car_learner",
            "car",
            True,
            True,
            "morning",
            "Aundh, Pune",
            "Parihar Chowk",
            False,
            "new",
            today_ist,
        ),
        (
            "FG-2026-108",
            "Shraddha Bhosale",
            "9823001108",
            "car_licence",
            "car",
            False,
            True,
            "morning",
            "Karve Nagar, Pune",
            "Alankar Police Chowky",
            True,
            "contacted",
            today_ist + timedelta(days=1),
        ),
        (
            "FG-2026-109",
            "Pratik Deshmukh",
            "9823001109",
            "car_learner",
            "car",
            True,
            True,
            "evening",
            "Wakad, Pune",
            "Bhumkar Chowk",
            False,
            "trial_booked",
            today_ist,
        ),
        (
            "FG-2026-110",
            "Gauri Chitale",
            "9823001110",
            "two_wheeler",
            "scooter",
            True,
            True,
            "morning",
            "Shivajinagar, Pune",
            "Deccan Gymkhana",
            True,
            "trial_done",
            today_ist,
        ),
        (
            "FG-2026-111",
            "Omkar Sawant",
            "9823001111",
            "car_licence",
            "car",
            True,
            False,
            "evening",
            "Hadapsar, Pune",
            "Magarpatta Main Gate",
            False,
            "enrolled",
            today_ist - timedelta(days=3),
        ),
        (
            "FG-2026-112",
            "Meenal Gokhale",
            "9823001112",
            "refresher",
            "car",
            True,
            False,
            "morning",
            "Pashan, Pune",
            "NCL Gate",
            True,
            "lost",
            today_ist - timedelta(days=6),
        ),
    ]
    for (
        ref,
        name,
        mob,
        c_code,
        veh_t,
        has_ll,
        trial,
        pref,
        addr,
        lmark,
        woman,
        stg,
        fdate,
    ) in leads_seed:
        db.add(
            Lead(
                ref=ref,
                name=name,
                mobile=mob,
                course_id=course_rows[c_code].id,
                vehicle=veh_t,
                has_ll=has_ll,
                wants_trial=trial,
                preferred_time=pref,
                address=addr,
                landmark=lmark,
                woman_instructor=woman,
                consent_at=datetime.now(UTC) - timedelta(days=1),
                stage=stg,
                follow_up_on=fdate,
                learner_id=learners[4].id if stg == "enrolled" else None,
            )
        )

    db.commit()


if __name__ == "__main__":
    with SessionLocal() as session:
        seed_database(session)

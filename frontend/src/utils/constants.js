export const ROLES = {
  LEARNER: 'learner',
  PARENT: 'parent',
  INSTRUCTOR: 'instructor',
  OFFICE: 'office',
  OWNER: 'owner',
};

export const ROLE_HOME_PATHS = {
  [ROLES.LEARNER]: '/learner',
  [ROLES.PARENT]: '/parent',
  [ROLES.INSTRUCTOR]: '/instructor',
  [ROLES.OFFICE]: '/office',
  [ROLES.OWNER]: '/owner',
};

export const LESSON_STATES = {
  BOOKED: 'booked',
  DONE: 'done',
  CANCELLED: 'cancelled',
  LATE_CANCEL: 'late_cancel',
  NO_SHOW: 'no_show',
  SCHOOL_CANCELLED: 'school_cancelled',
};

export const LICENCE_STAGES = [
  'documents',
  'll_applied',
  'll_issued',
  'test_booked',
  'passed',
  'failed',
  'll_expired',
];

export const RADAR_COLUMNS = ['red', 'amber', 'green'];

export const ENQUIRY_STAGES = [
  'new',
  'contacted',
  'trial_booked',
  'trial_done',
  'enrolled',
  'lost',
];

export const ENQUIRY_STAGE_LABELS = {
  new: 'New',
  contacted: 'Contacted',
  trial_booked: 'Trial booked',
  trial_done: 'Trial done',
  enrolled: 'Enrolled',
  lost: 'Lost',
};

export const PAYMENT_MODES = ['cash', 'card', 'upi'];

export const ICON_STROKE_WIDTH = 1.75;
export const ICON_SIZE = 20;

// Single source of truth for the sidebar AND the route table. Each top-level
// entry is either a plain link (`to`) or a collapsible group (`children`).
// Inside a group, an entry with `section` renders a small sub-heading instead
// of a link. The first child of a group is that module's landing page.
export const NAV = [
  {
    label: 'Dashboard', icon: 'grid',
    children: [
      { to: '/', label: 'System Overview', icon: 'home', end: true },
      { to: '/dashboard/academic-analytics', label: 'Academic Analytics', icon: 'bar-chart' },
      { to: '/dashboard/financial-analytics', label: 'Financial Analytics', icon: 'trending-up' },
      { to: '/dashboard/attendance-analytics', label: 'Attendance Analytics', icon: 'calendar-check' },
      { to: '/dashboard/automated-insights', label: 'Automated Insights', icon: 'lightbulb' },
      { to: '/dashboard/benchmarking', label: 'Benchmarking', icon: 'git-compare' },
    ],
  },
  {
    label: 'Students Manager', icon: 'graduation-cap',
    children: [
      { to: '/students', label: 'Students List', icon: 'list', end: true },
      { to: '/students/transferred', label: 'Transferred List', icon: 'swap' },
      { to: '/students/classes', label: 'Class List', icon: 'table' },
      { to: '/students/alumni', label: 'Alumni List', icon: 'users' },
      { to: '/students/attendance-sheet', label: 'Attendance Sheet', icon: 'calendar-check' },
      { to: '/students/attendance-report', label: 'Attendance Report', icon: 'file-text' },
      { to: '/students/id-cards', label: 'ID Cards', icon: 'credit-card' },
      { to: '/students/clearance', label: 'Student Clearance', icon: 'clipboard' },
    ],
  },
  {
    label: 'Staff Manager', icon: 'user-cog',
    children: [
      { to: '/staff', label: 'Staff List', icon: 'list', end: true },
      { to: '/staff/attendance-sheet', label: 'Attendance Sheet', icon: 'calendar-check' },
      { to: '/staff/attendance-report', label: 'Attendance Report', icon: 'file-text' },
      { to: '/staff/former', label: 'Former Staff', icon: 'user' },
    ],
  },
  {
    label: 'Academic Manager', icon: 'book-open',
    children: [
      { to: '/academics/dean-settings', label: 'Dean Settings', icon: 'settings' },
      { to: '/academics/exam-settings', label: 'Exam Settings', icon: 'settings' },
      { to: '/academics/set-marks', label: 'Set Marks', icon: 'edit' },
      { to: '/academics/subject-allocation', label: 'Subject Allocation', icon: 'book-open' },
      { to: '/academics/record-marks', label: 'Record Marks', icon: 'edit' },
      { to: '/academics/edit-marks', label: 'Edit Marks', icon: 'edit' },
      { to: '/academics/marks-status', label: 'Marks Status', icon: 'check-square' },
      { to: '/academics/exam-analysis', label: 'Exam Analysis', icon: 'bar-chart' },
      { to: '/academics/spreadsheet', label: 'Spreadsheet', icon: 'table' },
      { section: 'Mock Exams' },
      { to: '/academics/mock/set-papers', label: 'Set Papers', icon: 'file-text' },
      { to: '/academics/mock/record-marks', label: 'Record Marks', icon: 'edit' },
      { to: '/academics/mock/edit-marks', label: 'Edit Marks', icon: 'edit' },
      { to: '/academics/mock/analysis', label: 'Mock Analysis', icon: 'bar-chart' },
      { to: '/academics/mock/spreadsheet', label: 'Mock Spreadsheet', icon: 'table' },
    ],
  },
  {
    label: 'Timetable', icon: 'table',
    children: [
      { to: '/timetable/setup', label: 'Period Setup', icon: 'clock' },
      { to: '/timetable/lesson-cards', label: 'Lesson Cards', icon: 'book-open' },
      { to: '/timetable/constraints', label: 'Constraints', icon: 'settings' },
      { to: '/timetable/generate', label: 'Generate', icon: 'zap' },
      { to: '/timetable/view', label: 'View Timetable', icon: 'grid' },
      { to: '/timetable/edit', label: 'Edit Timetable', icon: 'edit' },
      { to: '/timetable/relationships', label: 'Relationships', icon: 'git-compare' },
      { to: '/timetable/substitutions', label: 'Substitutions', icon: 'swap' },
    ],
  },
  {
    label: 'Online Classes', icon: 'video',
    children: [
      { to: '/online-classes/videos', label: 'Video Classes', icon: 'video' },
      { to: '/online-classes/homework', label: 'Homework', icon: 'book-open' },
    ],
  },
  {
    label: 'Library Manager', icon: 'library',
    children: [
      { to: '/library', label: 'Dashboard', icon: 'grid', end: true },
      { to: '/library/books', label: 'Books Inventory', icon: 'book-open' },
      { to: '/library/circulation', label: 'Book Circulation', icon: 'swap' },
      { to: '/library/reports', label: 'Reports', icon: 'file-text' },
      { to: '/library/stocktake', label: 'Stocktake', icon: 'check-square' },
      { to: '/library/acquisitions', label: 'Acquisitions', icon: 'shopping-cart' },
    ],
  },
  {
    label: 'Finance', icon: 'wallet',
    children: [
      { to: '/finance/fee-settings', label: 'Finance Settings', icon: 'settings' },
      { to: '/finance/fees', label: 'Fees / Invoicing', icon: 'receipt' },
      { to: '/finance/collect-fees', label: 'Collect Fees', icon: 'dollar-sign' },
      { to: '/finance/gov-allocations', label: 'Gov. Allocations', icon: 'banknote' },
      { to: '/finance/promisory-notes', label: 'Promisory Notes', icon: 'file-text' },
      { to: '/finance/collect-income', label: 'Collect Income', icon: 'dollar-sign' },
      { to: '/finance/expenses', label: 'Expenses', icon: 'trending-up' },
      { to: '/finance/pay-suppliers', label: 'Pay Suppliers', icon: 'credit-card' },
      { section: 'Reports' },
      { to: '/finance/payment-reports', label: 'Payment Reports', icon: 'file-text' },
      { to: '/finance/accounting-reports', label: 'Accounting Reports', icon: 'bar-chart' },
    ],
  },
  {
    label: 'Pocket Money', icon: 'coins',
    children: [
      { to: '/pocket-money', label: 'Pocket Money', icon: 'coins', end: true },
      { to: '/pocket-money/transactions', label: 'Transactions', icon: 'clock' },
    ],
  },
  {
    label: 'Payroll', icon: 'banknote',
    children: [
      { to: '/payroll/dashboard', label: 'Dashboard', icon: 'grid' },
      { to: '/payroll/generate', label: 'Generate Payslips', icon: 'file-text' },
      { to: '/payroll/payslips', label: 'Payslips', icon: 'file-text' },
      { to: '/payroll/allowances', label: 'Allowances', icon: 'plus-circle' },
      { to: '/payroll/deductions', label: 'Deductions', icon: 'minus-circle' },
      { to: '/payroll/reliefs', label: 'Reliefs', icon: 'shield' },
      { to: '/payroll/reports', label: 'Reports', icon: 'bar-chart' },
      { to: '/payroll/settings', label: 'Settings', icon: 'settings' },
    ],
  },
  {
    label: 'Inventory', icon: 'box',
    children: [
      { to: '/inventory', label: 'Dashboard', icon: 'grid', end: true },
      { to: '/inventory/settings', label: 'Settings', icon: 'settings' },
      { to: '/inventory/suppliers', label: 'Suppliers', icon: 'users' },
      { to: '/inventory/purchase-orders', label: 'Purchase Orders', icon: 'file-text' },
      { to: '/inventory/invoices', label: 'Invoices', icon: 'receipt' },
      { to: '/inventory/receive', label: 'Receive Items', icon: 'box' },
      { to: '/inventory/stock', label: 'Stock', icon: 'box' },
    ],
  },
  {
    label: 'Transport', icon: 'truck',
    children: [
      { to: '/transport', label: 'Routes', icon: 'git-compare', end: true },
      { to: '/transport/student-routes', label: 'Student Routes', icon: 'users' },
      { to: '/transport/vehicles', label: 'Vehicles', icon: 'truck' },
      { to: '/transport/reports', label: 'Reports', icon: 'file-text' },
    ],
  },
  {
    label: 'Communication', icon: 'message-square',
    children: [
      { to: '/communication/settings', label: 'SMS Settings', icon: 'settings' },
      { to: '/communication/send-sms', label: 'Send SMS', icon: 'send' },
      { to: '/communication/sms-history', label: 'SMS History', icon: 'clock' },
      { to: '/communication/send-email', label: 'Send Email', icon: 'mail' },
      { to: '/communication/email-history', label: 'Email History', icon: 'clock' },
    ],
  },
  {
    label: 'System Settings', icon: 'settings',
    children: [
      { to: '/settings/school-profile', label: 'School Profile', icon: 'building' },
      { to: '/settings/classes', label: 'Classes', icon: 'table' },
      { to: '/settings/users', label: 'User Management', icon: 'users' },
      { to: '/settings/roles', label: 'Roles & Permissions', icon: 'shield' },
      { to: '/settings/backup', label: 'Database Backup', icon: 'database' },
      { to: '/settings/audit', label: 'System Audit', icon: 'activity' },
      { to: '/settings/billing', label: 'Billing & Payments', icon: 'credit-card' },
    ],
  },
  { to: '/profile', label: 'My Profile', icon: 'user' },
];

// Help section (rendered separately, below the main nav).
export const HELP_NAV = [
  { to: '/user-manual', label: 'User Manual', icon: 'help-circle' },
];

// Flatten NAV + HELP into every routable leaf (skips section headers).
export function navRoutes() {
  const leaves = [];
  for (const item of [...NAV, ...HELP_NAV]) {
    if (item.children) {
      for (const c of item.children) if (c.to) leaves.push(c);
    } else if (item.to) {
      leaves.push(item);
    }
  }
  return leaves;
}

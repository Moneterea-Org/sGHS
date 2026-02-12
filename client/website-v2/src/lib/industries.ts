export type IndustryCategory = 'industry' | 'capability';

export interface IndustrySection {
  title: string;
  body: string[];
}

export interface IndustryItem {
  id: string;
  name: string;
  tagline: string;
  shortDescription: string;
  category: IndustryCategory;
  sections: IndustrySection[];
  ctaText?: string;
}

const lawFirmContent: IndustrySection[] = [
  {
    title: 'Key value proposition',
    body: [
      'Total control of law firm finances: From partners’ capital and drawings to client funds and disbursements, every transaction is captured correctly the first time.',
      'Single source of truth: One integrated platform for matters, time, billing, trust, and general ledger—no more spreadsheets and disconnected systems.',
      'Compliance by design: Built-in rules, approvals, and audit trails that align with legal and regulatory requirements for client money, taxation, and reporting.',
      'Actionable insight, not just reports: Real-time dashboards that show profitability by client, matter, practice area, office, and fee earner.',
    ],
  },
  {
    title: 'Built specifically for legal practice',
    body: [
      'Matter-centric accounting: Every financial transaction is linked to a matter—time entries, expenses, disbursements, deposits, and invoices. You see the full financial story of each file in one place.',
      'Advanced time and expense management: Fee earners can capture billable and non-billable time from desktop, web, or mobile, with timers and templates that match common legal tasks.',
      'Flexible fee and billing structures: Whether your firm bills hourly, on contingency, fixed fee, retainer, or a hybrid model, the system supports it.',
      'Trust and client account management: Manage client funds and retainers with full segregation and automatic three-way reconciliation.',
      'Disbursement and cost recovery: Track all matter-related costs and ensure they are captured, approved, and billed on schedule.',
    ],
  },
  {
    title: 'Enterprise-grade general ledger and finance',
    body: [
      'Full general ledger with multi-entity, multi-currency support and chart of accounts tailored to law firms.',
      'Accounts receivable and collections with automated reminders, aging analysis, and payment gateway integration.',
      'Accounts payable and vendor management for suppliers, chambers expenses, and recurring contracts.',
      'Cash management and bank reconciliation for operating, trust, and foreign currency accounts.',
      'Fixed asset management with depreciation schedules and GL integration.',
    ],
  },
  {
    title: 'Deep reporting and partner-level insights',
    body: [
      'Partner and fee earner profitability by individual, team, practice group, or office.',
      'Client and matter profitability: WIP, realization, and collection rates over the life of a matter.',
      'Operational dashboards: billable utilization, WIP by age, AR aging, trust balances, matter pipeline, forecasted cash flow.',
      'Regulatory and statutory reporting: financial statements, tax reports, trust account reports, and audit packs with a few clicks.',
    ],
  },
  {
    title: 'Compliance, controls, and auditability',
    body: [
      'Role-based access control with segregation of duties between billing, payments, and approvals.',
      'Configurable approval workflows for invoices, credit notes, write-offs, refunds, and trust fund movements.',
      'Immutable audit trails recording who did what, when, and from where.',
      'Policy enforcement for trust reconciliation, billing rules, and expense limits.',
    ],
  },
  {
    title: 'The business case for your firm',
    body: [
      'Shorter WIP-to-cash cycles and improved cash flow.',
      'Higher realization rates through better time capture, pricing, and control of write-offs.',
      'Stronger trust account compliance and reduced regulatory risk.',
      'Clearer visibility into which clients, matters, and practice areas drive true profitability.',
      'Reduced administrative overhead and manual reconciliation.',
    ],
  },
];

const manufacturingContent: IndustrySection[] = [
  {
    title: 'Key value proposition',
    body: [
      'End-to-end visibility from raw material to finished goods: Track costs at every stage—procurement, WIP, inventory, and COGS—in one platform.',
      'Single source of truth: Integrate shop floor, procurement, and finance so costing and reporting are accurate and real-time.',
      'Compliance by design: Meet statutory and tax reporting requirements while managing multi-plant and multi-currency operations.',
      'Actionable insight: Real-time dashboards on production efficiency, inventory turns, supplier performance, and margin by product or line.',
    ],
  },
  {
    title: 'Built for manufacturing',
    body: [
      'Job and batch costing: Link every cost to a job, batch, or product. Track materials, labour, and overhead with full traceability.',
      'Inventory and WIP: Multi-location stock, BOM-based costing, and automatic WIP valuation as work progresses.',
      'Procurement and suppliers: PO lifecycle, receipt matching, and supplier ledger with payment terms and accruals.',
      'Production and capacity: Capacity planning, labour tracking, and integration with MRP or MES where needed.',
      'Quality and scrap: Capture rework and scrap with cost impact and variance reporting.',
    ],
  },
  {
    title: 'Enterprise accounting and reporting',
    body: [
      'Full GL with multi-entity, multi-currency, and segment reporting (plant, product line, division).',
      'AR and AP with approval workflows, aging, and bank reconciliation.',
      'Fixed assets and depreciation by location or cost centre.',
      'Statutory and management reporting: P&L by product, margin analysis, and cash flow.',
    ],
  },
  {
    title: 'The business case',
    body: [
      'Accurate product and job costing for better pricing and margin control.',
      'Faster period close and fewer spreadsheet-based reconciliations.',
      'Clear visibility into inventory and working capital.',
      'Audit-ready records and compliance with local GAAP and tax rules.',
    ],
  },
];

const retailContent: IndustrySection[] = [
  {
    title: 'Key value proposition',
    body: [
      'Unified view of sales, inventory, and finance: From till and e‑commerce to GL and tax, one platform keeps everything in sync.',
      'Single source of truth: No more reconciling POS, inventory, and accounting in spreadsheets—real-time data across channels.',
      'Tax-ready: Built-in support for VAT/GST, tax-inclusive pricing, and reporting that meets local requirements.',
      'Actionable insight: Margins by category, store, or channel; inventory turnover; and cash flow by location.',
    ],
  },
  {
    title: 'Built for retail',
    body: [
      'POS and multi-channel sales: Capture sales from in-store, online, and marketplaces; sync to inventory and AR.',
      'Inventory and COGS: Multi-location stock, FIFO/weighted average costing, and automatic COGS on sale.',
      'Purchasing and suppliers: PO to receipt to invoice, with supplier ledger and payment runs.',
      'Promotions and pricing: Price lists, discounts, and loyalty or voucher integration where needed.',
      'Customer and CRM: Customer ledger, statements, and basic CRM for B2B or high-value segments.',
    ],
  },
  {
    title: 'Enterprise accounting and reporting',
    body: [
      'Full GL with multi-store, multi-entity, and multi-currency support.',
      'AR, AP, and bank reconciliation with approval workflows.',
      'Fixed assets and depreciation.',
      'Statutory and management reports: P&L by store/channel, margin reports, and tax packs.',
    ],
  },
  {
    title: 'The business case',
    body: [
      'Faster close and accurate margins across channels and locations.',
      'Better inventory and cash flow visibility.',
      'Tax and audit readiness without extra spreadsheets.',
      'Scalable as you add stores or sales channels.',
    ],
  },
];

const agricultureContent: IndustrySection[] = [
  {
    title: 'Key value proposition',
    body: [
      'Farm-to-finance visibility: Track inputs, land, livestock, and harvests with accounting that understands seasons and cycles.',
      'Single source of truth: Combine operational data (crops, herds, equipment) with GL, payables, and grants in one system.',
      'Compliance and grants: Support for agricultural subsidies, tax treatments, and statutory reporting.',
      'Actionable insight: Profitability by crop, plot, or enterprise; cost per unit; and cash flow across seasons.',
    ],
  },
  {
    title: 'Built for agriculture',
    body: [
      'Land and asset tracking: Record land parcels, improvements, and depreciation; link costs to plots or enterprises.',
      'Livestock and produce: Inventory and valuation for livestock, crops, and stored produce with appropriate costing.',
      'Inputs and suppliers: Seed, feed, fertiliser, and equipment tracked to enterprise or plot with full AP.',
      'Labour and contractors: Seasonal labour, contractors, and machinery hire with correct allocation to cost centres.',
      'Grants and subsidies: Track grant income and eligible costs with audit trails for compliance.',
    ],
  },
  {
    title: 'Enterprise accounting and reporting',
    body: [
      'Full GL with multi-entity and segment reporting (enterprise, plot, or region).',
      'AR, AP, and bank reconciliation with approval workflows.',
      'Fixed assets: machinery, buildings, and land with depreciation and disposals.',
      'Statutory and management reports: P&L by enterprise, grant reporting, and cash flow.',
    ],
  },
  {
    title: 'The business case',
    body: [
      'Accurate cost and profitability by crop, herd, or enterprise.',
      'Grant and tax compliance with less manual work.',
      'Better cash flow planning across growing and selling seasons.',
      'Scalable as you add land, enterprises, or entities.',
    ],
  },
];

const ventureCapitalContent: IndustrySection[] = [
  {
    title: 'Key value proposition',
    body: [
      'Fund and portfolio accounting in one place: From capital calls and distributions to portfolio valuations and LP reporting.',
      'Single source of truth: Eliminate spreadsheets for fund accounting, GP/LP allocations, and carry calculations.',
      'Compliance by design: Audit trails, side pockets, and reporting that meets fund docs and regulatory expectations.',
      'Actionable insight: Real-time NAV, unfunded commitments, and performance by fund, vintage, or strategy.',
    ],
  },
  {
    title: 'Built for venture and PE',
    body: [
      'Fund structure: Multiple funds, share classes, and capital accounts with call and distribution tracking.',
      'Portfolio and valuations: Track investments, mark-to-market or fair value, and integration with data providers where needed.',
      'GP/LP and carry: Waterfall calculations, management fees, and carry with full auditability.',
      'Investor relations: LP statements, capital account history, and portal-ready data export.',
      'Expenses and operations: Fund expenses, GP expenses, and full AP and GL.',
    ],
  },
  {
    title: 'Enterprise accounting and reporting',
    body: [
      'Full GL with multi-fund, multi-currency, and segment reporting.',
      'Bank and cash management: multiple accounts, reconciliations, and FX.',
      'Fixed assets and entity-level reporting for GP and management companies.',
      'Statutory and audit packs: financial statements, tax support, and LP reporting.',
    ],
  },
  {
    title: 'The business case',
    body: [
      'Faster, accurate NAV and capital account reporting.',
      'Reduced reliance on spreadsheets and manual allocations.',
      'Audit and LP reporting that meets professional standards.',
      'Scalable as you add funds or strategies.',
    ],
  },
];

const educationContent: IndustrySection[] = [
  {
    title: 'Key value proposition',
    body: [
      'Campus-wide financial control: From tuition and grants to payroll and procurement, one platform for schools, colleges, and universities.',
      'Single source of truth: Student billing, financial aid, grants, and institutional GL in one integrated system.',
      'Compliance by design: Meet education-sector and grant reporting requirements with built-in controls and audit trails.',
      'Actionable insight: Revenue by programme or department, cost per student, and grant utilisation in real time.',
    ],
  },
  {
    title: 'Built for education',
    body: [
      'Tuition and fees: Term-based billing, payment plans, and integration with student information systems.',
      'Financial aid and grants: Track aid packages, disbursements, and grant-funded costs with full compliance support.',
      'Payroll and HR: Faculty, staff, and adjunct pay with position and department allocation.',
      'Procurement and suppliers: PO lifecycle, approvals, and supplier ledger for facilities, IT, and operations.',
      'Fixed assets and space: Buildings, equipment, and depreciation with optional space or facility tagging.',
    ],
  },
  {
    title: 'Enterprise accounting and reporting',
    body: [
      'Full GL with multi-entity (schools, departments) and fund accounting where required.',
      'AR, AP, and bank reconciliation with approval workflows.',
      'Statutory and grant reporting: financial statements, grant reports, and audit packs.',
    ],
  },
  {
    title: 'The business case',
    body: [
      'Unified view of revenue, aid, and costs across the institution.',
      'Faster grant and statutory reporting with less manual work.',
      'Better budgeting and forecasting with real-time data.',
      'Scalable across campuses or federated institutions.',
    ],
  },
];

const healthManagementContent: IndustrySection[] = [
  {
    title: 'Key value proposition',
    body: [
      'Healthcare-specific financial operations: From patient billing and insurance to payroll and procurement, one platform for clinics, hospitals, and groups.',
      'Single source of truth: Patient AR, insurance claims, grants, and institutional GL in one integrated system.',
      'Compliance by design: Built-in controls for healthcare regulation, grant reporting, and audit trails.',
      'Actionable insight: Revenue by service line or facility, cost per patient, and margin by department in real time.',
    ],
  },
  {
    title: 'Built for healthcare',
    body: [
      'Patient billing and insurance: Billing cycles, payment plans, and insurance claim tracking with clear AR ageing.',
      'Payroll and HR: Clinical and non-clinical staff with department and cost centre allocation.',
      'Procurement and suppliers: Medical supplies, equipment, and services with full AP and approval workflows.',
      'Assets and depreciation: Medical equipment, buildings, and IT with lifecycle and depreciation tracking.',
      'Grants and funding: Track grant income and eligible costs with audit trails for funders.',
    ],
  },
  {
    title: 'Enterprise accounting and reporting',
    body: [
      'Full GL with multi-entity (facilities, departments) and fund or grant dimensions.',
      'AR, AP, and bank reconciliation with approval workflows.',
      'Statutory and management reporting: P&L by facility/service line, grant reports, and audit packs.',
    ],
  },
  {
    title: 'The business case',
    body: [
      'Unified view of revenue, claims, and costs across the organisation.',
      'Faster grant and statutory reporting with less manual work.',
      'Better margin and efficiency visibility by service line or facility.',
      'Scalable as you add sites or services.',
    ],
  },
];

const bankingMicrofinanceContent: IndustrySection[] = [
  {
    title: 'Key value proposition',
    body: [
      'Branch-first, head-office control: One platform for all branches and head office—unified ledgers, reporting, and compliance across the network.',
      'Single source of truth: Core banking and microfinance operations—loans, savings, treasury, and GL—with real-time consolidation and branch-level visibility.',
      'Compliance by design: Built-in controls for banking regulation, capital adequacy, liquidity, and audit trails that meet supervisory requirements.',
      'Actionable insight: Performance by branch, product, or segment; NPL and portfolio quality; funding and liquidity in real time.',
    ],
  },
  {
    title: 'Built for banking and microfinance',
    body: [
      'Branch support and multi-branch operations: Each branch has its own operating ledger with automated consolidation to head office. Branch-level limits, approvals, and reporting without separate systems.',
      'Loan and savings management: Loan origination, disbursement, repayment schedules, and savings/deposit products with full GL integration and interest accruals.',
      'Treasury and liquidity: Cash positions, inter-branch transfers, and central funding with reconciliation and reporting.',
      'Product and segment reporting: Profitability by product (loans, savings, fees), by branch, and by customer segment.',
      'Regulatory and capital reporting: Capital adequacy, liquidity ratios, NPL reporting, and statutory returns with audit trails.',
    ],
  },
  {
    title: 'Enterprise accounting and reporting',
    body: [
      'Full GL with multi-branch, multi-entity, and multi-currency support. Branch and head-office charts with automatic consolidation.',
      'AR, AP, and bank reconciliation with approval workflows and segregation of duties.',
      'Fixed assets and depreciation by branch or cost centre.',
      'Statutory and management reporting: P&L by branch, product, or entity; regulatory packs; and group consolidation.',
    ],
  },
  {
    title: 'The business case',
    body: [
      'One system for the entire branch network instead of fragmented branch ledgers.',
      'Faster period close and accurate group and branch reporting.',
      'Stronger compliance and audit readiness for banking and microfinance supervision.',
      'Scalable as you add branches or products.',
    ],
  },
];

const capabilitySection = (title: string, bullets: string[]): IndustrySection[] => [
  {
    title: 'Key value proposition',
    body: [
      `One platform for ${title.toLowerCase()}: Integrated with your general ledger, reporting, and workflows so you have a single source of truth.`,
      'Compliance by design: Built-in controls, approval workflows, and audit trails that meet statutory and internal requirements.',
      'Actionable insight: Real-time dashboards and reports so you can act on data, not just record it.',
    ],
  },
  {
    title: 'Built for your business',
    body: bullets,
  },
  {
    title: 'The business case',
    body: [
      'Less double entry and fewer spreadsheets.',
      'Faster close and more accurate reporting.',
      'Audit-ready records and better visibility for decision-making.',
    ],
  },
];

export const industries: IndustryItem[] = [
  {
    id: 'banking-microfinance',
    name: 'Banking & Microfinance',
    tagline: 'Branch network and head office in one platform.',
    shortDescription:
      'Banking and microfinance accounting with full branch support: multi-branch ledgers, loans and savings, treasury, consolidation, and regulatory reporting.',
    category: 'industry',
    sections: bankingMicrofinanceContent,
    ctaText: 'See how it works for banking & microfinance',
  },
  {
    id: 'manufacturing',
    name: 'Manufacturing',
    tagline: 'From shop floor to P&L.',
    shortDescription:
      'End-to-end manufacturing accounting: job and batch costing, WIP, inventory, procurement, and real-time margin and efficiency reporting.',
    category: 'industry',
    sections: manufacturingContent,
    ctaText: 'See how it works for manufacturing',
  },
  {
    id: 'retail',
    name: 'Retail',
    tagline: 'Sales, inventory, and finance in sync.',
    shortDescription:
      'Unified retail accounting: POS and multi-channel sales, inventory and COGS, tax-ready reporting, and margins by store or channel.',
    category: 'industry',
    sections: retailContent,
    ctaText: 'See how it works for retail',
  },
  {
    id: 'agriculture',
    name: 'Agriculture',
    tagline: 'Farm-to-finance visibility.',
    shortDescription:
      'Agriculture-specific accounting: land and assets, livestock and produce, inputs and grants, with profitability by enterprise or plot.',
    category: 'industry',
    sections: agricultureContent,
    ctaText: 'See how it works for agriculture',
  },
  {
    id: 'venture-capital',
    name: 'Venture Capital',
    tagline: 'Fund and portfolio accounting, simplified.',
    shortDescription:
      'Fund accounting for VC and PE: capital calls, distributions, portfolio valuations, GP/LP and carry, with LP-ready reporting.',
    category: 'industry',
    sections: ventureCapitalContent,
    ctaText: 'See how it works for venture capital',
  },
  {
    id: 'education',
    name: 'Education',
    tagline: 'Campus-wide financial control.',
    shortDescription:
      'Education-sector accounting: tuition and fees, financial aid, grants, payroll, and procurement with grant and statutory reporting.',
    category: 'industry',
    sections: educationContent,
    ctaText: 'See how it works for education',
  },
  {
    id: 'health-management',
    name: 'Health Management System',
    tagline: 'Healthcare finance, integrated.',
    shortDescription:
      'Healthcare accounting: patient billing and insurance, payroll, procurement, grants, and reporting by facility or service line.',
    category: 'industry',
    sections: healthManagementContent,
    ctaText: 'See how it works for healthcare',
  },
  {
    id: 'law-legal',
    name: 'Law / Legal Firm',
    tagline: 'Built for the way law firms really work.',
    shortDescription:
      'Enterprise accounting for law firms: matter-based accounting, trust and client funds, WIP, fee earner profitability, and compliance by design.',
    category: 'industry',
    sections: lawFirmContent,
    ctaText: 'See how it works for law firms',
  },
  {
    id: 'accounting',
    name: 'Accounting',
    tagline: 'Full general ledger and finance.',
    shortDescription:
      'Complete general ledger, multi-entity and multi-currency, with AR, AP, fixed assets, and statutory reporting.',
    category: 'capability',
    sections: capabilitySection('accounting', [
      'Full general ledger with chart of accounts, periods, and segments.',
      'Multi-entity and multi-currency with consolidation support.',
      'Accounts receivable and payable with aging and payment runs.',
      'Bank reconciliation and cash management.',
      'Fixed assets and depreciation with GL integration.',
      'Statutory and management reporting with audit trails.',
    ]),
    ctaText: 'Explore accounting',
  },
  {
    id: 'payroll',
    name: 'Payroll',
    tagline: 'Payroll that feeds the ledger.',
    shortDescription:
      'Payroll processing with full GL integration, tax and statutory compliance, and reporting by department or cost centre.',
    category: 'capability',
    sections: capabilitySection('payroll', [
      'Salary and wage processing with tax and statutory deductions.',
      'Payslips, payment files, and bank integration.',
      'GL integration: salary expense, liabilities, and cost centre allocation.',
      'Compliance reporting and audit trails.',
    ]),
    ctaText: 'Explore payroll',
  },
  {
    id: 'inventory',
    name: 'Inventory',
    tagline: 'Stock and cost of goods, tracked.',
    shortDescription:
      'Inventory management with costing, multi-location stock, and automatic COGS and GL integration.',
    category: 'capability',
    sections: capabilitySection('inventory', [
      'Multi-location inventory with valuations (FIFO, weighted average).',
      'Purchase orders, receipts, and supplier matching.',
      'Automatic COGS and inventory GL postings.',
      'Stock reports, turnover, and reorder insights.',
    ]),
    ctaText: 'Explore inventory',
  },
  {
    id: 'pos',
    name: 'POS',
    tagline: 'Point of sale that closes the books.',
    shortDescription:
      'POS and sales capture with automatic posting to AR, inventory, and GL for accurate revenue and margin reporting.',
    category: 'capability',
    sections: capabilitySection('POS', [
      'In-store and multi-channel sales capture.',
      'Automatic posting to AR and inventory/COGS.',
      'Tax-inclusive pricing and VAT/GST support.',
      'Reconciliation with bank and daily sales reports.',
    ]),
    ctaText: 'Explore POS',
  },
  {
    id: 'tax-ready',
    name: 'Tax-Ready',
    tagline: 'Compliance built in.',
    shortDescription:
      'Tax-ready accounting: VAT/GST, withholding, and statutory reporting so you close and file with confidence.',
    category: 'capability',
    sections: capabilitySection('tax-ready', [
      'VAT/GST and withholding tax handling with correct GL treatment.',
      'Tax returns and reconciliation support.',
      'Statutory reporting aligned with local requirements.',
      'Audit trails for every tax-relevant transaction.',
    ]),
    ctaText: 'Explore tax-ready',
  },
  {
    id: 'multi-company',
    name: 'Multi-Company & Branch Support',
    tagline: 'One platform, many entities and branches.',
    shortDescription:
      'Multi-company, multi-entity, and multi-branch accounting with consolidation, intercompany, and group reporting.',
    category: 'capability',
    sections: capabilitySection('multi-company and branches', [
      'Multiple legal entities and ledgers in one platform.',
      'Branch support: branch-level ledgers with automated consolidation to head office.',
      'Intercompany and inter-branch transactions and elimination support.',
      'Consolidation and group reporting across entities and branches.',
      'Segment and dimension reporting across entities.',
    ]),
    ctaText: 'Explore multi-company & branches',
  },
  {
    id: 'assets',
    name: 'Assets',
    tagline: 'Fixed assets and depreciation, managed.',
    shortDescription:
      'Fixed asset register with depreciation schedules, disposals, and full GL integration.',
    category: 'capability',
    sections: capabilitySection('assets', [
      'Asset register with categories and depreciation methods.',
      'Automatic depreciation runs and GL postings.',
      'Disposals and write-offs with full audit trail.',
      'Reporting by asset, location, or cost centre.',
    ]),
    ctaText: 'Explore assets',
  },
  {
    id: 'expenses',
    name: 'Expenses',
    tagline: 'Expense management that flows to the ledger.',
    shortDescription:
      'Expense claims, approval workflows, and automatic posting to AP and GL with policy controls.',
    category: 'capability',
    sections: capabilitySection('expenses', [
      'Expense claims with receipts and approval workflows.',
      'Policy checks and limits with audit trail.',
      'Automatic AP and GL posting by cost centre.',
      'Integration with corporate cards and payroll where needed.',
    ]),
    ctaText: 'Explore expenses',
  },
  {
    id: 'invoicing',
    name: 'Invoicing',
    tagline: 'Invoicing that ties to AR and revenue.',
    shortDescription:
      'Sales invoicing with automatic AR, revenue recognition, and integration with billing and collections.',
    category: 'capability',
    sections: capabilitySection('invoicing', [
      'Professional invoices with tax and payment terms.',
      'Automatic AR and revenue posting to GL.',
      'Recurring and batch invoicing where needed.',
      'Integration with payment gateways and collections.',
    ]),
    ctaText: 'Explore invoicing',
  },
  {
    id: 'reports',
    name: 'Reports & Analytics',
    tagline: 'Insight, not just numbers.',
    shortDescription:
      'Real-time dashboards and reports: P&L, balance sheet, cash flow, and custom analytics by segment or dimension.',
    category: 'capability',
    sections: capabilitySection('reports and analytics', [
      'Standard financial reports: P&L, balance sheet, cash flow.',
      'Custom reports and saved filters by segment or dimension.',
      'Dashboards with real-time data and drill-down.',
      'Export and scheduling for management and statutory use.',
    ]),
    ctaText: 'Explore reports',
  },
  {
    id: 'crm',
    name: 'CRM',
    tagline: 'Customers and revenue in one view.',
    shortDescription:
      'CRM with pipeline, contacts, and revenue visibility that connects to AR and invoicing.',
    category: 'capability',
    sections: capabilitySection('CRM', [
      'Contacts, accounts, and pipeline stages.',
      'Revenue and AR visibility by customer.',
      'Integration with invoicing and collections.',
      'Reporting on pipeline, conversion, and customer profitability.',
    ]),
    ctaText: 'Explore CRM',
  },
  {
    id: 'suppliers',
    name: 'Suppliers',
    tagline: 'Vendor management and AP, unified.',
    shortDescription:
      'Supplier master, PO lifecycle, and AP with approval workflows and payment runs.',
    category: 'capability',
    sections: capabilitySection('suppliers', [
      'Supplier master with terms, payment methods, and documents.',
      'PO to receipt to invoice matching (three-way where needed).',
      'Approval workflows and payment runs with bank integration.',
      'Supplier aging and spend reporting.',
    ]),
    ctaText: 'Explore suppliers',
  },
  {
    id: 'ledger',
    name: 'Ledger',
    tagline: 'General ledger at the core.',
    shortDescription:
      'Double-entry general ledger with chart of accounts, journals, and full audit trail.',
    category: 'capability',
    sections: capabilitySection('ledger', [
      'Chart of accounts with hierarchy and dimensions.',
      'Journal entry with approval and posting controls.',
      'Period close and lock with audit trail.',
      'Trial balance, drill-down, and reconciliation support.',
    ]),
    ctaText: 'Explore ledger',
  },
];

export function getIndustryBySlug(slug: string): IndustryItem | undefined {
  return industries.find((i) => i.id === slug);
}

export function getIndustriesByCategory(
  category: IndustryCategory
): IndustryItem[] {
  return industries.filter((i) => i.category === category);
}

export const industrySlugs = industries.map((i) => i.id);

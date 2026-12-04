// Syllabus map: ICAI Intermediate (New Scheme of Education and Training).
// Groups, papers, marks split and chapter grouping follow the ICAI study material
// for the May 2027 / September 2027 / January 2028 exams.
window.SYL = {
  papers: [
    { id: "P1", group: 1, no: 1, name: "Advanced Accounting", short: "Accounts", color: "#2E6FD8",
      note: "100 marks. Accounting Standards ~55-65%, Company Accounts ~30-35%, Branches ~5-10%.",
      chapters: [
        ["fw", "Framework & AS overview"],
        ["as1", "AS 1, 2, 3, 4, 5"],
        ["as2", "AS 7, 9, 10, 16 (revenue, PPE, borrowing)"],
        ["as3", "AS 11, 12, 13, 22 (forex, grants, investments, tax)"],
        ["as4", "AS 15, 17, 18, 19, 20 (employees, segments, leases, EPS)"],
        ["as5", "AS 24, 25, 26, 28, 29 (intangibles, impairment, provisions)"],
        ["as6", "AS 14, 21, 23, 27 (amalgamation, group accounts)"],
        ["co", "Company accounts: Sch III, buy-back, reconstruction"],
        ["br", "Branch accounts incl. foreign branches"]
      ] },
    { id: "P2", group: 1, no: 2, name: "Corporate and Other Laws", short: "Law", color: "#7A3DB8",
      note: "Part I Company Law & LLP (70 marks). Part II General Clauses Act, Interpretation of Statutes, FEMA (30 marks).",
      chapters: [
        ["inc", "Preliminary & incorporation"],
        ["pros", "Prospectus & allotment"],
        ["sc", "Share capital & debentures"],
        ["dep", "Deposits & registration of charges"],
        ["mgt", "Management, administration & meetings"],
        ["div", "Dividend & accounts of companies"],
        ["aud", "Audit & auditors"],
        ["fco", "Companies incorporated outside India"],
        ["llp", "LLP Act, 2008"],
        ["gca", "General Clauses Act, 1897"],
        ["ios", "Interpretation of Statutes"],
        ["fema", "FEMA, 1999"]
      ] },
    { id: "P3", group: 1, no: 3, name: "Taxation", short: "Tax", color: "#C2410C",
      note: "Section A Income-tax (50 marks): Income-tax Act, 2025 as amended by Finance Act 2026, tax year 2026-27, from the May 2027 exam. Section B GST (50 marks).",
      chapters: [
        ["itb", "Basics, tax year & residential status"],
        ["ith", "Heads of income"],
        ["itc", "Clubbing, set-off & deductions"],
        ["itp", "Advance tax, TDS/TCS, returns, regimes"],
        ["gsb", "GST: constitution, levy, supply"],
        ["gsc", "GST: time, place & value of supply"],
        ["gsi", "GST: input tax credit"],
        ["gsr", "GST: registration, invoices, returns, payment"]
      ] },
    { id: "P4", group: 2, no: 4, name: "Cost and Management Accounting", short: "Costing", color: "#0F8A6A",
      note: "100 marks. Ascertainment of cost ~35-40%, cost control & analysis ~25-30%, methods ~20-25%.",
      chapters: [
        ["ov", "Overview, elements & cost sheet"],
        ["mat", "Material cost & inventory control"],
        ["emp", "Employee cost & incentives"],
        ["oh", "Overheads & ABC"],
        ["rec", "Integration & reconciliation"],
        ["meth", "Job, batch, process, joint & service costing"],
        ["std", "Standard costing & variances"],
        ["mc", "Marginal costing & CVP"],
        ["bud", "Budgets & budgetary control"]
      ] },
    { id: "P5", group: 2, no: 5, name: "Auditing and Ethics", short: "Audit", color: "#B4235A",
      note: "100 marks. Evidence, items of financial statements and special audits carry the most weight.",
      chapters: [
        ["nat", "Nature, objective & scope (SA 200)"],
        ["pln", "Strategy, planning & materiality"],
        ["risk", "Risk assessment & internal control"],
        ["evi", "Audit evidence & sampling"],
        ["itm", "Audit of items of financial statements"],
        ["doc", "Documentation, completion & review"],
        ["rep", "Audit report & CARO"],
        ["spl", "Special features: govt, banks, others"],
        ["eth", "Ethics & terms of engagement"]
      ] },
    { id: "P6", group: 2, no: 6, name: "Financial Management & Strategic Management", short: "FM-SM", color: "#8A6D0F",
      note: "Section A FM (50 marks), Section B SM (50 marks).",
      chapters: [
        ["fmr", "FM: scope & ratio analysis"],
        ["coc", "FM: sources & cost of capital"],
        ["cs", "FM: capital structure & leverage"],
        ["cb", "FM: capital budgeting"],
        ["dv", "FM: dividend decisions"],
        ["wc", "FM: working capital management"],
        ["smi", "SM: introduction, intent & levels"],
        ["sme", "SM: external & internal environment"],
        ["smc", "SM: strategic choices & matrices"],
        ["smm", "SM: implementation & evaluation"]
      ] }
  ]
};

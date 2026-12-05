// =========================================================
// AWADENO ERP - COMPLETE INTEGRATED MODULE BUNDLE (v15 - CONTRACTING + ACTIVITY CONTROLS + LINKED CODING + COST CENTERS)
// =========================================================
// ✔ Strict Password & Email Verification via Supabase Auth
// ✔ Bilingual Support (Arabic RTL & English LTR)
// ✔ Sky Light Theme (نهاري لون سماوي) & Deep Blue Dark Theme (ليلي أزرق غامق)
// ✔ Warehouses Coding & Management inside Inventory (تكويد المخازن)
// ✔ Full Document Cycles (No Duplication):
// - Inventory Cycle & Stock Vouchers (IN, OUT, DEPT_RETURN)
// - Purchases Cycle (PURCHASE_REQ, PURCHASE_ORDER, PURCHASE, PURCHASE_RETURN)
// - Sales Cycle (QUOTATION, SALES_ORDER, SALE, SALES_RETURN)
// - Unified Cash Receipt & Cash Payment Vouchers linked directly to GL Accounts
// ✔ Fast Searchable GL Account Selector (بحث سريع باسم الحساب أو الكود via <datalist>)
// ✔ Manual & Automatic IFRS Journal Entries + Full Edit & Delete on Records
// ✔ Roles & Permissions (RBAC) + Role-Change Audit Log + Excel Export + Supabase Sync
// =========================================================

'use strict';

import { supabase as supabaseClient } from './supabaseClient.js';

const VALUATION_POLICY = {
  method: 'WEIGHTED_AVERAGE',
  costDecimals: 4,
  valueDecimals: 2
};

const STORAGE_KEYS = {
  accounts: 'awadeno_gl_accounts_v9',
  entries: 'awadeno_gl_entries_v9',
  vouchers: 'awadeno_cash_vouchers_v9',
  warehouses: 'awadeno_warehouses_v9',
  items: 'awadeno_items_v9',
  entities: 'awadeno_entities_v9',
  transactions: 'awadeno_transactions_v9',
  session: 'awadeno_session_v9',
  users: 'awadeno_users_v10',
  audit: 'awadeno_role_audit_v11',
  manufacturing: 'awadeno_manufacturing_v12',
  sectors: 'awadeno_multi_sectors_v13',
  costCenters: 'awadeno_cost_centers_v14',
  departments: 'awadeno_departments_v14',
  pricing: 'awadeno_pricing_v1',
  contracting: 'awadeno_contracting_v1',
  activities: 'awadeno_activities_v1'
};

const DEFAULT_COA = [
  { code: '1000', name_ar: 'الأصول', name_en: 'Assets', category: 'ASSET', sub_category: 'MAIN_GROUP', cash_flow_type: 'OPERATING', normal_balance: 'DEBIT', opening_balance: 0, is_cash_bank: false, parentCode: '', isHeader: true },
  { code: '2000', name_ar: 'الالتزامات', name_en: 'Liabilities', category: 'LIABILITY', sub_category: 'MAIN_GROUP', cash_flow_type: 'OPERATING', normal_balance: 'CREDIT', opening_balance: 0, is_cash_bank: false, parentCode: '', isHeader: true },
  { code: '3000', name_ar: 'حقوق الملكية', name_en: 'Equity', category: 'EQUITY', sub_category: 'EQUITY', cash_flow_type: 'FINANCING', normal_balance: 'CREDIT', opening_balance: 0, is_cash_bank: false, parentCode: '', isHeader: true },
  { code: '4000', name_ar: 'الإيرادات', name_en: 'Revenues', category: 'REVENUE', sub_category: 'OPERATING_REV', cash_flow_type: 'OPERATING', normal_balance: 'CREDIT', opening_balance: 0, is_cash_bank: false, parentCode: '', isHeader: true },
  { code: '5000', name_ar: 'المصروفات', name_en: 'Expenses', category: 'EXPENSE', sub_category: 'OPERATING_EXP', cash_flow_type: 'OPERATING', normal_balance: 'DEBIT', opening_balance: 0, is_cash_bank: false, parentCode: '', isHeader: true }
];

function safeGetStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function safeSetStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {}
}

const AWADENO = {
  user: null,
  loginError: '',
  currentTab: 'dashboard',
  sidebarOpen: typeof window !== 'undefined' ? window.innerWidth > 768 : true,
  subTabs: {
    accounts: 'coa',
    treasury: 'vouchers',
    partners: 'ALL',
    sales: 'ALL',
    purchases: 'ALL',
    inventory: 'balances',
    reports: 'hub',
    ai: 'assistant'
  },
  lang: safeGetStorage('awadeno_lang_v9', 'ar'),
  theme: safeGetStorage('awadeno_theme_v9', 'dark'),
  warehouses: [],
  items: [],
  entities: [],
  transactions: [],
  accounts: [],
  journalEntries: [],
  cashVouchers: [],
  systemUsers: [],
  roleAuditLog: [],
  costCenters: [],
  departments: [],
  pricing: { rules: [], landedCostAllocations: [] },
   contracting: { projects: [] },
   activities: { trade: true, import_export: true, manufacturing: true, contracting: true, healthcare: true, pharmacy: true, retail: true, malls: true, services: true },
  statementFilters: {
    accountCode: '1101',
    fromDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
    toDate: new Date().toISOString().slice(0, 10)
  },
  cashFlowFilters: {
    fromDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
    toDate: new Date().toISOString().slice(0, 10)
  },
  incomeFilters: {
    mode: 'PERIOD', // 'PERIOD' | 'AS_OF'
    fromDate: new Date(new Date().getFullYear(), 0, 1).toISOString().slice(0, 10),
    toDate: new Date().toISOString().slice(0, 10),
    asOfDate: new Date().toISOString().slice(0, 10),
    detailLevel: 'DETAILED' // 'DETAILED' | 'SUMMARY'
  },
  itemCardFilters: {
    itemId: '',
    warehouseId: 'ALL',
    fromDate: '',
    toDate: '',
    showItemCode: true,
    showItemName: true,
    showWhCode: true,
    showWhName: true
  },
  stagnantFilters: {
    days: 60,
    warehouseId: 'ALL'
  },
  turnoverFilters: {
    fromDate: new Date(new Date().getFullYear(), 0, 1).toISOString().slice(0, 10),
    toDate: new Date().toISOString().slice(0, 10),
    warehouseId: 'ALL',
    limit: 10
  },
  stockLedgerFilters: {
    warehouseId: 'ALL',
    itemId: 'ALL',
    docType: 'ALL',
    fromDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
    toDate: new Date().toISOString().slice(0, 10),
    mode: 'DETAILED' // 'DETAILED' | 'SUMMARY'
  },
  financialReportMode: 'DETAILED', // 'DETAILED' | 'SUMMARY'
  agingFilters: { asOfDate: new Date().toISOString().slice(0, 10), partnerId: 'ALL' },
  manufacturing: { boms: [], workOrders: [], activeSubTab: 'boms' },
  sectors: {
    hospitals: [],
    pharmacies: [],
    shops: [],
    malls: []
  },
  aiMessages: [],
  syncStatus: { enabled: Boolean(supabaseClient), state: 'LOCAL', lastSyncAt: null, message: '' }
};

const MODULES = [
  { id: 'dashboard', icon: '📊', ar: 'لوحة المؤشرات والتحليل البياني', en: 'Dashboard & Analytics' },
  { id: 'ai_copilot', icon: '🤖', ar: 'المساعد الذكي وتحليلات AI', en: 'AI Copilot & Predictive Analytics' },
  { id: 'accounts', icon: '📒', ar: 'الحسابات والقيود والقوائم', en: 'GL, Journals & Statements' },
  { id: 'treasury', icon: '🏦', ar: 'الخزينة والبنوك (السندات)', en: 'Cash & Banking Vouchers' },
  { id: 'sales', icon: '🧾', ar: 'المبيعات', en: 'Sales' },
  { id: 'purchases', icon: '🛍️', ar: 'المشتريات', en: 'Purchases' },
  { id: 'inventory', icon: '📦', ar: 'المخازن', en: 'Inventory & Warehouses' },
  { id: 'partners', icon: '🤝', ar: 'العملاء والموردون', en: 'Partners Directory' },
  { id: 'tax', icon: '🏛️', ar: 'الضرائب والفوترة', en: 'Tax & VAT Reconciliation' },
  { id: 'manufacturing', icon: '🏭', ar: 'نظام التصنيع والإنتاج', en: 'Manufacturing & BOM' },
  { id: 'contracting', icon: '🏗️', ar: 'المقاولات وإدارة المشروعات', en: 'Contracting & Projects' },
  { id: 'import_export', icon: '🚢', ar: 'الاستيراد والتصدير', en: 'Import & Export' },
  { id: 'services', icon: '🧰', ar: 'الخدمات والاستشارات', en: 'Services & Consulting' },
  { id: 'activity_settings', icon: '🧩', ar: 'إعدادات الأنشطة والوحدات', en: 'Activities & Modules Setup' },
  { id: 'hospitals', icon: '🏥', ar: 'نظام المستشفيات والعيادات', en: 'Hospitals & Clinics' },
  { id: 'pharmacies', icon: '💊', ar: 'نظام الصيدليات', en: 'Pharmacies & Dispensary' },
  { id: 'shops', icon: '🏪', ar: 'نظام المحلات التجارية', en: 'Retail Shops' },
  { id: 'malls', icon: '🏬', ar: 'نظام المعارض والمولات التجارية', en: 'Exhibitions & Commercial Malls' },
  { id: 'reports', icon: '📈', ar: 'التقارير', en: 'Reports' },
  { id: 'cost_centers', icon: '🎯', ar: 'مراكز التكلفة والأقسام', en: 'Cost Centers & Depts' },
  { id: 'settings', icon: '⚙️', ar: 'إعدادات النظام والنسخ', en: 'Settings & Backup' },
  { id: 'logo_studio', icon: '🎨', ar: 'استوديو لوجو البرنامج', en: 'Program Logo Studio' }
];

const DOC_TYPES = {
  QUOTATION:       { domain: 'SALES', effect: 0,  ar: 'عرض سعر', en: 'Sales Quotation' },
  SALES_ORDER:     { domain: 'SALES', effect: 0,  ar: 'أمر بيع', en: 'Sales Order' },
  SALE:            { domain: 'SALES', effect: -1, ar: 'فاتورة مبيعات (-)', en: 'Sales Invoice (-)' },
  SALES_RETURN:    { domain: 'SALES', effect: 1,  ar: 'مردود مبيعات (+)', en: 'Sales Return (+)' },
  PURCHASE_REQ:    { domain: 'PURCHASES', effect: 0,  ar: 'طلب شراء', en: 'Purchase Requisition' },
  PURCHASE_ORDER:  { domain: 'PURCHASES', effect: 0,  ar: 'أمر توريد', en: 'Purchase Order' },
  PURCHASE:        { domain: 'PURCHASES', effect: 1,  ar: 'فاتورة مشتريات (+)', en: 'Purchase Invoice (+)' },
  PURCHASE_RETURN: { domain: 'PURCHASES', effect: -1, ar: 'مردود مشتريات (-)', en: 'Purchase Return (-)' },
  IN:              { domain: 'INVENTORY', effect: 1,  ar: 'إذن إضافة مخزنية (+)', en: 'Stock In Voucher (+)' },
  OUT:             { domain: 'INVENTORY', effect: -1, ar: 'إذن صرف مخزني (-)', en: 'Stock Out Voucher (-)' },
  DEPT_RETURN:     { domain: 'INVENTORY', effect: 1,  ar: 'مرتجع من الأقسام (+)', en: 'Department Return (+)' }
};

function getDocMeta(code) {
  const norm = String(code || '').toUpperCase();
  return DOC_TYPES[norm] || { domain: 'OTHER', effect: 0, ar: norm, en: norm };
}

const dict = {
  ar: {
    loginTitle: 'تسجيل الدخول إلى نظام AWADENO ERP',
    loginSub: 'نظام محاسبي وإداري متكامل بمعايير IFRS',
    emailLabel: 'البريد الإلكتروني',
    passLabel: 'كلمة المرور',
    loginBtn: 'تسجيل الدخول',
    logoutBtn: 'تسجيل الخروج',
    confirmLogout: 'هل تريد تسجيل الخروج من النظام؟',
    skyTheme: 'نهاري سماوي',
    darkTheme: 'ليلي أزرق غامق',
    saveBtn: 'حفظ واعتماد',
    cancelBtn: 'إلغاء',
    editBtn: '✏️ تعديل',
    deleteBtn: '🗑️ حذف',
    searchAccPlaceholder: 'ابحث بكود الحساب أو اسمه (مثال: 1101 أو الخزينة)...',
    missingCreds: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.'
  },
  en: {
    loginTitle: 'Sign In to AWADENO ERP',
    loginSub: 'Integrated IFRS Accounting & ERP Suite',
    emailLabel: 'Email Address',
    passLabel: 'Password',
    loginBtn: 'Sign In',
    logoutBtn: 'Logout',
    confirmLogout: 'Are you sure you want to log out?',
    skyTheme: 'Sky Light',
    darkTheme: 'Deep Blue Dark',
    saveBtn: 'Save & Post',
    cancelBtn: 'Cancel',
    editBtn: '✏️ Edit',
    deleteBtn: '🗑️ Delete',
    searchAccPlaceholder: 'Search by account code or name (e.g. 1101 or Cash)...',
    missingCreds: 'Please enter email and password.'
  }
};


function deepClone(obj) {
  if (typeof structuredClone === 'function') {
    try { return structuredClone(obj); } catch (_) {}
  }
  return JSON.parse(JSON.stringify(obj));
}

window.addEventListener('error', (ev) => {
  const root = document.getElementById('app') || document.body;
  if (root && !root.innerHTML.trim()) {
    root.innerHTML = `<div style="padding:20px;font-family:sans-serif;direction:rtl;color:#991b1b;background:#fef2f2;border:1px solid #fecaca;margin:16px;border-radius:10px;">
      <h3>⚠️ حدث خطأ أثناء تشغيل التطبيق</h3>
      <pre style="white-space:pre-wrap;font-size:0.85rem;">${escHtml(ev?.message || 'Runtime Error')}</pre>
    </div>`;
  }
});

const $ = (id) => document.getElementById(id);
const t = (key) => dict[AWADENO.lang]?.[key] ?? key;

function fmtNum(n, dec = 2) {
  const val = Number(n || 0);
  return val.toLocaleString(AWADENO.lang === 'ar' ? 'ar-EG' : 'en-US', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec
  });
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function uid(prefix = 'ID') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function getAccountName(code) {
  const raw = String(code || '');
  if (raw.startsWith('UNCONFIGURED::')) return `⚠️ ${raw.replace('UNCONFIGURED::', '')} (غير مكود)`;
  if (raw.startsWith('WH_UNCONFIGURED::')) return `⚠️ مخزن: ${raw.replace('WH_UNCONFIGURED::', '')} (غير مكود)`;
  if (raw.startsWith('ENT_UNCONFIGURED::')) return `⚠️ جهة: ${raw.replace('ENT_UNCONFIGURED::', '')} (غير مكود)`;
  const acc = AWADENO.accounts.find((a) => String(a.code) === raw);
  if (!acc) return raw || '-';
  return `${acc.code} - ${AWADENO.lang === 'ar' ? acc.name_ar : acc.name_en}`;
}


function detectAccountCurrency(accountCode) {
  const raw = String(accountCode || '').trim();
  const acc = AWADENO.accounts.find((a) => String(a.code) === raw);
  const text = `${raw} ${acc?.name_ar || ''} ${acc?.name_en || ''}`.toLowerCase();
  if (/دولار|usd|\$/.test(text)) return 'USD';
  if (/يورو|eur|€/.test(text)) return 'EUR';
  if (/ريال|sar/.test(text)) return 'SAR';
  if (/جنيه إسترليني|gbp|£/.test(text)) return 'GBP';
  return 'EGP';
}

function getFxConversionInfo(d, accountCodes = []) {
  let detected = 'EGP';
  for (const c of accountCodes) {
    const cur = detectAccountCurrency(c);
    if (cur !== 'EGP') { detected = cur; break; }
  }
  const currency = (d.currency && d.currency !== 'EGP') ? d.currency : detected;
  const isForeign = currency !== 'EGP';
  const rate = isForeign ? Math.max(0.0001, Number(d.fxRate || 0)) : 1;
  return { currency, isForeign, rate };
}

function isCashAccount(code) {
  const acc = AWADENO.accounts.find((a) => String(a.code) === String(code));
  if (!acc) return false;
  return Boolean(acc.is_cash_bank || acc.cash_flow_type === 'CASH' || String(acc.code).startsWith('1101') || String(acc.code).startsWith('1102'));
}

/* =========================================================
   AUTH / LOGIN & LOGOUT (STRICT SUPABASE AUTHENTICATION)
   ========================================================= */

function loadSession() {
  const saved = safeGetStorage(STORAGE_KEYS.session, null);
  if (saved && typeof saved === 'object') {
    AWADENO.user = saved;
  }
}

async function executeLoginNow(email, password) {
  const cleanEmail = String(email || '').trim();
  const cleanPass = String(password || '').trim();
  if (!cleanEmail || !cleanPass) {
    AWADENO.loginError = t('missingCreds');
    renderApp();
    return;
  }

  if (!supabaseClient?.auth?.signInWithPassword) {
    AWADENO.loginError = AWADENO.lang === 'ar'
      ? 'خدمة المصادقة السحابية غير متاحة.'
      : 'Authentication service is unavailable.';
    renderApp();
    return;
  }

  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: cleanEmail,
      password: cleanPass
    });

    if (error || !data?.user) {
      AWADENO.loginError = AWADENO.lang === 'ar'
        ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
        : 'Invalid email or password.';
      renderApp();
      return;
    }

    AWADENO.loginError = '';
    AWADENO.user = {
      email: data.user.email || cleanEmail,
      name: (data.user.email || cleanEmail).split('@')[0] || 'AWADENO User',
      loggedInAt: new Date().toISOString()
    };
    safeSetStorage(STORAGE_KEYS.session, AWADENO.user);
    renderApp();
  } catch (_) {
    AWADENO.loginError = AWADENO.lang === 'ar'
      ? 'حدث خطأ أثناء التحقق من بيانات الدخول.'
      : 'Error occurred while verifying credentials.';
    renderApp();
  }
}

window.performLogin = function (email, password) {
  executeLoginNow(email, password);
};

window.performLogout = function () {
  if (!confirm(t('confirmLogout'))) return;
  try {
    if (supabaseClient?.auth?.signOut) {
      supabaseClient.auth.signOut().catch(() => {});
    }
  } catch (_) {}
  AWADENO.user = null;
  try { localStorage.removeItem(STORAGE_KEYS.session); } catch (_) {}
  renderApp();
};

function renderLoginScreen() {
  const isSky = AWADENO.theme === 'sky';
  return `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:18px;">
      <div class="aw-card" style="width:100%;max-width:420px;padding:24px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;gap:8px;">
          <button type="button" data-aw-action="toggle-theme" class="aw-btn-sm">${isSky ? '🌙 ' + t('darkTheme') : '☀️ ' + t('skyTheme')}</button>
          <button type="button" data-aw-action="toggle-lang" class="aw-btn-sm">${AWADENO.lang === 'ar' ? 'English' : 'العربية'}</button>
        </div>
        <div style="text-align:center;margin-bottom:18px;">
          ${AWADENO.logoSettings?.showInLogin !== false ? `<div style="display:flex;justify-content:center;margin-bottom:8px;"><img src="${escHtml(AWADENO.logoSettings?.src || DEFAULT_AWADENO_LOGO_SVG)}" alt="Logo" style="width:68px;height:68px;object-fit:contain;border-radius:${getLogoRadiusCss(AWADENO.logoSettings?.shape)};" /></div>` : ''}
          <div style="font-size:1.5rem;font-weight:800;color:var(--accent);">${escHtml(AWADENO.logoSettings?.brandName || 'AWADENO ERP')}</div>
          <h2 style="margin:6px 0 4px 0;font-size:1.12rem;">${t('loginTitle')}</h2>
          <p style="margin:0;opacity:0.75;font-size:0.84rem;">${t('loginSub')}</p>
        </div>
        ${AWADENO.loginError ? `<div style="background:rgba(239,68,68,0.15);color:#ef4444;padding:9px 12px;border-radius:8px;margin-bottom:12px;font-size:0.84rem;font-weight:600;">${escHtml(AWADENO.loginError)}</div>` : ''}
        <form id="aw-login-form" style="display:grid;gap:12px;">
          <div>
            <label for="login-email" style="display:block;font-size:0.83rem;margin-bottom:4px;">${t('emailLabel')}</label>
            <input id="login-email" name="email" type="email" class="aw-input" placeholder="admin@awadeno.local" />
          </div>
          <div>
            <label for="login-pass" style="display:block;font-size:0.83rem;margin-bottom:4px;">${t('passLabel')}</label>
            <input id="login-pass" name="password" type="password" class="aw-input" placeholder="••••••••" />
          </div>
          <button id="login-submit-btn" type="submit" class="aw-btn aw-btn-primary" style="width:100%;padding:11px;margin-top:4px;">
            🔐 ${t('loginBtn')}
          </button>
        </form>
      </div>
    </div>
  `;
}

function bindLoginEvents() {
  const form = $('aw-login-form');
  const emailEl = $('login-email');
  const passEl = $('login-pass');
  const btnEl = $('login-submit-btn');

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      executeLoginNow(emailEl ? emailEl.value : '', passEl ? passEl.value : '');
    });
  }
  if (btnEl) {
    btnEl.addEventListener('click', (e) => {
      e.preventDefault();
      executeLoginNow(emailEl ? emailEl.value : '', passEl ? passEl.value : '');
    });
  }
}

/* =========================================================
   SEARCHABLE ACCOUNT SELECTOR (CODE OR NAME)
   ========================================================= */

function renderAccountSearchInput(inputId, defaultCode = '', labelText = '') {
  const listId = `${inputId}-datalist`;
  const optionsHtml = [...AWADENO.accounts]
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((acc) => `<option value="${escHtml(acc.code)} — ${escHtml(AWADENO.lang === 'ar' ? acc.name_ar : acc.name_en)}"></option>`)
    .join('');

  const initialAcc = AWADENO.accounts.find((a) => String(a.code) === String(defaultCode));
  const initialDisplay = initialAcc
    ? `${initialAcc.code} — ${AWADENO.lang === 'ar' ? initialAcc.name_ar : initialAcc.name_en}`
    : '';

  return `
    <div>
      ${labelText ? `<label style="display:block;font-size:0.84rem;margin-bottom:4px;">${labelText}</label>` : ''}
      <input id="${inputId}" list="${listId}" class="aw-input" value="${escHtml(initialDisplay)}" placeholder="${t('searchAccPlaceholder')}" autocomplete="off" />
      <datalist id="${listId}">${optionsHtml}</datalist>
    </div>
  `;
}

function extractAccountCodeFromInput(rawValue) {
  const str = String(rawValue || '').trim();
  if (!str) return '';
  const match = str.match(/^([A-Za-z0-9._-]+)/);
  const candidate = match ? match[1] : str;
  const found = AWADENO.accounts.find((a) => String(a.code).toLowerCase() === candidate.toLowerCase());
  if (found) return String(found.code);
  const byName = AWADENO.accounts.find((a) =>
    str.includes(a.name_ar) || str.toLowerCase().includes(String(a.name_en || '').toLowerCase())
  );
  return byName ? String(byName.code) : candidate;
}

/* =========================================================
   EXCEL EXPORT ENGINE
   ========================================================= */

function sanitizeCellForSpreadsheet(val) {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/^[=+\-@\t\r]/.test(str)) return `'${str}`;
  return str;
}

window.exportToExcelSheet = function (filePrefix, sheetTitle, headers, rows) {
  if (!hasActionPermission('export') && !hasActionPermission('report_export_print')) {
    alert(AWADENO.lang === 'ar' ? '⛔ لا تملك صلاحية تصدير التقارير إلى Excel.' : '⛔ Permission denied to export reports to Excel.');
    return;
  }
  if (!Array.isArray(headers) || !Array.isArray(rows)) return;
  const isRtl = AWADENO.lang !== 'en';
  const safeSheetName = String(sheetTitle || 'AWADENO_Export').replace(/[\\/?*[\]:]/g, '_').slice(0, 31);

  const xmlEsc = (v) =>
    sanitizeCellForSpreadsheet(v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const headerCellsXml = headers
    .map((h) => `<Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">${xmlEsc(h)}</Data></Cell>`)
    .join('');

  const dataRowsXml = rows
    .map((row) => {
      const cells = row
        .map((cell) => {
          if (typeof cell === 'number' && Number.isFinite(cell)) {
            return `<Cell ss:StyleID="NumStyle"><Data ss:Type="Number">${cell}</Data></Cell>`;
          }
          return `<Cell ss:StyleID="DataStyle"><Data ss:Type="String">${xmlEsc(cell)}</Data></Cell>`;
        })
        .join('');
      return `<Row>${cells}</Row>`;
    })
    .join('');

  const workbookXml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:x="urn:schemas-microsoft-com:office:excel"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:html="http://www.w3.org/TR/REC-html40">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Alignment ss:Vertical="Center" ss:Horizontal="${isRtl ? 'Right' : 'Left'}"/>
      <Font ss:FontName="Calibri" ss:Size="11"/>
    </Style>
    <Style ss:ID="HeaderStyle">
      <Alignment ss:Vertical="Center" ss:Horizontal="${isRtl ? 'Right' : 'Left'}"/>
      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#1E3A8A" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#38BDF8"/></Borders>
    </Style>
    <Style ss:ID="DataStyle">
      <Alignment ss:Vertical="Center" ss:Horizontal="${isRtl ? 'Right' : 'Left'}"/>
      <Font ss:FontName="Calibri" ss:Size="11"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
    </Style>
    <Style ss:ID="NumStyle">
      <Alignment ss:Vertical="Center" ss:Horizontal="Right"/>
      <Font ss:FontName="Calibri" ss:Size="11"/>
      <NumberFormat ss:Format="#,##0.00"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
    </Style>
  </Styles>
  <Worksheet ss:Name="${xmlEsc(safeSheetName)}" ss:RightToLeft="${isRtl ? '1' : '0'}">
    <Table>
      <Row ss:Height="26">${headerCellsXml}</Row>
      ${dataRowsXml}
    </Table>
  </Worksheet>
</Workbook>`;

  const blob = new Blob([workbookXml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filePrefix}_${new Date().toISOString().slice(0, 10)}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

/* =========================================================
   PERSISTENCE & SUPABASE SYNC
   ========================================================= */

function loadLocalData() {
  const savedAcc = safeGetStorage(STORAGE_KEYS.accounts, null);
  AWADENO.accounts = Array.isArray(savedAcc) && savedAcc.length ? savedAcc : deepClone(DEFAULT_COA);
  AWADENO.journalEntries = safeGetStorage(STORAGE_KEYS.entries, []);
  AWADENO.cashVouchers = safeGetStorage(STORAGE_KEYS.vouchers, []);
  AWADENO.warehouses = safeGetStorage(STORAGE_KEYS.warehouses, [
    { id: 'WH-01', code: 'WH-01', name: 'المخزن الرئيسي', location: 'القاهرة' }
  ]);
  AWADENO.items = safeGetStorage(STORAGE_KEYS.items, []);
  AWADENO.entities = safeGetStorage(STORAGE_KEYS.entities, []);
  AWADENO.transactions = safeGetStorage(STORAGE_KEYS.transactions, []);
  const savedPricing = safeGetStorage(STORAGE_KEYS.pricing, null);
  AWADENO.pricing = savedPricing && typeof savedPricing === 'object'
    ? { rules: Array.isArray(savedPricing.rules) ? savedPricing.rules : [], landedCostAllocations: Array.isArray(savedPricing.landedCostAllocations) ? savedPricing.landedCostAllocations : [] }
    : { rules: [], landedCostAllocations: [] };
  const savedContracting = safeGetStorage(STORAGE_KEYS.contracting, null);
  AWADENO.contracting = savedContracting && typeof savedContracting === 'object'
    ? { projects: Array.isArray(savedContracting.projects) ? savedContracting.projects : [] }
    : { projects: [] };
  const savedActivities = safeGetStorage(STORAGE_KEYS.activities, null);
  if (savedActivities && typeof savedActivities === 'object') AWADENO.activities = { ...AWADENO.activities, ...savedActivities };
  AWADENO.costCenters = safeGetStorage(STORAGE_KEYS.costCenters, [
    { id: 'CC-MAIN', code: 'CC-01', name: 'مركز التكلفة الرئيسي', deptCode: 'DEPT-01', glAccountCode: '', warehouseId: 'WH-01', active: true }
  ]);
  AWADENO.departments = safeGetStorage(STORAGE_KEYS.departments, [
    { id: 'DEPT-01', code: 'DEPT-01', name: 'الإدارة العامة والمالية', glAccountCode: '', warehouseId: 'WH-01', costCenterId: 'CC-MAIN', active: true }
  ]);
  const savedMfg = safeGetStorage(STORAGE_KEYS.manufacturing, null);
  AWADENO.manufacturing = (savedMfg && typeof savedMfg === 'object')
    ? { boms: Array.isArray(savedMfg.boms) ? savedMfg.boms : [], workOrders: Array.isArray(savedMfg.workOrders) ? savedMfg.workOrders : [], activeSubTab: savedMfg.activeSubTab || 'boms' }
    : { boms: [], workOrders: [], activeSubTab: 'boms' };
  const savedSec = safeGetStorage(STORAGE_KEYS.sectors, null);
  AWADENO.sectors = (savedSec && typeof savedSec === 'object')
    ? {
        hospitals: Array.isArray(savedSec.hospitals) ? savedSec.hospitals : [],
        pharmacies: Array.isArray(savedSec.pharmacies) ? savedSec.pharmacies : [],
        shops: Array.isArray(savedSec.shops) ? savedSec.shops : [],
        malls: Array.isArray(savedSec.malls) ? savedSec.malls : []
      }
    : { hospitals: [], pharmacies: [], shops: [], malls: [] };
  if (AWADENO.items.length && !AWADENO.itemCardFilters.itemId) {
    AWADENO.itemCardFilters.itemId = AWADENO.items[0].id;
  }
}


if (!AWADENO.backupConfig) {
  AWADENO.backupConfig = {
    autoLocalSnapshot: true,
    autoLocalFileDownload: false,
    autoGoogleDriveSync: true,
    googleDriveWebhookUrl: '',
    lastDeviceBackupAt: '',
    lastDriveBackupAt: '',
    lastDriveStatus: 'READY'
  };
}

try {
  const savedBkpCfg = safeGetStorage('awadeno_backup_config_v1', null);
  if (savedBkpCfg && typeof savedBkpCfg === 'object') {
    AWADENO.backupConfig = { ...AWADENO.backupConfig, ...savedBkpCfg };
  }
} catch (_) {}

function buildFullBackupPayload() {
  return {
    exportedAt: new Date().toISOString(),
    app: 'AWADENO ERP',
    accounts: AWADENO.accounts,
    journalEntries: AWADENO.journalEntries,
    cashVouchers: AWADENO.cashVouchers,
    warehouses: AWADENO.warehouses,
    items: AWADENO.items,
    entities: AWADENO.entities,
    transactions: AWADENO.transactions,
    pricing: AWADENO.pricing,
    contracting: AWADENO.contracting,
    activities: AWADENO.activities,
    manufacturing: AWADENO.manufacturing,
    sectors: AWADENO.sectors,
    systemUsers: AWADENO.systemUsers
  };
}

window.saveBackupSettings = function ({ autoLocalSnapshot, autoLocalFileDownload, autoGoogleDriveSync, googleDriveWebhookUrl }) {
  if (!guardAction('settings_manage', 'إعدادات النسخ الاحتياطي')) return false;
  AWADENO.backupConfig = {
    ...AWADENO.backupConfig,
    autoLocalSnapshot: Boolean(autoLocalSnapshot),
    autoLocalFileDownload: Boolean(autoLocalFileDownload),
    autoGoogleDriveSync: Boolean(autoGoogleDriveSync),
    googleDriveWebhookUrl: String(googleDriveWebhookUrl || '').trim()
  };
  safeSetStorage('awadeno_backup_config_v1', AWADENO.backupConfig);
  renderApp();
  alert(AWADENO.lang === 'ar' ? '✅ تم حفظ إعدادات النسخ الاحتياطي للجهاز وجوجل درايف.' : '✅ Backup settings saved.');
  return true;
};

window.syncBackupToGoogleDriveNow = async function (showAlert = false) {
  const cfg = AWADENO.backupConfig || {};
  const url = String(cfg.googleDriveWebhookUrl || '').trim();
  const payload = buildFullBackupPayload();

  if (!url) {
    AWADENO.backupConfig.lastDriveStatus = 'NO_URL';
    if (showAlert) {
      alert(AWADENO.lang === 'ar'
        ? 'يرجى إدخال رابط Google Drive (Apps Script / Webhook URL) أولاً في الإعدادات.'
        : 'Please enter a Google Drive webhook/Apps Script URL first.');
    }
    return false;
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: 'AWADENO_ERP_AUTO_BACKUP',
        fileName: `AWADENO_Drive_Backup_${new Date().toISOString().slice(0, 10)}.json`,
        backup: payload
      })
    });
    AWADENO.backupConfig.lastDriveBackupAt = new Date().toLocaleString();
    AWADENO.backupConfig.lastDriveStatus = 'SENT';
    safeSetStorage('awadeno_backup_config_v1', AWADENO.backupConfig);
    if (showAlert) {
      alert(AWADENO.lang === 'ar' ? '☁️ تم إرسال النسخة الاحتياطية إلى جوجل درايف بنجاح.' : '☁️ Backup sent to Google Drive.');
    }
    return Boolean(res);
  } catch (err) {
    AWADENO.backupConfig.lastDriveStatus = 'ERROR';
    if (showAlert) {
      alert((AWADENO.lang === 'ar' ? 'تعذر الإرسال إلى جوجل درايف: ' : 'Drive sync failed: ') + String(err?.message || err));
    }
    return false;
  }
};

function runAutoBackupsAfterSave() {
  const cfg = AWADENO.backupConfig || {};
  const payload = buildFullBackupPayload();

  if (cfg.autoLocalSnapshot !== false) {
    try {
      localStorage.setItem('awadeno_latest_device_backup_v1', JSON.stringify(payload));
      AWADENO.backupConfig.lastDeviceBackupAt = new Date().toLocaleString();
      safeSetStorage('awadeno_backup_config_v1', AWADENO.backupConfig);
    } catch (_) {}
  }

  if (cfg.autoLocalFileDownload && typeof window.downloadJsonBackup === 'function') {
    try { window.downloadJsonBackup(); } catch (_) {}
  }

  if (cfg.autoGoogleDriveSync !== false && cfg.googleDriveWebhookUrl) {
    window.syncBackupToGoogleDriveNow(false).catch(() => {});
  }
}


/* =========================================================
   OFFLINE-FIRST RESILIENCE, SERVICE WORKER & AUTO-SYNC QUEUE
   ========================================================= */

if (!AWADENO.offlineState) {
  AWADENO.offlineState = {
    isOnline: typeof navigator !== 'undefined' ? Boolean(navigator.onLine) : true,
    pendingSyncCount: 0,
    lastOfflineNoticeAt: null,
    swRegistered: false
  };
}

window.registerAwadenoServiceWorker = function () {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return;
  }
  try {
    const swCode = `
      const CACHE_NAME = 'awadeno-erp-offline-v1';
      self.addEventListener('install', (event) => {
        self.skipWaiting();
        event.waitUntil(
          caches.open(CACHE_NAME).then((cache) => cache.addAll(['./']).catch(() => {}))
        );
      });
      self.addEventListener('activate', (event) => {
        event.waitUntil(
          caches.keys().then((keys) => Promise.all(
            keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
          )).then(() => self.clients.claim())
        );
      });
      self.addEventListener('fetch', (event) => {
        if (event.request.method !== 'GET') return;
        const url = new URL(event.request.url);
        if (url.origin !== self.location.origin) return;
        event.respondWith(
          caches.match(event.request).then((cached) => {
            const netFetch = fetch(event.request).then((resp) => {
              if (resp && resp.status === 200) {
                const copy = resp.clone();
                caches.open(CACHE_NAME).then((c) => c.put(event.request, copy)).catch(() => {});
              }
              return resp;
            }).catch(() => cached);
            return cached || netFetch;
          })
        );
      });
    `;
    const blob = new Blob([swCode], { type: 'application/javascript' });
    const swUrl = URL.createObjectURL(blob);
    navigator.serviceWorker.register(swUrl, { scope: './' }).then(() => {
      AWADENO.offlineState.swRegistered = true;
    }).catch(() => {});
  } catch (_) {}
};

function markPendingCloudSync(pending = true) {
  AWADENO.offlineState.pendingSyncCount = pending ? (Number(AWADENO.offlineState.pendingSyncCount || 0) + 1) : 0;
  safeSetStorage('awadeno_pending_sync_v1', {
    pending: Boolean(pending),
    count: AWADENO.offlineState.pendingSyncCount,
    updatedAt: new Date().toISOString()
  });
}

window.flushOfflineSyncQueueWhenOnline = async function () {
  const isOnlineNow = typeof navigator !== 'undefined' ? Boolean(navigator.onLine) : true;
  AWADENO.offlineState.isOnline = isOnlineNow;
  if (!isOnlineNow) return false;

  const q = safeGetStorage('awadeno_pending_sync_v1', { pending: false });
  if (!q?.pending) return true;

  try {
    if (typeof window.pushSnapshotToSupabase === 'function') {
      await window.pushSnapshotToSupabase(false);
    }
    if (AWADENO.backupConfig?.autoGoogleDriveSync !== false && AWADENO.backupConfig?.googleDriveWebhookUrl && typeof window.syncBackupToGoogleDriveNow === 'function') {
      await window.syncBackupToGoogleDriveNow(false).catch(() => {});
    }
    markPendingCloudSync(false);
    renderApp();
    return true;
  } catch (_) {
    return false;
  }
};

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    AWADENO.offlineState.isOnline = true;
    window.flushOfflineSyncQueueWhenOnline();
  });
  window.addEventListener('offline', () => {
    AWADENO.offlineState.isOnline = false;
    AWADENO.offlineState.lastOfflineNoticeAt = new Date().toLocaleTimeString();
    renderApp();
  });
}

window.exportStandaloneOfflinePackage = function () {
  if (!guardAction('settings_manage', 'تصدير حزمة الأوف لاين')) return;
  const snapshot = buildFullBackupPayload();
  const htmlDoc = `<!DOCTYPE html>
<html lang="${AWADENO.lang === 'en' ? 'en' : 'ar'}" dir="${AWADENO.lang === 'en' ? 'ltr' : 'rtl'}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>AWADENO ERP — Offline Snapshot</title>
<style>
 body { font-family: 'Segoe UI', Tahoma, sans-serif; margin: 20px; background: #060d1f; color: #f1f5f9; }
 .box { max-width: 780px; margin: 0 auto; background: #0c1936; border: 1px solid #1e3a6e; border-radius: 12px; padding: 20px; }
 .btn { padding: 10px 16px; border-radius: 8px; border: none; background: #38bdf8; color: #060d1f; font-weight: 700; cursor: pointer; }
 pre { background: #060d1f; border: 1px solid #1e3a6e; border-radius: 8px; padding: 12px; max-height: 360px; overflow: auto; font-size: 0.78rem; }
</style>
</head>
<body>
<div class="box">
 <h2>📦 AWADENO ERP — نسخة بيانات أوف لاين محفوظة</h2>
 <p>تاريخ التصدير: ${escHtml(snapshot.exportedAt)}</p>
 <button class="btn" onclick="downloadSnapshot()">💾 تحميل ملف النسخة (.json)</button>
 <pre id="raw-json">${escHtml(JSON.stringify(snapshot, null, 2))}</pre>
</div>
<script>
 function downloadSnapshot() {
   const txt = document.getElementById('raw-json').textContent;
   const blob = new Blob([txt], { type: 'application/json' });
   const url = URL.createObjectURL(blob);
   const a = document.createElement('a');
   a.href = url;
   a.download = 'AWADENO_Offline_Data_' + new Date().toISOString().slice(0, 10) + '.json';
   a.click();
   URL.revokeObjectURL(url);
 }
</script>
</body>
</html>`;
  const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `AWADENO_Offline_Bundle_${new Date().toISOString().slice(0, 10)}.html`;
  a.click();
  URL.revokeObjectURL(url);
};

function persistAllData() {
  safeSetStorage(STORAGE_KEYS.accounts, AWADENO.accounts);
  safeSetStorage(STORAGE_KEYS.entries, AWADENO.journalEntries);
  safeSetStorage(STORAGE_KEYS.vouchers, AWADENO.cashVouchers);
  safeSetStorage(STORAGE_KEYS.warehouses, AWADENO.warehouses);
  safeSetStorage(STORAGE_KEYS.items, AWADENO.items);
  safeSetStorage(STORAGE_KEYS.entities, AWADENO.entities);
  safeSetStorage(STORAGE_KEYS.transactions, AWADENO.transactions);
  safeSetStorage(STORAGE_KEYS.pricing, AWADENO.pricing);
  safeSetStorage(STORAGE_KEYS.contracting, AWADENO.contracting);
  safeSetStorage(STORAGE_KEYS.activities, AWADENO.activities);
  safeSetStorage(STORAGE_KEYS.manufacturing, AWADENO.manufacturing);
  safeSetStorage(STORAGE_KEYS.sectors, AWADENO.sectors);
  safeSetStorage(STORAGE_KEYS.costCenters, AWADENO.costCenters);
  safeSetStorage(STORAGE_KEYS.departments, AWADENO.departments);
  runAutoBackupsAfterSave();
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    markPendingCloudSync(true);
  } else {
    pushSnapshotToSupabase(false);
  }
}

window.pushSnapshotToSupabase = async function (showAlert = false) {
  if (showAlert && !guardAction('sync', 'المزامنة السحابية')) return;
  if (!supabaseClient || typeof supabaseClient.from !== 'function') {
    AWADENO.syncStatus.state = 'LOCAL';
    AWADENO.syncStatus.message = 'وضع محلي فقط';
    return;
  }
  AWADENO.syncStatus.state = 'SYNCING';
  try {
    const { error } = await supabaseClient.from('awadeno_erp_state').upsert({
      id: 'default_workspace',
      updated_at: new Date().toISOString(),
      payload: {
        accounts: AWADENO.accounts,
        journalEntries: AWADENO.journalEntries,
        cashVouchers: AWADENO.cashVouchers,
        warehouses: AWADENO.warehouses,
        items: AWADENO.items,
        entities: AWADENO.entities,
        transactions: AWADENO.transactions,
        pricing: AWADENO.pricing,
        contracting: AWADENO.contracting,
        activities: AWADENO.activities
      }
    }, { onConflict: 'id' });

    if (error) {
      AWADENO.syncStatus.state = 'LOCAL';
      AWADENO.syncStatus.message = error.message;
      if (showAlert) alert('تنبيه: ' + error.message);
    } else {
      AWADENO.syncStatus.state = 'SYNCED';
      AWADENO.syncStatus.lastSyncAt = new Date().toLocaleTimeString();
      AWADENO.syncStatus.message = 'متزامن مع Supabase';
      if (showAlert) alert('✅ تمت المزامنة مع Supabase بنجاح.');
    }
  } catch (err) {
    AWADENO.syncStatus.state = 'LOCAL';
    AWADENO.syncStatus.message = String(err?.message || err);
  }
};

window.pullSnapshotFromSupabase = async function (showAlert = false) {
  if (!supabaseClient || typeof supabaseClient.from !== 'function') return;
  try {
    // On automatic background startup pull, never overwrite existing local data unless explicitly requested by user
    const hasLocalRecords = (AWADENO.transactions && AWADENO.transactions.length > 0)
      || (AWADENO.journalEntries && AWADENO.journalEntries.length > 0)
      || (AWADENO.cashVouchers && AWADENO.cashVouchers.length > 0)
      || (AWADENO.items && AWADENO.items.length > 0)
      || (AWADENO.entities && AWADENO.entities.length > 0);
    if (!showAlert && hasLocalRecords) {
      AWADENO.syncStatus.state = 'LOCAL_PROTECTED';
      return;
    }
    const { data, error } = await supabaseClient
      .from('awadeno_erp_state')
      .select('payload')
      .eq('id', 'default_workspace')
      .maybeSingle();
    if (!error && data?.payload) {
      const p = data.payload;
      const remoteHasData = (Array.isArray(p.transactions) && p.transactions.length > 0)
        || (Array.isArray(p.journalEntries) && p.journalEntries.length > 0)
        || (Array.isArray(p.cashVouchers) && p.cashVouchers.length > 0)
        || (Array.isArray(p.items) && p.items.length > 0);
      if (!showAlert && !remoteHasData) return;

      if (Array.isArray(p.accounts) && p.accounts.length) AWADENO.accounts = p.accounts;
      if (Array.isArray(p.journalEntries)) AWADENO.journalEntries = p.journalEntries;
      if (Array.isArray(p.cashVouchers)) AWADENO.cashVouchers = p.cashVouchers;
      if (Array.isArray(p.warehouses) && p.warehouses.length) AWADENO.warehouses = p.warehouses;
      if (Array.isArray(p.items)) AWADENO.items = p.items;
      if (Array.isArray(p.entities)) AWADENO.entities = p.entities;
      if (Array.isArray(p.transactions)) AWADENO.transactions = p.transactions;
      if (p.pricing && typeof p.pricing === 'object') AWADENO.pricing = { rules: Array.isArray(p.pricing.rules) ? p.pricing.rules : [], landedCostAllocations: Array.isArray(p.pricing.landedCostAllocations) ? p.pricing.landedCostAllocations : [] };
      if (p.contracting && typeof p.contracting === 'object') AWADENO.contracting = { projects: Array.isArray(p.contracting.projects) ? p.contracting.projects : [] };
      if (p.activities && typeof p.activities === 'object') AWADENO.activities = { ...AWADENO.activities, ...p.activities };
      persistAllData();
      AWADENO.syncStatus.state = 'SYNCED';
      AWADENO.syncStatus.lastSyncAt = new Date().toLocaleTimeString();
      renderApp();
      if (showAlert) alert('✅ تم سحب البيانات من Supabase.');
    }
  } catch (_) {}
};

function postJournalEntry({ sourceId, sourceType, date, reference, description, lines }) {
  AWADENO.journalEntries = AWADENO.journalEntries.filter((je) => je.sourceId !== sourceId);

  const validLines = lines
    .map((l) => ({
      accountCode: String(l.accountCode),
      debit: Number(Number(l.debit || 0).toFixed(2)),
      credit: Number(Number(l.credit || 0).toFixed(2)),
      memo: l.memo || description
    }))
    .filter((l) => l.debit > 0 || l.credit > 0);

  if (!validLines.length) return null;

  const totalDebit = validLines.reduce((s, l) => s + l.debit, 0);
  const totalCredit = validLines.reduce((s, l) => s + l.credit, 0);
  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    throw new Error(`Unbalanced Journal Entry (${totalDebit} != ${totalCredit})`);
  }

  const entry = {
    id: uid('JE'),
    entryNo: `JE-${String(AWADENO.journalEntries.length + 1).padStart(5, '0')}`,
    sourceId,
    sourceType,
    date,
    reference: reference || sourceId,
    description,
    lines: validLines,
    totalDebit,
    totalCredit
  };

  AWADENO.journalEntries.push(entry);
  return entry;
}

function deleteJournalBySource(sourceId) {
  AWADENO.journalEntries = AWADENO.journalEntries.filter((je) => je.sourceId !== sourceId);
}

/* =========================================================
   FINANCIAL ANALYTICS: TRIAL BALANCE, P&L, BALANCE SHEET, CASH FLOWS
   ========================================================= */

function getAllAccountBalances() {
  const map = {};
  AWADENO.accounts.forEach((acc) => {
    const isDebitNormal = acc.normal_balance === 'DEBIT';
    let debitTotal = isDebitNormal ? Number(acc.opening_balance || 0) : 0;
    let creditTotal = !isDebitNormal ? Number(acc.opening_balance || 0) : 0;

    AWADENO.journalEntries.forEach((je) => {
      je.lines.forEach((l) => {
        if (String(l.accountCode) === String(acc.code)) {
          debitTotal += Number(l.debit || 0);
          creditTotal += Number(l.credit || 0);
        }
      });
    });

    const netBalance = isDebitNormal ? (debitTotal - creditTotal) : (creditTotal - debitTotal);
    map[acc.code] = { ...acc, debitTotal, creditTotal, netBalance };
  });
  return map;
}

function getAccountBalancesForRange({ fromDate = null, toDate = null, includeOpening = true } = {}) {
  const map = {};
  AWADENO.accounts.forEach((acc) => {
    const isDebitNormal = acc.normal_balance === 'DEBIT';
    let debitTotal = (includeOpening && isDebitNormal) ? Number(acc.opening_balance || 0) : 0;
    let creditTotal = (includeOpening && !isDebitNormal) ? Number(acc.opening_balance || 0) : 0;

    AWADENO.journalEntries.forEach((je) => {
      if (fromDate && je.date < fromDate) return;
      if (toDate && je.date > toDate) return;
      je.lines.forEach((l) => {
        if (String(l.accountCode) === String(acc.code)) {
          debitTotal += Number(l.debit || 0);
          creditTotal += Number(l.credit || 0);
        }
      });
    });

    const netBalance = isDebitNormal ? (debitTotal - creditTotal) : (creditTotal - debitTotal);
    map[acc.code] = { ...acc, debitTotal, creditTotal, netBalance };
  });
  return map;
}

function classifyIncomeAccountRole(acc) {
  const code = String(acc?.code || '').trim();
  const normAr = typeof normalizeAccountMatchText === 'function'
    ? normalizeAccountMatchText(acc?.name_ar)
    : String(acc?.name_ar || '').toLowerCase();
  const normEn = typeof normalizeAccountMatchText === 'function'
    ? normalizeAccountMatchText(acc?.name_en)
    : String(acc?.name_en || '').toLowerCase();
  const text = `${normAr} ${normEn}`;

  const salesRevCode = typeof resolveAccountByRole === 'function' ? resolveAccountByRole('SALES_REV') : '4101';
  const salesRetCode = typeof resolveAccountByRole === 'function' ? resolveAccountByRole('SALES_RETURN') : '4102';
  const cogsCode = typeof resolveAccountByRole === 'function' ? resolveAccountByRole('COGS') : '5101';

  if (acc?.category === 'REVENUE') {
    if (
      code === salesRevCode ||
      code === salesRetCode ||
      code === '4101' ||
      code === '4102' ||
      text.includes('مبيعات') ||
      text.includes('sales')
    ) {
      return 'SALES_REVENUE';
    }
    return 'OTHER_REVENUE';
  }

  if (acc?.category === 'EXPENSE') {
    if (
      code === cogsCode ||
      code === '5101' ||
      text.includes('تكلفه البضاعه المباعه') ||
      text.includes('تكلفه المبيعات') ||
      text.includes('تكلفه بضاعه') ||
      text.includes('cogs') ||
      text.includes('cost of goods')
    ) {
      return 'COGS';
    }
    return 'OPERATING_EXPENSE';
  }

  return 'OTHER';
}

function isLeafAccountForStatement(acc, allAccounts) {
  const code = String(acc?.code || '').trim();
  if (!code) return false;
  if (acc?.isHeader) return false;
  return !allAccounts.some((other) => String(other?.parentCode || '').trim() === code);
}

function computeIncomeStatement(opts = null) {
  const filters = opts || AWADENO.incomeFilters || { mode: 'ALL' };
  let fromDate = null;
  let toDate = null;
  let includeOpening = true;

  if (filters.mode === 'PERIOD') {
    fromDate = filters.fromDate || null;
    toDate = filters.toDate || null;
    includeOpening = !fromDate;
  } else if (filters.mode === 'AS_OF') {
    fromDate = null;
    toDate = filters.asOfDate || null;
    includeOpening = true;
  }

  const balances = getAccountBalancesForRange({ fromDate, toDate, includeOpening });
  const allAccounts = AWADENO.accounts || [];
  const leafAccounts = allAccounts.filter((a) => isLeafAccountForStatement(a, allAccounts));
  const statementAccounts = leafAccounts.length
    ? leafAccounts
    : allAccounts.filter((a) => !a.isHeader);

  const revAccounts = statementAccounts.filter((a) => a.category === 'REVENUE');
  const expAccounts = statementAccounts.filter((a) => a.category === 'EXPENSE');

  let netSales = 0;
  let otherRevenues = 0;
  const revRows = revAccounts.map((a) => {
    const bal = Number(balances[a.code]?.netBalance || 0);
    const signedEffect = Number((a.normal_balance === 'CREDIT' ? bal : -bal).toFixed(2));
    const role = classifyIncomeAccountRole(a);
    if (role === 'SALES_REVENUE') netSales += signedEffect;
    else otherRevenues += signedEffect;
    return { ...a, amount: signedEffect, incomeRole: role };
  });

  let cogs = 0;
  let operatingExpenses = 0;
  const expRows = expAccounts.map((a) => {
    const bal = Number(balances[a.code]?.netBalance || 0);
    const signedExp = Number((a.normal_balance === 'DEBIT' ? bal : -bal).toFixed(2));
    const role = classifyIncomeAccountRole(a);
    if (role === 'COGS') cogs += signedExp;
    else operatingExpenses += signedExp;
    return { ...a, amount: signedExp, incomeRole: role };
  });

  netSales = Number(netSales.toFixed(2));
  otherRevenues = Number(otherRevenues.toFixed(2));
  cogs = Number(cogs.toFixed(2));
  operatingExpenses = Number(operatingExpenses.toFixed(2));

  const grossProfit = Number((netSales - cogs).toFixed(2));
  const netProfit = Number((grossProfit + otherRevenues - operatingExpenses).toFixed(2));

  return { revRows, expRows, netSales, cogs, grossProfit, otherRevenues, operatingExpenses, netProfit, fromDate, toDate, mode: filters.mode };
}

function computeBalanceSheet() {
  const balances = getAllAccountBalances();
  const pnl = computeIncomeStatement({ mode: 'ALL' });

  const assets = AWADENO.accounts.filter((a) => a.category === 'ASSET').map((a) => ({ ...a, balance: balances[a.code]?.netBalance || 0 }));
  const liabilities = AWADENO.accounts.filter((a) => a.category === 'LIABILITY').map((a) => ({ ...a, balance: balances[a.code]?.netBalance || 0 }));
  const equity = AWADENO.accounts.filter((a) => a.category === 'EQUITY').map((a) => ({ ...a, balance: balances[a.code]?.netBalance || 0 }));

  const totalAssets = Number(assets.reduce((s, a) => s + a.balance, 0).toFixed(2));
  const totalLiabilities = Number(liabilities.reduce((s, l) => s + l.balance, 0).toFixed(2));
  const totalBaseEquity = Number(equity.reduce((s, e) => s + e.balance, 0).toFixed(2));
  const totalEquityWithNetIncome = Number((totalBaseEquity + pnl.netProfit).toFixed(2));
  const totalLiabAndEquity = Number((totalLiabilities + totalEquityWithNetIncome).toFixed(2));

  return {
    assets, liabilities, equity,
    netCurrentPeriodIncome: pnl.netProfit,
    totalAssets, totalLiabilities, totalEquityWithNetIncome, totalLiabAndEquity,
    isBalanced: Math.abs(totalAssets - totalLiabAndEquity) < 0.01
  };
}

function classifyActivityByContraAccount(contraCode) {
  const acc = AWADENO.accounts.find((a) => String(a.code) === String(contraCode));
  if (!acc) return 'OPERATING';
  if (acc.cash_flow_type === 'INVESTING' || String(acc.code).startsWith('12')) return 'INVESTING';
  if (acc.cash_flow_type === 'FINANCING' || String(acc.code).startsWith('22') || String(acc.code).startsWith('31')) return 'FINANCING';
  return 'OPERATING';
}

function computeStatementOfCashFlows(fromDate, toDate) {
  const cashAccounts = AWADENO.accounts.filter((a) => isCashAccount(a.code));
  const cashCodes = new Set(cashAccounts.map((a) => String(a.code)));

  let openingCash = cashAccounts.reduce((s, a) => s + Number(a.opening_balance || 0), 0);
  const operatingMap = {};
  const investingMap = {};
  const financingMap = {};

  const sortedEntries = [...AWADENO.journalEntries].sort((a, b) => a.date.localeCompare(b.date));

  sortedEntries.forEach((je) => {
    const cashLines = je.lines.filter((l) => cashCodes.has(String(l.accountCode)));
    if (!cashLines.length) return;

    const netCashChangeInJe = cashLines.reduce((s, l) => s + (Number(l.debit || 0) - Number(l.credit || 0)), 0);

    if (fromDate && je.date < fromDate) {
      openingCash += netCashChangeInJe;
      return;
    }
    if (toDate && je.date > toDate) return;

    const nonCashLines = je.lines.filter((l) => !cashCodes.has(String(l.accountCode)));
    if (!nonCashLines.length) return;

    nonCashLines.forEach((nl) => {
      const code = String(nl.accountCode);
      const inflow = Number(nl.credit || 0);
      const outflow = Number(nl.debit || 0);
      const activity = classifyActivityByContraAccount(code);

      const targetMap = activity === 'INVESTING' ? investingMap : (activity === 'FINANCING' ? financingMap : operatingMap);
      if (!targetMap[code]) {
        targetMap[code] = { accountCode: code, accountName: getAccountName(code), inflow: 0, outflow: 0 };
      }
      targetMap[code].inflow += inflow;
      targetMap[code].outflow += outflow;
    });
  });

  const finalizeSection = (mapObj) => {
    const items = Object.values(mapObj).map((row) => ({ ...row, net: Number((row.inflow - row.outflow).toFixed(2)) }));
    const totalInflow = items.reduce((s, r) => s + r.inflow, 0);
    const totalOutflow = items.reduce((s, r) => s + r.outflow, 0);
    const netCash = Number((totalInflow - totalOutflow).toFixed(2));
    return { items, totalInflow, totalOutflow, netCash };
  };

  const operating = finalizeSection(operatingMap);
  const investing = finalizeSection(investingMap);
  const financing = finalizeSection(financingMap);

  const netChangeInCash = Number((operating.netCash + investing.netCash + financing.netCash).toFixed(2));
  const closingCash = Number((openingCash + netChangeInCash).toFixed(2));

  return {
    fromDate, toDate,
    operating, investing, financing,
    openingCash: Number(openingCash.toFixed(2)),
    netChangeInCash, closingCash
  };
}

function computeAccountStatement(accountCode, fromDate, toDate) {
  const acc = AWADENO.accounts.find((a) => String(a.code) === String(accountCode));
  if (!acc) return null;

  const isDebitNormal = acc.normal_balance === 'DEBIT';
  const baseOpening = Number(acc.opening_balance || 0);

  const allLines = [];
  AWADENO.journalEntries.forEach((je) => {
    je.lines.forEach((line) => {
      if (String(line.accountCode) === String(accountCode)) {
        allLines.push({
          date: je.date,
          entryNo: je.entryNo,
          reference: je.reference || je.sourceId,
          description: line.memo || je.description,
          debit: Number(line.debit || 0),
          credit: Number(line.credit || 0)
        });
      }
    });
  });

  allLines.sort((a, b) => a.date.localeCompare(b.date) || a.entryNo.localeCompare(b.entryNo));

  let openingBalance = baseOpening;
  const periodMovements = [];
  let periodDebit = 0;
  let periodCredit = 0;

  allLines.forEach((row) => {
    const netDelta = isDebitNormal ? (row.debit - row.credit) : (row.credit - row.debit);
    if (fromDate && row.date < fromDate) {
      openingBalance += netDelta;
    } else if (!toDate || row.date <= toDate) {
      periodDebit += row.debit;
      periodCredit += row.credit;
      periodMovements.push({ ...row, netDelta });
    }
  });

  let running = openingBalance;
  const rowsWithRunning = periodMovements.map((m) => {
    running += m.netDelta;
    return { ...m, runningBalance: running };
  });

  return { account: acc, openingBalance, periodDebit, periodCredit, closingBalance: running, movements: rowsWithRunning };
}

/* =========================================================
   WAREHOUSES, VOUCHERS, MANUAL JOURNALS & DOC CYCLES
   ========================================================= */

window.saveWarehouseRecord = function (whData) {
  if (!guardAction(whData.id ? 'edit' : 'create', whData.id ? 'تعديل مخزن' : 'إضافة مخزن')) return false;
  const code = String(whData.code || '').trim();
  const name = String(whData.name || '').trim();
  const location = String(whData.location || '').trim() || 'الفرع الرئيسي';
  const glAccountCode = String(whData.glAccountCode || '').trim();
  const departmentId = String(whData.departmentId || '').trim();
  const costCenterId = String(whData.costCenterId || '').trim();
  if (!code || !name) return alert('يرجى إدخال كود واسم المخزن.');

  let savedWh;
  if (whData.id) {
    const idx = AWADENO.warehouses.findIndex((w) => w.id === whData.id);
    if (idx >= 0) {
      AWADENO.warehouses[idx] = { ...AWADENO.warehouses[idx], code, name, location, glAccountCode, departmentId, costCenterId };
      savedWh = AWADENO.warehouses[idx];
    }
  }
  if (!savedWh) {
    savedWh = { id: uid('WH'), code, name, location, glAccountCode, departmentId, costCenterId };
    AWADENO.warehouses.push(savedWh);
  }
  persistAllData();
  renderApp();
  return true;
};

window.deleteWarehouseRecord = function (id) { if (!guardAction('delete', 'حذف مخزن') || !guardPostSaveMutation('delete', 'حذف مخزن بعد التسجيل')) return;
  if (AWADENO.warehouses.length <= 1) return alert('يجب الإبقاء على مخزن واحد على الأقل.');
  if (AWADENO.transactions.some((tx) => tx.warehouseId === id)) return alert('لا يمكن حذف مخزن مرتبط بحركات مخزنية.');
  if (!confirm('تأكيد حذف المخزن؟')) return;
  AWADENO.warehouses = AWADENO.warehouses.filter((w) => w.id !== id);
  persistAllData();
  renderApp();
};



function normalizeAccountMatchText(str) {
  return String(str || '')
    .replace(/[أإآا]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[()\-—–_/\|.,،:؛"'`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function resolveAccountByRole(roleKey, explicitCode = '') {
  const exp = String(explicitCode || '').trim();
  const accounts = AWADENO.accounts || [];
  if (exp && accounts.some((a) => String(a.code) === exp)) return exp;

  const roleSpecs = {
    SALES_REV: {
      fallbackCode: '4101',
      labelAr: 'إيراد المبيعات',
      keywords: ['ايراد المبيعات', 'ايرادات المبيعات', 'المبيعات', 'مبيعات', 'sales revenue', 'sales']
    },
    SALES_RETURN: {
      fallbackCode: '4102',
      labelAr: 'مردودات المبيعات',
      keywords: ['مردودات المبيعات', 'مردود مبيعات', 'مرتجع مبيعات', 'sales return']
    },
    COGS: {
      fallbackCode: '5101',
      labelAr: 'تكلفة البضاعة المباعة (تكلفة المبيعات)',
      keywords: ['تكلفه البضاعه المباعه', 'تكلفه المبيعات', 'تكلفه بضاعه', 'cost of goods', 'cogs']
    },
    SALES_DISC: {
      fallbackCode: '5102',
      labelAr: 'الخصم المسموح به',
      keywords: ['الخصم المسموح به', 'خصم مسموح', 'خصم مبيعات', 'discount allowed']
    },
    VAT_OUT: {
      fallbackCode: '2102',
      labelAr: 'ضريبة القيمة المضافة مخرجات',
      keywords: ['ضريبه القيمه المضافه مخرجات', 'ضريبه مخرجات', 'قيمه مضافه مخرجات', 'ضريبه القيمه المضافه', 'vat output', 'vat payable']
    },
    VAT_IN: {
      fallbackCode: '1105',
      labelAr: 'ضريبة القيمة المضافة مدخلات',
      keywords: ['ضريبه القيمه المضافه مدخلات', 'ضريبه مدخلات', 'قيمه مضافه مدخلات', 'ضريبه القيمه المضافه', 'vat input']
    },
    WHT: {
      fallbackCode: '2103',
      labelAr: 'ضريبة الخصم والتحصيل (منبع)',
      keywords: ['خصم وتحصيل', 'ضريبه منبع', 'منبع', 'خصم ضريبه', 'مصلحه الضرائب', 'ضرائب خصم', 'withholding', 'wht']
    },
    STOCK_IN_CONTRA: {
      fallbackCode: '4104',
      labelAr: 'تسويات / إضافات مخزنية',
      keywords: ['تسويات مخزنيه', 'اضافات مخزنيه', 'ايرادات اخري', 'تسويه مخزون', 'inventory adjustment']
    },
    STOCK_OUT_CONTRA: {
      fallbackCode: '5103',
      labelAr: 'مصروفات تشغيلية / منصرف مخزني',
      keywords: ['منصرف مخزني', 'مصروفات تشغيليه', 'مصروفات عموميه', 'مصروفات اداريه', 'operating expense']
    },
    CUSTOMERS: {
      fallbackCode: '1103',
      labelAr: 'العملاء والمدينون',
      keywords: ['العملاء', 'عملاء', 'مدينون', 'customers', 'receivable']
    },
    SUPPLIERS: {
      fallbackCode: '2101',
      labelAr: 'الموردون والدائنون',
      keywords: ['الموردون', 'الموردين', 'موردين', 'موردون', 'دائنون', 'suppliers', 'payable']
    },
    INVENTORY: {
      fallbackCode: '1104',
      labelAr: 'المخزون السلعي / المخازن',
      keywords: ['المخزون', 'المخازن', 'مخازن', 'مخزون', 'inventory']
    }
  };

  const spec = roleSpecs[roleKey];
  if (!spec) return exp;

  const reversed = [...accounts].reverse();
  const normKeywords = spec.keywords.map((k) => normalizeAccountMatchText(k)).filter(Boolean);

  for (const kw of normKeywords) {
    const exactMatch = reversed.find((a) => normalizeAccountMatchText(a.name_ar) === kw || normalizeAccountMatchText(a.name_en) === kw);
    if (exactMatch) return String(exactMatch.code);
  }
  for (const kw of normKeywords) {
    const containsMatch = reversed.find((a) => {
      const arN = normalizeAccountMatchText(a.name_ar);
      const enN = normalizeAccountMatchText(a.name_en);
      return arN.includes(kw) || enN.includes(kw);
    });
    if (containsMatch) return String(containsMatch.code);
  }

  if (accounts.some((a) => String(a.code) === spec.fallbackCode)) {
    return spec.fallbackCode;
  }

  return `UNCONFIGURED::${spec.labelAr}`;
}

function formatMissingAccountNames(items) {
  return [...new Set((items || []).map((item) => {
    const s = String(item || '').trim();
    if (s.startsWith('UNCONFIGURED::')) {
      return s.replace('UNCONFIGURED::', '');
    }
    if (s.startsWith('WH_UNCONFIGURED::')) {
      return `حساب مخزن: ${s.replace('WH_UNCONFIGURED::', '')}`;
    }
    if (s.startsWith('ENT_UNCONFIGURED::')) {
      return `حساب الجهة: ${s.replace('ENT_UNCONFIGURED::', '')}`;
    }
    const acc = (AWADENO.accounts || []).find((a) => String(a.code) === s);
    if (acc) return `${AWADENO.lang === 'ar' ? acc.name_ar : acc.name_en}`;
    return s;
  }).filter(Boolean))];
}

function getUncodedAccounts(codes) {
  const existingCodes = new Set(AWADENO.accounts.map((a) => String(a.code).trim()));
  return [...new Set((codes || []).map((c) => String(c || '').trim()).filter((c) => {
    if (!c) return false;
    if (c.startsWith('UNCONFIGURED::') || c.startsWith('WH_UNCONFIGURED::') || c.startsWith('ENT_UNCONFIGURED::')) return true;
    return !existingCodes.has(c);
  }))];
}

window.saveCashVoucher = function (voucherData) {
  if (voucherData.id && !guardPostSaveMutation('edit', 'تعديل سند نقدي بعد التسجيل')) return false;
  if (!guardAction(voucherData.id ? 'edit' : 'create', voucherData.id ? 'تعديل سند نقدي' : 'تسجيل سند نقدي')) return false;
  if (!guardAction('approve', 'اعتماد وترحيل السند النقدي')) return false;
  const isEdit = Boolean(voucherData.id);
  const id = voucherData.id || uid('VCH');
  const type = voucherData.type;
  const date = voucherData.date || new Date().toISOString().slice(0, 10);
  const treasuryAccount = String(voucherData.treasuryAccount || '').trim();
  const notes = String(voucherData.notes || '').trim();

  const rawLines = Array.isArray(voucherData.vchLines) && voucherData.vchLines.length
    ? voucherData.vchLines
    : [{ contraAccount: voucherData.contraAccount, amount: voucherData.amount, memo: notes }];

  const cleanVchLines = rawLines
    .map((ln) => ({
      contraAccount: String(ln.contraAccount || '').trim(),
      amount: Number(ln.amount || 0),
      memo: String(ln.memo || '').trim()
    }))
    .filter((ln) => ln.contraAccount && ln.amount > 0);

  if (!treasuryAccount || !cleanVchLines.length) {
    return alert('يرجى اختيار حساب الخزينة/البنك وإدخال بند واحد على الأقل بمبلغ أكبر من صفر.');
  }
  if (cleanVchLines.some((ln) => ln.contraAccount === treasuryAccount)) {
    return alert('لا يمكن أن يكون حساب الخزينة والحساب المقابل نفس الحساب.');
  }
  const missingVchAccs = getUncodedAccounts([treasuryAccount, ...cleanVchLines.map((l) => l.contraAccount)]);
  if (missingVchAccs.length) {
    alert(`⛔ تم إيقاف تسجيل السند: الحسابات التالية غير مكودة في دليل الحسابات ويجب تكويدها أولًا بأي كود تختاره:\n• ${formatMissingAccountNames(missingVchAccs).join('\n• ')}`);
    return false;
  }

  const totalAmount = Number(cleanVchLines.reduce((s, l) => s + l.amount, 0).toFixed(2));

  // Guardrail: prevent cash payment when treasury/cash balance is 0 or insufficient
  const profForCashGuard = getCurrentUserProfile();
  const enforceZeroCashGuard = profForCashGuard ? (profForCashGuard.actions?.prevent_zero_cash_out !== false) : true;
  if (enforceZeroCashGuard && type === 'CASH_PAYMENT') {
    const allBals = getAllAccountBalances();
    let availCash = Number(allBals[treasuryAccount]?.netBalance || 0);
    if (isEdit) {
      const oldV = AWADENO.cashVouchers.find((v) => v.id === id);
      if (oldV && oldV.type === 'CASH_PAYMENT' && String(oldV.treasuryAccount) === String(treasuryAccount)) {
        availCash += Number(oldV.amount || 0);
      }
    }
    if (availCash <= 0 || totalAmount > availCash + 0.01) {
      alert(AWADENO.lang === 'ar'
        ? `⛔ تم إيقاف سند الصرف: رصيد الخزينة/البنك (${getAccountName(treasuryAccount)}) = ${fmtNum(Math.max(0, availCash), 2)} EGP ولا يكفي لصرف مبلغ ${fmtNum(totalAmount, 2)} EGP.`
        : `⛔ Blocked: Treasury/Cash balance (${getAccountName(treasuryAccount)}) is ${fmtNum(Math.max(0, availCash), 2)} EGP, insufficient for ${fmtNum(totalAmount, 2)} EGP.`);
      return false;
    }
  }
  const primaryContra = cleanVchLines[0].contraAccount;

  const existingIndex = AWADENO.cashVouchers.findIndex((v) => v.id === id);
  const voucherNo = isEdit && existingIndex >= 0
    ? AWADENO.cashVouchers[existingIndex].voucherNo
    : `${type === 'CASH_RECEIPT' ? 'CRV' : 'CPV'}-${String(AWADENO.cashVouchers.length + 1).padStart(5, '0')}`;

  const linkedDocId = String(voucherData.linkedDocId || '').trim();
  const linkedDoc = linkedDocId ? AWADENO.transactions.find((t) => t.id === linkedDocId) : null;
  const autoNote = linkedDoc
    ? (type === 'CASH_RECEIPT' ? `تحصيل من فاتورة مبيعات ${linkedDoc.docNo}` : `سداد دفعة لفاتورة مشتريات ${linkedDoc.docNo}`)
    : (type === 'CASH_RECEIPT' ? `سند استلام نقدية رقم ${voucherNo}` : `سند صرف نقدية رقم ${voucherNo}`);

  const finalDesc = notes || autoNote;

  const voucherRecord = {
    id, voucherNo, type, date, treasuryAccount,
    contraAccount: primaryContra,
    vchLines: cleanVchLines,
    linkedDocId,
    linkedDocNo: linkedDoc ? linkedDoc.docNo : '',
    amount: totalAmount,
    notes: finalDesc
  };

  if (existingIndex >= 0) AWADENO.cashVouchers[existingIndex] = voucherRecord;
  else AWADENO.cashVouchers.unshift(voucherRecord);

  const journalLines = type === 'CASH_RECEIPT'
    ? [
        { accountCode: treasuryAccount, debit: totalAmount, credit: 0, memo: finalDesc },
        ...cleanVchLines.map((ln) => ({ accountCode: ln.contraAccount, debit: 0, credit: ln.amount, memo: ln.memo || finalDesc }))
      ]
    : [
        ...cleanVchLines.map((ln) => ({ accountCode: ln.contraAccount, debit: ln.amount, credit: 0, memo: ln.memo || finalDesc })),
        { accountCode: treasuryAccount, debit: 0, credit: totalAmount, memo: finalDesc }
      ];

  postJournalEntry({ sourceId: id, sourceType: type, date, reference: voucherNo, description: finalDesc, lines: journalLines });
  persistAllData();
  renderApp();
  setTimeout(() => {
    try { window.openCashVoucherPrintModal(voucherRecord.id); } catch (_) {}
  }, 60);
  return true;
};

window.deleteCashVoucher = function (id) {
  if (!guardAction('delete', 'حذف سند نقدي') || !guardPostSaveMutation('delete', 'حذف سند نقدي بعد التسجيل')) return;
  if (!confirm('هل أنت متأكد من حذف هذا السند النقدي وإلغاء قيده المحاسبي؟')) return;
  AWADENO.cashVouchers = AWADENO.cashVouchers.filter((v) => v.id !== id);
  deleteJournalBySource(id);
  persistAllData();
  renderApp();
};


/* =========================================================
   UNIFIED COSTING & PRICING ENGINE (IMPORT / LOCAL / MFG / TRADE)
   ========================================================= */
const PRICING_ACTIVITIES = [
  ['GENERAL', 'عام / جميع الأنشطة'],
  ['IMPORT_TRADING', 'استيراد وتجارة'],
  ['LOCAL_TRADING', 'شراء محلي وإعادة بيع'],
  ['MANUFACTURING', 'تصنيع وإنتاج'],
  ['WHOLESALE', 'تجارة جملة'],
  ['RETAIL', 'تجزئة ومحلات'],
  ['DISTRIBUTION', 'توزيع'],
  ['PROJECTS', 'مقاولات ومشروعات'],
  ['SERVICES', 'خدمات'],
  ['PHARMACY', 'صيدليات'],
  ['HOSPITAL', 'مستشفيات وعيادات'],
  ['EXHIBITION', 'معارض ومولات']
];

function getItemActivity(item) {
  return String(item?.activity || item?.sector || item?.businessActivity || 'GENERAL').toUpperCase();
}

function getItemCostForPricing(itemId) {
  const item = AWADENO.items.find((x) => x.id === itemId);
  if (!item) return 0;
  const snap = computeStockSnapshot().itemSummary[itemId];
  return Number(snap?.avgCost ?? item.initialCost ?? 0);
}

function getApplicablePricingRule(item) {
  const rules = (AWADENO.pricing?.rules || []).filter((r) => r.active !== false);
  const activity = getItemActivity(item);
  const candidates = rules.filter((r) =>
    (r.activity === 'GENERAL' || r.activity === activity) &&
    (!r.itemType || r.itemType === 'ALL' || r.itemType === (item?.itemType || 'TRADED')) &&
    (!r.itemId || r.itemId === item?.id)
  );
  candidates.sort((a, b) =>
    Number(Boolean(b.itemId)) - Number(Boolean(a.itemId)) ||
    Number(b.activity !== 'GENERAL') - Number(a.activity !== 'GENERAL') ||
    Number(Boolean(b.itemType && b.itemType !== 'ALL')) - Number(Boolean(a.itemType && a.itemType !== 'ALL'))
  );
  return candidates[0] || null;
}

function calculateSuggestedSalePrice(itemOrId, costOverride = null) {
  const item = typeof itemOrId === 'string' ? AWADENO.items.find((x) => x.id === itemOrId) : itemOrId;
  if (!item) return 0;
  const rule = getApplicablePricingRule(item);
  const cost = Math.max(0, Number(costOverride ?? getItemCostForPricing(item.id)));
  if (!rule) return Number(Math.max(Number(item.minSalePrice || 0), Number(item.salePrice || item.baseSalePrice || cost)).toFixed(2));
  const base = rule.basis === 'BASE_PRICE'
    ? Math.max(0, Number(item.baseSalePrice || item.salePrice || cost))
    : cost;
  const value = Math.max(0, Number(rule.adjustmentValue || 0));
  const suggested = rule.adjustmentType === 'AMOUNT'
    ? base + value
    : base * (1 + value / 100);
  return Number(Math.max(Number(item.minSalePrice || 0), suggested).toFixed(2));
}

window.getItemPricingPreview = function (itemId, costOverride = null) {
  const item = AWADENO.items.find((x) => x.id === itemId);
  if (!item) return null;
  const cost = costOverride === null ? getItemCostForPricing(itemId) : Number(costOverride || 0);
  const rule = getApplicablePricingRule(item);
  return { itemId, cost, rule, suggestedPrice: calculateSuggestedSalePrice(item, cost), marginValue: calculateSuggestedSalePrice(item, cost) - cost };
};

window.savePricingRule = function () {
  if (!guardAction('pricing_manage', 'إدارة قواعد التسعير')) return false;
  const name = String($('price-rule-name')?.value || '').trim();
  const activity = String($('price-rule-activity')?.value || 'GENERAL');
  const itemType = String($('price-rule-type')?.value || 'ALL');
  const adjustmentType = String($('price-rule-mode')?.value || 'PERCENT');
  const adjustmentValue = Number($('price-rule-value')?.value || 0);
  const basis = String($('price-rule-basis')?.value || 'COST');
  if (!name || !Number.isFinite(adjustmentValue) || adjustmentValue < 0) {
    alert(AWADENO.lang === 'ar' ? 'أدخل اسم القاعدة وقيمة زيادة صحيحة غير سالبة.' : 'Enter a rule name and a valid non-negative adjustment.');
    return false;
  }
  AWADENO.pricing.rules.unshift({
    id: uid('PRICE'), name, activity, itemType, adjustmentType,
    adjustmentValue, basis, active: true, createdAt: new Date().toISOString()
  });
  persistAllData();
  renderApp();
  return true;
};

window.togglePricingRule = function (ruleId) {
  if (!guardAction('pricing_manage', 'تعديل قواعد التسعير')) return;
  const rule = (AWADENO.pricing.rules || []).find((r) => r.id === ruleId);
  if (!rule) return;
  rule.active = rule.active === false;
  persistAllData();
  renderApp();
};

window.deletePricingRule = function (ruleId) {
  if (!guardAction('pricing_manage', 'حذف قاعدة تسعير')) return;
  if (!confirm(AWADENO.lang === 'ar' ? 'حذف قاعدة التسعير؟' : 'Delete pricing rule?')) return;
  AWADENO.pricing.rules = (AWADENO.pricing.rules || []).filter((r) => r.id !== ruleId);
  persistAllData();
  renderApp();
};

window.applyPricingRuleToItem = function (itemId) {
  if (!guardAction('pricing_manage', 'تحديث سعر بيع الصنف')) return;
  const item = AWADENO.items.find((x) => x.id === itemId);
  if (!item) return;
  const preview = window.getItemPricingPreview(itemId);
  item.salePrice = preview.suggestedPrice;
  item.priceUpdatedAt = new Date().toISOString();
  item.priceRuleId = preview.rule?.id || '';
  persistAllData();
  renderApp();
};

window.allocateLandedCostToPurchase = function () {
  if (!guardAction('landed_cost_manage', 'تحميل مصروفات الاستيراد على تكلفة البضاعة')) return false;
  const docId = String($('landed-doc')?.value || '');
  const amount = Number($('landed-amount')?.value || 0);
  const method = String($('landed-method')?.value || 'VALUE');
  const creditAccount = String($('landed-credit-account')?.value || '').trim();
  const doc = AWADENO.transactions.find((x) => x.id === docId && x.type === 'PURCHASE' && !x.isChildLine);
  if (!doc || amount <= 0 || !creditAccount) {
    alert(AWADENO.lang === 'ar' ? 'اختر فاتورة مشتريات وأدخل مبلغ المصروف وحساب الطرف الدائن.' : 'Select a purchase invoice, enter a positive charge and a credit account.');
    return false;
  }
  if ((AWADENO.pricing.landedCostAllocations || []).some((x) => x.docId === docId)) {
    alert(AWADENO.lang === 'ar' ? 'تم تحميل مصروفات إضافية على هذه الفاتورة من قبل. لا يمكن التكرار لتجنب ازدواج التكلفة.' : 'Landed costs were already allocated to this invoice; duplicate allocation is blocked.');
    return false;
  }
  const lines = Array.isArray(doc.lines) && doc.lines.length ? doc.lines : [{ itemId: doc.itemId, qty: doc.qty, unitPrice: doc.unitPrice }];
  const weight = (ln) => method === 'QTY' ? Number(ln.qty || 0) : method === 'EQUAL' ? 1 : Number(ln.qty || 0) * Number(ln.unitPrice || 0);
  const totalWeight = lines.reduce((sum, ln) => sum + weight(ln), 0);
  if (totalWeight <= 0) return false;
  let allocatedSoFar = 0;
  const allocated = lines.map((ln, idx) => {
    const share = idx === lines.length - 1 ? amount - allocatedSoFar : Number((amount * weight(ln) / totalWeight).toFixed(2));
    allocatedSoFar += share;
    return { ...ln, allocatedLandedCost: Number(share.toFixed(2)), landedCostPerUnit: Number((Number(ln.landedCostPerUnit || 0) + share / Math.max(0.0001, Number(ln.qty || 0))).toFixed(4)) };
  });
  const invAccount = doc.inventoryAccountCode || resolveWarehouseInventoryAccount(doc.warehouseId);
  if (!invAccount || !AWADENO.accounts.some((a) => String(a.code) === String(creditAccount))) {
    alert(AWADENO.lang === 'ar' ? 'تأكد من تكويد حساب المخزون والحساب الدائن في دليل الحسابات.' : 'Ensure inventory and credit accounts exist in the chart of accounts.');
    return false;
  }
  doc.lines = allocated;
  const primary = allocated[0];
  doc.landedCostPerUnit = primary.landedCostPerUnit;
  doc.landedCostTotal = Number(amount.toFixed(2));
  AWADENO.transactions.filter((x) => x.parentDocId === docId).forEach((child) => {
    const match = allocated.find((ln) => ln.itemId === child.itemId);
    if (match) {
      child.landedCostPerUnit = match.landedCostPerUnit;
      child.landedCostTotal = match.allocatedLandedCost;
    }
  });
  // Rebuild journal for the landed-cost charge as a separate, traceable adjustment.
  postJournalEntry({
    sourceId: `LANDED-${docId}`, sourceType: 'LANDED_COST', date: new Date().toISOString().slice(0, 10),
    reference: `LC-${doc.docNo}`, description: `تحميل مصروفات استيراد/توريد على ${doc.docNo}`,
    lines: [
      { accountCode: invAccount, debit: Number(amount.toFixed(2)), credit: 0, memo: 'رسملة مصروفات مباشرة على تكلفة المخزون' },
      { accountCode: creditAccount, debit: 0, credit: Number(amount.toFixed(2)), memo: 'مصروفات شحن / جمارك / تخليص / نقل' }
    ]
  });
  AWADENO.pricing.landedCostAllocations.unshift({ id: uid('LCA'), docId, docNo: doc.docNo, amount: Number(amount.toFixed(2)), method, creditAccount, createdAt: new Date().toISOString() });
  persistAllData();
  renderApp();
  alert(AWADENO.lang === 'ar' ? 'تم تحميل المصروفات على تكلفة الأصناف وتسجيل قيد محاسبي مستقل.' : 'Landed costs allocated and a separate journal entry posted.');
  return true;
};

function renderPricingManagementView() {
  const isAr = AWADENO.lang === 'ar';
  const rules = AWADENO.pricing?.rules || [];
  const { itemSummary } = computeStockSnapshot();
  const activityOptions = PRICING_ACTIVITIES.map(([v, label]) => `<option value="${v}">${isAr ? label : v.replaceAll('_', ' ')}</option>`).join('');
  const ruleRows = rules.map((r) => `<tr>
    <td>${escHtml(r.name)}</td><td>${escHtml(PRICING_ACTIVITIES.find((x) => x[0] === r.activity)?.[1] || r.activity)}</td>
    <td>${r.adjustmentType === 'AMOUNT' ? fmtNum(r.adjustmentValue) + ' قيمة' : fmtNum(r.adjustmentValue) + '%'}</td>
    <td>${r.basis === 'BASE_PRICE' ? 'سعر أساس' : 'التكلفة'}</td>
    <td>${r.active === false ? 'موقوفة' : 'نشطة'}</td>
    <td><button class="aw-btn-sm aw-btn-outline" onclick="togglePricingRule('${r.id}')">${r.active === false ? 'تفعيل' : 'إيقاف'}</button> <button class="aw-btn-sm aw-btn-danger" onclick="deletePricingRule('${r.id}')">حذف</button></td>
  </tr>`).join('');
  const itemRows = AWADENO.items.map((it) => {
    const cost = Number(itemSummary[it.id]?.avgCost ?? it.initialCost ?? 0);
    const preview = window.getItemPricingPreview(it.id, cost);
    return `<tr><td>${escHtml(it.code)}</td><td>${escHtml(it.name)}</td><td>${escHtml(PRICING_ACTIVITIES.find((x) => x[0] === getItemActivity(it))?.[1] || getItemActivity(it))}</td><td>${fmtNum(cost,4)}</td><td>${fmtNum(it.salePrice || 0)}</td><td><strong>${fmtNum(preview?.suggestedPrice || 0)}</strong></td><td><button class="aw-btn-sm aw-btn-primary" onclick="applyPricingRuleToItem('${it.id}')">اعتماد السعر</button></td></tr>`;
  }).join('');
  const purchaseDocs = AWADENO.transactions.filter((x) => x.type === 'PURCHASE' && !x.isChildLine && !(AWADENO.pricing.landedCostAllocations || []).some((a) => a.docId === x.id));
  return `
    <div class="aw-card" style="padding:18px;margin-bottom:14px;">
      <h3 style="margin:0 0 8px;">🎯 ${isAr ? 'قواعد التسعير حسب النشاط وطبيعة الصنف' : 'Activity-based pricing rules'}</h3>
      <p style="font-size:.84rem;opacity:.8;">${isAr ? 'حدد زيادة كنسبة مئوية أو مبلغ ثابت، وطبقها حسب نشاط الشركة أو نوع الصنف. يمكن إيقاف القاعدة أو تعديلها دون تغيير تكلفة المخزون.' : 'Set a percentage or fixed-value markup by business activity and item type.'}</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;">
        <input id="price-rule-name" class="aw-input" placeholder="${isAr ? 'اسم قاعدة التسعير' : 'Rule name'}" />
        <select id="price-rule-activity" class="aw-input">${activityOptions}</select>
        <select id="price-rule-type" class="aw-input"><option value="ALL">كل أنواع الأصناف</option><option value="RAW">خامات</option><option value="FINISHED">منتج تام</option><option value="TRADED">بضاعة للاتجار</option><option value="SUPPLY">مستلزمات</option><option value="SERVICE">خدمة</option></select>
        <select id="price-rule-mode" class="aw-input"><option value="PERCENT">زيادة بنسبة %</option><option value="AMOUNT">زيادة بقيمة ثابتة</option></select>
        <input id="price-rule-value" type="number" min="0" step="0.01" class="aw-input" placeholder="${isAr ? 'قيمة الزيادة' : 'Markup value'}" />
        <select id="price-rule-basis" class="aw-input"><option value="COST">على التكلفة الحالية</option><option value="BASE_PRICE">على سعر الأساس للصنف</option></select>
        <button class="aw-btn aw-btn-primary" onclick="savePricingRule()">حفظ قاعدة التسعير</button>
      </div>
      <div style="overflow-x:auto;margin-top:12px;"><table class="aw-table"><thead><tr><th>القاعدة</th><th>النشاط</th><th>الزيادة</th><th>الأساس</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody>${ruleRows || '<tr><td colspan="6">لا توجد قواعد بعد</td></tr>'}</tbody></table></div>
    </div>
    <div class="aw-card" style="padding:18px;margin-bottom:14px;">
      <h3 style="margin:0 0 10px;">📈 ${isAr ? 'مراجعة واعتماد أسعار بيع الأصناف' : 'Review item sale prices'}</h3>
      <div style="overflow-x:auto;"><table class="aw-table"><thead><tr><th>الكود</th><th>الصنف</th><th>النشاط</th><th>التكلفة</th><th>السعر الحالي</th><th>السعر المقترح</th><th>الإجراء</th></tr></thead><tbody>${itemRows || '<tr><td colspan="7">—</td></tr>'}</tbody></table></div>
    </div>
    <div class="aw-card" style="padding:18px;">
      <h3 style="margin:0 0 8px;">🚢 ${isAr ? 'تحميل مصروفات الاستيراد والتوريد على تكلفة المخزون' : 'Allocate landed costs to inventory'}</h3>
      <p style="font-size:.82rem;opacity:.8;">${isAr ? 'حمّل الشحن والجمارك والتأمين والتخليص والنقل على فاتورة الشراء مرة واحدة. يتم توزيعها حسب قيمة الأصناف أو الكمية أو بالتساوي، مع قيد مدين مخزون / دائن حساب المصروف أو المستحق.' : 'Allocate freight, customs, insurance and clearance to a purchase invoice.'}</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
        <select id="landed-doc" class="aw-input"><option value="">اختر فاتورة شراء</option>${purchaseDocs.map((d) => `<option value="${d.id}">${escHtml(d.docNo)} — ${escHtml(d.date)}</option>`).join('')}</select>
        <input id="landed-amount" type="number" min="0.01" step="0.01" class="aw-input" placeholder="إجمالي المصروف الإضافي" />
        <select id="landed-method" class="aw-input"><option value="VALUE">توزيع حسب قيمة الأصناف</option><option value="QTY">توزيع حسب الكمية</option><option value="EQUAL">توزيع بالتساوي</option></select>
        <select id="landed-credit-account" class="aw-input"><option value="">الحساب الدائن للمصروف</option>${AWADENO.accounts.filter((a) => !a.isHeader).map((a) => `<option value="${escHtml(a.code)}">${escHtml(a.code)} - ${escHtml(AWADENO.lang === 'ar' ? a.name_ar : a.name_en)}</option>`).join('')}</select>
        <button class="aw-btn aw-btn-primary" onclick="allocateLandedCostToPurchase()">تحميل المصروف وترحيل القيد</button>
      </div>
      <p style="font-size:.78rem;opacity:.75;margin-top:8px;">${isAr ? 'مهم: لا تُحمّل ضريبة القيمة المضافة القابلة للخصم ضمن تكلفة الصنف. استخدم هذا الإجراء للمصروفات المباشرة غير القابلة للاسترداد المرتبطة بإيصال المخزون.' : 'Recoverable VAT should not be capitalized into inventory cost.'}</p>
    </div>
  `;
}

function computeStockSnapshot() {
  const itemSummary = {};
  const warehouseItemSummary = {};
  AWADENO.items.forEach((it) => {
    const initQ = Math.max(0, Number(it.openingQty || 0));
    const initC = Math.max(0, Number(it.initialCost || 0));
    itemSummary[it.id] = {
      item: it,
      qty: initQ,
      totalCost: Number((initQ * initC).toFixed(VALUATION_POLICY.valueDecimals)),
      avgCost: initC,
      lastDate: null,
      lastOutDate: null
    };
    if (initQ > 0) {
      const defWhId = it.warehouseId || AWADENO.warehouses[0]?.id || 'WH-01';
      const whKey = `${defWhId}::${it.id}`;
      warehouseItemSummary[whKey] = { warehouseId: defWhId, itemId: it.id, item: it, qty: initQ, lastDate: null };
    }
  });

  const sortedTx = [...AWADENO.transactions].sort((a, b) => a.date.localeCompare(b.date));
  sortedTx.forEach((tx) => {
    const meta = getDocMeta(tx.type);
    if (meta.effect === 0) return;

    const primaryStockLine = !tx.isChildLine && Array.isArray(tx.lines) && tx.lines.length ? tx.lines[0] : null;
    const qty = Number(primaryStockLine?.qty ?? tx.qty ?? 0);
    const unitPrice = Number(primaryStockLine?.unitPrice ?? tx.unitPrice ?? 0) + Number(primaryStockLine?.landedCostPerUnit ?? tx.landedCostPerUnit ?? 0);
    const summary = itemSummary[tx.itemId];
    if (!summary) return;

    const whId = tx.warehouseId || AWADENO.warehouses[0]?.id || 'WH-01';
    const whKey = `${whId}::${tx.itemId}`;
    if (!warehouseItemSummary[whKey]) {
      warehouseItemSummary[whKey] = { warehouseId: whId, itemId: tx.itemId, item: summary.item, qty: 0, lastDate: null };
    }

    if (meta.effect > 0) {
      const newQty = summary.qty + qty;
      const newTotalCost = summary.totalCost + qty * unitPrice;
      summary.avgCost = newQty > 0 ? Number((newTotalCost / newQty).toFixed(VALUATION_POLICY.costDecimals)) : unitPrice;
      summary.qty = newQty;
      summary.totalCost = Number((summary.qty * summary.avgCost).toFixed(VALUATION_POLICY.valueDecimals));
      warehouseItemSummary[whKey].qty += qty;
    } else {
      const costOut = qty * summary.avgCost;
      summary.qty = Math.max(0, summary.qty - qty);
      summary.totalCost = Math.max(0, Number((summary.totalCost - costOut).toFixed(VALUATION_POLICY.valueDecimals)));
      summary.lastOutDate = tx.date;
      warehouseItemSummary[whKey].qty = Math.max(0, warehouseItemSummary[whKey].qty - qty);
    }
    summary.lastDate = tx.date;
    warehouseItemSummary[whKey].lastDate = tx.date;
  });

  return { itemSummary, warehouseItemSummary };
}

function getWarehouseName(whId) {
  const wh = AWADENO.warehouses.find((w) => w.id === whId);
  return wh ? `${wh.code} - ${wh.name}` : (whId || '-');
}

function getPartnerName(entId) {
  if (!entId) return '-';
  const lbl = getGeneralEntityLabel(entId);
  return lbl || entId;
}

function computeItemMovementCard({ itemId, warehouseId = 'ALL', fromDate = '', toDate = '' }) {
  const item = AWADENO.items.find((i) => i.id === itemId);
  if (!item) return null;

  const { itemSummary } = computeStockSnapshot();
  const avgCost = itemSummary[item.id]?.avgCost || Number(item.initialCost || 0);

  const itemDefWh = item.warehouseId || AWADENO.warehouses[0]?.id || 'WH-01';
  const matchesItemOpeningWh = (warehouseId === 'ALL' || warehouseId === itemDefWh);
  const codedOpeningQty = matchesItemOpeningWh ? Math.max(0, Number(item.openingQty || 0)) : 0;

  const txs = AWADENO.transactions
    .filter((tx) => tx.itemId === itemId && (warehouseId === 'ALL' || tx.warehouseId === warehouseId))
    .sort((a, b) => a.date.localeCompare(b.date));

  let openingQty = codedOpeningQty;
  let totalIn = 0;
  let totalOut = 0;
  const movements = [];

  if (!fromDate && codedOpeningQty > 0) {
    openingQty = 0;
    totalIn += codedOpeningQty;
    movements.push({
      id: `${item.id}-OPEN`,
      date: item.createdAt || '—',
      docNo: 'OPEN',
      docLabel: AWADENO.lang === 'ar' ? 'رصيد افتتاحي (تكويد الصنف)' : 'Opening Balance (Item Master)',
      warehouseName: getWarehouseName(itemDefWh),
      partnerName: AWADENO.lang === 'ar' ? 'رصيد أول المدة' : 'Opening Stock',
      notes: '',
      qtyIn: codedOpeningQty,
      qtyOut: 0,
      delta: codedOpeningQty
    });
  }

  txs.forEach((tx) => {
    const meta = getDocMeta(tx.type);
    if (meta.effect === 0) return;
    const primaryStockLine = !tx.isChildLine && Array.isArray(tx.lines) && tx.lines.length ? tx.lines[0] : null;
    const qty = Number(primaryStockLine?.qty ?? tx.qty ?? 0);
    const delta = meta.effect > 0 ? qty : -qty;

    if (fromDate && tx.date < fromDate) {
      openingQty += delta;
    } else if (!toDate || tx.date <= toDate) {
      if (delta > 0) totalIn += qty;
      else totalOut += qty;
      movements.push({
        ...tx,
        docLabel: AWADENO.lang === 'ar' ? meta.ar : meta.en,
        warehouseName: getWarehouseName(tx.warehouseId),
        partnerName: getPartnerName(tx.entityId),
        qtyIn: delta > 0 ? qty : 0,
        qtyOut: delta < 0 ? qty : 0,
        delta
      });
    }
  });

  let runningQty = openingQty;
  const rows = movements.map((m) => {
    runningQty += m.delta;
    return {
      ...m,
      runningQty,
      runningValue: Number((runningQty * avgCost).toFixed(2))
    };
  });

  return { item, avgCost, openingQty: fromDate ? openingQty : codedOpeningQty, totalIn, totalOut, closingQty: runningQty, closingValue: Number((runningQty * avgCost).toFixed(2)), rows };
}

function computeStagnantAndTurnoverReport({ daysThreshold = 60, warehouseId = 'ALL', fromDate = '', toDate = '' }) {
  const { itemSummary } = computeStockSnapshot();
  const today = new Date();
  const stagnantItems = [];
  const turnoverList = [];

  AWADENO.items.forEach((item) => {
    const txs = AWADENO.transactions
      .filter((tx) => tx.itemId === item.id && (warehouseId === 'ALL' || tx.warehouseId === warehouseId))
      .sort((a, b) => a.date.localeCompare(b.date));

    let stockQty = 0;
    let outQty = 0;
    let outRevenue = 0;
    let outCogs = 0;
    let lastOutDate = null;
    let lastAnyDate = null;

    const avgCost = itemSummary[item.id]?.avgCost || 0;

    txs.forEach((tx) => {
      const meta = getDocMeta(tx.type);
      if (meta.effect === 0) return;
      const primaryStockLine = !tx.isChildLine && Array.isArray(tx.lines) && tx.lines.length ? tx.lines[0] : null;
      const qty = Number(primaryStockLine?.qty ?? tx.qty ?? 0);
      lastAnyDate = tx.date;

      if (meta.effect > 0) {
        stockQty += qty;
      } else {
        stockQty = Math.max(0, stockQty - qty);
        lastOutDate = tx.date;
        if ((!fromDate || tx.date >= fromDate) && (!toDate || tx.date <= toDate)) {
          outQty += qty;
          outCogs += qty * avgCost;
          if (tx.type === 'SALE') outRevenue += Number(tx.subtotal || qty * Number(tx.unitPrice || 0));
        }
      }
    });

    const stockValue = Number((stockQty * avgCost).toFixed(2));
    const refDateStr = lastOutDate || lastAnyDate;
    const refDate = refDateStr ? new Date(refDateStr) : today;
    const idleDays = Math.max(0, Math.floor((today - refDate) / (1000 * 60 * 60 * 24)));

    if (stockQty > 0 && idleDays >= Number(daysThreshold || 0)) {
      stagnantItems.push({
        item,
        stockQty,
        avgCost,
        stockValue,
        lastOutDate: lastOutDate || (AWADENO.lang === 'ar' ? 'لم يُصرف نهائياً' : 'Never Issued'),
        lastAnyDate: lastAnyDate || '-',
        idleDays
      });
    }

    const avgInventoryQty = Math.max(1, (stockQty + outQty) / 2);
    const turnoverRate = Number((outQty / avgInventoryQty).toFixed(2));
    const daysOfSupply = outQty > 0 ? Math.round((stockQty / outQty) * 30) : (stockQty > 0 ? 999 : 0);

    turnoverList.push({
      item,
      stockQty,
      outQty,
      outCogs: Number(outCogs.toFixed(2)),
      outRevenue: Number(outRevenue.toFixed(2)),
      stockValue,
      turnoverRate,
      daysOfSupply
    });
  });

  stagnantItems.sort((a, b) => b.idleDays - a.idleDays);
  const fastestItems = [...turnoverList].sort((a, b) => b.turnoverRate - a.turnoverRate || b.outQty - a.outQty);
  const slowestItems = [...turnoverList].sort((a, b) => a.turnoverRate - b.turnoverRate || b.stockQty - a.stockQty);

  return { stagnantItems, fastestItems, slowestItems };
}

function computeComprehensiveStockLedger({ warehouseId = 'ALL', itemId = 'ALL', docType = 'ALL', fromDate = '', toDate = '' }) {
  const filtered = AWADENO.transactions
    .filter((tx) => {
      if (warehouseId !== 'ALL' && tx.warehouseId !== warehouseId) return false;
      if (itemId !== 'ALL' && tx.itemId !== itemId) return false;
      if (docType !== 'ALL' && tx.type !== docType) return false;
      if (fromDate && tx.date < fromDate) return false;
      if (toDate && tx.date > toDate) return false;
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  let totalInQty = 0;
  let totalOutQty = 0;
  let totalInVal = 0;
  let totalOutVal = 0;

  const rows = filtered.map((tx) => {
    const meta = getDocMeta(tx.type);
    const item = AWADENO.items.find((i) => i.id === tx.itemId);
    const primaryStockLine = !tx.isChildLine && Array.isArray(tx.lines) && tx.lines.length ? tx.lines[0] : null;
    const qty = Number(primaryStockLine?.qty ?? tx.qty ?? 0);
    const val = Number(primaryStockLine?.subtotal ?? tx.subtotal ?? qty * Number(tx.unitPrice || 0));

    if (meta.effect > 0) {
      totalInQty += qty;
      totalInVal += val;
    } else if (meta.effect < 0) {
      totalOutQty += qty;
      totalOutVal += val;
    }

    const statementDetail = [
      AWADENO.lang === 'ar' ? meta.ar : meta.en,
      item ? `${item.code} - ${item.name}` : '',
      tx.entityId ? `${AWADENO.lang === 'ar' ? 'الجهة:' : 'Partner:'} ${getPartnerName(tx.entityId)}` : '',
      tx.notes ? `(${tx.notes})` : ''
    ].filter(Boolean).join(' | ');

    return {
      ...tx,
      docLabel: AWADENO.lang === 'ar' ? meta.ar : meta.en,
      effect: meta.effect,
      warehouseName: getWarehouseName(tx.warehouseId),
      itemName: item ? `${item.code} - ${item.name}` : '-',
      partnerName: getPartnerName(tx.entityId),
      statementDetail,
      totalValue: Number(val.toFixed(2))
    };
  });

  return {
    rows,
    totalInQty: Number(totalInQty.toFixed(2)),
    totalOutQty: Number(totalOutQty.toFixed(2)),
    totalInVal: Number(totalInVal.toFixed(2)),
    totalOutVal: Number(totalOutVal.toFixed(2))
  };
}

window.saveCommercialOrStockTx = function (txData) {
  if (txData.id && !guardPostSaveMutation('edit', 'تعديل مستند بعد التسجيل')) return false;
  if (!guardAction(txData.id ? 'edit' : 'create', txData.id ? 'تعديل مستند' : 'تسجيل مستند')) return false;
  if (!guardAction('approve', 'ترحيل المستند محاسبيًا')) return false;
  const id = txData.id || uid('DOC');
  const type = String(txData.type).toUpperCase();
  const meta = getDocMeta(type);
  const date = txData.date || new Date().toISOString().slice(0, 10);
  const warehouseId = txData.warehouseId || AWADENO.warehouses[0]?.id || 'WH-01';
  const vatRate = Number(txData.vatRate || 0);
  const whtRate = Number(txData.whtRate || 0);

  // Normalize multi-item lines (fallback to single itemId/qty/unitPrice/discount)
  const rawLines = Array.isArray(txData.lines) && txData.lines.length
    ? txData.lines
    : [{ itemId: txData.itemId, qty: txData.qty, unitPrice: txData.unitPrice, discount: txData.discount || 0 }];

  const cleanLines = rawLines
    .map((ln) => {
      const q = Number(ln.qty || 0);
      const p = Number(ln.unitPrice || 0);
      const disc = Number(ln.discount || 0);
      const sub = Number((q * p).toFixed(2));
      return { itemId: ln.itemId || AWADENO.items[0]?.id || '', qty: q, unitPrice: p, discount: disc, subtotal: sub, landedCostPerUnit: Math.max(0, Number(ln.landedCostPerUnit || 0)) };
    })
    .filter((ln) => ln.itemId && ln.qty > 0);

  if (!cleanLines.length) {
    alert(AWADENO.lang === 'ar' ? 'يرجى إدخال صنف واحد على الأقل بكمية أكبر من صفر.' : 'Please enter at least one item with qty > 0.');
    return false;
  }

  if (type === 'SALE' && !hasActionPermission('pricing_manage')) {
    const belowFloor = cleanLines.find((ln) => {
      const it = AWADENO.items.find((x) => x.id === ln.itemId);
      return it && Number(it.minSalePrice || 0) > 0 && ln.unitPrice < Number(it.minSalePrice) - 0.0001;
    });
    if (belowFloor) {
      const it = AWADENO.items.find((x) => x.id === belowFloor.itemId);
      alert(AWADENO.lang === 'ar'
        ? `⛔ سعر بيع الصنف (${it?.name || belowFloor.itemId}) أقل من الحد الأدنى المعتمد (${fmtNum(it?.minSalePrice)}). يلزم الرجوع لمسؤول التسعير.`
        : `Sale price is below the configured minimum for ${it?.name || belowFloor.itemId}. Pricing permission is required.`);
      return false;
    }
  }

  // Guardrail: prevent issuing or selling from warehouse when stock balance is 0 or insufficient
  const profForStockGuard = getCurrentUserProfile();
  const enforceZeroStockGuard = profForStockGuard ? (profForStockGuard.actions?.prevent_zero_stock_out !== false) : true;
  if (enforceZeroStockGuard && meta.effect < 0) {
    const { itemSummary: snapItems, warehouseItemSummary: snapWh } = computeStockSnapshot();
    const prevTxLines = txData.id
      ? AWADENO.transactions.filter((x) => x.id === txData.id || x.parentDocId === txData.id)
      : [];
    for (const ln of cleanLines) {
      const whKey = `${warehouseId}::${ln.itemId}`;
      let availWhQty = Number(snapWh[whKey]?.qty ?? snapItems[ln.itemId]?.qty ?? 0);
      if (prevTxLines.length) {
        const prevQty = prevTxLines
          .filter((p) => p.itemId === ln.itemId && (p.warehouseId || warehouseId) === warehouseId)
          .reduce((s, p) => s + Number(p.qty || 0), 0);
        availWhQty += prevQty;
      }
      if (availWhQty <= 0 || ln.qty > availWhQty + 0.0001) {
        const itObj = AWADENO.items.find((i) => i.id === ln.itemId);
        const itName = itObj ? `${itObj.code} - ${itObj.name}` : ln.itemId;
        alert(AWADENO.lang === 'ar'
          ? `⛔ تم إيقاف الصرف/البيع: رصيد الصنف (${itName}) في المخزن المختار = ${fmtNum(Math.max(0, availWhQty), 2)} ولا يكفي لصرف كمية ${fmtNum(ln.qty, 2)}.`
          : `⛔ Blocked: Stock balance for (${itName}) in selected warehouse is ${fmtNum(Math.max(0, availWhQty), 2)}, insufficient for ${fmtNum(ln.qty, 2)}.`);
        return false;
      }
    }
  }
  const subtotal = Number(cleanLines.reduce((s, l) => s + l.subtotal, 0).toFixed(2));
  const totalLineDiscount = Number(cleanLines.reduce((s, l) => s + l.discount, 0).toFixed(2));
  const headerDiscount = Number(txData.headerDiscount || 0);
  const discount = Number((totalLineDiscount + headerDiscount).toFixed(2));
  const netBeforeTax = Number(Math.max(0, subtotal - discount).toFixed(2));
  const vatAmount = Number(((netBeforeTax * vatRate) / 100).toFixed(2));
  const whtAmount = Number(((netBeforeTax * whtRate) / 100).toFixed(2));
  const grandTotal = Number((netBeforeTax + vatAmount - whtAmount).toFixed(2));

  const { itemSummary: preStockSnap } = computeStockSnapshot();
  let preCogsVal = 0;
  cleanLines.forEach((ln) => {
    const avgCost = preStockSnap[ln.itemId]?.avgCost || ln.unitPrice;
    preCogsVal += ln.qty * avgCost;
  });
  preCogsVal = Number(preCogsVal.toFixed(2));

  const invAccCode = resolveAccountByRole('INVENTORY', txData.inventoryAccountCode) && (String(txData.inventoryAccountCode || '').trim() || resolveWarehouseInventoryAccount(warehouseId));
  const isSalesDomain = meta.domain === 'SALES';
  const partnerAccCode = String(txData.partnerAccountCode || '').trim() || resolveDefaultPartnerAccount(txData.entityId, isSalesDomain);
  const revAccCode = resolveAccountByRole(type === 'SALES_RETURN' ? 'SALES_RETURN' : 'SALES_REV', txData.revenueAccountCode);
  const discAccCode = resolveAccountByRole('SALES_DISC', txData.discountAccountCode);
  const vatAccCode = resolveAccountByRole(isSalesDomain ? 'VAT_OUT' : 'VAT_IN', txData.vatAccountCode);
  const whtAccCode = resolveAccountByRole('WHT', txData.whtAccountCode);
  const cogsAccCode = resolveAccountByRole('COGS', txData.cogsAccountCode);
  const defaultStkRole = type === 'OUT' ? 'STOCK_OUT_CONTRA' : 'STOCK_IN_CONTRA';
  const stkContraCode = String(txData.stockContraAccountCode || '').trim() || resolveGeneralEntityAccount(txData.entityId, defaultStkRole, false);

  const requiredDocAccs = [];
  if (meta.domain === 'SALES' || meta.domain === 'PURCHASES') {
    requiredDocAccs.push(partnerAccCode, invAccCode);
    if (type === 'SALE' || type === 'SALES_RETURN') {
      requiredDocAccs.push(revAccCode);
      if (preCogsVal > 0) requiredDocAccs.push(cogsAccCode);
      if (discount > 0) requiredDocAccs.push(discAccCode);
      if (vatAmount > 0) requiredDocAccs.push(vatAccCode);
      if (whtAmount > 0) requiredDocAccs.push(whtAccCode);
    }
    if (type === 'PURCHASE' || type === 'PURCHASE_RETURN') {
      if (vatAmount > 0) requiredDocAccs.push(vatAccCode);
      if (whtAmount > 0) requiredDocAccs.push(whtAccCode);
    }
  } else if (meta.domain === 'INVENTORY') {
    requiredDocAccs.push(invAccCode, stkContraCode);
  }
  const missingDocAccs = getUncodedAccounts(requiredDocAccs);
  if (missingDocAccs.length) {
    alert(`⛔ تم إيقاف الفاتورة/الحركة: الحسابات التالية غير مكودة في دليل الحسابات ويجب تكويدها أولًا بأي كود تختاره:\n• ${formatMissingAccountNames(missingDocAccs).join('\n• ')}`);
    return false;
  }

  const existingIdx = AWADENO.transactions.findIndex((x) => x.id === id);
  const docNo = existingIdx >= 0
    ? AWADENO.transactions[existingIdx].docNo
    : `${type.slice(0, 3)}-${String(AWADENO.transactions.filter((x) => !x.isChildLine).length + 1).padStart(5, '0')}`;

  const linkedPartner = txData.entityId ? (AWADENO.entities.find((e) => e.id === txData.entityId) || (AWADENO.departments || []).find((dp) => dp.id === txData.entityId)) : null;
  const linkedWhObj = AWADENO.warehouses.find((w) => w.id === warehouseId);
  const linkedDeptId = txData.departmentId || linkedPartner?.departmentId || linkedWhObj?.departmentId || '';
  const linkedCcId = txData.costCenterId || linkedPartner?.costCenterId || linkedWhObj?.costCenterId || '';

  const partnerLabel = txData.entityId ? getGeneralEntityLabel(txData.entityId) : '';
  const whLabel = linkedWhObj ? `${linkedWhObj.code} - ${linkedWhObj.name}` : '';

  const primaryLine = cleanLines[0];
  const totalQty = Number(cleanLines.reduce((s, l) => s + l.qty, 0).toFixed(2));

  const record = {
    id, docNo, type, domain: meta.domain, date,
    warehouseId,
    itemId: primaryLine.itemId,
    entityId: txData.entityId || '',
    departmentId: linkedDeptId,
    costCenterId: linkedCcId,
    inventoryAccountCode: invAccCode,
    partnerAccountCode: partnerAccCode,
    lines: cleanLines,
    qty: totalQty,
    unitPrice: primaryLine.unitPrice,
    discount,
    headerDiscount,
    vatRate,
    whtRate,
    subtotal,
    vatAmount,
    whtAmount,
    grandTotal,
    notes: txData.notes || ''
  };

  // Remove any old child lines for this doc id before saving
  AWADENO.transactions = AWADENO.transactions.filter((x) => x.parentDocId !== id);

  if (existingIdx >= 0) {
    const freshIdx = AWADENO.transactions.findIndex((x) => x.id === id);
    if (freshIdx >= 0) AWADENO.transactions[freshIdx] = record;
    else AWADENO.transactions.unshift(record);
  } else {
    AWADENO.transactions.unshift(record);
  }

  // If multi-item (>1 line), store child stock movement rows for lines 2..N so stock snapshot & item card include every item accurately
  if (cleanLines.length > 1) {
    cleanLines.slice(1).forEach((ln, idx) => {
      AWADENO.transactions.unshift({
        id: `${id}-LN-${idx + 2}`,
        parentDocId: id,
        isChildLine: true,
        docNo,
        type,
        domain: meta.domain,
        date,
        warehouseId,
        itemId: ln.itemId,
        entityId: txData.entityId || '',
        departmentId: linkedDeptId,
        costCenterId: linkedCcId,
        qty: ln.qty,
        unitPrice: ln.unitPrice,
        landedCostPerUnit: Number(ln.landedCostPerUnit || 0),
        discount: ln.discount,
        vatRate: 0,
        whtRate: 0,
        subtotal: ln.subtotal,
        vatAmount: 0,
        whtAmount: 0,
        grandTotal: Number((ln.subtotal - ln.discount).toFixed(2)),
        notes: txData.notes || ''
      });
    });
  }

  const { itemSummary } = computeStockSnapshot();
  let cogsValue = 0;
  cleanLines.forEach((ln) => {
    const avgCost = itemSummary[ln.itemId]?.avgCost || ln.unitPrice;
    cogsValue += ln.qty * avgCost;
  });
  cogsValue = Number(cogsValue.toFixed(2));

  const contextSuffix = [partnerLabel, whLabel].filter(Boolean).join(' | ');
  const suffixText = contextSuffix ? ` (${contextSuffix})` : '';

  if (type === 'SALE') {
    const lines = [
      { accountCode: partnerAccCode, debit: grandTotal, credit: 0, memo: `فاتورة مبيعات ${docNo}${suffixText}` },
      { accountCode: revAccCode, debit: 0, credit: subtotal, memo: `إيراد مبيعات ${docNo}${suffixText}` }
    ];
    if (discount > 0) lines.push({ accountCode: discAccCode, debit: discount, credit: 0, memo: `خصم مسموح به ${docNo}${suffixText}` });
    if (vatAmount > 0) lines.push({ accountCode: vatAccCode, debit: 0, credit: vatAmount, memo: `ض.ق.م مخرجات ${docNo}${suffixText}` });
    if (whtAmount > 0) lines.push({ accountCode: whtAccCode, debit: whtAmount, credit: 0, memo: `ضريبة خصم وتحصيل ${docNo}${suffixText}` });
    if (cogsValue > 0) {
      lines.push({ accountCode: cogsAccCode, debit: cogsValue, credit: 0, memo: `تكلفة بضاعة مباعة ${docNo}${suffixText}` });
      lines.push({ accountCode: invAccCode, debit: 0, credit: cogsValue, memo: `صرف مخزني ${docNo}${suffixText}` });
    }
    postJournalEntry({ sourceId: id, sourceType: type, date, reference: docNo, description: `فاتورة مبيعات ${docNo}${suffixText}`, lines });
  } else if (type === 'SALES_RETURN') {
    const lines = [
      { accountCode: revAccCode, debit: netBeforeTax, credit: 0, memo: `مردود مبيعات ${docNo}${suffixText}` },
      { accountCode: partnerAccCode, debit: 0, credit: grandTotal, memo: `إشعار دائن عميل ${docNo}${suffixText}` }
    ];
    if (vatAmount > 0) lines.push({ accountCode: vatAccCode, debit: vatAmount, credit: 0, memo: `تسوية ض.ق.م ${docNo}${suffixText}` });
    if (whtAmount > 0) lines.push({ accountCode: whtAccCode, debit: 0, credit: whtAmount, memo: `عكس ضريبة خصم وتحصيل ${docNo}${suffixText}` });
    if (cogsValue > 0) {
      lines.push({ accountCode: invAccCode, debit: cogsValue, credit: 0, memo: `إعادة للمخزون ${docNo}${suffixText}` });
      lines.push({ accountCode: cogsAccCode, debit: 0, credit: cogsValue, memo: `عكس تكلفة مبيعات ${docNo}${suffixText}` });
    }
    postJournalEntry({ sourceId: id, sourceType: type, date, reference: docNo, description: `مردود مبيعات ${docNo}${suffixText}`, lines });
  } else if (type === 'PURCHASE') {
    const lines = [
      { accountCode: invAccCode, debit: netBeforeTax, credit: 0, memo: `مشتريات مخزنية ${docNo}${suffixText}` },
      { accountCode: partnerAccCode, debit: 0, credit: grandTotal, memo: `استحقاق مورد ${docNo}${suffixText}` }
    ];
    if (vatAmount > 0) lines.push({ accountCode: vatAccCode, debit: vatAmount, credit: 0, memo: `ض.ق.م مدخلات ${docNo}${suffixText}` });
    if (whtAmount > 0) lines.push({ accountCode: whtAccCode, debit: 0, credit: whtAmount, memo: `ضريبة خصم موردين ${docNo}${suffixText}` });
    postJournalEntry({ sourceId: id, sourceType: type, date, reference: docNo, description: `فاتورة مشتريات ${docNo}${suffixText}`, lines });
  } else if (type === 'PURCHASE_RETURN') {
    const lines = [
      { accountCode: partnerAccCode, debit: grandTotal, credit: 0, memo: `إشعار مدين مورد ${docNo}${suffixText}` },
      { accountCode: invAccCode, debit: 0, credit: netBeforeTax, memo: `مردود مشتريات ${docNo}${suffixText}` }
    ];
    if (vatAmount > 0) lines.push({ accountCode: vatAccCode, debit: 0, credit: vatAmount, memo: `تسوية ض.ق.م مدخلات ${docNo}${suffixText}` });
    if (whtAmount > 0) lines.push({ accountCode: whtAccCode, debit: whtAmount, credit: 0, memo: `عكس ضريبة خصم موردين ${docNo}${suffixText}` });
    postJournalEntry({ sourceId: id, sourceType: type, date, reference: docNo, description: `مردود مشتريات ${docNo}${suffixText}`, lines });
  } else if (type === 'IN' || type === 'DEPT_RETURN') {
    postJournalEntry({
      sourceId: id, sourceType: type, date, reference: docNo, description: `${meta.ar} ${docNo}${suffixText}`,
      lines: [
        { accountCode: invAccCode, debit: subtotal, credit: 0, memo: `${meta.ar} ${docNo}${suffixText}` },
        { accountCode: stkContraCode, debit: 0, credit: subtotal, memo: `${partnerLabel ? `حساب الجهة (${partnerLabel})` : 'تسوية إضافة مخزنية'} ${docNo}${suffixText}` }
      ]
    });
  } else if (type === 'OUT') {
    postJournalEntry({
      sourceId: id, sourceType: type, date, reference: docNo, description: `إذن صرف مخزني ${docNo}${suffixText}`,
      lines: [
        { accountCode: stkContraCode, debit: cogsValue || subtotal, credit: 0, memo: `${partnerLabel ? `حساب الجهة (${partnerLabel})` : 'منصرف تشغيل/إداري'} ${docNo}${suffixText}` },
        { accountCode: invAccCode, debit: 0, credit: cogsValue || subtotal, memo: `صرف مخزني ${docNo}${suffixText}` }
      ]
    });
  }

  persistAllData();
  renderApp();
  setTimeout(() => {
    try { window.openInvoiceWithJournalPrintModal(record.id); } catch (_) {}
  }, 60);
  return true;
};
window.deleteDocTx = function (id) {
  if (!guardAction('delete', 'حذف مستند') || !guardPostSaveMutation('delete', 'حذف مستند بعد التسجيل')) return;
  if (!confirm('تأكيد حذف المستند وعكس أثره المخزني والمحاسبي؟')) return;
  AWADENO.transactions = AWADENO.transactions.filter((x) => x.id !== id && x.parentDocId !== id);
  deleteJournalBySource(id);
  persistAllData();
  renderApp();
};

window.deleteJournalEntry = function (id) {
  if (!guardAction('delete', 'حذف قيد محاسبي') || !guardPostSaveMutation('delete', 'حذف قيد محاسبي بعد التسجيل')) return;
  if (!confirm('هل أنت متأكد من حذف هذا القيد المحاسبي؟')) return;
  AWADENO.journalEntries = AWADENO.journalEntries.filter((je) => je.id !== id);
  persistAllData();
  renderApp();
};

/* =========================================================
   AI COPILOT & PREDICTIVE INTELLIGENCE ENGINE
   ========================================================= */


const AI_KNOWLEDGE_STORAGE_KEY = 'awadeno_ai_learned_rules_v1';
if (!AWADENO.aiLearnedNotes) {
  AWADENO.aiLearnedNotes = safeGetStorage(AI_KNOWLEDGE_STORAGE_KEY, []);
}

window.saveAiLearnedRule = function (noteText) {
  const clean = String(noteText || '').trim();
  if (!clean) return;
  AWADENO.aiLearnedNotes.unshift({
    id: uid('AI-MEM'),
    text: clean,
    createdAt: new Date().toLocaleString()
  });
  if (AWADENO.aiLearnedNotes.length > 50) {
    AWADENO.aiLearnedNotes = AWADENO.aiLearnedNotes.slice(0, 50);
  }
  safeSetStorage(AI_KNOWLEDGE_STORAGE_KEY, AWADENO.aiLearnedNotes);
};

function generateAiBusinessInsights() {
  const isAr = AWADENO.lang === 'ar';
  const todayStr = new Date().toISOString().slice(0, 10);
  const pnl = computeIncomeStatement({ mode: 'AS_OF', asOfDate: todayStr });
  const bs = computeBalanceSheet();
  const { stagnantItems, fastestItems } = computeStagnantAndTurnoverReport({ daysThreshold: 45 });
  const { itemSummary } = computeStockSnapshot();
  const balances = getAllAccountBalances();
  const cashTotal = (balances['1101']?.netBalance || 0) + (balances['1102']?.netBalance || 0);
  const arTotal = balances['1103']?.netBalance || 0;
  const apTotal = balances['2101']?.netBalance || 0;
  const insights = [];

  if (pnl.netProfit < 0) {
    insights.push({
      level: 'CRITICAL',
      color: '#ef4444',
      icon: '🚨',
      title: isAr ? 'تنبيه انخفاض الربحية (خسارة تشغيلية)' : 'Profitability Alert (Net Loss)',
      detail: isAr
        ? `صافي الربح التراكمي سالب بقيمة ${fmtNum(pnl.netProfit)} EGP. المصروفات التشغيلية (${fmtNum(pnl.operatingExpenses)} EGP) وتكلفة المبيعات (${fmtNum(pnl.cogs)} EGP) تتجاوز الإيرادات.`
        : `Cumulative Net Profit is negative (${fmtNum(pnl.netProfit)} EGP). Review operating expenses (${fmtNum(pnl.operatingExpenses)} EGP) and item margins.`
    });
  } else if (pnl.netSales > 0) {
    const grossMargin = ((pnl.grossProfit / pnl.netSales) * 100).toFixed(1);
    const netMargin = ((pnl.netProfit / pnl.netSales) * 100).toFixed(1);
    insights.push({
      level: 'SUCCESS',
      color: '#10b981',
      icon: '💎',
      title: isAr ? `تحليل هامش الربحية: مجمل ${grossMargin}% | صافي ${netMargin}%` : `Margin Health: Gross ${grossMargin}% | Net ${netMargin}%`,
      detail: isAr
        ? `حقق النشاط صافي مبيعات ${fmtNum(pnl.netSales)} EGP ومجمل ربح ${fmtNum(pnl.grossProfit)} EGP وصافي ربح ${fmtNum(pnl.netProfit)} EGP.`
        : `Net sales reached ${fmtNum(pnl.netSales)} EGP with gross profit of ${fmtNum(pnl.grossProfit)} EGP and net income of ${fmtNum(pnl.netProfit)} EGP.`
    });
  }

  if (stagnantItems.length > 0) {
    const frozenCapital = stagnantItems.reduce((s, x) => s + x.stockValue, 0);
    insights.push({
      level: 'WARNING',
      color: '#f59e0b',
      icon: '🧊',
      title: isAr ? `رصد ${stagnantItems.length} صنف راكد (رأس مال مجمد)` : `${stagnantItems.length} Stagnant Items Detected`,
      detail: isAr
        ? `توجد سيولة مجمدة بقيمة ${fmtNum(frozenCapital)} EGP في أصناف متوقفة لأكثر من 45 يوماً (أبرزها: ${stagnantItems[0].item.name} متوقف منذ ${stagnantItems[0].idleDays} يوماً). يُنصح بعمل عروض ترويجية.`
        : `Frozen capital of ${fmtNum(frozenCapital)} EGP in items idle >45 days (top: ${stagnantItems[0].item.name}, ${stagnantItems[0].idleDays} days). Consider clearance promos.`
    });
  }

  const reorderCandidates = fastestItems.filter((x) => x.outQty > 0 && x.stockQty <= Math.max(5, x.outQty * 0.25));
  if (reorderCandidates.length > 0) {
    insights.push({
      level: 'INFO',
      color: '#0284c7',
      icon: '🛒',
      title: isAr ? 'توقع نفاد المخزون وتوصية إعادة الطلب (Reorder AI)' : 'Stockout Forecast & Smart Reorder',
      detail: isAr
        ? `الأصناف سريعة الدوران التالية أوشكت على النفاد: ${reorderCandidates.slice(0, 3).map((x) => `${x.item.name} (متبقي ${fmtNum(x.stockQty, 0)})`).join('، ')}. يُوصى بإصدار أمر شراء فوري.`
        : `High-turnover items running low: ${reorderCandidates.slice(0, 3).map((x) => `${x.item.name} (${fmtNum(x.stockQty, 0)} left)`).join(', ')}. Issue Purchase Order soon.`
    });
  }

  // Anomaly detection: sales below average cost
  const belowCostSales = AWADENO.transactions.filter((tx) => {
    if (tx.type !== 'SALE') return false;
    const avg = itemSummary[tx.itemId]?.avgCost || 0;
    return avg > 0 && Number(tx.unitPrice || 0) < avg;
  });
  if (belowCostSales.length > 0) {
    insights.push({
      level: 'CRITICAL',
      color: '#ec4899',
      icon: '🕵️',
      title: isAr ? `كشف شذوذ تسعير: ${belowCostSales.length} فاتورة بيع أقل من التكلفة` : `Pricing Anomaly: ${belowCostSales.length} Sales Below Cost`,
      detail: isAr
        ? `تم رصد فواتير مبيعات بسعر أقل من متوسط التكلفة المرجح (مثال: ${belowCostSales[0].docNo}). يرجى مراجعة صلاحيات الخصم والأسعار.`
        : `Sales invoices detected below weighted average cost (e.g. ${belowCostSales[0].docNo}). Audit pricing and discounts.`
    });
  }

  // Liquidity & Receivables insight
  if (arTotal > cashTotal * 1.5 && arTotal > 0) {
    insights.push({
      level: 'WARNING',
      color: '#8b5cf6',
      icon: '💳',
      title: isAr ? 'تنبيه تركز السيولة لدى العملاء (المدينون)' : 'Receivables Concentration Alert',
      detail: isAr
        ? `مديونية العملاء (${fmtNum(arTotal)} EGP) تفوق السيولة النقدية المتاحة (${fmtNum(cashTotal)} EGP). يُنصح بتسريع التحصيل النقدي.`
        : `Accounts Receivable (${fmtNum(arTotal)} EGP) significantly exceeds Cash (${fmtNum(cashTotal)} EGP). Accelerate collections.`
    });
  }

  if (!bs.isBalanced) {
    insights.push({
      level: 'CRITICAL',
      color: '#ef4444',
      icon: '⚖️',
      title: isAr ? 'تحذير عدم توازن ميزان المراجعة' : 'Trial Balance Out of Balance',
      detail: isAr ? 'يوجد فرق بين إجمالي الأصول والالتزامات وحقوق الملكية. راجع القيود اليدوية.' : 'Assets do not equal Liabilities + Equity. Audit manual journal entries.'
    });
  }

  if (insights.length === 0) {
    insights.push({
      level: 'SUCCESS',
      color: '#10b981',
      icon: '✨',
      title: isAr ? 'الوضع المالي والمخزني مستقر' : 'Financial & Inventory Health Optimal',
      detail: isAr
        ? `رصيد النقدية ${fmtNum(cashTotal)} EGP | التزامات الموردين ${fmtNum(apTotal)} EGP. ابدأ بتسجيل الحركات اليومية ليقوم الذكاء الاصطناعي بتوليد تنبؤات دقيقة.`
        : `Cash balance ${fmtNum(cashTotal)} EGP | AP ${fmtNum(apTotal)} EGP. Record daily transactions for predictive AI forecasting.`
    });
  }

  return insights;
}

function answerAiNaturalQuery(rawPrompt) {
  const q = String(rawPrompt || '').trim();
  const lower = q.toLowerCase();
  const isAr = AWADENO.lang === 'ar';
  const todayStr = new Date().toISOString().slice(0, 10);
  const pnl = computeIncomeStatement({ mode: 'AS_OF', asOfDate: todayStr });
  const bs = computeBalanceSheet();
  const balances = getAllAccountBalances();
  const { itemSummary } = computeStockSnapshot();
  const { stagnantItems, fastestItems, slowestItems } = computeStagnantAndTurnoverReport({ daysThreshold: 45 });
  const salesProfit = typeof computeItemsSalesAndProfitAnalytics === 'function' ? computeItemsSalesAndProfitAnalytics({}) : null;
  const settlements = typeof computeInvoiceSettlements === 'function' ? computeInvoiceSettlements(todayStr) : null;

  // Teach / Continuous Learning command ("تعلم:" or "احفظ قاعدة:" or "learn:")
  if (/^(تعلم|احفظ قاعدة|تذكر|learn)\s*[:：]/i.test(q)) {
    const ruleTxt = q.replace(/^(تعلم|احفظ قاعدة|تذكر|learn)\s*[:：]\s*/i, '').trim();
    window.saveAiLearnedRule(ruleTxt);
    return isAr
      ? `🧠 **تم حفظ المعلومة في ذاكرة الذكاء الاصطناعي المستمرة بنجاح!**
• القاعدة المسجلة: **${ruleTxt}**
• إجمالي القواعد والملاحظات المتعلمة في النظام الآن: **${AWADENO.aiLearnedNotes.length}**`
      : `🧠 **Saved to AWADENO AI Continuous Memory!**
• Rule: **${ruleTxt}**`;
  }

  const cashAccounts = AWADENO.accounts.filter((a) => isCashAccount(a.code));
  const cashTotal = cashAccounts.reduce((s, a) => s + Number(balances[a.code]?.netBalance || 0), 0);
  const invTotal = Object.values(itemSummary).reduce((s, x) => s + x.totalCost, 0);

  if (/ضريب|قيمة مضافة|منبع|vat|tax|wht/.test(lower)) {
    const vatOut = typeof getMatchingRoleAccountBalance === 'function' ? getMatchingRoleAccountBalance('VAT_OUT', ['2102']) : { balance: 0, accountLabel: '-' };
    const vatIn = typeof getMatchingRoleAccountBalance === 'function' ? getMatchingRoleAccountBalance('VAT_IN', ['1105']) : { balance: 0, accountLabel: '-' };
    const wht = typeof getMatchingRoleAccountBalance === 'function' ? getMatchingRoleAccountBalance('WHT', ['2103']) : { balance: 0, accountLabel: '-' };
    return isAr
      ? `🏛️ **الموقف الضريبي الشامل من شجرة الحسابات:**
• ضريبة القيمة المضافة مخرجات (${vatOut.accountLabel}): **${fmtNum(vatOut.balance)} EGP**
• ضريبة القيمة المضافة مدخلات (${vatIn.accountLabel}): **${fmtNum(vatIn.balance)} EGP**
• صافي ضريبة القيمة المضافة المستحقة: **${fmtNum(vatOut.balance - vatIn.balance)} EGP**
• ضريبة الخصم والتحصيل / منبع (${wht.accountLabel}): **${fmtNum(wht.balance)} EGP**`
      : `🏛️ **Tax Position:** VAT Out: ${fmtNum(vatOut.balance)} | VAT In: ${fmtNum(vatIn.balance)} | Net VAT: ${fmtNum(vatOut.balance - vatIn.balance)} | WHT: ${fmtNum(wht.balance)}`;
  }

  if (/ربحية|هامش|اكثر ربح|أكثر ربح|اقل ربح|أقل ربح|profitability|margin/.test(lower) && salesProfit) {
    const topP = salesProfit.mostProfitable.slice(0, 4).map((r, i) => `${i + 1}. **${r.item.name}** — مجمل الربح: **${fmtNum(r.grossProfit)} EGP** (هامش ${r.marginPct}%)`).join('\n') || '-';
    const lowP = salesProfit.leastProfitable.slice(0, 4).map((r, i) => `${i + 1}. **${r.item.name}** — مجمل الربح: **${fmtNum(r.grossProfit)} EGP** (هامش ${r.marginPct}%)`).join('\n') || '-';
    return isAr
      ? `💎 **تحليل ربحية الأصناف في النظام:**
**🏆 الأكثر ربحية:**
${topP}

**⚠️ الأقل ربحية:**
${lowP}`
      : `💎 **Item Profitability:**
**Most Profitable:**
${topP}

**Least Profitable:**
${lowP}`;
  }

  if (/ربح|خسارة|دخل|مبيعات|profit|income|sales|revenue/.test(lower)) {
    const topQtyTxt = salesProfit ? salesProfit.topSalesQty.slice(0, 3).map((r) => `${r.item.name} (${fmtNum(r.soldQty, 0)} ${r.item.unit || ''})`).join('، ') : '-';
    return isAr
      ? `📊 **ملخص قائمة الدخل والمبيعات حتى تاريخه (${todayStr}):**
• صافي المبيعات: **${fmtNum(pnl.netSales)} EGP**
• تكلفة البضاعة المباعة (COGS): **${fmtNum(pnl.cogs)} EGP**
• مجمل الربح: **${fmtNum(pnl.grossProfit)} EGP**
• الإيرادات الأخرى: **${fmtNum(pnl.otherRevenues)} EGP**
• المصروفات التشغيلية والإدارية: **${fmtNum(pnl.operatingExpenses)} EGP**
• صافي الربح النهائي: **${fmtNum(pnl.netProfit)} EGP**
• أعلى الأصناف مبيعاً بالكمية: **${topQtyTxt}**`
      : `📊 **Income Statement Summary (${todayStr}):**
• Net Sales: **${fmtNum(pnl.netSales)} EGP** | COGS: **${fmtNum(pnl.cogs)} EGP** | Gross Profit: **${fmtNum(pnl.grossProfit)} EGP** | Net Profit: **${fmtNum(pnl.netProfit)} EGP**`;
  }

  if (/راكد|رواكد|متوقف|stagnant|idle|dead/.test(lower)) {
    if (!stagnantItems.length) {
      return isAr ? '✅ لا توجد أصناف راكدة متوقفة لأكثر من 45 يوماً حالياً.' : '✅ No stagnant items idle >45 days found.';
    }
    const frozen = stagnantItems.reduce((s, x) => s + x.stockValue, 0);
    const top3 = stagnantItems.slice(0, 5).map((x, i) => `${i + 1}. **${x.item.name}** — رصيد: ${fmtNum(x.stockQty, 2)} ${x.item.unit || ''} | قيمة: ${fmtNum(x.stockValue)} EGP | متوقف منذ ${x.idleDays} يوم`).join('\n');
    return isAr
      ? `🧊 **تحليل رواكد المخازن (${stagnantItems.length} صنف بإجمالي ${fmtNum(frozen)} EGP):**
${top3}`
      : `🧊 **Stagnant Stock (${stagnantItems.length} items, ${fmtNum(frozen)} EGP):**
${top3}`;
  }

  if (/دوران|اكثر|أكثر|اقل|أقل|حركة|turnover|fast|slow|top/.test(lower)) {
    const topFast = fastestItems.slice(0, 3).map((x, i) => `${i + 1}. **${x.item.name}** (معدل دوران: ${x.turnoverRate}x | منصرف: ${fmtNum(x.outQty, 2)} ${x.item.unit || ''})`).join('\n') || '-';
    const topSlow = slowestItems.slice(0, 3).map((x, i) => `${i + 1}. **${x.item.name}** (معدل دوران: ${x.turnoverRate}x | رصيد: ${fmtNum(x.stockQty, 2)} ${x.item.unit || ''})`).join('\n') || '-';
    return isAr
      ? `🔄 **تحليل معدل دوران الأصناف:**
**الأكثر حركة ودوراناً (سريع):**
${topFast}

**الأقل حركة ودوراناً (بطيء):**
${topSlow}`
      : `🔄 **Inventory Turnover:**
**Fastest:**
${topFast}

**Slowest:**
${topSlow}`;
  }

  if (/تصنيع|انتاج|إنتاج|مستشف|صيدل|محلات|معارض|مول|قطاعات|manufacturing|hospital|pharmacy|shop|mall/.test(lower)) {
    const bomsCnt = AWADENO.manufacturing?.boms?.length || 0;
    const woCnt = AWADENO.manufacturing?.workOrders?.length || 0;
    const hospCnt = AWADENO.sectors?.hospitals?.length || 0;
    const pharmCnt = AWADENO.sectors?.pharmacies?.length || 0;
    const shopCnt = AWADENO.sectors?.shops?.length || 0;
    const mallCnt = AWADENO.sectors?.malls?.length || 0;
    return isAr
      ? `🏭 **حالة أنظمة التصنيع والقطاعات المتخصصة في AWADENO ERP:**
• نظام التصنيع والإنتاج: **${bomsCnt}** وصفة تصنيع (BOM) | **${woCnt}** أمر إنتاج منفذ
• المستشفيات والعيادات: **${hospCnt}** سجل/حركة
• الصيدليات: **${pharmCnt}** سجل/حركة
• المحلات التجارية: **${shopCnt}** سجل/حركة
• المعارض والمولات التجارية: **${mallCnt}** سجل/حركة
• مراكز التكلفة والأقسام: **${AWADENO.costCenters?.length || 0}** مركز تكلفة | **${AWADENO.departments?.length || 0}** قسم`
      : `🏭 **Manufacturing & Specialized Sectors:** BOMs: ${bomsCnt}, Work Orders: ${woCnt}, Hospitals: ${hospCnt}, Pharmacies: ${pharmCnt}, Shops: ${shopCnt}, Malls: ${mallCnt}`;
  }

  if (/خزينة|نقدية|بنك|سيولة|عملة|دولار|يورو|cash|bank|liquidity|balance/.test(lower)) {
    const cashBreakdown = cashAccounts.map((a) => `• ${a.code} — ${isAr ? a.name_ar : a.name_en}: **${fmtNum(balances[a.code]?.netBalance || 0)} EGP**`).join('\n') || '• —';
    return isAr
      ? `🏦 **موقف الخزائن والبنوك والسيولة والمركز المالي:**
${cashBreakdown}
• إجمالي السيولة المتاحة: **${fmtNum(cashTotal)} EGP**
• قيمة المخزون (IAS 2): **${fmtNum(invTotal)} EGP**
• إجمالي الأصول: **${fmtNum(bs.totalAssets)} EGP** | إجمالي الالتزامات: **${fmtNum(bs.totalLiabilities)} EGP**`
      : `🏦 **Liquidity & Financial Position:**
${cashBreakdown}
• Total Cash & Bank: **${fmtNum(cashTotal)} EGP** | Inventory: **${fmtNum(invTotal)} EGP** | Assets: **${fmtNum(bs.totalAssets)} EGP**`;
  }

  const insights = generateAiBusinessInsights();
  const learnedTxt = (AWADENO.aiLearnedNotes && AWADENO.aiLearnedNotes.length)
    ? `\n\n🧠 **قواعد وملاحظات الإدارة المتعلمة (${AWADENO.aiLearnedNotes.length}):**\n` + AWADENO.aiLearnedNotes.slice(0, 3).map((n) => `• ${n.text}`).join('\n')
    : '';

  return isAr
    ? `🤖 **التحليل الشامل المستمر لكافة أقسام نظام AWADENO ERP:**
• **المالية والحسابات:** إجمالي الحسابات المكوّدة **${AWADENO.accounts.length}** | القيود المرحلة **${AWADENO.journalEntries.length}** | صافي الربح **${fmtNum(pnl.netProfit)} EGP**
• **الخزينة والبنوك:** إجمالي السيولة **${fmtNum(cashTotal)} EGP** | السندات النقدية **${AWADENO.cashVouchers.length}**
• **المبيعات والمشتريات والمديونيات:** متبقي تحصيل العملاء **${fmtNum(settlements?.arSummary?.remaining || 0)} EGP** | متبقي سداد الموردين **${fmtNum(settlements?.apSummary?.remaining || 0)} EGP**
• **المخازن والأصناف:** **${AWADENO.warehouses.length}** مخزن | **${AWADENO.items.length}** صنف بقيمة **${fmtNum(invTotal)} EGP** | رواكد **${stagnantItems.length}** صنف
• **التصنيع والقطاعات:** **${AWADENO.manufacturing?.workOrders?.length || 0}** أمر إنتاج | **${AWADENO.costCenters?.length || 0}** مركز تكلفة

**أهم توصيات الذكاء الاصطناعي الآن:**
${insights.map((ins) => `${ins.icon} **${ins.title}:** ${ins.detail}`).join('\n')}${learnedTxt}

💡 *يمكنك تدريب المساعد باستمرار بكتابة: \`تعلم: [اكتب أي قاعدة أو ملاحظة محاسبية أو مخزنية]\`*`
    : `🤖 **AWADENO AI Full System Intelligence:**
• Accounts: **${AWADENO.accounts.length}** | Journals: **${AWADENO.journalEntries.length}** | Net Profit: **${fmtNum(pnl.netProfit)} EGP**
• Cash & Bank: **${fmtNum(cashTotal)} EGP** | Inventory: **${fmtNum(invTotal)} EGP**

**Recommendations:**
${insights.map((ins) => `${ins.icon} **${ins.title}:** ${ins.detail}`).join('\n')}`;
}

window.askAwadenoAi = function (presetText = null) {
  const inputEl = $('ai-chat-input');
  const prompt = presetText !== null ? presetText : (inputEl ? inputEl.value : '');
  if (!String(prompt || '').trim()) return;
  const reply = answerAiNaturalQuery(prompt);
  AWADENO.aiMessages.push(
    { role: 'user', text: String(prompt).trim(), time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
    { role: 'ai', text: reply, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
  );
  if (inputEl) inputEl.value = '';
  renderApp();
};

function renderAiCopilotView() {
  const isAr = AWADENO.lang === 'ar';
  const insights = generateAiBusinessInsights();
  const quickPrompts = isAr
    ? [
        'ما هو ملخص الأرباح والخسائر والمبيعات حتى اليوم؟',
        'ما هي الأصناف الأكثر ربحية والأقل ربحية؟',
        'ما هي الأصناف الراكدة في المخازن وقيمتها المجمدة؟',
        'اعرض أكثر الأصناف وأقل الأصناف معدل دوران',
        'ما هو الموقف الضريبي (القيمة المضافة والمنبع)؟',
        'ما هو موقف الخزائن والعملات والسيولة النقدية؟',
        'أعطني حالة التصنيع والقطاعات ومراكز التكلفة'
      ]
    : [
        'Show Profit & Loss and Sales summary as of today',
        'List stagnant warehouse items and frozen value',
        'Show highest and lowest turnover items',
        'What is our current cash liquidity and balance sheet?'
      ];

  return `
    <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid #8b5cf6;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <h2 style="margin:0 0 4px 0;">🤖 ${isAr ? 'مساعد الذكاء الاصطناعي والتحليلات التنبؤية (AWADENO AI Copilot)' : 'AWADENO AI Copilot & Predictive Analytics'}</h2>
          <p style="margin:0;opacity:0.78;font-size:0.84rem;">${isAr ? 'تحليل لحظي للبيانات المالية والمخزنية، اكتشاف الشذوذ، توقع نفاد المخزون، والإجابة الفورية على استفسارات الإدارة' : 'Real-time financial & inventory intelligence, anomaly detection, and natural-language Q&A'}</p>
        </div>
        <button type="button" class="aw-btn aw-btn-primary" onclick="askAwadenoAi('${isAr ? 'أعطني التقرير التنفيذي الشامل والتوصيات' : 'Give me full executive summary'}')">✨ ${isAr ? 'توليد تقرير تنفيذي ذكي' : 'Generate Executive Brief'}</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px;">
        ${insights.map((ins) => `
          <div class="aw-kpi-card" style="border-inline-start:4px solid ${ins.color};">
            <div style="font-weight:800;font-size:0.92rem;color:${ins.color};margin-bottom:5px;">${ins.icon} ${escHtml(ins.title)}</div>
            <div style="font-size:0.83rem;line-height:1.55;opacity:0.92;">${escHtml(ins.detail)}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="aw-card" style="padding:18px;">
      <h3 style="margin:0 0 10px 0;">💬 ${isAr ? 'اسأل الذكاء الاصطناعي عن حساباتك ومخازنك' : 'Ask AI About Your Accounts & Warehouses'}</h3>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
        ${quickPrompts.map((qp) => `
          <button type="button" class="aw-btn-sm" onclick="askAwadenoAi('${escHtml(qp)}')">⚡ ${escHtml(qp)}</button>
        `).join('')}
      </div>

      <div style="border:1px solid var(--border);border-radius:10px;padding:12px;min-height:180px;max-height:360px;overflow-y:auto;background:var(--bg-kpi);margin-bottom:12px;display:grid;gap:10px;">
        ${AWADENO.aiMessages.length === 0
          ? `<div style="text-align:center;opacity:0.7;padding:28px 10px;font-size:0.88rem;">${isAr ? 'اختر أحد الأسئلة السريعة أعلاه أو اكتب سؤالك بالأسفل ليقوم الذكاء الاصطناعي بتحليل بيانات النظام فوراً.' : 'Select a quick prompt above or type your question below for instant AI analysis.'}</div>`
          : AWADENO.aiMessages.map((m) => `
              <div style="padding:10px 13px;border-radius:10px;max-width:88%;justify-self:${m.role === 'user' ? 'start' : 'end'};background:${m.role === 'user' ? 'var(--accent)' : 'var(--bg-card)'};color:${m.role === 'user' ? 'var(--accent-text)' : 'var(--text-main)'};border:1px solid var(--border);white-space:pre-line;font-size:0.86rem;line-height:1.6;">
                <div style="font-size:0.72rem;opacity:0.75;margin-bottom:3px;">${m.role === 'user' ? (isAr ? 'أنت' : 'You') : '🤖 AWADENO AI'} • ${escHtml(m.time)}</div>
                <div>${escHtml(m.text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</div>
              </div>
            `).join('')
        }
      </div>

      <div style="display:flex;gap:8px;">
        <input id="ai-chat-input" class="aw-input" placeholder="${isAr ? 'اكتب سؤالك هنا (مثال: كم صافي الربح؟ أو ما هي الرواكد؟)...' : 'Ask a question...'}" onkeydown="if(event.key==='Enter'){event.preventDefault(); askAwadenoAi();}" />
        <button type="button" class="aw-btn aw-btn-primary" onclick="askAwadenoAi()">🚀 ${isAr ? 'تحليل' : 'Ask'}</button>
        ${AWADENO.aiMessages.length ? `<button type="button" class="aw-btn aw-btn-outline" data-aw-clear-ai="1">🗑️</button>` : ''}
      </div>
    </div>
  `;
}

/* =========================================================
   GRAPHICAL ANALYSIS (6 DETAILED CHARTS ON DASHBOARD)
   ========================================================= */

function renderGraphicalAnalysisSection(metrics) {
  const isAr = AWADENO.lang === 'ar';
  const barItems = [
    { label: isAr ? 'الخزينة والبنك' : 'Cash & Bank', value: Math.max(0, metrics.cashTotal), color: '#10b981' },
    { label: isAr ? 'صافي المبيعات' : 'Net Sales', value: Math.max(0, metrics.netSales), color: '#0284c7' },
    { label: isAr ? 'المخزون' : 'Inventory', value: Math.max(0, metrics.invTotal), color: '#eab308' },
    { label: isAr ? 'صافي الربح' : 'Net Profit', value: Math.max(0, metrics.netProfit), color: '#8b5cf6' }
  ];
  const maxVal = Math.max(100, ...barItems.map((i) => i.value));

  const cfItems = [
    { label: isAr ? 'تشغيلي' : 'Operating', val: metrics.cf.operating.netCash, color: '#0284c7' },
    { label: isAr ? 'استثماري' : 'Investing', val: metrics.cf.investing.netCash, color: '#8b5cf6' },
    { label: isAr ? 'تمويلي' : 'Financing', val: metrics.cf.financing.netCash, color: '#f59e0b' }
  ];
  const maxAbsCf = Math.max(100, ...cfItems.map((c) => Math.abs(c.val)));

  const tradeItems = [
    { label: isAr ? 'المبيعات' : 'Sales', value: Math.max(0, metrics.salesGross), color: '#10b981' },
    { label: isAr ? 'المشتريات' : 'Purchases', value: Math.max(0, metrics.purchasesGross), color: '#f97316' }
  ];
  const maxTrade = Math.max(100, ...tradeItems.map((tr) => tr.value));

  const expBreakdown = [
    { label: isAr ? 'تكلفة مبيعات' : 'COGS', value: Math.max(0, metrics.cogs), color: '#ef4444' },
    { label: isAr ? 'عمومية' : 'G&A', value: Math.max(0, metrics.gaExp), color: '#f59e0b' },
    { label: isAr ? 'بيع وتوزيع' : 'Selling', value: Math.max(0, metrics.sellExp), color: '#ec4899' }
  ];
  const maxExp = Math.max(100, ...expBreakdown.map((e) => e.value));

  // Chart 5: Top 5 Fastest Moving Items
  const topTurnover = (metrics.fastestItems || []).slice(0, 5);
  const maxTurn = Math.max(1, ...topTurnover.map((x) => x.turnoverRate));

  // Chart 6: Warehouse Stock Value Distribution
  const whBars = (metrics.warehouseValues || []).slice(0, 5);
  const maxWhVal = Math.max(100, ...whBars.map((w) => w.value));

  return `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;margin-top:16px;">
      <div class="aw-card" style="padding:15px;">
        <h3 style="margin:0 0 8px 0;font-size:0.95rem;">📈 ${isAr ? 'المؤشرات المالية والمخزون' : 'Financial & Stock KPIs'}</h3>
        <svg viewBox="0 0 420 205" style="width:100%;height:auto;display:block;">
          ${barItems.map((item, idx) => {
            const barHeight = Math.round((item.value / maxVal) * 125);
            const x = 35 + idx * 98;
            const y = 155 - barHeight;
            return `
              <rect x="${x}" y="${y}" width="54" height="${barHeight}" rx="6" fill="${item.color}" opacity="0.92"></rect>
              <text x="${x + 27}" y="${Math.max(14, y - 6)}" text-anchor="middle" fill="currentColor" font-size="11" font-weight="700">${fmtNum(item.value, 0)}</text>
              <text x="${x + 27}" y="178" text-anchor="middle" fill="currentColor" opacity="0.8" font-size="11">${item.label}</text>
            `;
          }).join('')}
          <line x1="20" y1="155" x2="405" y2="155" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.5"></line>
        </svg>
      </div>

      <div class="aw-card" style="padding:15px;">
        <h3 style="margin:0 0 8px 0;font-size:0.95rem;">💸 ${isAr ? 'التدفقات النقدية (IAS 7)' : 'Cash Flows (IAS 7)'}</h3>
        <svg viewBox="0 0 420 205" style="width:100%;height:auto;display:block;">
          <line x1="25" y1="102" x2="400" y2="102" stroke="currentColor" stroke-opacity="0.35" stroke-dasharray="4,4" stroke-width="1.2"></line>
          ${cfItems.map((c, idx) => {
            const h = Math.round((Math.abs(c.val) / maxAbsCf) * 65);
            const isPos = c.val >= 0;
            const x = 55 + idx * 115;
            const y = isPos ? (102 - h) : 102;
            return `
              <rect x="${x}" y="${y}" width="60" height="${Math.max(2, h)}" rx="5" fill="${c.color}"></rect>
              <text x="${x + 30}" y="${isPos ? Math.max(14, y - 6) : Math.min(178, y + h + 14)}" text-anchor="middle" fill="currentColor" font-size="11" font-weight="700">
                ${c.val >= 0 ? '+' : ''}${fmtNum(c.val, 0)}
              </text>
              <text x="${x + 30}" y="194" text-anchor="middle" fill="currentColor" opacity="0.8" font-size="11">${c.label}</text>
            `;
          }).join('')}
        </svg>
      </div>

      <div class="aw-card" style="padding:15px;">
        <h3 style="margin:0 0 8px 0;font-size:0.95rem;">⚖️ ${isAr ? 'المبيعات مقابل المشتريات' : 'Sales vs. Purchases'}</h3>
        <svg viewBox="0 0 420 205" style="width:100%;height:auto;display:block;">
          ${tradeItems.map((tr, idx) => {
            const h = Math.round((tr.value / maxTrade) * 125);
            const x = 85 + idx * 165;
            const y = 155 - h;
            return `
              <rect x="${x}" y="${y}" width="75" height="${h}" rx="6" fill="${tr.color}"></rect>
              <text x="${x + 37.5}" y="${Math.max(14, y - 6)}" text-anchor="middle" fill="currentColor" font-size="11" font-weight="700">${fmtNum(tr.value, 0)}</text>
              <text x="${x + 37.5}" y="178" text-anchor="middle" fill="currentColor" opacity="0.8" font-size="11">${tr.label}</text>
            `;
          }).join('')}
          <line x1="30" y1="155" x2="395" y2="155" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.5"></line>
        </svg>
      </div>

      <div class="aw-card" style="padding:15px;">
        <h3 style="margin:0 0 8px 0;font-size:0.95rem;">📉 ${isAr ? 'توزيع المصروفات والتكاليف' : 'Expenses Breakdown'}</h3>
        <svg viewBox="0 0 420 205" style="width:100%;height:auto;display:block;">
          ${expBreakdown.map((eb, idx) => {
            const h = Math.round((eb.value / maxExp) * 125);
            const x = 45 + idx * 118;
            const y = 155 - h;
            return `
              <rect x="${x}" y="${y}" width="64" height="${h}" rx="6" fill="${eb.color}"></rect>
              <text x="${x + 32}" y="${Math.max(14, y - 6)}" text-anchor="middle" fill="currentColor" font-size="11" font-weight="700">${fmtNum(eb.value, 0)}</text>
              <text x="${x + 32}" y="178" text-anchor="middle" fill="currentColor" opacity="0.8" font-size="11">${eb.label}</text>
            `;
          }).join('')}
          <line x1="20" y1="155" x2="405" y2="155" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.5"></line>
        </svg>
      </div>

      <div class="aw-card" style="padding:15px;">
        <h3 style="margin:0 0 8px 0;font-size:0.95rem;">🔥 ${isAr ? 'أعلى الأصناف معدل دوران' : 'Top Turnover Items'}</h3>
        ${topTurnover.length === 0
          ? `<p style="opacity:0.65;font-size:0.84rem;margin:28px 0;text-align:center;">${isAr ? 'لا توجد بيانات حركة أصناف بعد' : 'No item movement data yet'}</p>`
          : `<div style="display:grid;gap:9px;margin-top:8px;">
              ${topTurnover.map((it) => {
                const pct = Math.min(100, Math.round((it.turnoverRate / maxTurn) * 100));
                return `
                  <div>
                    <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:3px;">
                      <span>${escHtml(it.item.name)}</span>
                      <strong>${it.turnoverRate}x (${fmtNum(it.outQty, 0)})</strong>
                    </div>
                    <div style="height:8px;border-radius:6px;background:rgba(128,128,128,0.2);overflow:hidden;">
                      <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#0284c7,#38bdf8);"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>`
        }
      </div>

      <div class="aw-card" style="padding:15px;">
        <h3 style="margin:0 0 8px 0;font-size:0.95rem;">🏢 ${isAr ? 'توزيع قيمة المخزون على المخازن' : 'Stock Value by Warehouse'}</h3>
        ${whBars.length === 0
          ? `<p style="opacity:0.65;font-size:0.84rem;margin:28px 0;text-align:center;">${isAr ? 'لا توجد أرصدة مخزنية بعد' : 'No warehouse balances yet'}</p>`
          : `<div style="display:grid;gap:9px;margin-top:8px;">
              ${whBars.map((w) => {
                const pct = Math.min(100, Math.round((w.value / maxWhVal) * 100));
                return `
                  <div>
                    <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:3px;">
                      <span>${escHtml(w.name)}</span>
                      <strong>${fmtNum(w.value, 0)} EGP</strong>
                    </div>
                    <div style="height:8px;border-radius:6px;background:rgba(128,128,128,0.2);overflow:hidden;">
                      <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#eab308,#10b981);"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>`
        }
      </div>
    </div>
  `;
}

/* =========================================================
   UI VIEWS
   ========================================================= */

window.toggleThemeMode = function () {
  AWADENO.theme = AWADENO.theme === 'sky' ? 'dark' : 'sky';
  safeSetStorage('awadeno_theme_v9', AWADENO.theme);
  renderApp();
};

window.toggleLangMode = function () {
  AWADENO.lang = AWADENO.lang === 'ar' ? 'en' : 'ar';
  safeSetStorage('awadeno_lang_v9', AWADENO.lang);
  renderApp();
};

window.toggleSidebarDrawer = function () {
  AWADENO.sidebarOpen = !AWADENO.sidebarOpen;
  renderApp();
};

if (!AWADENO.navHistory) AWADENO.navHistory = [];

window.switchMainTab = function (tabId) {
  try {
    safeSetStorage(STORAGE_KEYS.accounts, AWADENO.accounts);
    safeSetStorage(STORAGE_KEYS.entries, AWADENO.journalEntries);
    safeSetStorage(STORAGE_KEYS.vouchers, AWADENO.cashVouchers);
    safeSetStorage(STORAGE_KEYS.warehouses, AWADENO.warehouses);
    safeSetStorage(STORAGE_KEYS.items, AWADENO.items);
    safeSetStorage(STORAGE_KEYS.entities, AWADENO.entities);
    safeSetStorage(STORAGE_KEYS.transactions, AWADENO.transactions);
  } catch (_) {}
  const nextTab = String(tabId || 'dashboard');
  if (!hasModulePermission(nextTab)) {
    alert(AWADENO.lang === 'ar' ? 'هذه الوحدة غير مفعلة للنشاط الحالي أو لا تملك صلاحيتها.' : 'This module is disabled for the current activity or you do not have access.');
    return;
  }
  if (AWADENO.regPage && AWADENO.regPage.active) {
    AWADENO.regPage.active = false;
    AWADENO.regPage.kind = null;
    AWADENO.regPage.draft = {};
  }
  if (AWADENO.currentTab && AWADENO.currentTab !== nextTab) {
    AWADENO.navHistory.push(AWADENO.currentTab);
    if (AWADENO.navHistory.length > 40) AWADENO.navHistory.shift();
  }
  AWADENO.currentTab = nextTab;
  if (window.innerWidth <= 768) AWADENO.sidebarOpen = false;
  renderApp();
};

window.goBackTab = function () {
  if (AWADENO.regPage && AWADENO.regPage.active) {
    closeRegistrationPage();
    return;
  }
  if (Array.isArray(AWADENO.navHistory) && AWADENO.navHistory.length > 0) {
    AWADENO.currentTab = AWADENO.navHistory.pop();
  } else {
    AWADENO.currentTab = 'dashboard';
  }
  if (window.innerWidth <= 768) AWADENO.sidebarOpen = false;
  renderApp();
};

window.closeCurrentTabToDashboard = function () {
  if (AWADENO.regPage && AWADENO.regPage.active) {
    AWADENO.regPage.active = false;
    AWADENO.regPage.kind = null;
    AWADENO.regPage.draft = {};
  }
  AWADENO.navHistory = [];
  AWADENO.currentTab = 'dashboard';
  if (window.innerWidth <= 768) AWADENO.sidebarOpen = false;
  renderApp();
};

window.switchSubTab = function (module, sub) {
  AWADENO.subTabs[module] = sub;
  renderApp();
};

window.openAccountStatement = function (accountCode) {
  AWADENO.statementFilters.accountCode = String(accountCode);
  AWADENO.currentTab = 'accounts';
  AWADENO.subTabs.accounts = 'statement';
  if (window.innerWidth <= 768) AWADENO.sidebarOpen = false;
  renderApp();
};

window.openCashFlowStatement = function () {
  AWADENO.currentTab = 'accounts';
  AWADENO.subTabs.accounts = 'cash_flow';
  if (window.innerWidth <= 768) AWADENO.sidebarOpen = false;
  renderApp();
};

function renderDashboardSummary() {
  const isAr = AWADENO.lang === 'ar';
  const balances = getAllAccountBalances();
  const { itemSummary, warehouseItemSummary } = computeStockSnapshot();
  const pnl = computeIncomeStatement({ mode: 'ALL' });
  const cf = computeStatementOfCashFlows(AWADENO.cashFlowFilters.fromDate, AWADENO.cashFlowFilters.toDate);
  const invTotal = Object.values(itemSummary).reduce((s, x) => s + x.totalCost, 0);
  const cashTotal = (balances['1101']?.netBalance || 0) + (balances['1102']?.netBalance || 0);
  const salesGross = AWADENO.transactions.filter((x) => x.type === 'SALE').reduce((s, x) => s + Number(x.subtotal || 0), 0);
  const purchasesGross = AWADENO.transactions.filter((x) => x.type === 'PURCHASE').reduce((s, x) => s + Number(x.subtotal || 0), 0);

  const { stagnantItems, fastestItems } = computeStagnantAndTurnoverReport({ daysThreshold: 45 });
  const aiTopInsight = generateAiBusinessInsights()[0];

  const warehouseValues = AWADENO.warehouses.map((wh) => {
    let val = 0;
    Object.values(warehouseItemSummary).forEach((entry) => {
      if (entry.warehouseId === wh.id) {
        const avg = itemSummary[entry.itemId]?.avgCost || 0;
        val += entry.qty * avg;
      }
    });
    return { name: wh.name, value: Number(val.toFixed(2)) };
  });

  return `
    <div class="aw-card" style="padding:18px;">
      <div class="aw-kpi-grid">
        <div class="aw-kpi-card" style="border-inline-start:4px solid #10b981;">
          <div class="aw-kpi-label">${isAr ? 'أرصدة الخزائن والبنوك' : 'Cash & Bank Balances'}</div>
          <div class="aw-kpi-val" style="color:#10b981;">${fmtNum(cashTotal)} EGP</div>
        </div>
        <div class="aw-kpi-card" style="border-inline-start:4px solid #0284c7;">
          <div class="aw-kpi-label">${isAr ? 'صافي التدفق النقدي' : 'Net Cash Flow'}</div>
          <div class="aw-kpi-val" style="color:#0284c7;">${cf.netChangeInCash >= 0 ? '+' : ''}${fmtNum(cf.netChangeInCash)} EGP</div>
        </div>
        <div class="aw-kpi-card" style="border-inline-start:4px solid #8b5cf6;">
          <div class="aw-kpi-label">${isAr ? 'صافي الربح (قائمة الدخل)' : 'Net Income'}</div>
          <div class="aw-kpi-val" style="color:#8b5cf6;">${fmtNum(pnl.netProfit)} EGP</div>
        </div>
        <div class="aw-kpi-card" style="border-inline-start:4px solid #eab308;">
          <div class="aw-kpi-label">${isAr ? 'قيمة المخزون (IAS 2)' : 'Inventory Value'}</div>
          <div class="aw-kpi-val" style="color:#eab308;">${fmtNum(invTotal)} EGP</div>
        </div>
        <div class="aw-kpi-card" style="border-inline-start:4px solid #ef4444;">
          <div class="aw-kpi-label">${isAr ? 'أصناف راكدة (>45 يوم)' : 'Stagnant Items (>45d)'}</div>
          <div class="aw-kpi-val" style="color:#ef4444;">${stagnantItems.length}</div>
        </div>
      </div>

      ${aiTopInsight ? `
        <div style="margin-top:14px;padding:11px 14px;border-radius:10px;background:rgba(139,92,246,0.12);border:1px solid rgba(139,92,246,0.35);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div style="font-size:0.85rem;">
            <strong>🤖 ${escHtml(aiTopInsight.title)}:</strong> ${escHtml(aiTopInsight.detail)}
          </div>
          <button type="button" class="aw-btn-sm aw-btn-primary" onclick="switchMainTab('ai_copilot')">🤖 ${isAr ? 'فتح المساعد الذكي' : 'Open AI Copilot'}</button>
        </div>
      ` : ''}

      <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="aw-btn aw-btn-success" onclick="switchMainTab('treasury'); openCashVoucherModal('CASH_RECEIPT');">➕ ${isAr ? 'سند استلام نقدية' : 'Cash Receipt'}</button>
        <button type="button" class="aw-btn aw-btn-danger" onclick="switchMainTab('treasury'); openCashVoucherModal('CASH_PAYMENT');">➖ ${isAr ? 'سند صرف نقدية' : 'Cash Payment'}</button>
        <button type="button" class="aw-btn aw-btn-primary" data-aw-nav-target="accounts:income_stmt">📊 ${isAr ? 'قائمة الدخل' : 'Income Statement'}</button>
        <button type="button" class="aw-btn aw-btn-outline" onclick="switchMainTab('item_card')">📋 ${isAr ? 'حركة صنف' : 'Item Card'}</button>
        <button type="button" class="aw-btn aw-btn-outline" onclick="switchMainTab('stock_ledger')">📦 ${isAr ? 'تقرير المخازن الشامل' : 'Full Stock Ledger'}</button>
      </div>
    </div>

    ${renderGraphicalAnalysisSection({
      cashTotal, netSales: pnl.netSales, invTotal, netProfit: pnl.netProfit,
      cf, salesGross, purchasesGross,
      cogs: pnl.cogs, gaExp: balances['5103']?.netBalance || 0, sellExp: balances['5104']?.netBalance || 0,
      fastestItems, warehouseValues
    })}
  `;
}

function renderAccountStatementView() {
  const isAr = AWADENO.lang === 'ar';
  const { accountCode, fromDate, toDate } = AWADENO.statementFilters;
  const stmt = computeAccountStatement(accountCode, fromDate, toDate);

  return `
    <div class="aw-card" style="padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <h3 style="margin:0;">📑 ${AWADENO.lang === 'ar' ? 'تقرير كشف حساب تفصيلي' : 'Detailed Account Statement'}</h3>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="exportStatementExcel()">📥 Excel</button>
          <button type="button" class="aw-btn aw-btn-success" onclick="printActiveReportView('${isAr ? 'كشف حساب تفصيلي' : 'Account Statement'}')">🖨️ ${isAr ? 'طباعة' : 'Print'}</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:14px;align-items:end;">
        ${renderAccountSearchInput('stmt-acc-search', accountCode, AWADENO.lang === 'ar' ? 'ابحث بالكود أو الاسم:' : 'Search Code or Name:')}
        <div>
          <label style="display:block;font-size:0.8rem;margin-bottom:4px;">${AWADENO.lang === 'ar' ? 'من تاريخ:' : 'From:'}</label>
          <input type="date" class="aw-input" value="${fromDate}" onchange="AWADENO.statementFilters.fromDate=this.value; renderApp();" />
        </div>
        <div>
          <label style="display:block;font-size:0.8rem;margin-bottom:4px;">${AWADENO.lang === 'ar' ? 'إلى تاريخ:' : 'To:'}</label>
          <input type="date" class="aw-input" value="${toDate}" onchange="AWADENO.statementFilters.toDate=this.value; renderApp();" />
        </div>
        <button type="button" class="aw-btn aw-btn-primary" onclick="const c=extractAccountCodeFromInput($('stmt-acc-search').value); if(c){AWADENO.statementFilters.accountCode=c; renderApp();}">🔍 ${AWADENO.lang === 'ar' ? 'عرض الكشف' : 'Show'}</button>
      </div>
      ${stmt ? `
        <div class="aw-kpi-grid" style="margin-bottom:14px;">
          <div class="aw-kpi-card"><div class="aw-kpi-label">${AWADENO.lang === 'ar' ? 'رصيد أول الفترة' : 'Opening'}</div><div class="aw-kpi-val">${fmtNum(stmt.openingBalance)}</div></div>
          <div class="aw-kpi-card"><div class="aw-kpi-label">${AWADENO.lang === 'ar' ? 'مدين الفترة' : 'Debit'}</div><div class="aw-kpi-val" style="color:#0284c7;">${fmtNum(stmt.periodDebit)}</div></div>
          <div class="aw-kpi-card"><div class="aw-kpi-label">${AWADENO.lang === 'ar' ? 'دائن الفترة' : 'Credit'}</div><div class="aw-kpi-val" style="color:#ec4899;">${fmtNum(stmt.periodCredit)}</div></div>
          <div class="aw-kpi-card"><div class="aw-kpi-label">${AWADENO.lang === 'ar' ? 'الرصيد الختامي' : 'Closing'}</div><div class="aw-kpi-val" style="color:#eab308;">${fmtNum(stmt.closingBalance)}</div></div>
        </div>
        <div style="overflow-x:auto;">
          <table class="aw-table">
            <thead><tr><th>${AWADENO.lang === 'ar' ? 'التاريخ' : 'Date'}</th><th>${AWADENO.lang === 'ar' ? 'المرجع' : 'Ref'}</th><th>${AWADENO.lang === 'ar' ? 'البيان' : 'Desc'}</th><th>${AWADENO.lang === 'ar' ? 'مدين' : 'Debit'}</th><th>${AWADENO.lang === 'ar' ? 'دائن' : 'Credit'}</th><th>${AWADENO.lang === 'ar' ? 'الرصيد المتحرك' : 'Running'}</th></tr></thead>
            <tbody>
              ${stmt.movements.length === 0 ? `<tr><td colspan="8" style="text-align:center;opacity:0.7;">—</td></tr>` :
                stmt.movements.map((m) => `
                  <tr>
                    <td>${escHtml(m.date)}</td>
                    <td>${escHtml(m.reference)}</td>
                    <td>${escHtml(m.description)}</td>
                    <td>${m.debit > 0 ? fmtNum(m.debit) : '—'}</td>
                    <td>${m.credit > 0 ? fmtNum(m.credit) : '—'}</td>
                    <td style="font-weight:700;">${fmtNum(m.runningBalance)}</td>
                  </tr>
                `).join('')
              }
            </tbody>
          </table>
        </div>
      ` : ''}
    </div>
  `;
}

function renderCashFlowStatementView() {
  const { fromDate, toDate } = AWADENO.cashFlowFilters;
  const cf = computeStatementOfCashFlows(fromDate, toDate);
  const renderSec = (title, sec) => `
    <div style="border:1px solid var(--border);border-radius:10px;margin-bottom:12px;overflow-x:auto;">
      <div style="padding:10px 14px;display:flex;justify-content:space-between;font-weight:700;background:rgba(128,128,128,0.08);">
        <span>${title}</span>
        <span style="color:${sec.netCash >= 0 ? '#10b981' : '#ef4444'};">${fmtNum(sec.netCash)} EGP</span>
      </div>
      <table class="aw-table">
        <thead><tr><th>${AWADENO.lang === 'ar' ? 'البند' : 'Item'}</th><th>+</th><th>-</th><th>${AWADENO.lang === 'ar' ? 'الصافي' : 'Net'}</th></tr></thead>
        <tbody>
          ${sec.items.length === 0 ? `<tr><td colspan="4" style="text-align:center;opacity:0.7;">—</td></tr>` :
            sec.items.map((r) => `<tr><td>${escHtml(r.accountName)}</td><td>${fmtNum(r.inflow)}</td><td>${fmtNum(r.outflow)}</td><td>${fmtNum(r.net)}</td></tr>`).join('')
          }
        </tbody>
      </table>
    </div>
  `;
  return `
    <div class="aw-card" style="padding:18px;border-inline-start:4px solid #10b981;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <h2 style="margin:0;">💸 ${AWADENO.lang === 'ar' ? 'قائمة التدفقات النقدية (IAS 7)' : 'Statement of Cash Flows (IAS 7)'}</h2>
        <button type="button" class="aw-btn aw-btn-outline" onclick="exportCashFlowExcel()">📥 Excel</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:12px;">
        <input type="date" class="aw-input" value="${fromDate}" onchange="AWADENO.cashFlowFilters.fromDate=this.value; renderApp();" />
        <input type="date" class="aw-input" value="${toDate}" onchange="AWADENO.cashFlowFilters.toDate=this.value; renderApp();" />
      </div>
      ${renderSec(AWADENO.lang === 'ar' ? '⚙️ الأنشطة التشغيلية' : '⚙️ Operating', cf.operating)}
      ${renderSec(AWADENO.lang === 'ar' ? '🏗️ الأنشطة الاستثمارية' : '🏗️ Investing', cf.investing)}
      ${renderSec(AWADENO.lang === 'ar' ? '🏦 الأنشطة التمويلية' : '🏦 Financing', cf.financing)}
      <div class="aw-kpi-card" style="margin-top:10px;">
        <div>${AWADENO.lang === 'ar' ? 'رصيد النقدية أول الفترة:' : 'Opening Cash:'} <strong>${fmtNum(cf.openingCash)} EGP</strong></div>
        <div>${AWADENO.lang === 'ar' ? 'صافي التغير في النقدية:' : 'Net Change:'} <strong>${fmtNum(cf.netChangeInCash)} EGP</strong></div>
        <div style="color:#10b981;font-size:1.08rem;margin-top:4px;">${AWADENO.lang === 'ar' ? 'رصيد النقدية آخر الفترة:' : 'Closing Cash:'} <strong>${fmtNum(cf.closingCash)} EGP</strong></div>
      </div>
    </div>
  `;
}


function renderTrialBalanceView() {
  const isAr = AWADENO.lang === 'ar';
  const balances = getAllAccountBalances();
  let totalDr = 0;
  let totalCr = 0;
  const rows = [...AWADENO.accounts]
    .sort((a, b) => String(a.code).localeCompare(String(b.code)))
    .map((acc) => {
      const bal = Number(balances[acc.code]?.netBalance || 0);
      let dr = 0;
      let cr = 0;
      if (acc.normal_balance === 'DEBIT') {
        if (bal >= 0) dr = bal;
        else cr = Math.abs(bal);
      } else {
        if (bal >= 0) cr = bal;
        else dr = Math.abs(bal);
      }
      totalDr += dr;
      totalCr += cr;
      return { acc, dr, cr, bal };
    });
  const isBalanced = Math.abs(totalDr - totalCr) < 0.01;

  return `
    <div class="aw-card" style="padding:18px;overflow-x:auto;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <h3 style="margin:0 0 4px 0;">⚖️ ${isAr ? 'ميزان المراجعة (Trial Balance)' : 'Trial Balance'}</h3>
          <span style="font-size:0.82rem;font-weight:700;color:${isBalanced ? '#10b981' : '#ef4444'};">${isBalanced ? (isAr ? '✅ متوازن' : '✅ Balanced') : (isAr ? '⚠️ غير متوازن' : '⚠️ Unbalanced')}</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="exportTrialBalanceExcel()">📥 Excel</button>
          <button type="button" class="aw-btn aw-btn-success" onclick="printActiveReportView('${isAr ? 'ميزان المراجعة' : 'Trial Balance'}')">🖨️ ${isAr ? 'طباعة' : 'Print'}</button>
        </div>
      </div>
      <table class="aw-table">
        <thead>
          <tr>
            <th>${isAr ? 'الكود' : 'Code'}</th>
            <th>${isAr ? 'الحساب' : 'Account'}</th>
            <th>${isAr ? 'مدين' : 'Debit'}</th>
            <th>${isAr ? 'دائن' : 'Credit'}</th>
            <th>${isAr ? 'كشف' : 'Stmt'}</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(({ acc, dr, cr }) => `
            <tr>
              <td><strong>${escHtml(acc.code)}</strong></td>
              <td>${escHtml(isAr ? acc.name_ar : acc.name_en)}</td>
              <td>${dr > 0 ? fmtNum(dr) : '—'}</td>
              <td>${cr > 0 ? fmtNum(cr) : '—'}</td>
              <td><button type="button" class="aw-btn-sm" onclick="openAccountStatement('${acc.code}')">📑</button></td>
            </tr>
          `).join('')}
          <tr style="font-weight:800;background:var(--bg-kpi);">
            <td colspan="2">${isAr ? 'الإجمالي' : 'Total'}</td>
            <td>${fmtNum(totalDr)}</td>
            <td>${fmtNum(totalCr)}</td>
            <td></td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
}

window.exportTrialBalanceExcel = function () {
  const isAr = AWADENO.lang === 'ar';
  const balances = getAllAccountBalances();
  const rows = [...AWADENO.accounts]
    .sort((a, b) => String(a.code).localeCompare(String(b.code)))
    .map((acc) => {
      const bal = Number(balances[acc.code]?.netBalance || 0);
      const dr = acc.normal_balance === 'DEBIT' ? (bal >= 0 ? bal : 0) : (bal < 0 ? Math.abs(bal) : 0);
      const cr = acc.normal_balance === 'CREDIT' ? (bal >= 0 ? bal : 0) : (bal < 0 ? Math.abs(bal) : 0);
      return [acc.code, isAr ? acc.name_ar : acc.name_en, dr, cr];
    });
  window.exportToExcelSheet('Trial_Balance', 'TrialBalance', ['Code', 'Account', 'Debit', 'Credit'], rows);
};

function renderIncomeStatementView() {
  const isAr = AWADENO.lang === 'ar';
  const f = AWADENO.incomeFilters;
  const pnl = computeIncomeStatement(f);
  const isDetailed = f.detailLevel === 'DETAILED';

  return `
    <div class="aw-card" style="padding:18px;overflow-x:auto;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div>
          <h2 style="margin:0 0 4px 0;">📊 ${isAr ? 'قائمة الدخل المحددة بفترة أو بتاريخ (IFRS 18)' : 'Income Statement (Period / As-Of Date)'}</h2>
          <p style="margin:0;opacity:0.75;font-size:0.82rem;">
            ${f.mode === 'PERIOD'
              ? (isAr ? `عن الفترة من ${f.fromDate || 'البداية'} إلى ${f.toDate || 'الآن'}` : `For period ${f.fromDate} to ${f.toDate}`)
              : (isAr ? `تراكمي حتى تاريخ ${f.asOfDate || 'اليوم'}` : `Cumulative as of ${f.asOfDate}`)}
          </p>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="aw-btn-sm ${isDetailed ? 'aw-btn-primary' : ''}" data-aw-inc-detail="DETAILED">📋 ${isAr ? 'تفصيلي' : 'Detailed'}</button>
          <button type="button" class="aw-btn-sm ${!isDetailed ? 'aw-btn-primary' : ''}" data-aw-inc-detail="SUMMARY">📑 ${isAr ? 'مختصر' : 'Summary'}</button>
          <button type="button" class="aw-btn aw-btn-outline" onclick="exportIncomeStatementExcel()">📥 Excel</button>
          <button type="button" class="aw-btn aw-btn-success" onclick="printActiveReportView('${isAr ? 'قائمة الدخل' : 'Income Statement'}')">🖨️ ${isAr ? 'طباعة' : 'Print'}</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px;padding:12px;border-radius:10px;background:var(--bg-kpi);">
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'نوع التحديد الزمني:' : 'Filter Type:'}</label>
          <select class="aw-input" onchange="AWADENO.incomeFilters.mode=this.value; renderApp();">
            <option value="PERIOD" ${f.mode === 'PERIOD' ? 'selected' : ''}>${isAr ? 'محدد بفترة (من - إلى)' : 'Date Range (From - To)'}</option>
            <option value="AS_OF" ${f.mode === 'AS_OF' ? 'selected' : ''}>${isAr ? 'محدد بتاريخ (حتى تاريخ)' : 'As of Specific Date'}</option>
          </select>
        </div>
        ${f.mode === 'PERIOD' ? `
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'من تاريخ:' : 'From Date:'}</label>
            <input type="date" class="aw-input" value="${f.fromDate}" onchange="AWADENO.incomeFilters.fromDate=this.value; renderApp();" />
          </div>
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'إلى تاريخ:' : 'To Date:'}</label>
            <input type="date" class="aw-input" value="${f.toDate}" onchange="AWADENO.incomeFilters.toDate=this.value; renderApp();" />
          </div>
        ` : `
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'حتى تاريخ:' : 'As of Date:'}</label>
            <input type="date" class="aw-input" value="${f.asOfDate}" onchange="AWADENO.incomeFilters.asOfDate=this.value; renderApp();" />
          </div>
        `}
      </div>

      <table class="aw-table">
        <thead>
          <tr>
            <th>${isAr ? 'البند / الحساب' : 'Line Item / Account'}</th>
            <th>${isAr ? 'القيمة (EGP)' : 'Amount (EGP)'}</th>
          </tr>
        </thead>
        <tbody>
          ${isDetailed ? pnl.revRows.filter((r) => r.incomeRole === 'SALES_REVENUE').map((r) => `
            <tr><td style="padding-inline-start:22px;opacity:0.9;">• ${escHtml(getAccountName(r.code))}</td><td>${fmtNum(r.amount)}</td></tr>
          `).join('') : ''}
          <tr style="font-weight:700;background:rgba(2,132,199,0.06);"><td>${isAr ? 'صافي المبيعات' : 'Net Sales'}</td><td>${fmtNum(pnl.netSales)}</td></tr>

          ${isDetailed ? pnl.expRows.filter((e) => e.incomeRole === 'COGS').map((e) => `
            <tr><td style="padding-inline-start:22px;opacity:0.9;">• ${escHtml(getAccountName(e.code))}</td><td style="color:#ef4444;">(${fmtNum(e.amount)})</td></tr>
          `).join('') : ''}
          <tr><td>${isAr ? 'تكلفة البضاعة المباعة (COGS)' : 'Cost of Goods Sold'}</td><td style="color:#ef4444;">(${fmtNum(pnl.cogs)})</td></tr>
          <tr style="font-weight:800;background:rgba(234,179,8,0.08);"><td>${isAr ? 'مجمل الربح' : 'Gross Profit'}</td><td style="color:#eab308;">${fmtNum(pnl.grossProfit)}</td></tr>

          ${isDetailed ? pnl.revRows.filter((r) => r.incomeRole !== 'SALES_REVENUE').map((r) => `
            <tr><td style="padding-inline-start:22px;opacity:0.9;">• ${escHtml(getAccountName(r.code))}</td><td>${fmtNum(r.amount)}</td></tr>
          `).join('') : ''}
          <tr><td>${isAr ? 'إجمالي الإيرادات الأخرى' : 'Other Revenues'}</td><td>${fmtNum(pnl.otherRevenues)}</td></tr>

          ${isDetailed ? pnl.expRows.filter((e) => e.incomeRole !== 'COGS').map((e) => `
            <tr><td style="padding-inline-start:22px;opacity:0.9;">• ${escHtml(getAccountName(e.code))}</td><td>(${fmtNum(e.amount)})</td></tr>
          `).join('') : ''}
          <tr><td>${isAr ? 'إجمالي المصروفات التشغيلية والإدارية' : 'Operating Expenses'}</td><td style="color:#ef4444;">(${fmtNum(pnl.operatingExpenses)})</td></tr>

          <tr style="font-weight:900;font-size:1.05rem;background:rgba(16,185,129,0.12);">
            <td>${isAr ? 'صافي الربح / (الخسارة) عن الفترة' : 'Net Profit / (Loss)'}</td>
            <td style="color:${pnl.netProfit >= 0 ? '#10b981' : '#ef4444'};">${fmtNum(pnl.netProfit)} EGP</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
}


window.exportBalanceSheetExcel = function () {
  const isAr = AWADENO.lang === 'ar';
  const bs = computeBalanceSheet();
  const rows = [
    ...bs.assets.map((a) => [isAr ? 'الأصول' : 'Assets', a.code, isAr ? a.name_ar : a.name_en, a.balance]),
    [isAr ? 'إجمالي الأصول' : 'Total Assets', '', '', bs.totalAssets],
    ...bs.liabilities.map((l) => [isAr ? 'الالتزامات' : 'Liabilities', l.code, isAr ? l.name_ar : l.name_en, l.balance]),
    ...bs.equity.map((e) => [isAr ? 'حقوق الملكية' : 'Equity', e.code, isAr ? e.name_ar : e.name_en, e.balance]),
    [isAr ? 'صافي ربح الفترة' : 'Period Net Income', '', '', bs.netCurrentPeriodIncome],
    [isAr ? 'إجمالي الالتزامات وحقوق الملكية' : 'Total Liabilities & Equity', '', '', bs.totalLiabAndEquity]
  ];
  window.exportToExcelSheet('Balance_Sheet', 'BalanceSheet', ['Section', 'Code', 'Account', 'Amount (EGP)'], rows);
};

function renderBalanceSheetView() {
  const isAr = AWADENO.lang === 'ar';
  const bs = computeBalanceSheet();
  const isDetailed = AWADENO.financialReportMode === 'DETAILED';
  const currentAssets = bs.assets.filter((a) => a.sub_category === 'CURRENT_ASSET' || String(a.code).startsWith('11')).reduce((s, a) => s + a.balance, 0);
  const nonCurrentAssets = bs.assets.filter((a) => !(a.sub_category === 'CURRENT_ASSET' || String(a.code).startsWith('11'))).reduce((s, a) => s + a.balance, 0);

  return `
    <div class="aw-card" style="padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <h2 style="margin:0;">🏛️ ${isAr ? 'قائمة المركز المالي' : 'Balance Sheet'}</h2>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <button type="button" class="aw-btn-sm ${isDetailed ? 'aw-btn-primary' : ''}" onclick="AWADENO.financialReportMode='DETAILED'; renderApp();">📋 ${isAr ? 'تفصيلي' : 'Detailed'}</button>
          <button type="button" class="aw-btn-sm ${!isDetailed ? 'aw-btn-primary' : ''}" onclick="AWADENO.financialReportMode='SUMMARY'; renderApp();">📑 ${isAr ? 'مختصر' : 'Summary'}</button>
          <button type="button" class="aw-btn aw-btn-outline" onclick="exportBalanceSheetExcel()">📥 Excel</button>
          <button type="button" class="aw-btn aw-btn-success" onclick="printActiveReportView('${isAr ? 'قائمة المركز المالي' : 'Balance Sheet'}')">🖨️ ${isAr ? 'طباعة' : 'Print'}</button>
          <span style="font-weight:700;color:${bs.isBalanced ? '#10b981' : '#ef4444'};">${bs.isBalanced ? '✅ Balanced' : '⚠️ Unbalanced'}</span>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;overflow-x:auto;">
        <table class="aw-table">
          <thead><tr><th>${isAr ? 'الأصول' : 'Assets'}</th><th>EGP</th></tr></thead>
          <tbody>
            ${isDetailed
              ? bs.assets.map((a) => `<tr><td>${escHtml(getAccountName(a.code))}</td><td>${fmtNum(a.balance)}</td></tr>`).join('')
              : `
                <tr><td>${isAr ? 'الأصول المتداولة' : 'Current Assets'}</td><td>${fmtNum(currentAssets)}</td></tr>
                <tr><td>${isAr ? 'الأصول غير المتداولة (الثابتة)' : 'Non-Current Assets'}</td><td>${fmtNum(nonCurrentAssets)}</td></tr>
              `
            }
            <tr style="font-weight:800;"><td>${isAr ? 'إجمالي الأصول' : 'Total Assets'}</td><td>${fmtNum(bs.totalAssets)}</td></tr>
          </tbody>
        </table>
        <table class="aw-table">
          <thead><tr><th>${isAr ? 'الالتزامات وحقوق الملكية' : 'Liabilities & Equity'}</th><th>EGP</th></tr></thead>
          <tbody>
            ${isDetailed ? `
              ${bs.liabilities.map((l) => `<tr><td>${escHtml(getAccountName(l.code))}</td><td>${fmtNum(l.balance)}</td></tr>`).join('')}
              ${bs.equity.map((e) => `<tr><td>${escHtml(getAccountName(e.code))}</td><td>${fmtNum(e.balance)}</td></tr>`).join('')}
            ` : `
              <tr><td>${isAr ? 'إجمالي الالتزامات' : 'Total Liabilities'}</td><td>${fmtNum(bs.totalLiabilities)}</td></tr>
              <tr><td>${isAr ? 'حقوق الملكية الأساسية' : 'Base Equity'}</td><td>${fmtNum(bs.totalEquityWithNetIncome - bs.netCurrentPeriodIncome)}</td></tr>
            `}
            <tr><td>${isAr ? 'صافي ربح الفترة' : 'Period Net Income'}</td><td>${fmtNum(bs.netCurrentPeriodIncome)}</td></tr>
            <tr style="font-weight:800;"><td>${isAr ? 'الإجمالي' : 'Total'}</td><td>${fmtNum(bs.totalLiabAndEquity)}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderGeneralLedgerModule() {
  const sub = AWADENO.subTabs.accounts;
  const balances = getAllAccountBalances();

  return `
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
      <button type="button" class="aw-btn ${sub === 'coa' ? 'aw-btn-primary' : 'aw-btn-outline'}" onclick="switchSubTab('accounts','coa')">🗂️ ${AWADENO.lang === 'ar' ? 'دليل الحسابات' : 'COA'}</button>
      <button type="button" class="aw-btn ${sub === 'journal' ? 'aw-btn-primary' : 'aw-btn-outline'}" onclick="switchSubTab('accounts','journal')">📒 ${AWADENO.lang === 'ar' ? 'القيود (يدوي/تلقائي)' : 'Journals'}</button>
      <button type="button" class="aw-btn ${sub === 'statement' ? 'aw-btn-primary' : 'aw-btn-outline'}" onclick="switchSubTab('accounts','statement')">📑 ${AWADENO.lang === 'ar' ? 'كشف حساب' : 'Statement'}</button>
      <button type="button" class="aw-btn ${sub === 'cash_flow' ? 'aw-btn-primary' : 'aw-btn-outline'}" onclick="switchSubTab('accounts','cash_flow')">💸 ${AWADENO.lang === 'ar' ? 'التدفقات النقدية' : 'Cash Flows'}</button>
      <button type="button" class="aw-btn ${sub === 'income_stmt' ? 'aw-btn-primary' : 'aw-btn-outline'}" onclick="switchSubTab('accounts','income_stmt')">📊 ${AWADENO.lang === 'ar' ? 'قائمة الدخل' : 'Income'}</button>
      <button type="button" class="aw-btn ${sub === 'balance_sheet' ? 'aw-btn-primary' : 'aw-btn-outline'}" onclick="switchSubTab('accounts','balance_sheet')">🏛️ ${AWADENO.lang === 'ar' ? 'المركز المالي' : 'Balance Sheet'}</button>
      <button type="button" class="aw-btn ${sub === 'trial_balance' ? 'aw-btn-primary' : 'aw-btn-outline'}" onclick="switchSubTab('accounts','trial_balance')">⚖️ ${AWADENO.lang === 'ar' ? 'ميزان المراجعة' : 'Trial Balance'}</button>
    </div>

    ${sub === 'statement' ? renderAccountStatementView() : ''}
    ${sub === 'cash_flow' ? renderCashFlowStatementView() : ''}
    ${sub === 'income_stmt' ? renderIncomeStatementView() : ''}
    ${sub === 'balance_sheet' ? renderBalanceSheetView() : ''}

    ${sub === 'coa' ? `
      ${AWADENO.regPage && AWADENO.regPage.active ? `
        <div class="aw-card" style="padding:12px 16px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;border-inline-start:4px solid #10b981;">
          <span style="font-size:0.84rem;font-weight:700;">${AWADENO.lang === 'ar' ? 'بعد الانتهاء من التكويد يمكنك العودة وإعادة بناء القيد وتحديث البيانات تلقائيًا' : 'Once finished coding, return to rebuild entry & refresh data automatically'}</span>
          <button type="button" class="aw-btn-sm aw-btn-success" onclick="switchMainTab(AWADENO.regPage.returnTab || 'sales'); AWADENO.regPage.active = true; rebuildDraftEntryAndSyncAfterCoding();">🔄 ${AWADENO.lang === 'ar' ? 'رجوع وإعادة بناء القيد وتحديث البيانات' : 'Return & Rebuild Entry'}</button>
        </div>
      ` : ''}
      ${renderCoaTreeView()}
    ` : ''}

    ${sub === 'journal' ? `
      <div class="aw-card" style="padding:18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <h3 style="margin:0;">📒 ${AWADENO.lang === 'ar' ? 'قيود اليومية (تلقائية ويدوية)' : 'Journal Entries (Auto & Manual)'}</h3>
          <button type="button" class="aw-btn aw-btn-primary" onclick="openManualJournalModal()">➕ ${AWADENO.lang === 'ar' ? 'تسجيل قيد يدوي' : 'Manual Journal Entry'}</button>
        </div>
        ${AWADENO.journalEntries.length === 0 ? `<p style="opacity:0.7;">—</p>` :
          [...AWADENO.journalEntries].reverse().map((je) => `
            <div style="border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
                <div>
                  <strong>${escHtml(je.entryNo)}</strong> | ${escHtml(je.date)} — ${escHtml(je.description)}
                  <span style="font-size:0.76rem;opacity:0.75;"> (${escHtml(je.sourceType)})</span>
                </div>
                <div style="display:flex;gap:6px;align-items:center;">
                  ${canEditRecord(true) ? `<button type=\"button\" class=\"aw-btn-sm\" onclick=\"openManualJournalModal('${je.id}')\">${t('editBtn')}</button>` : ''}
                  ${canDeleteRecord(true) ? `<button type=\"button\" class=\"aw-btn-sm aw-btn-danger\" onclick=\"deleteJournalEntry('${je.id}')\">${t('deleteBtn')}</button>` : ''}
                </div>
              </div>
              <div style="overflow-x:auto;">
                <table class="aw-table">
                  <thead><tr><th>${AWADENO.lang === 'ar' ? 'الحساب' : 'Account'}</th><th>${AWADENO.lang === 'ar' ? 'مدين' : 'Debit'}</th><th>${AWADENO.lang === 'ar' ? 'دائن' : 'Credit'}</th></tr></thead>
                  <tbody>
                    ${je.lines.map((l) => `
                      <tr>
                        <td>${escHtml(getAccountName(l.accountCode))}</td>
                        <td>${l.debit > 0 ? fmtNum(l.debit) : '—'}</td>
                        <td>${l.credit > 0 ? fmtNum(l.credit) : '—'}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          `).join('')
        }
      </div>
    ` : ''}

    ${sub === 'trial_balance' ? `
      <div class="aw-card" style="padding:18px;overflow-x:auto;">
        <h3 style="margin:0 0 12px 0;">⚖️ ${AWADENO.lang === 'ar' ? 'ميزان المراجعة' : 'Trial Balance'}</h3>
        <table class="aw-table">
          <thead><tr><th>${AWADENO.lang === 'ar' ? 'الكود' : 'Code'}</th><th>${AWADENO.lang === 'ar' ? 'الحساب' : 'Account'}</th><th>${AWADENO.lang === 'ar' ? 'مدين' : 'Debit'}</th><th>${AWADENO.lang === 'ar' ? 'دائن' : 'Credit'}</th></tr></thead>
          <tbody>
            ${[...AWADENO.accounts].sort((a, b) => a.code.localeCompare(b.code)).map((acc) => {
              const bal = balances[acc.code]?.netBalance || 0;
              const dr = acc.normal_balance === 'DEBIT' && bal >= 0 ? bal : 0;
              const cr = acc.normal_balance === 'CREDIT' && bal >= 0 ? bal : 0;
              return `<tr><td>${acc.code}</td><td>${escHtml(AWADENO.lang === 'ar' ? acc.name_ar : acc.name_en)}</td><td>${fmtNum(dr)}</td><td>${fmtNum(cr)}</td></tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    ` : ''}
  `;
}

function renderTreasuryView() {
  const balances = getAllAccountBalances();
  const cashAccounts = AWADENO.accounts.filter((a) => isCashAccount(a.code));

  return `
    <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid #0284c7;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <h2 style="margin:0 0 4px 0;">🏦 ${AWADENO.lang === 'ar' ? 'الخزينة والبنوك — سندات القبض والصرف الموحدة' : 'Cash & Banking Vouchers'}</h2>
          <p style="margin:0;opacity:0.75;font-size:0.85rem;">${AWADENO.lang === 'ar' ? 'مرتبطة مباشرة بشجرة الحسابات مع بحث سريع بالكود أو الاسم' : 'Linked directly to GL Accounts with fast search'}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="aw-btn aw-btn-success" onclick="openCashVoucherModal('CASH_RECEIPT')">➕ ${AWADENO.lang === 'ar' ? 'سند استلام نقدية' : 'Receipt Voucher'}</button>
          <button type="button" class="aw-btn aw-btn-danger" onclick="openCashVoucherModal('CASH_PAYMENT')">➖ ${AWADENO.lang === 'ar' ? 'سند صرف نقدية' : 'Payment Voucher'}</button>
          <button type="button" class="aw-btn aw-btn-outline" onclick="exportVouchersExcel()">📥 Excel</button>
        </div>
      </div>

      <div class="aw-kpi-grid" style="margin-top:14px;">
        ${cashAccounts.map((acc) => `
          <div class="aw-kpi-card">
            <div class="aw-kpi-label">${acc.code} — ${escHtml(AWADENO.lang === 'ar' ? acc.name_ar : acc.name_en)}</div>
            <div class="aw-kpi-val" style="color:#10b981;">${fmtNum(balances[acc.code]?.netBalance || 0)} EGP</div>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="aw-card" style="padding:18px;overflow-x:auto;">
      <h3 style="margin:0 0 12px 0;">📋 ${AWADENO.lang === 'ar' ? 'سجل السندات النقدية' : 'Cash Vouchers Log'}</h3>
      <table class="aw-table">
        <thead>
          <tr>
            <th>${AWADENO.lang === 'ar' ? 'رقم السند' : 'Voucher #'}</th>
            <th>${AWADENO.lang === 'ar' ? 'التاريخ' : 'Date'}</th>
            <th>${AWADENO.lang === 'ar' ? 'النوع' : 'Type'}</th>
            <th>${AWADENO.lang === 'ar' ? 'حساب الخزينة/البنك' : 'Treasury'}</th>
            <th>${AWADENO.lang === 'ar' ? 'الحساب المقابل' : 'Contra GL'}</th>
            <th>${AWADENO.lang === 'ar' ? 'المبلغ' : 'Amount'}</th>
            <th>${AWADENO.lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
          </tr>
        </thead>
        <tbody>
          ${AWADENO.cashVouchers.length === 0 ? `<tr><td colspan="7" style="text-align:center;opacity:0.7;">—</td></tr>` :
            AWADENO.cashVouchers.map((v) => `
              <tr>
                <td><strong>${escHtml(v.voucherNo)}</strong></td>
                <td>${escHtml(v.date)}</td>
                <td>${v.type === 'CASH_RECEIPT' ? (AWADENO.lang === 'ar' ? '📥 استلام نقدية' : '📥 Receipt') : (AWADENO.lang === 'ar' ? '📤 صرف نقدية' : '📤 Payment')}</td>
                <td>${escHtml(getAccountName(v.treasuryAccount))}</td>
                <td>${escHtml(getAccountName(v.contraAccount))} ${v.linkedDocNo ? `<span style="padding:2px 6px;border-radius:5px;background:rgba(2,132,199,0.15);color:var(--accent);font-size:0.74rem;font-weight:700;">🔗 ${escHtml(v.linkedDocNo)}</span>` : ''}</td>
                <td style="font-weight:700;">${fmtNum(v.amount)}</td>
                <td style="display:flex;gap:6px;">
                  <button type="button" class="aw-btn-sm aw-btn-outline" onclick="openCashVoucherPrintModal('${v.id}')">🖨️ ${AWADENO.lang === 'ar' ? 'طباعة' : 'Print'}</button>
                  ${canEditRecord(true) ? `<button type=\"button\" class=\"aw-btn-sm\" onclick=\"openCashVoucherModal('${v.type}', '${v.id}')\">${t('editBtn')}</button>` : ''}
                  ${canDeleteRecord(true) ? `<button type=\"button\" class=\"aw-btn-sm aw-btn-danger\" onclick=\"deleteCashVoucher('${v.id}')\">${t('deleteBtn')}</button>` : ''}
                </td>
              </tr>
            `).join('')
          }
        </tbody>
      </table>
    </div>
  `;
}

function renderCommercialDomainView(domain) {
  const isSales = domain === 'SALES';
  const filterKey = isSales ? 'sales' : 'purchases';
  const activeFilter = AWADENO.subTabs[filterKey];
  const tabs = isSales
    ? [
        { id: 'ALL', ar: 'الكل', en: 'All' },
        { id: 'QUOTATION', ar: 'عروض أسعار', en: 'Quotations' },
        { id: 'SALES_ORDER', ar: 'أوامر بيع', en: 'Orders' },
        { id: 'SALE', ar: 'فواتير مبيعات', en: 'Invoices' },
        { id: 'SALES_RETURN', ar: 'مردود مبيعات', en: 'Returns' }
      ]
    : [
        { id: 'ALL', ar: 'الكل', en: 'All' },
        { id: 'PURCHASE_REQ', ar: 'طلبات شراء', en: 'Requisitions' },
        { id: 'PURCHASE_ORDER', ar: 'أمر توريد', en: 'Orders' },
        { id: 'PURCHASE', ar: 'فواتير مشتريات', en: 'Invoices' },
        { id: 'PURCHASE_RETURN', ar: 'مردود مشتريات', en: 'Returns' }
      ];

  const docs = AWADENO.transactions.filter((tx) => { if (tx.isChildLine) return false;
    const meta = getDocMeta(tx.type);
    if (meta.domain !== domain) return false;
    return activeFilter === 'ALL' || tx.type === activeFilter;
  });

  return `
    <div class="aw-card" style="padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <h2 style="margin:0;">${isSales ? (AWADENO.lang === 'ar' ? '🧾 المبيعات' : '🧾 Sales Cycle') : (AWADENO.lang === 'ar' ? '🛍️ المشتريات' : '🛍️ Purchases Cycle')}</h2>
        <button type="button" class="aw-btn aw-btn-primary" onclick="openCommercialModal('${domain}')">➕ ${AWADENO.lang === 'ar' ? 'تسجيل مستند' : 'New Doc'}</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">
        ${tabs.map((tb) => `<button type="button" class="aw-btn-sm ${activeFilter === tb.id ? 'aw-btn-primary' : ''}" onclick="switchSubTab('${filterKey}','${tb.id}')">${AWADENO.lang === 'ar' ? tb.ar : tb.en}</button>`).join('')}
      </div>
      <div style="overflow-x:auto;">
        <table class="aw-table">
          <thead>
            <tr>
              <th>${AWADENO.lang === 'ar' ? 'المستند' : 'Doc #'}</th>
              <th>${AWADENO.lang === 'ar' ? 'النوع' : 'Type'}</th>
              <th>${AWADENO.lang === 'ar' ? 'التاريخ' : 'Date'}</th>
              <th>${AWADENO.lang === 'ar' ? 'الإجمالي' : 'Total'}</th>
              <th>${AWADENO.lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody>
            ${docs.length === 0 ? `<tr><td colspan="5" style="text-align:center;opacity:0.7;">—</td></tr>` :
              docs.map((d) => `
                <tr>
                  <td><strong>${escHtml(d.docNo)}</strong></td>
                  <td>${escHtml(AWADENO.lang === 'ar' ? getDocMeta(d.type).ar : getDocMeta(d.type).en)}</td>
                  <td>${escHtml(d.date)}</td>
                  <td style="font-weight:700;">${fmtNum(d.grandTotal)} EGP</td>
                  <td style="display:flex;gap:6px;">
                    ${(d.type === 'SALE' || d.type === 'PURCHASE') ? `<button type="button" class="aw-btn-sm ${d.type === 'SALE' ? 'aw-btn-success' : 'aw-btn-primary'}" onclick="openQuickSettleInvoiceModal('${d.id}')">${d.type === 'SALE' ? (AWADENO.lang === 'ar' ? '💵 تحصيل' : '💵 Collect') : (AWADENO.lang === 'ar' ? '💳 سداد' : '💳 Pay')}</button>` : ''}
                    <button type="button" class="aw-btn-sm aw-btn-outline" onclick="openInvoiceWithJournalPrintModal('${d.id}')">🖨️ ${AWADENO.lang === 'ar' ? 'طباعة' : 'Print'}</button>
                    ${canEditRecord(true) ? `<button type=\"button\" class=\"aw-btn-sm\" onclick=\"openCommercialModal('${domain}', '${d.id}')\">${t('editBtn')}</button>` : ''}
                    ${canDeleteRecord(true) ? `<button type=\"button\" class=\"aw-btn-sm aw-btn-danger\" onclick=\"deleteDocTx('${d.id}')\">${t('deleteBtn')}</button>` : ''}
                  </td>
                </tr>
              `).join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderInventoryModule() {
  const sub = AWADENO.subTabs.inventory;
  const { itemSummary } = computeStockSnapshot();

  return `
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
      <button type="button" class="aw-btn ${sub === 'balances' ? 'aw-btn-primary' : 'aw-btn-outline'}" onclick="switchSubTab('inventory','balances')">📦 ${AWADENO.lang === 'ar' ? 'أرصدة المخزون' : 'Balances'}</button>
      <button type="button" class="aw-btn ${sub === 'stock_tx' ? 'aw-btn-primary' : 'aw-btn-outline'}" onclick="switchSubTab('inventory','stock_tx')">🔄 ${AWADENO.lang === 'ar' ? 'أذون المخازن' : 'Stock Vouchers'}</button>
      <button type="button" class="aw-btn ${sub === 'warehouses' ? 'aw-btn-primary' : 'aw-btn-outline'}" onclick="switchSubTab('inventory','warehouses')">🏢 ${AWADENO.lang === 'ar' ? 'تكويد المخازن' : 'Warehouses'}</button>
      <button type="button" class="aw-btn ${sub === 'items' ? 'aw-btn-primary' : 'aw-btn-outline'}" onclick="switchSubTab('inventory','items')">🏷️ ${AWADENO.lang === 'ar' ? 'تكويد الأصناف' : 'Items'}</button>
      <button type="button" class="aw-btn ${sub === 'pricing' ? 'aw-btn-primary' : 'aw-btn-outline'}" onclick="switchSubTab('inventory','pricing')">🎯 ${AWADENO.lang === 'ar' ? 'التكلفة والتسعير' : 'Cost & Pricing'}</button>
      <button type="button" class="aw-btn aw-btn-outline" onclick="switchMainTab('item_card')">📋 ${AWADENO.lang === 'ar' ? 'حركة صنف' : 'Item Card'}</button>
      <button type="button" class="aw-btn aw-btn-outline" onclick="switchMainTab('stagnant')">🧊 ${AWADENO.lang === 'ar' ? 'الرواكد' : 'Stagnant'}</button>
      <button type="button" class="aw-btn aw-btn-outline" onclick="switchMainTab('turnover')">🔄 ${AWADENO.lang === 'ar' ? 'معدل الدوران' : 'Turnover'}</button>
      <button type="button" class="aw-btn aw-btn-outline" onclick="switchMainTab('stock_ledger')">📊 ${AWADENO.lang === 'ar' ? 'حركات المخازن الشاملة' : 'Full Ledger'}</button>
    </div>

    ${sub === 'balances' ? `
      <div class="aw-card" style="padding:18px;overflow-x:auto;">
        <h3 style="margin:0 0 12px 0;">📦 ${AWADENO.lang === 'ar' ? 'أرصدة المخزون وتقييم المتوسط المترجح (IAS 2)' : 'Stock Balances (IAS 2)'}</h3>
        <table class="aw-table">
          <thead><tr><th>${AWADENO.lang === 'ar' ? 'الكود' : 'Code'}</th><th>${AWADENO.lang === 'ar' ? 'الصنف' : 'Item'}</th><th>${AWADENO.lang === 'ar' ? 'الرصيد' : 'Qty'}</th><th>${AWADENO.lang === 'ar' ? 'متوسط التكلفة' : 'Avg Cost'}</th><th>${AWADENO.lang === 'ar' ? 'القيمة' : 'Value'}</th></tr></thead>
          <tbody>
            ${AWADENO.items.length === 0 ? `<tr><td colspan="5" style="text-align:center;opacity:0.7;">—</td></tr>` :
              AWADENO.items.map((it) => {
                const s = itemSummary[it.id] || { qty: 0, avgCost: 0, totalCost: 0 };
                return `<tr><td>${escHtml(it.code)}</td><td>${escHtml(it.name)}</td><td>${fmtNum(s.qty, 2)}</td><td>${fmtNum(s.avgCost, 4)}</td><td style="font-weight:700;">${fmtNum(s.totalCost)}</td></tr>`;
              }).join('')
            }
          </tbody>
        </table>
      </div>
    ` : ''}

    ${sub === 'pricing' ? renderPricingManagementView() : ''}

    ${sub === 'stock_tx' ? `
      <div class="aw-card" style="padding:18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <h3 style="margin:0;">🔄 ${AWADENO.lang === 'ar' ? 'تسجيل أذون الإضافة والصرف المخزني' : 'Stock Vouchers (IN/OUT/RETURN)'}</h3>
          <button type="button" class="aw-btn aw-btn-primary" onclick="openStockVoucherModal()">➕ ${AWADENO.lang === 'ar' ? 'تسجيل إذن مخزني' : 'New Stock Voucher'}</button>
        </div>
        <div style="overflow-x:auto;">
          <table class="aw-table">
            <thead><tr><th>${AWADENO.lang === 'ar' ? 'رقم الإذن' : 'Voucher #'}</th><th>${AWADENO.lang === 'ar' ? 'النوع' : 'Type'}</th><th>${AWADENO.lang === 'ar' ? 'التاريخ' : 'Date'}</th><th>${AWADENO.lang === 'ar' ? 'الكمية' : 'Qty'}</th><th>${AWADENO.lang === 'ar' ? 'إجراءات' : 'Actions'}</th></tr></thead>
            <tbody>
              ${AWADENO.transactions.filter((tx) => !tx.isChildLine && getDocMeta(tx.type).domain === 'INVENTORY').map((tx) => `
                <tr>
                  <td><strong>${escHtml(tx.docNo)}</strong></td>
                  <td>${escHtml(AWADENO.lang === 'ar' ? getDocMeta(tx.type).ar : getDocMeta(tx.type).en)}</td>
                  <td>${escHtml(tx.date)}</td>
                  <td>${fmtNum(tx.qty, 2)}</td>
                  <td style="display:flex;gap:6px;">
                    <button type="button" class="aw-btn-sm aw-btn-outline" onclick="openInvoiceWithJournalPrintModal('${tx.id}')">🖨️ ${AWADENO.lang === 'ar' ? 'طباعة' : 'Print'}</button>
                    ${canEditRecord(true) ? `<button type=\"button\" class=\"aw-btn-sm\" onclick=\"openStockVoucherModal('${tx.id}')\">${t('editBtn')}</button>` : ''}
                    ${canDeleteRecord(true) ? `<button type=\"button\" class=\"aw-btn-sm aw-btn-danger\" onclick=\"deleteDocTx('${tx.id}')\">${t('deleteBtn')}</button>` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}

    ${sub === 'warehouses' ? `
      <div class="aw-card" style="padding:18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <h3 style="margin:0;">🏢 ${AWADENO.lang === 'ar' ? 'تكويد وإدارة المخازن' : 'Warehouses Coding'}</h3>
          <button type="button" class="aw-btn aw-btn-primary" onclick="openWarehouseModal()">➕ ${AWADENO.lang === 'ar' ? 'تكويد مخزن جديد' : 'Add Warehouse'}</button>
        </div>
        <div style="overflow-x:auto;">
          <table class="aw-table">
            <thead><tr><th>${AWADENO.lang === 'ar' ? 'كود المخزن' : 'Code'}</th><th>${AWADENO.lang === 'ar' ? 'اسم المخزن' : 'Name'}</th><th>${AWADENO.lang === 'ar' ? 'الموقع' : 'Location'}</th><th>${AWADENO.lang === 'ar' ? 'إجراءات' : 'Actions'}</th></tr></thead>
            <tbody>
              ${AWADENO.warehouses.map((wh) => `
                <tr>
                  <td><strong>${escHtml(wh.code)}</strong></td>
                  <td>${escHtml(wh.name)}</td>
                  <td>${escHtml(wh.location || '-')}</td>
                  <td style="display:flex;gap:6px;">
                    ${canEditRecord(false) ? `<button type=\"button\" class=\"aw-btn-sm\" onclick=\"openWarehouseModal('${wh.id}')\">${t('editBtn')}</button>` : ''}
                    ${canDeleteRecord(false) ? `<button type=\"button\" class=\"aw-btn-sm aw-btn-danger\" onclick=\"deleteWarehouseRecord('${wh.id}')\">${t('deleteBtn')}</button>` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}

    ${sub === 'items' ? `
      <div class="aw-card" style="padding:18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <h3 style="margin:0;">🏷️ ${AWADENO.lang === 'ar' ? 'تكويد الأصناف' : 'Items Coding'}</h3>
          <button type="button" class="aw-btn aw-btn-primary" onclick="openAddItemModal()">➕ ${AWADENO.lang === 'ar' ? 'تكويد صنف جديد' : 'Add Item'}</button>
        </div>
        <div style="overflow-x:auto;">
          <table class="aw-table">
            <thead>
              <tr>
                <th>${AWADENO.lang === 'ar' ? 'الكود' : 'Code'}</th>
                <th>${AWADENO.lang === 'ar' ? 'الاسم' : 'Name'}</th>
                <th>${AWADENO.lang === 'ar' ? 'الوحدة' : 'Unit'}</th><th>المصدر / النوع</th><th>سعر البيع</th>
                <th>${AWADENO.lang === 'ar' ? 'الرصيد الافتتاحي' : 'Opening Qty'}</th>
                <th>${AWADENO.lang === 'ar' ? 'المخزن المرتبط (اختياري)' : 'Linked Warehouse (Optional)'}</th>
                <th>${AWADENO.lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              ${AWADENO.items.length === 0 ? `<tr><td colspan="8" style="text-align:center;opacity:0.7;">—</td></tr>` :
                AWADENO.items.map((it) => `
                  <tr>
                    <td><strong>${escHtml(it.code)}</strong></td>
                    <td>${escHtml(it.name)}</td>
                    <td>${escHtml(it.unit || 'قطعة')}</td>
                     <td>${escHtml(({IMPORT:'مستورد',LOCAL:'محلي',MANUFACTURED:'تصنيع',SERVICE:'خدمة'})[it.sourceType] || 'محلي')} / ${escHtml(({RAW:'خامة',FINISHED:'منتج تام',TRADED:'تجارة',SUPPLY:'مستلزمات',SERVICE:'خدمة'})[it.itemType] || 'تجارة')}</td>
                     <td>${fmtNum(it.salePrice || it.baseSalePrice || 0)}</td>
                    <td>${Number(it.openingQty || 0) > 0 ? fmtNum(it.openingQty, 2) : '—'}</td>
                    <td>${escHtml(it.warehouseId ? getWarehouseName(it.warehouseId) : '—')}</td>
                    <td style="display:flex;gap:6px;">
                      ${canEditRecord(false) ? `<button type=\"button\" class=\"aw-btn-sm\" onclick=\"editItemModal('${escHtml(it.id)}')\">${t('editBtn')}</button>` : ''}
                      ${canDeleteRecord(false) ? `<button type=\"button\" class=\"aw-btn-sm aw-btn-danger\" onclick=\"deleteItemRecord('${escHtml(it.id)}')\">${t('deleteBtn')}</button>` : ''}
                    </td>
                  </tr>
                `).join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}
  `;
}

function renderPartnersDirectoryView() {
  const filter = AWADENO.subTabs.partners;
  const list = AWADENO.entities.filter((e) => filter === 'ALL' || e.type === filter);
  return `
    <div class="aw-card" style="padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <h2 style="margin:0;">🤝 ${AWADENO.lang === 'ar' ? 'العملاء والموردون' : 'Customers & Suppliers'}</h2>
        <button type="button" class="aw-btn aw-btn-primary" onclick="openAddPartnerModal()">➕ ${AWADENO.lang === 'ar' ? 'تكويد جهة' : 'Add Partner'}</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
        <button type="button" class="aw-btn-sm ${filter === 'ALL' ? 'aw-btn-primary' : ''}" onclick="switchSubTab('partners','ALL')">${AWADENO.lang === 'ar' ? 'الكل' : 'All'}</button>
        <button type="button" class="aw-btn-sm ${filter === 'CUSTOMER' ? 'aw-btn-primary' : ''}" onclick="switchSubTab('partners','CUSTOMER')">${AWADENO.lang === 'ar' ? 'عملاء' : 'Customers'}</button>
        <button type="button" class="aw-btn-sm ${filter === 'SUPPLIER' ? 'aw-btn-primary' : ''}" onclick="switchSubTab('partners','SUPPLIER')">${AWADENO.lang === 'ar' ? 'موردون' : 'Suppliers'}</button>
      </div>
      <div style="overflow-x:auto;">
        <table class="aw-table">
          <thead><tr><th>${AWADENO.lang === 'ar' ? 'الكود' : 'Code'}</th><th>${AWADENO.lang === 'ar' ? 'الاسم' : 'Name'}</th><th>${AWADENO.lang === 'ar' ? 'النوع' : 'Type'}</th></tr></thead>
          <tbody>${list.map((p) => `<tr><td>${escHtml(p.code)}</td><td>${escHtml(p.name)}</td><td>${escHtml(p.type)}</td></tr>`).join('')}</tbody>
        </table>
      </div>
    </div>
  `;
}

function getMatchingRoleAccountBalance(roleKey, fallbackCodes = []) {
  const balances = getAllAccountBalances();
  const resolvedCode = typeof resolveAccountByRole === 'function' ? resolveAccountByRole(roleKey) : '';
  const candidateCodes = [];

  if (resolvedCode && !String(resolvedCode).startsWith('UNCONFIGURED::')) {
    candidateCodes.push(String(resolvedCode));
  }
  (fallbackCodes || []).forEach((c) => {
    const sc = String(c || '').trim();
    if (sc && !candidateCodes.includes(sc)) candidateCodes.push(sc);
  });

  const keywordsByRole = {
    VAT_OUT: ['مخرجات', 'output'],
    VAT_IN: ['مدخلات', 'input'],
    WHT: ['منبع', 'خصم وتحصيل', 'خصم ضريبه', 'withholding', 'wht']
  };
  const kws = (keywordsByRole[roleKey] || []).map((k) =>
    typeof normalizeAccountMatchText === 'function' ? normalizeAccountMatchText(k) : String(k).toLowerCase()
  );

  if (kws.length) {
    (AWADENO.accounts || []).forEach((acc) => {
      const normAr = typeof normalizeAccountMatchText === 'function'
        ? normalizeAccountMatchText(acc.name_ar)
        : String(acc.name_ar || '').toLowerCase();
      const normEn = typeof normalizeAccountMatchText === 'function'
        ? normalizeAccountMatchText(acc.name_en)
        : String(acc.name_en || '').toLowerCase();
      if (kws.some((kw) => normAr.includes(kw) || normEn.includes(kw))) {
        const sc = String(acc.code);
        if (!candidateCodes.includes(sc)) candidateCodes.push(sc);
      }
    });
  }

  let sum = 0;
  const matchedLabels = [];
  candidateCodes.forEach((code) => {
    if (Object.prototype.hasOwnProperty.call(balances, code)) {
      sum += Number(balances[code]?.netBalance || 0);
      matchedLabels.push(getAccountName(code));
    }
  });

  return {
    balance: Number(sum.toFixed(2)),
    accountLabel: matchedLabels[0] || getAccountName(resolvedCode),
    allAccounts: matchedLabels
  };
}

function renderTaxSummaryView() {
  const isAr = AWADENO.lang === 'ar';
  const vatOutInfo = getMatchingRoleAccountBalance('VAT_OUT', ['2102']);
  const vatInInfo = getMatchingRoleAccountBalance('VAT_IN', ['1105']);
  const whtInfo = getMatchingRoleAccountBalance('WHT', ['2103']);

  const vatOut = vatOutInfo.balance;
  const vatIn = vatInInfo.balance;
  const whtVal = whtInfo.balance;

  return `
    <div class="aw-card" style="padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <h2 style="margin:0;">🏛️ ${isAr ? 'ملخص ضريبة القيمة المضافة والخصم والتحصيل' : 'VAT & Withholding Tax Reconciliation'}</h2>
        <button type="button" class="aw-btn-sm aw-btn-outline" onclick="if(typeof rebuildDraftEntryAndSyncAfterCoding==='function'){rebuildDraftEntryAndSyncAfterCoding();}else{renderApp();}">🔄 ${isAr ? 'تحديث الأرصدة من الشجرة' : 'Refresh From COA'}</button>
      </div>
      <div class="aw-kpi-grid">
        <div class="aw-kpi-card">
          <div class="aw-kpi-label">${isAr ? 'ضريبة مخرجات' : 'VAT Output'}</div>
          <div class="aw-kpi-val" style="color:#ec4899;">${fmtNum(vatOut)}</div>
          <div style="font-size:0.75rem;opacity:0.75;margin-top:4px;">${escHtml(vatOutInfo.accountLabel)}</div>
        </div>
        <div class="aw-kpi-card">
          <div class="aw-kpi-label">${isAr ? 'ضريبة مدخلات' : 'VAT Input'}</div>
          <div class="aw-kpi-val" style="color:#0284c7;">${fmtNum(vatIn)}</div>
          <div style="font-size:0.75rem;opacity:0.75;margin-top:4px;">${escHtml(vatInInfo.accountLabel)}</div>
        </div>
        <div class="aw-kpi-card">
          <div class="aw-kpi-label">${isAr ? 'الصافي المستحق (قيمة مضافة)' : 'Net VAT Payable'}</div>
          <div class="aw-kpi-val" style="color:#eab308;">${fmtNum(vatOut - vatIn)}</div>
        </div>
        <div class="aw-kpi-card">
          <div class="aw-kpi-label">${isAr ? 'ضريبة الخصم والتحصيل (منبع)' : 'Withholding Tax (WHT)'}</div>
          <div class="aw-kpi-val" style="color:#10b981;">${fmtNum(whtVal)}</div>
          <div style="font-size:0.75rem;opacity:0.75;margin-top:4px;">${escHtml(whtInfo.accountLabel)}</div>
        </div>
      </div>
    </div>
  `;
}


window.openMovementTabFromReport = function (txId) {
  const cleanId = String(txId || '').trim();
  if (!cleanId) return false;
  const baseId = cleanId.replace(/-LN-\d+$/, '').replace(/-(RM-\d+|FG)$/, '');
  const tx = AWADENO.transactions.find((x) => x.id === cleanId || x.id === baseId);
  if (!tx) {
    if (typeof window.openInvoiceWithJournalPrintModal === 'function') {
      try { window.openInvoiceWithJournalPrintModal(cleanId); return true; } catch (_) {}
    }
    return false;
  }

  const meta = getDocMeta(tx.type);
  if (meta.domain === 'SALES' && typeof window.openCommercialModal === 'function') {
    AWADENO.currentTab = 'sales';
    window.openCommercialModal('SALES', tx.id);
    return true;
  }
  if (meta.domain === 'PURCHASES' && typeof window.openCommercialModal === 'function') {
    AWADENO.currentTab = 'purchases';
    window.openCommercialModal('PURCHASES', tx.id);
    return true;
  }
  if (meta.domain === 'INVENTORY' && typeof window.openStockVoucherModal === 'function') {
    AWADENO.currentTab = 'inventory';
    window.openStockVoucherModal(tx.id);
    return true;
  }

  if (typeof window.openInvoiceWithJournalPrintModal === 'function') {
    try { window.openInvoiceWithJournalPrintModal(tx.id); return true; } catch (_) {}
  }
  return false;
};

function renderItemCardReportView() {
  const isAr = AWADENO.lang === 'ar';
  if (!AWADENO.itemCardFilters.itemId && AWADENO.items.length) {
    AWADENO.itemCardFilters.itemId = AWADENO.items[0].id;
  }
  const f = AWADENO.itemCardFilters;
  const showItemCode = f.showItemCode !== false;
  const showItemName = f.showItemName !== false;
  const showWhCode = f.showWhCode !== false;
  const showWhName = f.showWhName !== false;
  const card = computeItemMovementCard(f);
  const selectedWh = f.warehouseId === 'ALL' ? null : AWADENO.warehouses.find((w) => w.id === f.warehouseId);
  const hasDateFilter = Boolean(f.fromDate || f.toDate);
  const dateRangeLabel = hasDateFilter
    ? `${isAr ? 'الفترة المحددة:' : 'Period:'} ${f.fromDate ? (isAr ? `من ${f.fromDate}` : `From ${f.fromDate}`) : ''} ${f.toDate ? (isAr ? `إلى ${f.toDate}` : `To ${f.toDate}`) : ''}`.trim()
    : '';

  return `
    <div class="aw-card" style="padding:18px;border-top:4px solid var(--accent);">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid var(--border);">
        <div>
          <h2 style="margin:0 0 4px 0;font-size:1.15rem;">📋 ${isAr ? 'تقرير حركة الصنف التفصيلي (كارت الصنف)' : 'Detailed Item Movement Card'}</h2>
          <div style="font-size:0.8rem;opacity:0.78;">${isAr ? 'متابعة تفصيلية للوارد والمنصرف والأرصدة المتراكمة وقيمتها' : 'Detailed tracking of stock movements, balances & valuation'}</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="exportItemCardExcel()">📥 Excel</button>
          <button type="button" class="aw-btn aw-btn-success" onclick="printActiveReportView('${isAr ? 'تقرير حركة الصنف التفصيلي' : 'Item Movement Card'}')">🖨️ ${isAr ? 'طباعة' : 'Print'}</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:10px;padding:12px;border-radius:10px;background:var(--bg-kpi);align-items:end;">
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'ابحث واختر الصنف:' : 'Search & Select Item:'}</label>
          <input list="ic-items-datalist" class="aw-input" value="${escHtml((() => { const curIt = AWADENO.items.find(x => x.id === f.itemId); return curIt ? (curIt.code + ' - ' + curIt.name) : ''; })())}" placeholder="${isAr ? 'ابحث بكود الصنف أو اسمه...' : 'Search item...'}" onchange="const v=this.value.trim(); const found=AWADENO.items.find(x => (x.code + ' - ' + x.name) === v || (x.code + ' — ' + x.name) === v || x.code.toLowerCase() === v.toLowerCase() || x.name.includes(v)); if(found){AWADENO.itemCardFilters.itemId=found.id; renderApp();}" />
          <datalist id="ic-items-datalist">
            ${AWADENO.items.map((it) => `<option value="${escHtml(it.code)} — ${escHtml(it.name)}"></option>`).join('')}
          </datalist>
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'المخزن:' : 'Warehouse:'}</label>
          <select class="aw-input" onchange="AWADENO.itemCardFilters.warehouseId=this.value; renderApp();">
            <option value="ALL" ${f.warehouseId === 'ALL' ? 'selected' : ''}>${isAr ? 'جميع المخازن' : 'All Warehouses'}</option>
            ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${f.warehouseId === w.id ? 'selected' : ''}>${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'من تاريخ (اختياري):' : 'From (Optional):'}</label>
          <input type="date" class="aw-input" value="${f.fromDate || ''}" onchange="AWADENO.itemCardFilters.fromDate=this.value; renderApp();" />
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'إلى تاريخ (اختياري):' : 'To (Optional):'}</label>
          <input type="date" class="aw-input" value="${f.toDate || ''}" onchange="AWADENO.itemCardFilters.toDate=this.value; renderApp();" />
        </div>
        ${hasDateFilter ? `<button type="button" class="aw-btn aw-btn-outline" onclick="AWADENO.itemCardFilters.fromDate=''; AWADENO.itemCardFilters.toDate=''; renderApp();">🔄 ${isAr ? 'عرض جميع الحركات' : 'Show All'}</button>` : ''}
      </div>

      <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;padding:8px 12px;margin-bottom:14px;border-radius:8px;border:1px solid var(--border);font-size:0.8rem;">
        <strong style="color:var(--accent);">⚙️ ${isAr ? 'إظهار في التقرير:' : 'Show in Report:'}</strong>
        <label><input type="checkbox" ${showItemCode ? 'checked' : ''} onchange="AWADENO.itemCardFilters.showItemCode=this.checked; renderApp();" /> ${isAr ? 'كود الصنف' : 'Item Code'}</label>
        <label><input type="checkbox" ${showItemName ? 'checked' : ''} onchange="AWADENO.itemCardFilters.showItemName=this.checked; renderApp();" /> ${isAr ? 'اسم الصنف' : 'Item Name'}</label>
        <label><input type="checkbox" ${showWhCode ? 'checked' : ''} onchange="AWADENO.itemCardFilters.showWhCode=this.checked; renderApp();" /> ${isAr ? 'كود المخزن' : 'Warehouse Code'}</label>
        <label><input type="checkbox" ${showWhName ? 'checked' : ''} onchange="AWADENO.itemCardFilters.showWhName=this.checked; renderApp();" /> ${isAr ? 'اسم المخزن' : 'Warehouse Name'}</label>
      </div>

      ${!card ? `<p style="opacity:0.7;">${isAr ? 'يرجى تكويد صنف أولاً لعرض حركته.' : 'Please add an item first.'}</p>` : `
        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px;padding:12px 14px;border-radius:10px;background:rgba(2,132,199,0.08);border:1px solid rgba(2,132,199,0.28);align-items:center;">
          ${showItemCode ? `<span style="padding:4px 10px;border-radius:6px;background:var(--bg-card);border:1px solid var(--border);font-size:0.82rem;"><strong>${isAr ? 'كود الصنف:' : 'Item Code:'}</strong> ${escHtml(card.item.code)}</span>` : ''}
          ${showItemName ? `<span style="padding:4px 10px;border-radius:6px;background:var(--bg-card);border:1px solid var(--border);font-size:0.82rem;"><strong>${isAr ? 'اسم الصنف:' : 'Item Name:'}</strong> ${escHtml(card.item.name)}</span>` : ''}
          <span style="padding:4px 10px;border-radius:6px;background:var(--bg-card);border:1px solid var(--border);font-size:0.82rem;"><strong>${isAr ? 'الوحدة:' : 'Unit:'}</strong> ${escHtml(card.item.unit || (isAr ? 'وحدة' : 'Unit'))}</span>
          ${selectedWh ? `
            ${showWhCode ? `<span style="padding:4px 10px;border-radius:6px;background:var(--bg-card);border:1px solid var(--border);font-size:0.82rem;"><strong>${isAr ? 'كود المخزن:' : 'WH Code:'}</strong> ${escHtml(selectedWh.code)}</span>` : ''}
            ${showWhName ? `<span style="padding:4px 10px;border-radius:6px;background:var(--bg-card);border:1px solid var(--border);font-size:0.82rem;"><strong>${isAr ? 'اسم المخزن:' : 'WH Name:'}</strong> ${escHtml(selectedWh.name)}</span>` : ''}
          ` : `
            ${(showWhCode || showWhName) ? `<span style="padding:4px 10px;border-radius:6px;background:var(--bg-card);border:1px solid var(--border);font-size:0.82rem;"><strong>${isAr ? 'المخزن:' : 'Warehouse:'}</strong> ${isAr ? 'جميع المخازن' : 'All Warehouses'}</span>` : ''}
          `}
          ${hasDateFilter ? `<span style="padding:4px 10px;border-radius:6px;background:rgba(16,185,129,0.14);color:#10b981;font-weight:700;font-size:0.82rem;">📅 ${escHtml(dateRangeLabel)}</span>` : ''}
        </div>

        <div class="aw-kpi-grid" style="margin-bottom:14px;">
          <div class="aw-kpi-card">
            <div class="aw-kpi-label">${isAr ? 'رصيد أول الفترة' : 'Opening Qty'}</div>
            <div class="aw-kpi-val">${fmtNum(card.openingQty, 2)} <span style="font-size:0.82rem;opacity:0.85;">${escHtml(card.item.unit || (isAr ? 'وحدة' : 'Unit'))}</span></div>
          </div>
          <div class="aw-kpi-card">
            <div class="aw-kpi-label">${isAr ? 'إجمالي الوارد (+)' : 'Total In (+)'}</div>
            <div class="aw-kpi-val" style="color:#10b981;">+${fmtNum(card.totalIn, 2)} <span style="font-size:0.82rem;opacity:0.85;">${escHtml(card.item.unit || (isAr ? 'وحدة' : 'Unit'))}</span></div>
          </div>
          <div class="aw-kpi-card">
            <div class="aw-kpi-label">${isAr ? 'إجمالي المنصرف (-)' : 'Total Out (-)'}</div>
            <div class="aw-kpi-val" style="color:#ef4444;">-${fmtNum(card.totalOut, 2)} <span style="font-size:0.82rem;opacity:0.85;">${escHtml(card.item.unit || (isAr ? 'وحدة' : 'Unit'))}</span></div>
          </div>
          <div class="aw-kpi-card" style="border-inline-start:4px solid #0284c7;">
            <div class="aw-kpi-label">${isAr ? `الرصيد الختامي (${card.item.unit || 'بالوحدة'})` : `Closing Qty (${card.item.unit || 'Unit'})`}</div>
            <div class="aw-kpi-val" style="color:#0284c7;">${fmtNum(card.closingQty, 2)} <span style="font-size:0.86rem;font-weight:700;">${escHtml(card.item.unit || (isAr ? 'وحدة' : 'Unit'))}</span></div>
          </div>
          <div class="aw-kpi-card" style="border-inline-start:4px solid #10b981;">
            <div class="aw-kpi-label">${isAr ? 'قيمة الرصيد الختامي (EGP)' : 'Closing Balance Value (EGP)'}</div>
            <div class="aw-kpi-val" style="color:#10b981;">${fmtNum(card.closingValue, 2)} EGP</div>
          </div>
        </div>

        <div style="overflow-x:auto;border:1px solid var(--border);border-radius:10px;">
          <table class="aw-table">
            <thead>
              <tr>
                <th>${isAr ? 'التاريخ' : 'Date'}</th>
                <th>${isAr ? 'المستند' : 'Doc #'}</th>
                <th>${isAr ? 'نوع الحركة' : 'Type'}</th>
                ${(showWhCode || showWhName) ? `<th>${isAr ? 'المخزن' : 'Warehouse'}</th>` : ''}
                <th>${isAr ? 'الجهة / البيان' : 'Partner / Notes'}</th>
                <th>${isAr ? 'وارد (+)' : 'In (+)'}</th>
                <th>${isAr ? 'منصرف (-)' : 'Out (-)'}</th>
                <th>${isAr ? 'الرصيد التراكمي' : 'Running Qty'}</th>
                <th>${isAr ? 'قيمة الرصيد' : 'Balance Value'}</th>
              </tr>
            </thead>
            <tbody>
              ${card.rows.length === 0 ? `<tr><td colspan="9" style="text-align:center;opacity:0.7;">${isAr ? 'لا توجد حركات خلال الفترة المحددة' : 'No movements in range'}</td></tr>` :
                card.rows.map((r) => {
                  const rowWh = AWADENO.warehouses.find((w) => w.id === r.warehouseId);
                  const whDisplay = rowWh
                    ? [showWhCode ? rowWh.code : '', showWhName ? rowWh.name : ''].filter(Boolean).join(' - ')
                    : r.warehouseName;
                  return `
                    <tr style="cursor:pointer;" title="${isAr ? 'اضغط لفتح تبويب الحركة والاطلاع عليها' : 'Click to open movement tab'}" onclick="if('${escHtml(r.docNo)}'!=='OPEN'){openMovementTabFromReport('${escHtml(r.id)}');}">
                      <td style="white-space:nowrap;">${escHtml(r.date)}</td>
                      <td style="white-space:nowrap;"><strong>${escHtml(r.docNo)}</strong></td>
                      <td>${escHtml(r.docLabel)}</td>
                      ${(showWhCode || showWhName) ? `<td>${escHtml(whDisplay || '-')}</td>` : ''}
                      <td>${escHtml(r.partnerName)} ${r.notes ? `— ${escHtml(r.notes)}` : ''}</td>
                      <td style="color:#10b981;font-weight:700;white-space:nowrap;">${r.qtyIn > 0 ? `${fmtNum(r.qtyIn, 2)} ${escHtml(card.item.unit || '')}` : '—'}</td>
                      <td style="color:#ef4444;font-weight:700;white-space:nowrap;">${r.qtyOut > 0 ? `${fmtNum(r.qtyOut, 2)} ${escHtml(card.item.unit || '')}` : '—'}</td>
                      <td style="font-weight:800;color:#0284c7;white-space:nowrap;">${fmtNum(r.runningQty, 2)} <span style="font-size:0.75rem;opacity:0.8;">${escHtml(card.item.unit || '')}</span></td>
                      <td style="font-weight:700;color:#10b981;white-space:nowrap;">${fmtNum(r.runningValue)} EGP</td>
                    </tr>
                  `;
                }).join('')
              }
            </tbody>
          </table>
        </div>
      `}
    </div>
  `;
}

function renderStagnantItemsReportView() {
  const isAr = AWADENO.lang === 'ar';
  const f = AWADENO.stagnantFilters;
  const { stagnantItems } = computeStagnantAndTurnoverReport({ daysThreshold: f.days, warehouseId: f.warehouseId });
  const totalFrozenValue = stagnantItems.reduce((s, x) => s + x.stockValue, 0);

  return `
    <div class="aw-card" style="padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <h3 style="margin:0 0 4px 0;">🧊 ${isAr ? 'تقرير رواكد الأصناف في المخازن' : 'Stagnant / Slow-Moving Warehouse Stock Report'}</h3>
          <p style="margin:0;opacity:0.75;font-size:0.82rem;">${isAr ? 'رصد الأصناف المتوقفة عن الصرف أو البيع وتحديد قيمة رأس المال المجمد' : 'Identifies idle stock and frozen working capital'}</p>
        </div>
        <button type="button" class="aw-btn aw-btn-outline" onclick="exportStagnantExcel()">📥 Excel</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:14px;padding:12px;border-radius:10px;background:var(--bg-kpi);">
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'مدة الركود (بالأيام):' : 'Idle Days Threshold:'}</label>
          <select class="aw-input" onchange="AWADENO.stagnantFilters.days=Number(this.value); renderApp();">
            ${[15, 30, 45, 60, 90, 120, 180, 365].map((d) => `<option value="${d}" ${Number(f.days) === d ? 'selected' : ''}>${d} ${isAr ? 'يوم فأكثر' : 'days or more'}</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'المخزن:' : 'Warehouse:'}</label>
          <select class="aw-input" onchange="AWADENO.stagnantFilters.warehouseId=this.value; renderApp();">
            <option value="ALL" ${f.warehouseId === 'ALL' ? 'selected' : ''}>${isAr ? 'جميع المخازن' : 'All Warehouses'}</option>
            ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${f.warehouseId === w.id ? 'selected' : ''}>${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
          </select>
        </div>
        <div class="aw-kpi-card">
          <div class="aw-kpi-label">${isAr ? 'عدد الأصناف الراكدة' : 'Stagnant Items Count'}</div>
          <div class="aw-kpi-val" style="color:#f59e0b;">${stagnantItems.length}</div>
        </div>
        <div class="aw-kpi-card">
          <div class="aw-kpi-label">${isAr ? 'إجمالي رأس المال الراكد' : 'Total Frozen Value'}</div>
          <div class="aw-kpi-val" style="color:#ef4444;">${fmtNum(totalFrozenValue)} EGP</div>
        </div>
      </div>

      <div style="overflow-x:auto;">
        <table class="aw-table">
          <thead>
            <tr>
              <th>${isAr ? 'الكود' : 'Code'}</th>
              <th>${isAr ? 'اسم الصنف' : 'Item'}</th>
              <th>${isAr ? 'الرصيد الحالي' : 'Stock Qty'}</th>
              <th>${isAr ? 'متوسط التكلفة' : 'Avg Cost'}</th>
              <th>${isAr ? 'قيمة المخزون الراكد' : 'Frozen Value'}</th>
              <th>${isAr ? 'تاريخ آخر صرف' : 'Last Out Date'}</th>
              <th>${isAr ? 'أيام التوقف' : 'Idle Days'}</th>
            </tr>
          </thead>
          <tbody>
            ${stagnantItems.length === 0 ? `<tr><td colspan="7" style="text-align:center;opacity:0.7;">${isAr ? 'ممتاز! لا توجد أصناف راكدة مطابقة للمدة المحددة' : 'Great! No stagnant items found'}</td></tr>` :
              stagnantItems.map((s) => `
                <tr>
                  <td><strong>${escHtml(s.item.code)}</strong></td>
                  <td>${escHtml(s.item.name)}</td>
                  <td>${fmtNum(s.stockQty, 2)}</td>
                  <td>${fmtNum(s.avgCost, 4)}</td>
                  <td style="font-weight:800;color:#ef4444;">${fmtNum(s.stockValue)} EGP</td>
                  <td>${escHtml(s.lastOutDate)}</td>
                  <td><span style="padding:3px 8px;border-radius:6px;background:rgba(239,68,68,0.15);color:#ef4444;font-weight:700;">${s.idleDays} ${isAr ? 'يوم' : 'd'}</span></td>
                </tr>
              `).join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderTurnoverReportView() {
  const isAr = AWADENO.lang === 'ar';
  const f = AWADENO.turnoverFilters;
  const { fastestItems, slowestItems } = computeStagnantAndTurnoverReport({
    warehouseId: f.warehouseId,
    fromDate: f.fromDate,
    toDate: f.toDate
  });
  const topFast = fastestItems.slice(0, f.limit || 10);
  const topSlow = slowestItems.slice(0, f.limit || 10);

  return `
    <div class="aw-card" style="padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <h3 style="margin:0 0 4px 0;">🔄 ${isAr ? 'تقرير معدل دوران الأصناف (الأكثر حركة والأقل حركة)' : 'Inventory Turnover Report (Fastest vs. Slowest)'}</h3>
          <p style="margin:0;opacity:0.75;font-size:0.82rem;">${isAr ? 'مقارنة الأصناف الأسرع دوراناً والأبطأ دوراناً خلال الفترة المحددة' : 'Compares highest and lowest turnover items'}</p>
        </div>
        <button type="button" class="aw-btn aw-btn-outline" onclick="exportTurnoverExcel()">📥 Excel</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px;padding:12px;border-radius:10px;background:var(--bg-kpi);">
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'من تاريخ:' : 'From:'}</label>
          <input type="date" class="aw-input" value="${f.fromDate}" onchange="AWADENO.turnoverFilters.fromDate=this.value; renderApp();" />
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'إلى تاريخ:' : 'To:'}</label>
          <input type="date" class="aw-input" value="${f.toDate}" onchange="AWADENO.turnoverFilters.toDate=this.value; renderApp();" />
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'المخزن:' : 'Warehouse:'}</label>
          <select class="aw-input" onchange="AWADENO.turnoverFilters.warehouseId=this.value; renderApp();">
            <option value="ALL" ${f.warehouseId === 'ALL' ? 'selected' : ''}>${isAr ? 'جميع المخازن' : 'All Warehouses'}</option>
            ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${f.warehouseId === w.id ? 'selected' : ''}>${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'عدد الأصناف المعروضة:' : 'Top N:'}</label>
          <select class="aw-input" onchange="AWADENO.turnoverFilters.limit=Number(this.value); renderApp();">
            ${[5, 10, 20, 50].map((n) => `<option value="${n}" ${Number(f.limit) === n ? 'selected' : ''}>${n}</option>`).join('')}
          </select>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px;">
        <div style="border:1px solid var(--border);border-radius:10px;padding:12px;overflow-x:auto;">
          <h4 style="margin:0 0 10px 0;color:#10b981;">🚀 ${isAr ? 'الأصناف الأكثر حركة ومعدل دوران' : 'Highest Turnover (Fastest Moving)'}</h4>
          <table class="aw-table">
            <thead><tr><th>${isAr ? 'الصنف' : 'Item'}</th><th>${isAr ? 'المنصرف' : 'Issued'}</th><th>${isAr ? 'الرصيد' : 'Stock'}</th><th>${isAr ? 'معدل الدوران' : 'Turnover'}</th></tr></thead>
            <tbody>
              ${topFast.length === 0 ? `<tr><td colspan="4" style="text-align:center;opacity:0.7;">—</td></tr>` :
                topFast.map((r) => `
                  <tr>
                    <td><strong>${escHtml(r.item.code)}</strong> - ${escHtml(r.item.name)}</td>
                    <td>${fmtNum(r.outQty, 2)}</td>
                    <td>${fmtNum(r.stockQty, 2)}</td>
                    <td style="color:#10b981;font-weight:800;">${r.turnoverRate}x</td>
                  </tr>
                `).join('')
              }
            </tbody>
          </table>
        </div>

        <div style="border:1px solid var(--border);border-radius:10px;padding:12px;overflow-x:auto;">
          <h4 style="margin:0 0 10px 0;color:#f59e0b;">🐢 ${isAr ? 'الأصناف الأقل حركة ومعدل دوران' : 'Lowest Turnover (Slowest Moving)'}</h4>
          <table class="aw-table">
            <thead><tr><th>${isAr ? 'الصنف' : 'Item'}</th><th>${isAr ? 'المنصرف' : 'Issued'}</th><th>${isAr ? 'الرصيد' : 'Stock'}</th><th>${isAr ? 'معدل الدوران' : 'Turnover'}</th></tr></thead>
            <tbody>
              ${topSlow.length === 0 ? `<tr><td colspan="4" style="text-align:center;opacity:0.7;">—</td></tr>` :
                topSlow.map((r) => `
                  <tr>
                    <td><strong>${escHtml(r.item.code)}</strong> - ${escHtml(r.item.name)}</td>
                    <td>${fmtNum(r.outQty, 2)}</td>
                    <td>${fmtNum(r.stockQty, 2)}</td>
                    <td style="color:#f59e0b;font-weight:800;">${r.turnoverRate}x</td>
                  </tr>
                `).join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderComprehensiveStockLedgerView() {
  const isAr = AWADENO.lang === 'ar';
  const f = AWADENO.stockLedgerFilters;
  const ledger = computeComprehensiveStockLedger(f);
  const isDetailed = f.mode === 'DETAILED';
  const { itemSummary } = computeStockSnapshot();

  return `
    <div class="aw-card" style="padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <h3 style="margin:0 0 4px 0;">📦 ${isAr ? 'تقرير المخازن الشامل بجميع الحركات وتفاصيل البيان' : 'Comprehensive Warehouse Movements & Statement Report'}</h3>
          <p style="margin:0;opacity:0.75;font-size:0.82rem;">${isAr ? 'عرض تفصيلي أو مختصر لكافة الحركات المخزنية والتجارية مع تخصيص الفترة وتفاصيل البيان' : 'Detailed or summary view of all stock transactions with full statement details'}</p>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="aw-btn-sm ${isDetailed ? 'aw-btn-primary' : ''}" data-aw-stk-detail="DETAILED">📋 ${isAr ? 'مخزني تفصيلي' : 'Detailed'}</button>
          <button type="button" class="aw-btn-sm ${!isDetailed ? 'aw-btn-primary' : ''}" data-aw-stk-detail="SUMMARY">📑 ${isAr ? 'مخزني مختصر' : 'Summary'}</button>
          <button type="button" class="aw-btn aw-btn-outline" onclick="exportComprehensiveStockExcel()">📥 Excel</button>
          <button type="button" class="aw-btn aw-btn-success" onclick="printActiveReportView('${isAr ? 'تقرير المخازن الشامل' : 'Comprehensive Stock Report'}')">🖨️ ${isAr ? 'طباعة' : 'Print'}</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:10px;margin-bottom:14px;padding:12px;border-radius:10px;background:var(--bg-kpi);">
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'من تاريخ:' : 'From:'}</label>
          <input type="date" class="aw-input" value="${f.fromDate}" onchange="AWADENO.stockLedgerFilters.fromDate=this.value; renderApp();" />
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'إلى تاريخ:' : 'To:'}</label>
          <input type="date" class="aw-input" value="${f.toDate}" onchange="AWADENO.stockLedgerFilters.toDate=this.value; renderApp();" />
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'المخزن:' : 'Warehouse:'}</label>
          <select class="aw-input" onchange="AWADENO.stockLedgerFilters.warehouseId=this.value; renderApp();">
            <option value="ALL" ${f.warehouseId === 'ALL' ? 'selected' : ''}>${isAr ? 'جميع المخازن' : 'All Warehouses'}</option>
            ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${f.warehouseId === w.id ? 'selected' : ''}>${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'الصنف:' : 'Item:'}</label>
          <select class="aw-input" onchange="AWADENO.stockLedgerFilters.itemId=this.value; renderApp();">
            <option value="ALL" ${f.itemId === 'ALL' ? 'selected' : ''}>${isAr ? 'جميع الأصناف' : 'All Items'}</option>
            ${AWADENO.items.map((it) => `<option value="${it.id}" ${f.itemId === it.id ? 'selected' : ''}>${escHtml(it.code)} — ${escHtml(it.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'نوع الحركة:' : 'Movement Type:'}</label>
          <select class="aw-input" onchange="AWADENO.stockLedgerFilters.docType=this.value; renderApp();">
            <option value="ALL" ${f.docType === 'ALL' ? 'selected' : ''}>${isAr ? 'جميع الحركات' : 'All Movements'}</option>
            ${Object.entries(DOC_TYPES).map(([k, v]) => `<option value="${k}" ${f.docType === k ? 'selected' : ''}>${isAr ? v.ar : v.en}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="aw-kpi-grid" style="margin-bottom:14px;">
        <div class="aw-kpi-card">
          <div class="aw-kpi-label">${isAr ? 'عدد الحركات' : 'Transactions'}</div>
          <div class="aw-kpi-val">${ledger.rows.length}</div>
        </div>
        <div class="aw-kpi-card" style="border-inline-start:4px solid #10b981;">
          <div class="aw-kpi-label">${isAr ? 'إجمالي الوارد (كمية بالوحدة)' : 'Total In (Qty)'}</div>
          <div class="aw-kpi-val" style="color:#10b981;">+${fmtNum(ledger.totalInQty, 2)} <span style="font-size:0.8rem;opacity:0.85;">${escHtml(f.itemId !== 'ALL' ? (AWADENO.items.find(x => x.id === f.itemId)?.unit || (isAr ? 'وحدة' : 'Unit')) : (isAr ? 'وحدة' : 'Units'))}</span></div>
        </div>
        <div class="aw-kpi-card" style="border-inline-start:4px solid #059669;">
          <div class="aw-kpi-label">${isAr ? 'إجمالي قيمة الوارد (EGP)' : 'Total In Value (EGP)'}</div>
          <div class="aw-kpi-val" style="color:#10b981;">${fmtNum(ledger.totalInVal, 2)} EGP</div>
        </div>
        <div class="aw-kpi-card" style="border-inline-start:4px solid #ef4444;">
          <div class="aw-kpi-label">${isAr ? 'إجمالي المنصرف (كمية بالوحدة)' : 'Total Out (Qty)'}</div>
          <div class="aw-kpi-val" style="color:#ef4444;">-${fmtNum(ledger.totalOutQty, 2)} <span style="font-size:0.8rem;opacity:0.85;">${escHtml(f.itemId !== 'ALL' ? (AWADENO.items.find(x => x.id === f.itemId)?.unit || (isAr ? 'وحدة' : 'Unit')) : (isAr ? 'وحدة' : 'Units'))}</span></div>
        </div>
        <div class="aw-kpi-card" style="border-inline-start:4px solid #dc2626;">
          <div class="aw-kpi-label">${isAr ? 'إجمالي قيمة المنصرف (EGP)' : 'Total Out Value (EGP)'}</div>
          <div class="aw-kpi-val" style="color:#ef4444;">${fmtNum(ledger.totalOutVal, 2)} EGP</div>
        </div>
      </div>

      ${isDetailed ? `
        <div style="overflow-x:auto;">
          <table class="aw-table">
            <thead>
              <tr>
                <th>${isAr ? 'التاريخ' : 'Date'}</th>
                <th>${isAr ? 'رقم المستند' : 'Doc #'}</th>
                <th>${isAr ? 'نوع الحركة' : 'Type'}</th>
                <th>${isAr ? 'المخزن' : 'Warehouse'}</th>
                <th>${isAr ? 'الصنف' : 'Item'}</th>
                <th>${isAr ? 'الكمية والوحدة' : 'Qty & Unit'}</th>
                <th>${isAr ? 'سعر الوحدة' : 'Unit Price'}</th>
                <th>${isAr ? 'القيمة الإجمالية (EGP)' : 'Total Value (EGP)'}</th>
                <th>${isAr ? 'تفاصيل بيان الحركة' : 'Movement Statement Details'}</th>
              </tr>
            </thead>
            <tbody>
              ${ledger.rows.length === 0 ? `<tr><td colspan="9" style="text-align:center;opacity:0.7;">—</td></tr>` :
                ledger.rows.map((r) => `
                  <tr style="cursor:pointer;" title="${isAr ? 'اضغط لفتح تبويب الحركة والاطلاع عليها' : 'Click to open movement tab'}" onclick="openMovementTabFromReport('${escHtml(r.id)}');">
                    <td>${escHtml(r.date)}</td>
                    <td><strong>${escHtml(r.docNo)}</strong></td>
                    <td>${escHtml(r.docLabel)}</td>
                    <td>${escHtml(r.warehouseName)}</td>
                    <td>${escHtml(r.itemName)}</td>
                    <td style="font-weight:700;white-space:nowrap;color:${r.effect > 0 ? '#10b981' : (r.effect < 0 ? '#ef4444' : 'inherit')};">${r.effect > 0 ? '+' : (r.effect < 0 ? '-' : '')}${fmtNum(r.qty, 2)} <span style="font-size:0.75rem;opacity:0.85;">${escHtml(AWADENO.items.find(x => x.id === r.itemId)?.unit || '')}</span></td>
                    <td style="white-space:nowrap;">${fmtNum(r.unitPrice)}</td>
                    <td style="font-weight:800;white-space:nowrap;color:#0284c7;">${fmtNum(r.totalValue)} EGP</td>
                    <td style="white-space:normal;min-width:220px;">${escHtml(r.statementDetail)}</td>
                  </tr>
                `).join('')
              }
            </tbody>
          </table>
        </div>
      ` : `
        <div style="overflow-x:auto;">
          <h4 style="margin:0 0 8px 0;">📑 ${isAr ? 'ملخص الأرصدة والتقييم المخزني المختصر' : 'Summary Stock Valuation'}</h4>
          <table class="aw-table">
            <thead><tr><th>${isAr ? 'الكود' : 'Code'}</th><th>${isAr ? 'الصنف' : 'Item'}</th><th>${isAr ? 'الرصيد بالوحدة' : 'Qty & Unit'}</th><th>${isAr ? 'متوسط التكلفة' : 'Avg Cost'}</th><th>${isAr ? 'قيمة الرصيد (EGP)' : 'Balance Value (EGP)'}</th></tr></thead>
            <tbody>
              ${AWADENO.items.map((it) => {
                const s = itemSummary[it.id] || { qty: 0, avgCost: 0, totalCost: 0 };
                return `<tr><td><strong>${escHtml(it.code)}</strong></td><td>${escHtml(it.name)}</td><td style="font-weight:700;color:#0284c7;">${fmtNum(s.qty, 2)} <span style="font-size:0.78rem;opacity:0.85;">${escHtml(it.unit || '')}</span></td><td>${fmtNum(s.avgCost, 4)}</td><td style="font-weight:800;color:#10b981;">${fmtNum(s.totalCost)} EGP</td></tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      `}
    </div>
  `;
}


if (!AWADENO.salesRankFilters) {
  AWADENO.salesRankFilters = {
    fromDate: '',
    toDate: '',
    warehouseId: 'ALL',
    limit: 10
  };
}

if (!AWADENO.profitabilityFilters) {
  AWADENO.profitabilityFilters = {
    fromDate: '',
    toDate: '',
    warehouseId: 'ALL',
    limit: 10
  };
}

function computeItemsSalesAndProfitAnalytics({ warehouseId = 'ALL', fromDate = '', toDate = '' } = {}) {
  const { itemSummary } = computeStockSnapshot();
  const statsMap = {};

  AWADENO.items.forEach((it) => {
    statsMap[it.id] = {
      item: it,
      soldQty: 0,
      salesValue: 0,
      cogsValue: 0,
      grossProfit: 0,
      marginPct: 0,
      stockQty: Number(itemSummary[it.id]?.qty || 0),
      stockValue: Number(itemSummary[it.id]?.totalCost || 0),
      outQty: 0,
      turnoverRate: 0
    };
  });

  const sortedTxs = [...AWADENO.transactions].sort((a, b) => a.date.localeCompare(b.date));
  sortedTxs.forEach((tx) => {
    if (warehouseId !== 'ALL' && tx.warehouseId !== warehouseId) return;
    if (fromDate && tx.date < fromDate) return;
    if (toDate && tx.date > toDate) return;

    const st = statsMap[tx.itemId];
    if (!st) return;

    const qty = Number(tx.qty || 0);
    const lineSub = Number(tx.subtotal || (qty * Number(tx.unitPrice || 0)));
    const lineDisc = Number(tx.discount || 0);
    const netLineSales = Number(Math.max(0, lineSub - lineDisc).toFixed(2));
    const avgCost = Number(itemSummary[tx.itemId]?.avgCost || tx.unitPrice || 0);
    const lineCost = Number((qty * avgCost).toFixed(2));

    if (tx.type === 'SALE') {
      st.soldQty = Number((st.soldQty + qty).toFixed(2));
      st.salesValue = Number((st.salesValue + netLineSales).toFixed(2));
      st.cogsValue = Number((st.cogsValue + lineCost).toFixed(2));
      st.outQty = Number((st.outQty + qty).toFixed(2));
    } else if (tx.type === 'SALES_RETURN') {
      st.soldQty = Number((st.soldQty - qty).toFixed(2));
      st.salesValue = Number((st.salesValue - netLineSales).toFixed(2));
      st.cogsValue = Number((st.cogsValue - lineCost).toFixed(2));
    } else if (tx.type === 'OUT') {
      st.outQty = Number((st.outQty + qty).toFixed(2));
    }
  });

  const allRows = Object.values(statsMap).map((r) => {
    const gp = Number((r.salesValue - r.cogsValue).toFixed(2));
    const margin = r.salesValue > 0 ? Number(((gp / r.salesValue) * 100).toFixed(1)) : 0;
    const avgInv = Math.max(1, (r.stockQty + r.outQty) / 2);
    const turn = Number((r.outQty / avgInv).toFixed(2));
    return { ...r, grossProfit: gp, marginPct: margin, turnoverRate: turn };
  });

  const topSalesQty = [...allRows].sort((a, b) => b.soldQty - a.soldQty || b.salesValue - a.salesValue);
  const lowestSalesQty = [...allRows].sort((a, b) => a.soldQty - b.soldQty || a.salesValue - b.salesValue);

  const topSalesValue = [...allRows].sort((a, b) => b.salesValue - a.salesValue || b.soldQty - a.soldQty);
  const lowestSalesValue = [...allRows].sort((a, b) => a.salesValue - b.salesValue || a.soldQty - b.soldQty);

  const mostProfitable = [...allRows].sort((a, b) => b.grossProfit - a.grossProfit || b.marginPct - a.marginPct);
  const leastProfitable = [...allRows].sort((a, b) => a.grossProfit - b.grossProfit || a.marginPct - b.marginPct);

  const fastTurnover = [...allRows].sort((a, b) => b.turnoverRate - a.turnoverRate || b.outQty - a.outQty);
  const slowTurnover = [...allRows].sort((a, b) => a.turnoverRate - b.turnoverRate || a.outQty - b.outQty);

  return {
    allRows,
    topSalesQty,
    lowestSalesQty,
    topSalesValue,
    lowestSalesValue,
    mostProfitable,
    leastProfitable,
    fastTurnover,
    slowTurnover
  };
}

function renderBarChartSvg(title, items, valueKey, color, isAr) {
  const safeItems = (items || []).slice(0, 6);
  const maxVal = Math.max(1, ...safeItems.map((x) => Math.abs(Number(x[valueKey] || 0))));
  return `
    <div class="aw-card" style="padding:14px;">
      <h4 style="margin:0 0 8px 0;font-size:0.9rem;">${escHtml(title)}</h4>
      ${safeItems.length === 0
        ? `<p style="opacity:0.65;font-size:0.82rem;text-align:center;margin:24px 0;">${isAr ? 'لا توجد بيانات' : 'No data'}</p>`
        : `<svg viewBox="0 0 460 205" style="width:100%;height:auto;display:block;">
            ${safeItems.map((row, idx) => {
              const rawVal = Number(row[valueKey] || 0);
              const h = Math.round((Math.abs(rawVal) / maxVal) * 115);
              const x = 18 + idx * 72;
              const y = 148 - h;
              const shortName = String(row.item?.name || '').slice(0, 10);
              return `
                <rect x="${x}" y="${y}" width="46" height="${Math.max(2, h)}" rx="5" fill="${color}" opacity="0.9"></rect>
                <text x="${x + 23}" y="${Math.max(13, y - 5)}" text-anchor="middle" fill="currentColor" font-size="10" font-weight="700">${fmtNum(rawVal, valueKey === 'soldQty' ? 0 : 0)}</text>
                <text x="${x + 23}" y="166" text-anchor="middle" fill="currentColor" opacity="0.85" font-size="9.5">${escHtml(shortName)}</text>
              `;
            }).join('')}
            <line x1="10" y1="148" x2="450" y2="148" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.2"></line>
          </svg>`
      }
    </div>
  `;
}

function renderSalesRankingsReportView() {
  const isAr = AWADENO.lang === 'ar';
  const f = AWADENO.salesRankFilters;
  const analytics = computeItemsSalesAndProfitAnalytics(f);
  const lim = Number(f.limit || 10);

  const renderRankTable = (title, rows, metricKey, metricLabel, accentColor) => `
    <div style="border:1px solid var(--border);border-radius:10px;padding:12px;overflow-x:auto;">
      <h4 style="margin:0 0 10px 0;color:${accentColor};">${title}</h4>
      <table class="aw-table">
        <thead>
          <tr>
            <th>#</th>
            <th>${isAr ? 'الصنف' : 'Item'}</th>
            <th>${isAr ? 'الكمية المباعة' : 'Sold Qty'}</th>
            <th>${isAr ? 'قيمة المبيعات' : 'Sales Value'}</th>
            <th>${escHtml(metricLabel)}</th>
          </tr>
        </thead>
        <tbody>
          ${rows.slice(0, lim).map((r, i) => `
            <tr>
              <td>${i + 1}</td>
              <td><strong>${escHtml(r.item.code)}</strong> - ${escHtml(r.item.name)}</td>
              <td>${fmtNum(r.soldQty, 2)}</td>
              <td>${fmtNum(r.salesValue)} EGP</td>
              <td style="font-weight:800;color:${accentColor};">${metricKey === 'soldQty' ? fmtNum(r.soldQty, 2) : fmtNum(r.salesValue) + ' EGP'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  return `
    <div class="aw-card" style="padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <h3 style="margin:0 0 4px 0;">📊 ${isAr ? 'تقرير أكثر وأقل أصناف المبيعات (كمية وقيمة) مع الرسوم البيانية' : 'Top & Lowest Sales Items (Qty & Value) with Charts'}</h3>
          <p style="margin:0;opacity:0.75;font-size:0.82rem;">${isAr ? 'تحليل مبيعات الأصناف حسب الكمية والقيمة ومقارنتها بيانيًا ومرتبطة بفواتير المبيعات والمخازن' : 'Sales volume & value rankings with visual charts'}</p>
        </div>
        <button type="button" class="aw-btn aw-btn-outline" onclick="exportSalesRankingsExcel()">📥 Excel</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:14px;padding:12px;border-radius:10px;background:var(--bg-kpi);">
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'من تاريخ:' : 'From:'}</label>
          <input type="date" class="aw-input" value="${f.fromDate || ''}" onchange="AWADENO.salesRankFilters.fromDate=this.value; renderApp();" />
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'إلى تاريخ:' : 'To:'}</label>
          <input type="date" class="aw-input" value="${f.toDate || ''}" onchange="AWADENO.salesRankFilters.toDate=this.value; renderApp();" />
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'المخزن:' : 'Warehouse:'}</label>
          <select class="aw-input" onchange="AWADENO.salesRankFilters.warehouseId=this.value; renderApp();">
            <option value="ALL" ${f.warehouseId === 'ALL' ? 'selected' : ''}>${isAr ? 'جميع المخازن' : 'All Warehouses'}</option>
            ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${f.warehouseId === w.id ? 'selected' : ''}>${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'عدد الأصناف:' : 'Limit:'}</label>
          <select class="aw-input" onchange="AWADENO.salesRankFilters.limit=Number(this.value); renderApp();">
            ${[5, 10, 20, 50].map((n) => `<option value="${n}" ${lim === n ? 'selected' : ''}>${n}</option>`).join('')}
          </select>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin-bottom:16px;">
        ${renderBarChartSvg(isAr ? '📈 أكثر أصناف مبيعات (كمية)' : 'Top Sales (Qty)', analytics.topSalesQty.slice(0, lim), 'soldQty', '#10b981', isAr)}
        ${renderBarChartSvg(isAr ? '📉 أقل أصناف مبيعات (كمية)' : 'Lowest Sales (Qty)', analytics.lowestSalesQty.slice(0, lim), 'soldQty', '#f59e0b', isAr)}
        ${renderBarChartSvg(isAr ? '💰 أكثر أصناف مبيعات (قيمة)' : 'Top Sales (Value)', analytics.topSalesValue.slice(0, lim), 'salesValue', '#0284c7', isAr)}
        ${renderBarChartSvg(isAr ? '🔻 أقل أصناف مبيعات (قيمة)' : 'Lowest Sales (Value)', analytics.lowestSalesValue.slice(0, lim), 'salesValue', '#ef4444', isAr)}
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px;">
        ${renderRankTable(isAr ? '🚀 أكثر أصناف مبيعات (كمية)' : 'Top Sales by Qty', analytics.topSalesQty, 'soldQty', isAr ? 'الكمية' : 'Qty', '#10b981')}
        ${renderRankTable(isAr ? '🐢 أقل أصناف مبيعات (كمية)' : 'Lowest Sales by Qty', analytics.lowestSalesQty, 'soldQty', isAr ? 'الكمية' : 'Qty', '#f59e0b')}
        ${renderRankTable(isAr ? '💎 أكثر أصناف مبيعات (قيمة)' : 'Top Sales by Value', analytics.topSalesValue, 'salesValue', isAr ? 'القيمة' : 'Value', '#0284c7')}
        ${renderRankTable(isAr ? '📉 أقل أصناف مبيعات (قيمة)' : 'Lowest Sales by Value', analytics.lowestSalesValue, 'salesValue', isAr ? 'القيمة' : 'Value', '#ef4444')}
      </div>
    </div>
  `;
}

function renderItemsProfitabilityReportView() {
  const isAr = AWADENO.lang === 'ar';
  const f = AWADENO.profitabilityFilters;
  const analytics = computeItemsSalesAndProfitAnalytics(f);
  const lim = Number(f.limit || 10);

  const renderProfitTable = (title, rows, accentColor) => `
    <div style="border:1px solid var(--border);border-radius:10px;padding:12px;overflow-x:auto;">
      <h4 style="margin:0 0 10px 0;color:${accentColor};">${title}</h4>
      <table class="aw-table">
        <thead>
          <tr>
            <th>#</th>
            <th>${isAr ? 'الصنف' : 'Item'}</th>
            <th>${isAr ? 'المبيعات' : 'Sales'}</th>
            <th>${isAr ? 'التكلفة' : 'COGS'}</th>
            <th>${isAr ? 'مجمل الربح' : 'Gross Profit'}</th>
            <th>${isAr ? 'الهامش %' : 'Margin %'}</th>
          </tr>
        </thead>
        <tbody>
          ${rows.slice(0, lim).map((r, i) => `
            <tr>
              <td>${i + 1}</td>
              <td><strong>${escHtml(r.item.code)}</strong> - ${escHtml(r.item.name)}</td>
              <td>${fmtNum(r.salesValue)}</td>
              <td>${fmtNum(r.cogsValue)}</td>
              <td style="font-weight:800;color:${r.grossProfit >= 0 ? '#10b981' : '#ef4444'};">${fmtNum(r.grossProfit)} EGP</td>
              <td>${fmtNum(r.marginPct, 1)}%</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  return `
    <div class="aw-card" style="padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <h3 style="margin:0 0 4px 0;">💎 ${isAr ? 'تقرير ربحية الأصناف (الأكثر ربحية والأقل ربحية)' : 'Items Profitability Report (Most vs. Least Profitable)'}</h3>
          <p style="margin:0;opacity:0.75;font-size:0.82rem;">${isAr ? 'مقارنة صافي المبيعات وتكلفة البضاعة المباعة ومجمل الربح وهامش الربح لكل صنف' : 'Compares sales, COGS, gross profit & margin per item'}</p>
        </div>
        <button type="button" class="aw-btn aw-btn-outline" onclick="exportProfitabilityExcel()">📥 Excel</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:14px;padding:12px;border-radius:10px;background:var(--bg-kpi);">
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'من تاريخ:' : 'From:'}</label>
          <input type="date" class="aw-input" value="${f.fromDate || ''}" onchange="AWADENO.profitabilityFilters.fromDate=this.value; renderApp();" />
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'إلى تاريخ:' : 'To:'}</label>
          <input type="date" class="aw-input" value="${f.toDate || ''}" onchange="AWADENO.profitabilityFilters.toDate=this.value; renderApp();" />
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'المخزن:' : 'Warehouse:'}</label>
          <select class="aw-input" onchange="AWADENO.profitabilityFilters.warehouseId=this.value; renderApp();">
            <option value="ALL" ${f.warehouseId === 'ALL' ? 'selected' : ''}>${isAr ? 'جميع المخازن' : 'All Warehouses'}</option>
            ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${f.warehouseId === w.id ? 'selected' : ''}>${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'عدد الأصناف:' : 'Limit:'}</label>
          <select class="aw-input" onchange="AWADENO.profitabilityFilters.limit=Number(this.value); renderApp();">
            ${[5, 10, 20, 50].map((n) => `<option value="${n}" ${lim === n ? 'selected' : ''}>${n}</option>`).join('')}
          </select>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px;">
        ${renderProfitTable(isAr ? '🏆 الأصناف الأكثر ربحية' : 'Most Profitable Items', analytics.mostProfitable, '#10b981')}
        ${renderProfitTable(isAr ? '⚠️ الأصناف الأقل ربحية' : 'Least Profitable Items', analytics.leastProfitable, '#ef4444')}
      </div>
    </div>
  `;
}

window.exportSalesRankingsExcel = function () {
  const analytics = computeItemsSalesAndProfitAnalytics(AWADENO.salesRankFilters);
  window.exportToExcelSheet(
    'Sales_Rankings_Qty_Value',
    'Sales_Rankings',
    ['Code', 'Item', 'Sold Qty', 'Sales Value', 'COGS', 'Gross Profit'],
    analytics.topSalesValue.map((r) => [r.item.code, r.item.name, r.soldQty, r.salesValue, r.cogsValue, r.grossProfit])
  );
};

window.exportProfitabilityExcel = function () {
  const analytics = computeItemsSalesAndProfitAnalytics(AWADENO.profitabilityFilters);
  window.exportToExcelSheet(
    'Items_Profitability',
    'Items_Profitability',
    ['Code', 'Item', 'Sales Value', 'COGS', 'Gross Profit', 'Margin %'],
    analytics.mostProfitable.map((r) => [r.item.code, r.item.name, r.salesValue, r.cogsValue, r.grossProfit, r.marginPct])
  );
};

function renderWarehouseReportsSection() {
  const isAr = AWADENO.lang === 'ar';
  if (!AWADENO.subTabs.warehouseReportType) AWADENO.subTabs.warehouseReportType = 'all_stock';
  const wType = AWADENO.subTabs.warehouseReportType;
  return `
    <div class="aw-card" style="padding:12px 16px;margin-bottom:14px;">
      <div style="display:flex;justify-content:flex-start;align-items:center;flex-wrap:wrap;gap:6px;">
          <button type="button" class="aw-btn-sm ${wType === 'all_stock' ? 'aw-btn-primary' : ''}" onclick="AWADENO.subTabs.warehouseReportType='all_stock'; renderApp();">📦 ${isAr ? 'تقرير المخازن الشامل' : 'Full Stock Ledger'}</button>
          <button type="button" class="aw-btn-sm ${wType === 'item_card' ? 'aw-btn-primary' : ''}" onclick="AWADENO.subTabs.warehouseReportType='item_card'; renderApp();">📋 ${isAr ? 'كشف حركة صنف' : 'Item Card'}</button>
          <button type="button" class="aw-btn-sm ${wType === 'sales_rank' ? 'aw-btn-primary' : ''}" onclick="AWADENO.subTabs.warehouseReportType='sales_rank'; renderApp();">📊 ${isAr ? 'أكثر وأقل مبيعات (كمية وقيمة)' : 'Sales Qty & Value'}</button>
          <button type="button" class="aw-btn-sm ${wType === 'turnover' ? 'aw-btn-primary' : ''}" onclick="AWADENO.subTabs.warehouseReportType='turnover'; renderApp();">🔄 ${isAr ? 'معدل الدوران (سريع / بطيء)' : 'Turnover (Fast/Slow)'}</button>
          <button type="button" class="aw-btn-sm ${wType === 'profitability' ? 'aw-btn-primary' : ''}" onclick="AWADENO.subTabs.warehouseReportType='profitability'; renderApp();">💎 ${isAr ? 'ربحية الأصناف (أكثر / أقل)' : 'Item Profitability'}</button>
          <button type="button" class="aw-btn-sm ${wType === 'stagnant' ? 'aw-btn-primary' : ''}" onclick="AWADENO.subTabs.warehouseReportType='stagnant'; renderApp();">🧊 ${isAr ? 'الرواكد' : 'Stagnant'}</button>
      </div>
    </div>
    ${wType === 'item_card' ? renderItemCardReportView() : ''}
    ${wType === 'sales_rank' ? renderSalesRankingsReportView() : ''}
    ${wType === 'turnover' ? renderTurnoverReportView() : ''}
    ${wType === 'profitability' ? renderItemsProfitabilityReportView() : ''}
    ${wType === 'stagnant' ? renderStagnantItemsReportView() : ''}
    ${wType === 'all_stock' ? renderComprehensiveStockLedgerView() : ''}
  `;
}


/* =========================================================
   INVOICE-TO-PAYMENT LINKING & AGING REPORTS (AR & AP)
   ========================================================= */

function computeInvoiceSettlements(asOfDateStr = '') {
  const cutoff = asOfDateStr || new Date().toISOString().slice(0, 10);
  const refTime = new Date(cutoff).getTime();

  // Sum cash receipts linked to SALE and cash payments linked to PURCHASE
  const paidByDocId = {};
  AWADENO.cashVouchers.forEach((v) => {
    if (!v.linkedDocId) return;
    if (cutoff && v.date > cutoff) return;
    paidByDocId[v.linkedDocId] = Number(((paidByDocId[v.linkedDocId] || 0) + Number(v.amount || 0)).toFixed(2));
  });

  const enrich = (tx) => {
    const total = Number(tx.grandTotal || 0);
    const paid = Number(paidByDocId[tx.id] || 0);
    const remaining = Number(Math.max(0, total - paid).toFixed(2));
    const txTime = new Date(tx.date || cutoff).getTime();
    const ageDays = Math.max(0, Math.floor((refTime - txTime) / (1000 * 60 * 60 * 24)));
    let bucket = '0_30';
    if (ageDays > 90) bucket = '90_PLUS';
    else if (ageDays > 60) bucket = '61_90';
    else if (ageDays > 30) bucket = '31_60';

    const status = remaining <= 0.01 ? 'PAID' : (paid > 0 ? 'PARTIAL' : 'UNPAID');
    return {
      ...tx,
      partnerName: getPartnerName(tx.entityId),
      paidAmount: paid,
      remainingAmount: remaining,
      ageDays,
      bucket,
      status
    };
  };

  const salesInvoices = AWADENO.transactions
    .filter((t) => t.type === 'SALE' && (!cutoff || t.date <= cutoff))
    .map(enrich)
    .sort((a, b) => b.ageDays - a.ageDays);

  const purchaseInvoices = AWADENO.transactions
    .filter((t) => t.type === 'PURCHASE' && (!cutoff || t.date <= cutoff))
    .map(enrich)
    .sort((a, b) => b.ageDays - a.ageDays);

  const summarizeBuckets = (list) => {
    const res = { total: 0, paid: 0, remaining: 0, b0_30: 0, b31_60: 0, b61_90: 0, b90_plus: 0 };
    list.forEach((inv) => {
      res.total += inv.grandTotal;
      res.paid += inv.paidAmount;
      res.remaining += inv.remainingAmount;
      if (inv.remainingAmount > 0) {
        if (inv.bucket === '0_30') res.b0_30 += inv.remainingAmount;
        else if (inv.bucket === '31_60') res.b31_60 += inv.remainingAmount;
        else if (inv.bucket === '61_90') res.b61_90 += inv.remainingAmount;
        else res.b90_plus += inv.remainingAmount;
      }
    });
    Object.keys(res).forEach((k) => { res[k] = Number(res[k].toFixed(2)); });
    return res;
  };

  return {
    asOfDate: cutoff,
    salesInvoices,
    purchaseInvoices,
    arSummary: summarizeBuckets(salesInvoices),
    apSummary: summarizeBuckets(purchaseInvoices)
  };
}

window.openQuickSettleInvoiceModal = function (docId) {
  const doc = AWADENO.transactions.find((t) => t.id === docId);
  if (!doc) return;
  const { salesInvoices, purchaseInvoices } = computeInvoiceSettlements();
  const enriched = [...salesInvoices, ...purchaseInvoices].find((x) => x.id === docId) || { remainingAmount: doc.grandTotal };
  const isSale = doc.type === 'SALE';
  const vchType = isSale ? 'CASH_RECEIPT' : 'CASH_PAYMENT';
  const defaultContra = isSale ? '1103' : '2101';

  openCashVoucherModal(vchType, null, {
    linkedDocId: doc.id,
    contraAccount: defaultContra,
    amount: enriched.remainingAmount > 0 ? enriched.remainingAmount : doc.grandTotal,
    notes: isSale ? `تحصيل فاتورة مبيعات ${doc.docNo}` : `سداد دفعة فاتورة مشتريات ${doc.docNo}`
  });
};

function renderArAgingReportView() {
  const isAr = AWADENO.lang === 'ar';
  const f = AWADENO.agingFilters;
  const { salesInvoices, arSummary } = computeInvoiceSettlements(f.asOfDate);
  const filtered = f.partnerId === 'ALL' ? salesInvoices : salesInvoices.filter((i) => i.entityId === f.partnerId);
  const customers = AWADENO.entities.filter((e) => e.type === 'CUSTOMER');

  return `
    <div class="aw-card" style="padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <h3 style="margin:0 0 4px 0;">⏳ ${isAr ? 'تقرير أعمار الديون (تحصيلات فواتير المبيعات)' : 'Accounts Receivable Aging Report'}</h3>
          <p style="margin:0;opacity:0.75;font-size:0.82rem;">${isAr ? 'متابعة الفواتير المسددة كليًا أو جزئيًا والمبالغ المتبقية حسب فترة التأخير' : 'Track paid, partial & unpaid sales invoices by aging buckets'}</p>
        </div>
        <button type="button" class="aw-btn aw-btn-outline" onclick="exportArAgingExcel()">📥 Excel</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px;padding:12px;border-radius:10px;background:var(--bg-kpi);">
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'حتى تاريخ:' : 'As of Date:'}</label>
          <input type="date" class="aw-input" value="${f.asOfDate}" onchange="AWADENO.agingFilters.asOfDate=this.value; renderApp();" />
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'العميل:' : 'Customer:'}</label>
          <select class="aw-input" onchange="AWADENO.agingFilters.partnerId=this.value; renderApp();">
            <option value="ALL" ${f.partnerId === 'ALL' ? 'selected' : ''}>${isAr ? 'جميع العملاء' : 'All Customers'}</option>
            ${customers.map((c) => `<option value="${c.id}" ${f.partnerId === c.id ? 'selected' : ''}>${escHtml(c.code)} — ${escHtml(c.name)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="aw-kpi-grid" style="margin-bottom:14px;">
        <div class="aw-kpi-card"><div class="aw-kpi-label">${isAr ? 'إجمالي المتبقي للتحصيل' : 'Total Receivable'}</div><div class="aw-kpi-val" style="color:#0284c7;">${fmtNum(arSummary.remaining)} EGP</div></div>
        <div class="aw-kpi-card"><div class="aw-kpi-label">0 - 30 ${isAr ? 'يوم' : 'Days'}</div><div class="aw-kpi-val" style="color:#10b981;">${fmtNum(arSummary.b0_30)}</div></div>
        <div class="aw-kpi-card"><div class="aw-kpi-label">31 - 60 ${isAr ? 'يوم' : 'Days'}</div><div class="aw-kpi-val" style="color:#eab308;">${fmtNum(arSummary.b31_60)}</div></div>
        <div class="aw-kpi-card"><div class="aw-kpi-label">61 - 90 ${isAr ? 'يوم' : 'Days'}</div><div class="aw-kpi-val" style="color:#f97316;">${fmtNum(arSummary.b61_90)}</div></div>
        <div class="aw-kpi-card"><div class="aw-kpi-label">+90 ${isAr ? 'يوم' : 'Days'}</div><div class="aw-kpi-val" style="color:#ef4444;">${fmtNum(arSummary.b90_plus)}</div></div>
      </div>

      <div style="overflow-x:auto;">
        <table class="aw-table">
          <thead>
            <tr>
              <th>${isAr ? 'رقم الفاتورة' : 'Invoice #'}</th>
              <th>${isAr ? 'التاريخ' : 'Date'}</th>
              <th>${isAr ? 'العميل' : 'Customer'}</th>
              <th>${isAr ? 'إجمالي الفاتورة' : 'Total'}</th>
              <th>${isAr ? 'المحصل' : 'Collected'}</th>
              <th>${isAr ? 'المتبقي' : 'Remaining'}</th>
              <th>${isAr ? 'العمر (يوم)' : 'Age (d)'}</th>
              <th>${isAr ? 'الحالة' : 'Status'}</th>
              <th>${isAr ? 'تحصيل' : 'Collect'}</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0 ? `<tr><td colspan="9" style="text-align:center;opacity:0.7;">—</td></tr>` :
              filtered.map((inv) => `
                <tr>
                  <td><strong>${escHtml(inv.docNo)}</strong></td>
                  <td>${escHtml(inv.date)}</td>
                  <td>${escHtml(inv.partnerName)}</td>
                  <td>${fmtNum(inv.grandTotal)}</td>
                  <td style="color:#10b981;font-weight:700;">${fmtNum(inv.paidAmount)}</td>
                  <td style="color:${inv.remainingAmount > 0 ? '#ef4444' : '#10b981'};font-weight:800;">${fmtNum(inv.remainingAmount)}</td>
                  <td>${inv.ageDays}</td>
                  <td>${inv.status === 'PAID' ? (isAr ? '✅ مسددة' : '✅ Paid') : (inv.status === 'PARTIAL' ? (isAr ? '🟡 جزئي' : '🟡 Partial') : (isAr ? '🔴 غير مسددة' : '🔴 Unpaid'))}</td>
                  <td>${inv.remainingAmount > 0 ? `<button type="button" class="aw-btn-sm aw-btn-success" onclick="openQuickSettleInvoiceModal('${inv.id}')">➕ ${isAr ? 'تحصيل' : 'Collect'}</button>` : '—'}</td>
                </tr>
              `).join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderApPayablesReportView() {
  const isAr = AWADENO.lang === 'ar';
  const f = AWADENO.agingFilters;
  const { purchaseInvoices, apSummary } = computeInvoiceSettlements(f.asOfDate);
  const filtered = f.partnerId === 'ALL' ? purchaseInvoices : purchaseInvoices.filter((i) => i.entityId === f.partnerId);
  const suppliers = AWADENO.entities.filter((e) => e.type === 'SUPPLIER');

  return `
    <div class="aw-card" style="padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <h3 style="margin:0 0 4px 0;">🧾 ${isAr ? 'تقرير مستحقات الموردين وفواتير المشتريات المسددة والمتبقية' : 'Supplier Payables & Purchase Invoice Settlement Report'}</h3>
          <p style="margin:0;opacity:0.75;font-size:0.82rem;">${isAr ? 'معرفة الفلوس التي عليك من كل فاتورة مشتريات وما تم دفعه والمتبقي' : 'Know exactly what is owed on each purchase invoice, paid amounts & balances'}</p>
        </div>
        <button type="button" class="aw-btn aw-btn-outline" onclick="exportApPayablesExcel()">📥 Excel</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px;padding:12px;border-radius:10px;background:var(--bg-kpi);">
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'حتى تاريخ:' : 'As of Date:'}</label>
          <input type="date" class="aw-input" value="${f.asOfDate}" onchange="AWADENO.agingFilters.asOfDate=this.value; renderApp();" />
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'المورد:' : 'Supplier:'}</label>
          <select class="aw-input" onchange="AWADENO.agingFilters.partnerId=this.value; renderApp();">
            <option value="ALL" ${f.partnerId === 'ALL' ? 'selected' : ''}>${isAr ? 'جميع الموردين' : 'All Suppliers'}</option>
            ${suppliers.map((s) => `<option value="${s.id}" ${f.partnerId === s.id ? 'selected' : ''}>${escHtml(s.code)} — ${escHtml(s.name)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="aw-kpi-grid" style="margin-bottom:14px;">
        <div class="aw-kpi-card"><div class="aw-kpi-label">${isAr ? 'إجمالي فواتير المشتريات' : 'Total Purchases'}</div><div class="aw-kpi-val">${fmtNum(apSummary.total)} EGP</div></div>
        <div class="aw-kpi-card"><div class="aw-kpi-label">${isAr ? 'إجمالي المدفوع للموردين' : 'Total Paid'}</div><div class="aw-kpi-val" style="color:#10b981;">${fmtNum(apSummary.paid)} EGP</div></div>
        <div class="aw-kpi-card"><div class="aw-kpi-label">${isAr ? 'إجمالي الفلوس المتبقية عليك' : 'Total Remaining Owed'}</div><div class="aw-kpi-val" style="color:#ef4444;">${fmtNum(apSummary.remaining)} EGP</div></div>
        <div class="aw-kpi-card"><div class="aw-kpi-label">+60 ${isAr ? 'يوم تأخير' : 'Days Overdue'}</div><div class="aw-kpi-val" style="color:#f97316;">${fmtNum(apSummary.b61_90 + apSummary.b90_plus)} EGP</div></div>
      </div>

      <div style="overflow-x:auto;">
        <table class="aw-table">
          <thead>
            <tr>
              <th>${isAr ? 'فاتورة المشتريات' : 'Purchase #'}</th>
              <th>${isAr ? 'التاريخ' : 'Date'}</th>
              <th>${isAr ? 'المورد' : 'Supplier'}</th>
              <th>${isAr ? 'قيمة الفاتورة' : 'Invoice Total'}</th>
              <th>${isAr ? 'المدفوع' : 'Paid'}</th>
              <th>${isAr ? 'المتبقي عليك' : 'Remaining Owed'}</th>
              <th>${isAr ? 'العمر (يوم)' : 'Age (d)'}</th>
              <th>${isAr ? 'الحالة' : 'Status'}</th>
              <th>${isAr ? 'سداد' : 'Pay'}</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0 ? `<tr><td colspan="9" style="text-align:center;opacity:0.7;">—</td></tr>` :
              filtered.map((inv) => `
                <tr>
                  <td><strong>${escHtml(inv.docNo)}</strong></td>
                  <td>${escHtml(inv.date)}</td>
                  <td>${escHtml(inv.partnerName)}</td>
                  <td>${fmtNum(inv.grandTotal)}</td>
                  <td style="color:#10b981;font-weight:700;">${fmtNum(inv.paidAmount)}</td>
                  <td style="color:${inv.remainingAmount > 0 ? '#ef4444' : '#10b981'};font-weight:800;">${fmtNum(inv.remainingAmount)}</td>
                  <td>${inv.ageDays}</td>
                  <td>${inv.status === 'PAID' ? (isAr ? '✅ مسددة' : '✅ Paid') : (inv.status === 'PARTIAL' ? (isAr ? '🟡 مسددة جزئياً' : '🟡 Partial') : (isAr ? '🔴 غير مسددة' : '🔴 Unpaid'))}</td>
                  <td>${inv.remainingAmount > 0 ? `<button type="button" class="aw-btn-sm aw-btn-danger" onclick="openQuickSettleInvoiceModal('${inv.id}')">➖ ${isAr ? 'سداد دفعة' : 'Pay'}</button>` : '—'}</td>
                </tr>
              `).join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

window.exportArAgingExcel = function () {
  const { salesInvoices } = computeInvoiceSettlements(AWADENO.agingFilters.asOfDate);
  window.exportToExcelSheet(
    'AR_Aging_Report',
    'AR_Aging',
    ['Invoice #', 'Date', 'Customer', 'Total', 'Collected', 'Remaining', 'Age Days', 'Status'],
    salesInvoices.map((i) => [i.docNo, i.date, i.partnerName, i.grandTotal, i.paidAmount, i.remainingAmount, i.ageDays, i.status])
  );
};

window.exportApPayablesExcel = function () {
  const { purchaseInvoices } = computeInvoiceSettlements(AWADENO.agingFilters.asOfDate);
  window.exportToExcelSheet(
    'AP_Purchase_Settlements',
    'AP_Settlements',
    ['Purchase #', 'Date', 'Supplier', 'Total', 'Paid', 'Remaining Owed', 'Age Days', 'Status'],
    purchaseInvoices.map((i) => [i.docNo, i.date, i.partnerName, i.grandTotal, i.paidAmount, i.remainingAmount, i.ageDays, i.status])
  );
};

function getAccountDescendantCodes(rootCode) {
  const result = new Set([String(rootCode)]);
  let changed = true;
  while (changed) {
    changed = false;
    AWADENO.accounts.forEach((a) => {
      if (result.has(String(a.parentCode || '')) && !result.has(String(a.code))) {
        result.add(String(a.code)); changed = true;
      }
    });
  }
  return result;
}

function computeAccountGroupStatement(rootCode, fromDate, toDate, includeChildren) {
  const root = AWADENO.accounts.find((a) => String(a.code) === String(rootCode));
  if (!root) return null;
  const codes = includeChildren ? getAccountDescendantCodes(rootCode) : new Set([String(rootCode)]);
  const isDebitNormal = root.normal_balance === 'DEBIT';
  let openingBalance = 0, periodDebit = 0, periodCredit = 0;
  const rows = [];
  AWADENO.accounts.filter((a) => codes.has(String(a.code))).forEach((a) => {
    const base = Number(a.opening_balance || 0);
    openingBalance += (a.normal_balance === 'DEBIT' ? base : -base) * (isDebitNormal ? 1 : -1);
  });
  AWADENO.journalEntries.forEach((je) => (je.lines || []).forEach((line) => {
    if (!codes.has(String(line.accountCode))) return;
    const debit = Number(line.debit || 0), credit = Number(line.credit || 0);
    const delta = isDebitNormal ? debit - credit : credit - debit;
    if (fromDate && String(je.date) < fromDate) openingBalance += delta;
    else if (!toDate || String(je.date) <= toDate) {
      periodDebit += debit; periodCredit += credit;
      rows.push({ date: je.date, entryNo: je.entryNo, reference: je.reference || je.sourceId || '', description: `${getAccountName(line.accountCode)} — ${line.memo || je.description || ''}`, accountCode: line.accountCode, debit, credit, delta });
    }
  }));
  rows.sort((a,b) => String(a.date).localeCompare(String(b.date)) || String(a.entryNo).localeCompare(String(b.entryNo)));
  let running = openingBalance;
  const movements = rows.map(r => ({...r, runningBalance: (running += r.delta)}));
  return { account: root, accountCount: codes.size, openingBalance, periodDebit, periodCredit, closingBalance: running, movements };
}

function renderAccountGroupMovementView(includeChildren) {
  const isAr = AWADENO.lang === 'ar';
  const f = AWADENO.statementFilters;
  const code = String(f.accountCode || '');
  const stmt = code ? computeAccountGroupStatement(code, f.fromDate, f.toDate, includeChildren) : null;
  return `<div class="aw-card" style="padding:18px;">
    <h3 style="margin:0 0 12px;">📑 ${isAr ? (includeChildren ? 'تقرير حركة حساب رئيسي شامل الفروع' : 'تقرير حركة حساب فرعي') : (includeChildren ? 'Main Account Activity (with subaccounts)' : 'Subsidiary Account Activity')}</h3>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:9px;align-items:end;margin-bottom:14px;">
      ${renderAccountSearchInput('group-stmt-account', code, isAr ? 'اختر الحساب:' : 'Select account:')}
      <div><label>${isAr ? 'من تاريخ' : 'From date'}</label><input type="date" class="aw-input" value="${escHtml(f.fromDate || '')}" onchange="AWADENO.statementFilters.fromDate=this.value;renderApp();"></div>
      <div><label>${isAr ? 'إلى تاريخ' : 'To date'}</label><input type="date" class="aw-input" value="${escHtml(f.toDate || '')}" onchange="AWADENO.statementFilters.toDate=this.value;renderApp();"></div>
      <button class="aw-btn aw-btn-primary" type="button" onclick="const c=extractAccountCodeFromInput($('group-stmt-account').value);if(c){AWADENO.statementFilters.accountCode=c;renderApp();}">${isAr ? 'عرض التقرير' : 'Show report'}</button>
    </div>
    ${stmt ? `<div class="aw-kpi-grid"><div class="aw-kpi-card"><div class="aw-kpi-label">${isAr?'عدد الحسابات':'Accounts'}</div><div class="aw-kpi-val">${stmt.accountCount}</div></div><div class="aw-kpi-card"><div class="aw-kpi-label">${isAr?'رصيد أول المدة':'Opening'}</div><div class="aw-kpi-val">${fmtNum(stmt.openingBalance)}</div></div><div class="aw-kpi-card"><div class="aw-kpi-label">${isAr?'إجمالي المدين':'Debit'}</div><div class="aw-kpi-val">${fmtNum(stmt.periodDebit)}</div></div><div class="aw-kpi-card"><div class="aw-kpi-label">${isAr?'إجمالي الدائن':'Credit'}</div><div class="aw-kpi-val">${fmtNum(stmt.periodCredit)}</div></div><div class="aw-kpi-card"><div class="aw-kpi-label">${isAr?'رصيد آخر المدة':'Closing'}</div><div class="aw-kpi-val">${fmtNum(stmt.closingBalance)}</div></div></div>
    <div style="overflow-x:auto;margin-top:12px;"><table class="aw-table"><thead><tr><th>${isAr?'التاريخ':'Date'}</th><th>${isAr?'رقم القيد':'Entry'}</th><th>${isAr?'كود الحساب':'Account code'}</th><th>${isAr?'البيان':'Description'}</th><th>${isAr?'مدين':'Debit'}</th><th>${isAr?'دائن':'Credit'}</th><th>${isAr?'الرصيد المتحرك':'Running balance'}</th></tr></thead><tbody>${stmt.movements.map(r=>`<tr><td>${escHtml(r.date)}</td><td>${escHtml(r.entryNo)}</td><td>${escHtml(r.accountCode)}</td><td>${escHtml(r.description)}</td><td>${fmtNum(r.debit)}</td><td>${fmtNum(r.credit)}</td><td>${fmtNum(r.runningBalance)}</td></tr>`).join('') || `<tr><td colspan="7">${isAr?'لا توجد حركة خلال الفترة':'No activity in this period'}</td></tr>`}</tbody></table></div>` : `<p style="opacity:.7">${isAr?'اختر الحساب ثم اضغط عرض التقرير.':'Select an account and show the report.'}</p>`}
  </div>`;
}

function renderPurchaseSalesAnalysisView(type) {
  const isAr = AWADENO.lang === 'ar';
  if (!AWADENO.analysisFilters) AWADENO.analysisFilters = { fromDate: '', toDate: '' };
  const f = AWADENO.analysisFilters;
  const wanted = type === 'PURCHASE' ? 'PURCHASE' : 'SALE';
  const docs = (AWADENO.transactions || []).filter(t => t.type === wanted && (!f.fromDate || String(t.date || '') >= f.fromDate) && (!f.toDate || String(t.date || '') <= f.toDate));
  const total = docs.reduce((sum,t)=>sum+Number(t.grandTotal ?? t.total ?? t.subtotal ?? 0),0);
  const byPartner = {};
  const byMonth = {};
  docs.forEach(t=>{
    const partner = String(t.partnerName || t.partner_name || t.entityName || t.partnerId || (isAr?'بدون جهة':'No partner'));
    const amount = Number(t.grandTotal ?? t.total ?? t.subtotal ?? 0);
    byPartner[partner] = (byPartner[partner] || 0) + amount;
    const month = String(t.date || '').slice(0,7) || (isAr?'غير محدد':'Unspecified');
    byMonth[month] = (byMonth[month] || 0) + amount;
  });
  const title = wanted === 'PURCHASE' ? (isAr?'تحليل المشتريات':'Purchase Analysis') : (isAr?'تحليل المبيعات':'Sales Analysis');
  const top = Object.entries(byPartner).sort((a,b)=>b[1]-a[1]);
  const monthly = Object.entries(byMonth).sort((a,b)=>a[0].localeCompare(b[0]));
  return `<div class="aw-card" style="padding:18px;"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center;"><h3 style="margin:0;">📊 ${title}</h3><button class="aw-btn aw-btn-success" onclick="printActiveReportView('${title}')">🖨️ ${isAr?'طباعة':'Print'}</button></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:9px;margin:12px 0;align-items:end;"><div><label>${isAr?'من تاريخ':'From date'}</label><input type="date" class="aw-input" value="${escHtml(f.fromDate)}" onchange="AWADENO.analysisFilters.fromDate=this.value;renderApp();"></div><div><label>${isAr?'إلى تاريخ':'To date'}</label><input type="date" class="aw-input" value="${escHtml(f.toDate)}" onchange="AWADENO.analysisFilters.toDate=this.value;renderApp();"></div></div>
    <div class="aw-kpi-grid"><div class="aw-kpi-card"><div class="aw-kpi-label">${isAr?'عدد المستندات':'Documents'}</div><div class="aw-kpi-val">${docs.length}</div></div><div class="aw-kpi-card"><div class="aw-kpi-label">${isAr?'إجمالي القيمة':'Total value'}</div><div class="aw-kpi-val">${fmtNum(total)}</div></div><div class="aw-kpi-card"><div class="aw-kpi-label">${isAr?'متوسط المستند':'Average document'}</div><div class="aw-kpi-val">${fmtNum(docs.length ? total/docs.length : 0)}</div></div></div>
    <h4>${isAr?'التحليل حسب العميل / المورد':'Analysis by customer / supplier'}</h4><div style="overflow-x:auto"><table class="aw-table"><thead><tr><th>${isAr?'الجهة':'Partner'}</th><th>${isAr?'عدد المستندات':'Documents'}</th><th>${isAr?'القيمة':'Amount'}</th><th>${isAr?'النسبة':'Share'}</th></tr></thead><tbody>${top.map(([name,amount])=>{const count=docs.filter(t=>String(t.partnerName||t.partner_name||t.entityName||t.partnerId||(isAr?'بدون جهة':'No partner'))===name).length;return `<tr><td>${escHtml(name)}</td><td>${count}</td><td>${fmtNum(amount)}</td><td>${fmtNum(total?amount/total*100:0)}%</td></tr>`}).join('') || `<tr><td colspan="4">${isAr?'لا توجد بيانات للفترة المحددة':'No data for selected period'}</td></tr>`}</tbody></table></div>
    <h4 style="margin-top:16px">${isAr?'التحليل الشهري':'Monthly analysis'}</h4><div style="overflow-x:auto"><table class="aw-table"><thead><tr><th>${isAr?'الشهر':'Month'}</th><th>${isAr?'القيمة':'Amount'}</th></tr></thead><tbody>${monthly.map(([m,v])=>`<tr><td>${escHtml(m)}</td><td>${fmtNum(v)}</td></tr>`).join('') || `<tr><td colspan="2">—</td></tr>`}</tbody></table></div>
    <p style="font-size:.76rem;opacity:.7;margin-top:10px">${isAr?'يعتمد التقرير على مستندات المبيعات والمشتريات المسجلة في النظام، ويستخدم إجمالي المستند المتاح.':'Based on recorded sales and purchase transactions and their available document totals.'}</p></div>`;
}

function renderFinancialReportsSection() {
  const isAr = AWADENO.lang === 'ar';
  if (!AWADENO.subTabs.financialReportType) AWADENO.subTabs.financialReportType = 'account_stmt';
  const fType = AWADENO.subTabs.financialReportType;
  return `
    <div class="aw-card" style="padding:16px;margin-bottom:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <h3 style="margin:0 0 3px 0;">💼 ${isAr ? 'التقارير المالية والقوائم المحاسبية' : 'Financial Reports & Statements'}</h3>
          <p style="margin:0;opacity:0.75;font-size:0.82rem;">${isAr ? 'تقارير مالية وتحليلية وحركة الحسابات والمبيعات والمشتريات' : 'Financial, analytical, sales, purchase and account movement reports'}</p>
        </div>
        <div style="min-width:240px;">
          <select class="aw-input" value="${fType}" onchange="AWADENO.subTabs.reports='financial_reports';AWADENO.subTabs.financialReportType=this.value;renderApp();">
            <option value="account_stmt" ${fType === 'account_stmt' ? 'selected' : ''}>📑 ${isAr ? 'تقرير كشف حساب' : 'Account Statement'}</option>
            <option value="trial_balance" ${fType === 'trial_balance' ? 'selected' : ''}>⚖️ ${isAr ? 'ميزان المراجعة' : 'Trial Balance'}</option>
            <option value="income" ${fType === 'income' ? 'selected' : ''}>📊 ${isAr ? 'قائمة الدخل' : 'Income Statement'}</option>
            <option value="balance" ${fType === 'balance' ? 'selected' : ''}>🏛️ ${isAr ? 'المركز المالي' : 'Balance Sheet'}</option>
            <option value="cashflow" ${fType === 'cashflow' ? 'selected' : ''}>💸 ${isAr ? 'التدفقات النقدية' : 'Cash Flows'}</option>
            <option value="ar_aging" ${fType === 'ar_aging' ? 'selected' : ''}>⏳ ${isAr ? 'أعمار ديون العملاء' : 'AR Aging'}</option>
            <option value="ap_payables" ${fType === 'ap_payables' ? 'selected' : ''}>🧾 ${isAr ? 'مستحقات المشتريات' : 'AP Invoices'}</option>
            <option value="purchase_analysis" ${fType === 'purchase_analysis' ? 'selected' : ''}>🛒 ${isAr ? 'تحليل المشتريات' : 'Purchase Analysis'}</option>
            <option value="sales_analysis" ${fType === 'sales_analysis' ? 'selected' : ''}>📈 ${isAr ? 'تحليل المبيعات' : 'Sales Analysis'}</option>
            <option value="sub_account_movement" ${fType === 'sub_account_movement' ? 'selected' : ''}>📒 ${isAr ? 'حركة حساب فرعي' : 'Subsidiary Account Activity'}</option>
            <option value="main_account_movement" ${fType === 'main_account_movement' ? 'selected' : ''}>📚 ${isAr ? 'حركة حساب رئيسي' : 'Main Account Activity'}</option>
          </select>
        </div>
      </div>
    </div>
    ${fType === 'account_stmt' ? renderAccountStatementView() : ''}
    ${fType === 'trial_balance' ? renderTrialBalanceView() : ''}
    ${fType === 'income' ? renderIncomeStatementView() : ''}
    ${fType === 'balance' ? renderBalanceSheetView() : ''}
    ${fType === 'cashflow' ? renderCashFlowStatementView() : ''}
    ${fType === 'ar_aging' ? renderArAgingReportView() : ''}
    ${fType === 'ap_payables' ? renderApPayablesReportView() : ''}
    ${fType === 'purchase_analysis' ? renderPurchaseSalesAnalysisView('PURCHASE') : ''}
    ${fType === 'sales_analysis' ? renderPurchaseSalesAnalysisView('SALE') : ''}
    ${fType === 'sub_account_movement' ? renderAccountGroupMovementView(false) : ''}
    ${fType === 'main_account_movement' ? renderAccountGroupMovementView(true) : ''}
  `;
}


window.printActiveReportView = function (reportTitle = '') {
  if (!hasActionPermission('print') && !hasActionPermission('report_export_print')) {
    alert(AWADENO.lang === 'ar' ? '⛔ لا تملك صلاحية طباعة التقارير.' : '⛔ Permission denied to print reports.');
    return;
  }
  const isAr = AWADENO.lang === 'ar';
  const mainEl = document.querySelector('.aw-main');
  if (!mainEl) { window.print(); return; }
  const win = window.open('', '_blank', 'width=1050,height=780');
  if (!win) { window.print(); return; }
  const titleTxt = reportTitle || (isAr ? 'تقرير نظام AWADENO ERP' : 'AWADENO ERP Report');
  const logoHtml = (AWADENO.logoSettings?.showInPrint !== false)
    ? `<img src="${escHtml(AWADENO.logoSettings?.src || DEFAULT_AWADENO_LOGO_SVG)}" style="height:48px;object-fit:contain;" />`
    : '';
  win.document.write(`<!DOCTYPE html>
<html lang="${isAr ? 'ar' : 'en'}" dir="${isAr ? 'rtl' : 'ltr'}">
<head>
<meta charset="UTF-8" />
<title>${escHtml(titleTxt)}</title>
<style>
 body { font-family: 'Segoe UI', Tahoma, sans-serif; color: #0f172a; background: #fff; margin: 18px; }
 .hdr { display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #0284c7; padding-bottom:10px; margin-bottom:14px; }
 table { width:100%; border-collapse:collapse; margin-top:10px; font-size:12px; }
 th, td { border:1px solid #cbd5e1; padding:6px 8px; text-align:${isAr ? 'right' : 'left'}; }
 th { background:#f1f5f9; font-weight:700; }
 .aw-kpi-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:8px; margin-bottom:12px; }
 .aw-kpi-card { border:1px solid #cbd5e1; border-radius:6px; padding:8px; }
 button, input, select { display:none !important; }
 @media print { body { margin: 8mm; } }
</style>
</head>
<body>
<div class="hdr">
 <div>
   <h2 style="margin:0;">${escHtml(titleTxt)}</h2>
   <div style="font-size:12px;color:#475569;">${escHtml(AWADENO.logoSettings?.brandName || 'AWADENO ERP')} — ${new Date().toLocaleString()}</div>
 </div>
 ${logoHtml}
</div>
${mainEl.innerHTML}
<script>window.onload = function(){ window.print(); };<\/script>
</body>
</html>`);
  win.document.close();
};

function renderUnifiedReportsHub() {
  const isAr = AWADENO.lang === 'ar';
  const sub = AWADENO.subTabs.reports || 'hub';
  const isFinDet = AWADENO.financialReportMode === 'DETAILED';
  const isStkDet = AWADENO.stockLedgerFilters.mode === 'DETAILED';

  return `
    <div class="aw-card" style="padding:14px 16px;margin-bottom:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="aw-btn ${sub === 'hub' ? 'aw-btn-primary' : 'aw-btn-outline'}" onclick="AWADENO.subTabs.reports='hub'; renderApp();">🏠 ${isAr ? 'نظرة عامة' : 'Overview'}</button>
          <button type="button" class="aw-btn ${sub === 'warehouse_reports' ? 'aw-btn-primary' : 'aw-btn-outline'}" onclick="AWADENO.subTabs.reports='warehouse_reports'; renderApp();">📦 ${isAr ? 'تقرير المخازن' : 'Warehouse Reports'}</button>
          <button type="button" class="aw-btn ${sub === 'financial_reports' ? 'aw-btn-primary' : 'aw-btn-outline'}" onclick="AWADENO.subTabs.reports='financial_reports'; renderApp();">💼 ${isAr ? 'تقرير المالية' : 'Financial Reports'}</button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="aw-btn-sm ${isFinDet ? 'aw-btn-primary' : ''}" onclick="AWADENO.financialReportMode='DETAILED'; AWADENO.incomeFilters.detailLevel='DETAILED'; renderApp();">📊 ${isAr ? 'مالي تفصيلي' : 'Financial Detailed'}</button>
          <button type="button" class="aw-btn-sm ${!isFinDet ? 'aw-btn-primary' : ''}" onclick="AWADENO.financialReportMode='SUMMARY'; AWADENO.incomeFilters.detailLevel='SUMMARY'; renderApp();">📑 ${isAr ? 'مالي مختصر' : 'Financial Summary'}</button>
          <button type="button" class="aw-btn-sm ${isStkDet ? 'aw-btn-primary' : ''}" onclick="AWADENO.stockLedgerFilters.mode='DETAILED'; renderApp();">📦 ${isAr ? 'مخزني تفصيلي' : 'Stock Detailed'}</button>
          <button type="button" class="aw-btn-sm ${!isStkDet ? 'aw-btn-primary' : ''}" onclick="AWADENO.stockLedgerFilters.mode='SUMMARY'; renderApp();">🗂️ ${isAr ? 'مخزني مختصر' : 'Stock Summary'}</button>
          <button type="button" class="aw-btn-sm aw-btn-success" onclick="printActiveReportView()">🖨️ ${isAr ? 'طباعة' : 'Print'}</button>
        </div>
      </div>
    </div>

    ${sub === 'warehouse_reports' ? renderWarehouseReportsSection() : ''}
    ${sub === 'financial_reports' ? renderFinancialReportsSection() : ''}
    ${sub === 'hub' ? `
      <div class="aw-card" style="padding:18px;">
        <h3 style="margin:0 0 10px 0;">📌 ${isAr ? 'اختر التبويب المطلوب من الأعلى' : 'Select a report section above'}</h3>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="aw-btn aw-btn-primary" onclick="switchSubTab('reports','warehouse_reports')">📦 ${isAr ? 'الدخول إلى تقرير المخازن' : 'Go to Warehouse Reports'}</button>
          <button type="button" class="aw-btn aw-btn-success" onclick="switchSubTab('reports','financial_reports')">💼 ${isAr ? 'الدخول إلى تقرير المالية (كشف حساب / ميزان مراجعة)' : 'Go to Financial Reports'}</button>
        </div>
      </div>
    ` : ''}
  `;
}


function applyRestoredBackupData(rawObj) {
  const data = (rawObj && typeof rawObj === 'object' && rawObj.backup && typeof rawObj.backup === 'object')
    ? rawObj.backup
    : rawObj;

  if (!data || typeof data !== 'object') {
    alert(AWADENO.lang === 'ar' ? 'ملف النسخة الاحتياطية غير صالح.' : 'Invalid backup data.');
    return false;
  }

  if (!confirm(AWADENO.lang === 'ar'
    ? '⚠️ سيتم استبدال البيانات الحالية بالبيانات الموجودة في النسخة الاحتياطية. هل تريد المتابعة؟'
    : '⚠️ Current data will be replaced by the backup snapshot. Continue?')) {
    return false;
  }

  if (Array.isArray(data.accounts) && data.accounts.length) AWADENO.accounts = data.accounts;
  if (Array.isArray(data.journalEntries)) AWADENO.journalEntries = data.journalEntries;
  if (Array.isArray(data.cashVouchers)) AWADENO.cashVouchers = data.cashVouchers;
  if (Array.isArray(data.warehouses) && data.warehouses.length) AWADENO.warehouses = data.warehouses;
  if (Array.isArray(data.items)) AWADENO.items = data.items;
  if (Array.isArray(data.entities)) AWADENO.entities = data.entities;
  if (Array.isArray(data.transactions)) AWADENO.transactions = data.transactions;
  if (data.pricing && typeof data.pricing === 'object') AWADENO.pricing = { rules: Array.isArray(data.pricing.rules) ? data.pricing.rules : [], landedCostAllocations: Array.isArray(data.pricing.landedCostAllocations) ? data.pricing.landedCostAllocations : [] };
  if (data.contracting && typeof data.contracting === 'object') AWADENO.contracting = { projects: Array.isArray(data.contracting.projects) ? data.contracting.projects : [] };
  if (data.activities && typeof data.activities === 'object') AWADENO.activities = { ...AWADENO.activities, ...data.activities };
  if (data.manufacturing && typeof data.manufacturing === 'object') {
    AWADENO.manufacturing = {
      boms: Array.isArray(data.manufacturing.boms) ? data.manufacturing.boms : [],
      workOrders: Array.isArray(data.manufacturing.workOrders) ? data.manufacturing.workOrders : [],
      activeSubTab: data.manufacturing.activeSubTab || 'boms'
    };
  }
  if (data.sectors && typeof data.sectors === 'object') {
    AWADENO.sectors = {
      hospitals: Array.isArray(data.sectors.hospitals) ? data.sectors.hospitals : [],
      pharmacies: Array.isArray(data.sectors.pharmacies) ? data.sectors.pharmacies : [],
      shops: Array.isArray(data.sectors.shops) ? data.sectors.shops : [],
      malls: Array.isArray(data.sectors.malls) ? data.sectors.malls : []
    };
  }
  if (Array.isArray(data.systemUsers) && data.systemUsers.length) {
    AWADENO.systemUsers = data.systemUsers;
    persistSystemUsers();
  }

  safeSetStorage(STORAGE_KEYS.accounts, AWADENO.accounts);
  safeSetStorage(STORAGE_KEYS.entries, AWADENO.journalEntries);
  safeSetStorage(STORAGE_KEYS.vouchers, AWADENO.cashVouchers);
  safeSetStorage(STORAGE_KEYS.warehouses, AWADENO.warehouses);
  safeSetStorage(STORAGE_KEYS.items, AWADENO.items);
  safeSetStorage(STORAGE_KEYS.entities, AWADENO.entities);
  safeSetStorage(STORAGE_KEYS.transactions, AWADENO.transactions);
  safeSetStorage(STORAGE_KEYS.pricing, AWADENO.pricing);
  safeSetStorage(STORAGE_KEYS.contracting, AWADENO.contracting);
  safeSetStorage(STORAGE_KEYS.activities, AWADENO.activities);
  safeSetStorage(STORAGE_KEYS.manufacturing, AWADENO.manufacturing);
  safeSetStorage(STORAGE_KEYS.sectors, AWADENO.sectors);

  if (AWADENO.items.length && !AWADENO.itemCardFilters.itemId) {
    AWADENO.itemCardFilters.itemId = AWADENO.items[0].id;
  }

  renderApp();
  alert(AWADENO.lang === 'ar' ? '✅ تم استرجاع البيانات من النسخة الاحتياطية بنجاح.' : '✅ Backup restored successfully.');
  return true;
}

window.restoreLatestLocalDeviceBackup = function () {
  if (!guardAction('settings_manage', 'استرجاع نسخة احتياطية محلية')) return false;
  const latest = safeGetStorage('awadeno_latest_device_backup_v1', null);
  if (!latest) {
    alert(AWADENO.lang === 'ar'
      ? 'لا توجد نسخة تلقائية محفوظة في المتصفح؛ يمكنك اختيار ملف JSON من الجهاز.'
      : 'No local browser snapshot found; please choose a JSON backup file.');
    return false;
  }
  return applyRestoredBackupData(latest);
};

window.handleRestoreFileUpload = function (inputEl) {
  if (!guardAction('settings_manage', 'استرجاع نسخة احتياطية من ملف')) return;
  const file = inputEl?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (ev) {
    try {
      const parsed = JSON.parse(String(ev.target?.result || ''));
      applyRestoredBackupData(parsed);
    } catch (_) {
      alert(AWADENO.lang === 'ar' ? 'تعذر قراءة ملف JSON، تأكد من سلامة الملف.' : 'Could not parse JSON backup file.');
    } finally {
      inputEl.value = '';
    }
  };
  reader.readAsText(file, 'utf-8');
};

function renderSettingsView() {
  const isAr = AWADENO.lang === 'ar';
  const bc = AWADENO.backupConfig || {};
  return `
    <div class="aw-card" style="padding:18px;margin-bottom:14px;">
      <h2 style="margin:0 0 10px 0;">⚙️ ${isAr ? 'إعدادات النظام والنسخ الاحتياطي التلقائي (الجهاز + جوجل درايف)' : 'Settings & Auto Backup (Device + Google Drive)'}</h2>
      <p style="margin:0 0 12px 0;font-size:0.85rem;opacity:0.85;">
        Supabase: <strong>${escHtml(AWADENO.syncStatus.state)}</strong> ${AWADENO.syncStatus.lastSyncAt ? `(${escHtml(AWADENO.syncStatus.lastSyncAt)})` : ''}
        ${bc.lastDeviceBackupAt ? ` | ${isAr ? 'آخر نسخة على الجهاز:' : 'Last Device:'} <strong>${escHtml(bc.lastDeviceBackupAt)}</strong>` : ''}
        ${bc.lastDriveBackupAt ? ` | ${isAr ? 'آخر إرسال لجوجل درايف:' : 'Last Drive:'} <strong>${escHtml(bc.lastDriveBackupAt)}</strong>` : ''}
      </p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="aw-btn aw-btn-primary" onclick="pushSnapshotToSupabase(true)">☁️ ${isAr ? 'مزامنة إلى Supabase' : 'Sync to Supabase'}</button>
        <button type="button" class="aw-btn aw-btn-outline" onclick="pullSnapshotFromSupabase(true)">⬇️ ${isAr ? 'سحب من Supabase' : 'Pull from Supabase'}</button>
        <button type="button" class="aw-btn aw-btn-success" onclick="downloadJsonBackup()">💾 ${isAr ? 'تحميل نسخة JSON للجهاز الآن' : 'Download JSON Now'}</button>
        <button type="button" class="aw-btn aw-btn-outline" onclick="syncBackupToGoogleDriveNow(true)">☁️ ${isAr ? 'إرسال نسخة لجوجل درايف الآن' : 'Send to Drive Now'}</button>
        <button type="button" class="aw-btn aw-btn-primary" onclick="exportStandaloneOfflinePackage()">📦 ${isAr ? 'تصدير حزمة أوف لاين (.html)' : 'Export Offline Bundle'}</button>
      </div>
    </div>

    <div class="aw-card" style="padding:18px;margin-bottom:14px;display:grid;gap:10px;border-inline-start:4px solid #10b981;">
      <h3 style="margin:0 0 4px 0;">♻️ ${isAr ? 'استرجاع البيانات من نسخة احتياطية (على الجهاز أو من جوجل درايف)' : 'Restore Data From Backup (Device or Google Drive)'}</h3>
      <p style="margin:0;font-size:0.82rem;opacity:0.82;">
        ${isAr
          ? '1) إذا حملت ملف النسخة الاحتياطية من Google Drive أو من جهازك (بصيغة JSON)، اختر الملف من الزر بالأسفل لاسترجاع كل الحسابات والقيود والسندات والفواتير والأصناف.<br>2) أو اضغط "استرجاع آخر نسخة تلقائية على الجهاز" لاستعادة آخر لقطة محفوظة في المتصفح.'
          : '1) Choose a JSON backup file downloaded from Google Drive or your PC to restore all data.<br>2) Or click "Restore Latest Browser Snapshot" for the latest local copy.'}
      </p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <label class="aw-btn aw-btn-primary" style="cursor:pointer;">
          📂 ${isAr ? 'اختيار ملف نسخة احتياطية (.json) من الجهاز أو Drive' : 'Select Backup File (.json)'}
          <input type="file" accept=".json,application/json" style="display:none;" onchange="handleRestoreFileUpload(this)" />
        </label>
        <button type="button" class="aw-btn aw-btn-success" onclick="restoreLatestLocalDeviceBackup()">♻️ ${isAr ? 'استرجاع آخر نسخة تلقائية على الجهاز' : 'Restore Latest Local Snapshot'}</button>
      </div>
    </div>

    <div class="aw-card" style="padding:18px;display:grid;gap:10px;">
      <h3 style="margin:0 0 4px 0;">🔄 ${isAr ? 'النسخ الاحتياطي التلقائي بعد كل تسجيل بيانات' : 'Automatic Backup After Every Data Save'}</h3>
      <label style="font-size:0.84rem;"><input id="bkp-local-snap" type="checkbox" ${bc.autoLocalSnapshot !== false ? 'checked' : ''} /> ${isAr ? 'حفظ نسخة احتياطية تلقائية على الجهاز بعد كل عملية حفظ/تعديل/حذف' : 'Save automatic local device backup after every change'}</label>
      <label style="font-size:0.84rem;"><input id="bkp-local-dl" type="checkbox" ${bc.autoLocalFileDownload ? 'checked' : ''} /> ${isAr ? 'تنزيل ملف JSON تلقائيًا على الجهاز بعد كل تسجيل' : 'Auto-download JSON backup file after every save'}</label>
      <label style="font-size:0.84rem;"><input id="bkp-drive-auto" type="checkbox" ${bc.autoGoogleDriveSync !== false ? 'checked' : ''} /> ${isAr ? 'إرسال نسخة احتياطية تلقائية إلى Google Drive بعد كل تسجيل' : 'Auto-sync backup to Google Drive after every save'}</label>
      <div>
        <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'رابط Google Drive (Apps Script Web App / Webhook URL):' : 'Google Drive Webhook / Apps Script URL:'}</label>
        <input id="bkp-drive-url" class="aw-input" value="${escHtml(bc.googleDriveWebhookUrl || '')}" placeholder="https://script.google.com/macros/s/.../exec" />
      </div>
      <div style="display:flex;justify-content:flex-end;margin-top:4px;">
        <button type="button" class="aw-btn aw-btn-primary" onclick="saveBackupSettings({ autoLocalSnapshot: $('bkp-local-snap').checked, autoLocalFileDownload: $('bkp-local-dl').checked, autoGoogleDriveSync: $('bkp-drive-auto').checked, googleDriveWebhookUrl: $('bkp-drive-url').value })">💾 ${isAr ? 'حفظ إعدادات النسخ التلقائي' : 'Save Auto-Backup Settings'}</button>
      </div>
    </div>
  `;
}

/* =========================================================
   MODALS & EXCEL EXPORTERS
   ========================================================= */

function ensureModalContainer() {
  let el = $('awadeno-modal-root');
  if (!el) {
    el = document.createElement('div');
    el.id = 'awadeno-modal-root';
    document.body.appendChild(el);
  }
  return el;
}

window.closeAwadenoModal = function () {
  const el = $('awadeno-modal-root');
  if (el) el.innerHTML = '';
};

window.openWarehouseModal = function (editId = null) { AWADENO.regPage = { active: true, kind: 'WAREHOUSE', returnTab: 'inventory', draft: { editId: editId || '' } }; renderApp(); }; window._legacyOpenWarehouseModal = function (editId = null) {
  const isAr = AWADENO.lang === 'ar';
  const existing = editId ? AWADENO.warehouses.find((w) => w.id === editId) : null;
  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:480px;max-height:90vh;overflow-y:auto;padding:18px;">
        <h3 style="margin:0 0 12px 0;">🏢 ${existing ? (isAr ? 'تعديل مخزن وربطه' : 'Edit Warehouse & Links') : (isAr ? 'تكويد مخزن جديد وربطه' : 'New Warehouse & Links')}</h3>
        <div style="display:grid;gap:10px;">
          <input id="wh-code" class="aw-input" value="${existing ? escHtml(existing.code) : ''}" placeholder="${isAr ? 'كود المخزن (مثال: WH-02)' : 'Code'}" />
          <input id="wh-name" class="aw-input" value="${existing ? escHtml(existing.name) : ''}" placeholder="${isAr ? 'اسم المخزن' : 'Name'}" />
          <input id="wh-loc" class="aw-input" value="${existing ? escHtml(existing.location || '') : ''}" placeholder="${isAr ? 'الموقع / الفرع' : 'Location'}" />
          ${renderAccountSearchInput('wh-gl', existing?.glAccountCode || '', isAr ? 'ربط بحساب في دليل الحسابات (اختياري):' : 'Link to GL Account (Optional):')}
          <select id="wh-dept" class="aw-input">
            <option value="">${isAr ? '— ربط بقسم إداري/تشغيلي (اختياري) —' : '— Link to Department (Optional) —'}</option>
            ${(AWADENO.departments || []).map((d) => `<option value="${d.id}" ${existing?.departmentId === d.id ? 'selected' : ''}>${escHtml(d.code)} — ${escHtml(d.name)}</option>`).join('')}
          </select>
          <select id="wh-cc" class="aw-input">
            <option value="">${isAr ? '— ربط بمركز تكلفة (اختياري) —' : '— Link to Cost Center (Optional) —'}</option>
            ${(AWADENO.costCenters || []).map((c) => `<option value="${c.id}" ${existing?.costCenterId === c.id ? 'selected' : ''}>${escHtml(c.code)} — ${escHtml(c.name)}</option>`).join('')}
          </select>
          <label style="font-size:0.82rem;"><input id="wh-auto-gl" type="checkbox" ${!existing?.glAccountCode ? 'checked' : ''} /> ${isAr ? 'إنشاء وربط حساب فرعي تلقائيًا في دليل الحسابات إذا لم يتم اختيار حساب' : 'Auto-create & link a COA account if none chosen'}</label>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitWarehouseModal('${editId || ''}')">${t('saveBtn')}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitWarehouseModal = function (editId) {
  const whName = String($('wh-name').value || '').trim();
  const whCode = String($('wh-code').value || '').trim();
  let glCode = extractAccountCodeFromInput($('wh-gl')?.value || '');
  if (!glCode && $('wh-auto-gl')?.checked && whCode && whName) {
    glCode = ensureLinkedGlAccount({
      parentCode: '1104',
      preferredCode: `1104-${whCode}`,
      nameAr: `مخزون ${whName}`,
      nameEn: `Inventory - ${whName}`,
      category: 'ASSET',
      normalBalance: 'DEBIT'
    });
  }
  const ok = window.saveWarehouseRecord({
    id: editId || null,
    code: whCode,
    name: whName,
    location: $('wh-loc').value,
    glAccountCode: glCode,
    departmentId: $('wh-dept')?.value || '',
    costCenterId: $('wh-cc')?.value || ''
  });
  if (ok) closeAwadenoModal();
};

function syncVoucherLinesFromDom() {
  const d = AWADENO.regPage?.draft;
  if (!d || !Array.isArray(d.vchLines)) return;
  d.vchLines.forEach((ln, idx) => {
    const accInp = $(`vch-line-acc-${idx}`);
    const amtInp = $(`vch-line-amt-${idx}`);
    const memInp = $(`vch-line-memo-${idx}`);
    if (accInp) ln.contraAccount = extractAccountCodeFromInput(accInp.value);
    if (amtInp) ln.amount = amtInp.value;
    if (memInp) ln.memo = memInp.value;
  });
}

window.addVoucherLine = function () {
  const d = AWADENO.regPage?.draft;
  if (!d) return;
  syncVoucherLinesFromDom();
  if (!Array.isArray(d.vchLines)) d.vchLines = [];
  d.vchLines.push({ contraAccount: '', amount: '', memo: '' });
  renderApp();
};

window.removeVoucherLine = function (idx) {
  const d = AWADENO.regPage?.draft;
  if (!d || !Array.isArray(d.vchLines) || d.vchLines.length <= 1) return;
  syncVoucherLinesFromDom();
  d.vchLines.splice(idx, 1);
  renderApp();
};

window.updateVoucherLineField = function (idx, field, value) {
  const d = AWADENO.regPage?.draft;
  if (!d || !Array.isArray(d.vchLines) || !d.vchLines[idx]) return;
  if (field === 'contraAccount') {
    d.vchLines[idx].contraAccount = extractAccountCodeFromInput(value);
  } else {
    d.vchLines[idx][field] = value;
  }
  if (typeof window.refreshRegLivePreview === 'function') {
    window.refreshRegLivePreview();
  }
};

window.openCashVoucherModal = function (type = 'CASH_RECEIPT', editId = null, preset = {}) {
  const existing = editId ? AWADENO.cashVouchers.find((v) => v.id === editId) : null;
  const initLines = Array.isArray(existing?.vchLines) && existing.vchLines.length
    ? deepClone(existing.vchLines)
    : [{
        contraAccount: existing?.contraAccount || preset.contraAccount || '',
        amount: existing ? existing.amount : (preset.amount ?? ''),
        memo: existing?.notes || preset.notes || ''
      }];
  AWADENO.regPage = {
    active: true,
    kind: 'VOUCHER',
    returnTab: 'treasury',
    draft: {
      id: existing?.id || '',
      type: existing?.type || type || 'CASH_RECEIPT',
      linkedDocId: existing?.linkedDocId || preset.linkedDocId || '',
      date: existing?.date || new Date().toISOString().slice(0, 10),
      treasuryAccount: existing?.treasuryAccount || '1101',
      vchLines: initLines,
      notes: existing ? existing.notes : (preset.notes || '')
    }
  };
  renderApp();
};

window.submitCashVoucherModal = function (editId) {
  syncVoucherLinesFromDom();
  const d = AWADENO.regPage.draft || {};
  const treasuryCode = extractAccountCodeFromInput($('vch-treasury-input') ? $('vch-treasury-input').value : (d.treasuryDisplay || d.treasuryAccount));
  const fx = getFxConversionInfo(d, [treasuryCode]);
  if (fx.isForeign && (!d.fxRate || Number(d.fxRate) <= 0)) {
    alert(AWADENO.lang === 'ar'
      ? `يرجى إدخال سعر الصرف (الريت) لعملة ${fx.currency} مقابل الجنيه المصري أولاً.`
      : `Please enter the exchange rate (FX Rate) for ${fx.currency} to EGP first.`);
    return;
  }
  const convertedLines = (d.vchLines || []).map((ln) => {
    const rawAmt = Number(ln.amount || 0);
    const egpAmt = fx.isForeign ? Number((rawAmt * fx.rate).toFixed(2)) : rawAmt;
    const fxSuffix = fx.isForeign ? ` [${fmtNum(rawAmt, 2)} ${fx.currency} × ${fx.rate} = ${fmtNum(egpAmt, 2)} EGP]` : '';
    return {
      contraAccount: ln.contraAccount,
      amount: egpAmt,
      memo: (String(ln.memo || '').trim() + fxSuffix).trim()
    };
  });
  const baseNote = $('vch-notes') ? $('vch-notes').value : (d.notes || '');
  const rawTotal = (d.vchLines || []).reduce((s, l) => s + Number(l.amount || 0), 0);
  const egpTotal = convertedLines.reduce((s, l) => s + Number(l.amount || 0), 0);
  const finalNote = fx.isForeign
    ? `${baseNote || (d.type === 'CASH_PAYMENT' ? 'سند صرف عملة' : 'سند استلام عملة')} (${fmtNum(rawTotal, 2)} ${fx.currency} @ ${fx.rate} = ${fmtNum(egpTotal, 2)} EGP)`
    : baseNote;

  const ok = window.saveCashVoucher({
    id: (editId || d.id) || null,
    type: $('vch-type') ? $('vch-type').value : d.type,
    linkedDocId: d.linkedDocId || '',
    date: $('vch-date') ? $('vch-date').value : d.date,
    treasuryAccount: treasuryCode,
    vchLines: convertedLines,
    notes: finalNote
  });
  if (ok) {
    AWADENO.regPage.active = false;
    AWADENO.regPage.kind = null;
    AWADENO.regPage.draft = {};
    renderApp();
  }
};

window.openManualJournalModal = function (editId = null) {
  const existing = editId ? AWADENO.journalEntries.find((j) => j.id === editId) : null;
  const drLine = existing?.lines.find((l) => l.debit > 0);
  const crLine = existing?.lines.find((l) => l.credit > 0);
  AWADENO.regPage = {
    active: true,
    kind: 'JOURNAL',
    returnTab: 'accounts',
    draft: {
      editId: existing?.id || '',
      date: existing?.date || new Date().toISOString().slice(0, 10),
      drCode: drLine?.accountCode || '',
      crCode: crLine?.accountCode || '',
      amount: drLine?.debit || crLine?.credit || '',
      description: existing?.description || ''
    }
  };
  renderApp();
};

window.submitManualJournalModal = function (editId) {
  const d = AWADENO.regPage.draft || {};
  const drCode = extractAccountCodeFromInput($('je-dr-input') ? $('je-dr-input').value : (d.drDisplay || d.drCode));
  const crCode = extractAccountCodeFromInput($('je-cr-input') ? $('je-cr-input').value : (d.crDisplay || d.crCode));
  const rawAmt = Number($('je-amount') ? $('je-amount').value : d.amount || 0);
  const fx = getFxConversionInfo(d, [drCode, crCode]);
  if (fx.isForeign && (!d.fxRate || Number(d.fxRate) <= 0)) {
    return alert(AWADENO.lang === 'ar'
      ? `يرجى إدخال سعر الصرف (الريت) لعملة ${fx.currency} مقابل الجنيه المصري أولاً.`
      : `Please enter FX Rate for ${fx.currency} to EGP first.`);
  }
  const amt = fx.isForeign ? Number((rawAmt * fx.rate).toFixed(2)) : rawAmt;
  const baseDesc = ($('je-desc') ? $('je-desc').value : d.description || '').trim() || (AWADENO.lang === 'ar' ? 'قيد يومية يدوي' : 'Manual Journal Entry');
  const desc = fx.isForeign ? `${baseDesc} (${fmtNum(rawAmt, 2)} ${fx.currency} × ${fx.rate} = ${fmtNum(amt, 2)} EGP)` : baseDesc;

  if (!drCode || !crCode || drCode === crCode) return alert('يرجى اختيار حساب مدين وحساب دائن مختلفين.');
  if (rawAmt <= 0 || amt <= 0) return alert('يرجى إدخال مبلغ صحيح أكبر من صفر.');

  const targetEditId = editId || d.editId;
  const sourceId = targetEditId ? (AWADENO.journalEntries.find((j) => j.id === targetEditId)?.sourceId || targetEditId) : uid('MJE');
  postJournalEntry({
    sourceId,
    sourceType: 'MANUAL_JE',
    date: $('je-date') ? $('je-date').value : d.date,
    reference: sourceId,
    description: desc,
    lines: [
      { accountCode: drCode, debit: amt, credit: 0, memo: desc },
      { accountCode: crCode, debit: 0, credit: amt, memo: desc }
    ]
  });
  persistAllData();
  AWADENO.regPage.active = false;
  AWADENO.regPage.kind = null;
  AWADENO.regPage.draft = {};
  renderApp();
};

function getAccountDepth(code, visited = new Set()) {
  const acc = AWADENO.accounts.find((a) => String(a.code) === String(code));
  if (!acc || !acc.parentCode || visited.has(String(acc.code))) return 0;
  visited.add(String(acc.code));
  return 1 + getAccountDepth(acc.parentCode, visited);
}

function getAccountPathLabel(code) {
  const parts = [];
  let cur = AWADENO.accounts.find((a) => String(a.code) === String(code));
  const guard = new Set();
  while (cur && !guard.has(String(cur.code))) {
    guard.add(String(cur.code));
    parts.unshift(`${cur.code} - ${AWADENO.lang === 'ar' ? cur.name_ar : cur.name_en}`);
    cur = cur.parentCode ? AWADENO.accounts.find((a) => String(a.code) === String(cur.parentCode)) : null;
  }
  return parts.join(' ← ');
}

function getRolledUpAccountBalances() {
  const direct = getAllAccountBalances();
  const rolled = {};
  AWADENO.accounts.forEach((a) => {
    rolled[a.code] = { ...direct[a.code], rolledBalance: Number(direct[a.code]?.netBalance || 0) };
  });

  // Sort by depth descending so children roll up into parents accurately
  const sortedByDepth = [...AWADENO.accounts].sort((a, b) => getAccountDepth(b.code) - getAccountDepth(a.code));
  sortedByDepth.forEach((acc) => {
    if (!acc.parentCode) return;
    const parent = AWADENO.accounts.find((p) => String(p.code) === String(acc.parentCode));
    if (!parent) return;
    const childVal = Number(rolled[acc.code]?.rolledBalance || 0);
    const sameSign = acc.normal_balance === parent.normal_balance;
    rolled[parent.code].rolledBalance = Number(
      (Number(rolled[parent.code]?.rolledBalance || 0) + (sameSign ? childVal : -childVal)).toFixed(2)
    );
  });

  return rolled;
}

window.openAddAccountModal = function (presetParentCode = '', presetCategory = 'ASSET', presetNormal = 'DEBIT') {
  const isAr = AWADENO.lang === 'ar';
  const sortedAccs = [...AWADENO.accounts].sort((a, b) => String(a.code).localeCompare(String(b.code)));
  const matchedParent = presetParentCode ? AWADENO.accounts.find((x) => String(x.code) === String(presetParentCode)) : null;
  const suggestedCode = suggestNextChildCode(presetParentCode);
  const activeCat = matchedParent ? matchedParent.category : presetCategory;
  const activeNorm = matchedParent ? matchedParent.normal_balance : presetNormal;
  const parentPathText = presetParentCode ? getAccountPathLabel(presetParentCode) : (isAr ? 'حساب رئيسي جديد (بدون حساب أب)' : 'New Root Account');

  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:490px;max-height:90vh;overflow-y:auto;padding:18px;">
        <h3 style="margin:0 0 6px 0;">➕ ${isAr ? 'تكويد حساب في الشجرة الهرمية' : 'Add Account to Hierarchy'}</h3>
        <div style="font-size:0.78rem;opacity:0.82;margin-bottom:12px;padding:7px 10px;border-radius:7px;background:var(--bg-kpi);">
          <strong>${isAr ? 'المسار المختار:' : 'Selected Path:'}</strong> ${escHtml(parentPathText)}
        </div>
        <div style="display:grid;gap:10px;">
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'الحساب الأب (رئيسي أو فرعي — يمكنك التكويد تحت أي فرع):' : 'Parent Account (Root or any Sub-account):'}</label>
            <select id="acc-parent" class="aw-input" onchange="const p=AWADENO.accounts.find(x=>String(x.code)===this.value); if(p){$('acc-cat').value=p.category; $('acc-norm').value=p.normal_balance;} $('acc-code').value=suggestNextChildCode(this.value);">
              <option value="">${isAr ? '— حساب رئيسي جديد (بدون أب) —' : '— Root Account (No Parent) —'}</option>
              ${sortedAccs.map((a) => `<option value="${escHtml(a.code)}" ${String(presetParentCode) === String(a.code) ? 'selected' : ''}>${'↳ '.repeat(getAccountDepth(a.code))}${escHtml(a.code)} — ${escHtml(isAr ? a.name_ar : a.name_en)}</option>`).join('')}
            </select>
          </div>
          <input id="acc-code" class="aw-input" value="${escHtml(suggestedCode)}" placeholder="${isAr ? 'كود الحساب (يمكنك تعديله لأي كود تريده)' : 'Account Code'}" />
          <input id="acc-ar" class="aw-input" placeholder="${isAr ? 'اسم الحساب بالعربية (مثال: عميل الأمل أو نقدي أو آجل)' : 'Arabic Name'}" />
          <input id="acc-en" class="aw-input" placeholder="${isAr ? 'اسم الحساب بالإنجليزية (اختياري)' : 'English Name'}" />
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <select id="acc-cat" class="aw-input">
              <option value="ASSET" ${presetCategory === 'ASSET' ? 'selected' : ''}>ASSET (أصول)</option>
              <option value="LIABILITY" ${presetCategory === 'LIABILITY' ? 'selected' : ''}>LIABILITY (التزامات)</option>
              <option value="EQUITY" ${presetCategory === 'EQUITY' ? 'selected' : ''}>EQUITY (حقوق ملكية)</option>
              <option value="REVENUE" ${presetCategory === 'REVENUE' ? 'selected' : ''}>REVENUE (إيرادات)</option>
              <option value="EXPENSE" ${presetCategory === 'EXPENSE' ? 'selected' : ''}>EXPENSE (مصروفات)</option>
            </select>
            <select id="acc-norm" class="aw-input">
              <option value="DEBIT" ${presetNormal === 'DEBIT' ? 'selected' : ''}>DEBIT (مدين)</option>
              <option value="CREDIT" ${presetNormal === 'CREDIT' ? 'selected' : ''}>CREDIT (دائن)</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'تصنيف التعامل / السداد (اختياري للعملاء أو الحسابات الفرعية):' : 'Settlement / Billing Mode (Optional):'}</label>
            <select id="acc-mode" class="aw-input">
              <option value="GENERAL">${isAr ? 'عام / تجميعي' : 'General / Grouping'}</option>
              <option value="CASH">${isAr ? 'نقدي (Cash)' : 'Cash'}</option>
              <option value="CREDIT">${isAr ? 'آجل (Credit)' : 'Credit'}</option>
            </select>
          </div>
          <input id="acc-open" type="number" step="0.01" class="aw-input" placeholder="${isAr ? 'رصيد افتتاحي (اختياري)' : 'Opening Balance (Optional)'}" />
          <label style="font-size:0.84rem;"><input id="acc-cash" type="checkbox" /> ${isAr ? 'حساب خزينة أو بنك' : 'Cash / Bank Account'}</label>
          <label style="font-size:0.84rem;font-weight:700;color:var(--accent);"><input id="acc-cc-accept" type="checkbox" checked /> ${isAr ? 'يقبل مركز تكلفة (Accepts Cost Center)' : 'Accepts Cost Center'}</label>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitAddAccountModal()">${t('saveBtn')}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitAddAccountModal = function () {
  const code = $('acc-code').value.trim();
  const name_ar = $('acc-ar').value.trim();
  if (!code || !name_ar) return alert(AWADENO.lang === 'ar' ? 'يرجى إدخال كود الحساب واسمه.' : 'Please enter account code and name.');
  if (AWADENO.accounts.some((a) => String(a.code).toLowerCase() === code.toLowerCase())) {
    return alert(AWADENO.lang === 'ar' ? 'كود الحساب موجود بالفعل، اختر كودًا آخر.' : 'Account code already exists.');
  }
  const parentCode = $('acc-parent').value.trim();
  const parentAcc = parentCode ? AWADENO.accounts.find((a) => String(a.code) === parentCode) : null;
  const billingMode = $('acc-mode').value;
  const isCash = $('acc-cash').checked || billingMode === 'CASH';
  const openBal = Number($('acc-open').value || 0);

  AWADENO.accounts.push({
    code,
    name_ar,
    name_en: $('acc-en').value.trim() || name_ar,
    category: parentAcc ? parentAcc.category : $('acc-cat').value,
    sub_category: parentAcc ? parentAcc.sub_category : 'CURRENT_ASSET',
    cash_flow_type: isCash ? 'CASH' : 'OPERATING',
    normal_balance: parentAcc ? parentAcc.normal_balance : $('acc-norm').value,
    opening_balance: openBal,
    is_cash_bank: isCash,
    acceptsCostCenter: $('acc-cc-accept') ? Boolean($('acc-cc-accept').checked) : true,
    parentCode,
    billingMode
  });
  persistAllData();
  closeAwadenoModal();
  if (AWADENO.regPage?.active) { closeRegistrationPage(); } else { renderApp(); }
};

window.openAddPartnerModal = function () { AWADENO.regPage = { active: true, kind: 'PARTNER', returnTab: 'partners', draft: {} }; renderApp(); }; window._legacyOpenAddPartnerModal = function () {
  const isAr = AWADENO.lang === 'ar';
  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:480px;max-height:90vh;overflow-y:auto;padding:18px;">
        <h3 style="margin:0 0 12px 0;">🤝 ${isAr ? 'تكويد عميل / مورد وربطه المرن' : 'Add Partner & Flexible Links'}</h3>
        <div style="display:grid;gap:10px;">
          <input id="prt-code" class="aw-input" placeholder="${isAr ? 'الكود (مثال: CUST-01 أو SUP-01)' : 'Code'}" />
          <input id="prt-name" class="aw-input" placeholder="${isAr ? 'الاسم (مثال: شركة النور للمقاولات)' : 'Name'}" />
          <select id="prt-type" class="aw-input" onchange="const isC=this.value==='CUSTOMER'; const g=$('prt-gl'); if(g && !g.value){g.value=isC?'1103':'2101';}">
            <option value="CUSTOMER">${isAr ? 'عميل (CUSTOMER)' : 'CUSTOMER'}</option>
            <option value="SUPPLIER">${isAr ? 'مورد (SUPPLIER)' : 'SUPPLIER'}</option>
          </select>
          ${renderAccountSearchInput('prt-gl', '1103', isAr ? 'ربط بحساب في دليل الحسابات (اختياري):' : 'Link to GL Account (Optional):')}
          <select id="prt-wh" class="aw-input">
            <option value="">${isAr ? '— ربط بمخزن (اختياري) —' : '— Link Warehouse (Optional) —'}</option>
            ${AWADENO.warehouses.map((w) => `<option value="${w.id}">${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
          </select>
          <select id="prt-dept" class="aw-input">
            <option value="">${isAr ? '— ربط بقسم (اختياري) —' : '— Link Department (Optional) —'}</option>
            ${(AWADENO.departments || []).map((d) => `<option value="${d.id}">${escHtml(d.code)} — ${escHtml(d.name)}</option>`).join('')}
          </select>
          <select id="prt-cc" class="aw-input">
            <option value="">${isAr ? '— ربط بمركز تكلفة (اختياري) —' : '— Link Cost Center (Optional) —'}</option>
            ${(AWADENO.costCenters || []).map((c) => `<option value="${c.id}">${escHtml(c.code)} — ${escHtml(c.name)}</option>`).join('')}
          </select>
          <label style="font-size:0.82rem;"><input id="prt-auto-gl" type="checkbox" checked /> ${isAr ? 'إنشاء وربط حساب فرعي باسم الجهة تلقائيًا في دليل الحسابات (تحت 1103 للعميل أو 2101 للمورد)' : 'Auto-create & link a sub-account under 1103 (Customer) or 2101 (Supplier)'}</label>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitAddPartnerModal()">${t('saveBtn')}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitAddPartnerModal = function () {
  const code = String($('prt-code').value || '').trim();
  const name = String($('prt-name').value || '').trim();
  const type = String($('prt-type').value || 'CUSTOMER');
  if (!code || !name) return;

  let glAccountCode = extractAccountCodeFromInput($('prt-gl')?.value || '');
  if ($('prt-auto-gl')?.checked) {
    const isCust = type === 'CUSTOMER';
    glAccountCode = ensureLinkedGlAccount({
      parentCode: isCust ? '1103' : '2101',
      preferredCode: `${isCust ? '1103' : '2101'}-${code}`,
      nameAr: name,
      nameEn: name,
      category: isCust ? 'ASSET' : 'LIABILITY',
      normalBalance: isCust ? 'DEBIT' : 'CREDIT'
    });
  }

  AWADENO.entities.push({
    id: uid('ENT'),
    code,
    name,
    type,
    glAccountCode: glAccountCode || (type === 'CUSTOMER' ? '1103' : '2101'),
    warehouseId: $('prt-wh')?.value || '',
    departmentId: $('prt-dept')?.value || '',
    costCenterId: $('prt-cc')?.value || ''
  });
  persistAllData();
  closeAwadenoModal();
  if (AWADENO.regPage?.active) { closeRegistrationPage(); } else { renderApp(); }
};

window.openAddItemModal = function () { AWADENO.regPage = { active: true, kind: 'ITEM', returnTab: 'inventory', draft: {} }; renderApp(); }; window._legacyOpenAddItemModal = function () {
  const isAr = AWADENO.lang === 'ar';
  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:440px;padding:18px;">
        <h3 style="margin:0 0 12px 0;">🏷️ ${isAr ? 'تكويد صنف جديد' : 'Add Item'}</h3>
        <div style="display:grid;gap:10px;">
          <input id="itm-code" class="aw-input" placeholder="${isAr ? 'كود الصنف' : 'Code'}" />
          <input id="itm-name" class="aw-input" placeholder="${isAr ? 'اسم الصنف' : 'Name'}" />
          <input id="itm-unit" class="aw-input" value="قطعة" placeholder="${isAr ? 'الوحدة' : 'Unit'}" />
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;">
          <select id="itm-source" class="aw-input"><option value="IMPORT">مستورد</option><option value="LOCAL" selected>شراء محلي</option><option value="MANUFACTURED">منتج تصنيع</option><option value="SERVICE">خدمة</option></select>
          <select id="itm-type" class="aw-input"><option value="RAW">خامة</option><option value="FINISHED">منتج تام</option><option value="TRADED" selected>بضاعة للاتجار</option><option value="SUPPLY">مستلزمات</option><option value="SERVICE">خدمة</option></select>
          <select id="itm-activity" class="aw-input">${PRICING_ACTIVITIES.map(([v,l]) => `<option value="${v}">${l}</option>`).join('')}</select>
          <select id="itm-usage" class="aw-input"><option value="DIRECT_SALE">للبيع المباشر</option><option value="MANUFACTURING_INPUT">يدخل في التصنيع</option><option value="BOTH">للبيع والتصنيع</option><option value="INTERNAL_USE">استخدام داخلي</option></select>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <input id="itm-sale-price" type="number" min="0" step="0.01" class="aw-input" placeholder="سعر البيع الأساسي" />
          <input id="itm-min-price" type="number" min="0" step="0.01" class="aw-input" placeholder="الحد الأدنى لسعر البيع" />
        </div>
         <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;">
           <select id="itm-source" class="aw-input"><option value="IMPORT">مستورد</option><option value="LOCAL" selected>شراء محلي</option><option value="MANUFACTURED">منتج تصنيع</option><option value="SERVICE">خدمة</option></select>
           <select id="itm-type" class="aw-input"><option value="RAW">خامة</option><option value="FINISHED">منتج تام</option><option value="TRADED" selected>بضاعة للاتجار</option><option value="SUPPLY">مستلزمات</option><option value="SERVICE">خدمة</option></select>
           <select id="itm-activity" class="aw-input">${PRICING_ACTIVITIES.map(([v,l]) => `<option value="${v}">${l}</option>`).join('')}</select>
           <select id="itm-usage" class="aw-input"><option value="DIRECT_SALE">للبيع المباشر</option><option value="MANUFACTURING_INPUT">يدخل في التصنيع</option><option value="BOTH">للبيع والتصنيع</option><option value="INTERNAL_USE">استخدام داخلي</option></select>
         </div>
         <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
           <input id="itm-sale-price" type="number" min="0" step="0.01" class="aw-input" placeholder="سعر البيع الأساسي" />
           <input id="itm-min-price" type="number" min="0" step="0.01" class="aw-input" placeholder="الحد الأدنى لسعر البيع" />
         </div>
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'ربط بمخزن (اختياري):' : 'Link to Warehouse (Optional):'}</label>
            <select id="itm-wh" class="aw-input">
              <option value="">${isAr ? '— بدون تحديد مخزن (اختياري) —' : '— None (Optional) —'}</option>
              ${AWADENO.warehouses.map((w) => `<option value="${w.id}">${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitAddItemModal()">${t('saveBtn')}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitAddItemModal = function () {
  if (!guardAction('create', 'تكويد صنف')) return;
  const code = String($('itm-code').value || '').trim();
  const name = String($('itm-name').value || '').trim();
  if (!code || !name) return alert(AWADENO.lang === 'ar' ? 'يرجى إدخال كود الصنف واسمه.' : 'Please enter item code and name.');
  const openingQty = Number($('itm-open-qty')?.value || 0);
  const initialCost = Number($('itm-open-cost')?.value || 0);
  AWADENO.items.push({
    id: uid('ITM'),
    code,
    name,
    unit: String($('itm-unit').value || '').trim() || 'قطعة',
    sourceType: String($('itm-source')?.value || 'LOCAL'),
    itemType: String($('itm-type')?.value || 'TRADED'),
    activity: String($('itm-activity')?.value || 'GENERAL'),
    productionUsage: String($('itm-usage')?.value || 'DIRECT_SALE'),
    baseSalePrice: Number($('itm-sale-price')?.value || 0),
    salePrice: Number($('itm-sale-price')?.value || 0),
    minSalePrice: Number($('itm-min-price')?.value || 0),
    openingQty: Number.isFinite(openingQty) ? openingQty : 0,
    initialCost: Number.isFinite(initialCost) ? initialCost : 0,
    warehouseId: $('itm-wh')?.value || ''
  });
  persistAllData();
  closeAwadenoModal();
  if (AWADENO.regPage?.active) { closeRegistrationPage(); } else { renderApp(); }
};

window.deleteItemRecord = function (itemId) {
  if (!guardAction('delete', 'حذف صنف')) return;
  const isAr = AWADENO.lang === 'ar';
  if (AWADENO.transactions.some((tx) => tx.itemId === itemId)) {
    return alert(isAr ? 'لا يمكن حذف صنف مرتبط بحركات مخزنية أو فواتير.' : 'Cannot delete an item linked to existing transactions.');
  }
  if (!confirm(isAr ? 'هل أنت متأكد من حذف هذا الصنف؟' : 'Confirm deleting this item?')) return;
  AWADENO.items = AWADENO.items.filter((i) => i.id !== itemId);
  persistAllData();
  renderApp();
};


function resolveGeneralEntityAccount(entityId, fallbackRoleOrCode, preferSales = false) {
  const resolveFallback = () => {
    if (!fallbackRoleOrCode) return '';
    if (/^[A-Z_]+$/.test(String(fallbackRoleOrCode))) {
      return resolveAccountByRole(fallbackRoleOrCode);
    }
    return String(fallbackRoleOrCode);
  };

  if (!entityId) return resolveFallback();
  const ent = AWADENO.entities.find((e) => e.id === entityId);
  if (ent) {
    if (ent.glAccountCode && AWADENO.accounts.some((a) => String(a.code) === String(ent.glAccountCode))) {
      return String(ent.glAccountCode);
    }
    if (ent.name) {
      const exact = AWADENO.accounts.find((a) => String(a.name_ar || '').trim() === String(ent.name).trim());
      if (exact) return String(exact.code);
      const partial = AWADENO.accounts.find((a) => String(a.name_ar || '').includes(String(ent.name).trim()));
      if (partial) return String(partial.code);
      return `ENT_UNCONFIGURED::${ent.name}`;
    }
    return resolveAccountByRole(ent.type === 'CUSTOMER' ? 'CUSTOMERS' : 'SUPPLIERS');
  }
  const dept = (AWADENO.departments || []).find((d) => d.id === entityId || d.code === entityId);
  if (dept) {
    if (dept.glAccountCode && AWADENO.accounts.some((a) => String(a.code) === String(dept.glAccountCode))) {
      return String(dept.glAccountCode);
    }
    if (dept.name) {
      const exact = AWADENO.accounts.find((a) => String(a.name_ar || '').trim() === String(dept.name).trim());
      if (exact) return String(exact.code);
      return `ENT_UNCONFIGURED::${dept.name}`;
    }
    return resolveFallback();
  }
  const whSite = (AWADENO.warehouses || []).find((w) => w.id === entityId);
  if (whSite) {
    return resolveWarehouseInventoryAccount(whSite.id);
  }
  const ccSite = (AWADENO.costCenters || []).find((c) => c.id === entityId);
  if (ccSite) {
    if (ccSite.glAccountCode && AWADENO.accounts.some((a) => String(a.code) === String(ccSite.glAccountCode))) {
      return String(ccSite.glAccountCode);
    }
    if (ccSite.name) {
      const exact = AWADENO.accounts.find((a) => String(a.name_ar || '').trim() === String(ccSite.name).trim());
      if (exact) return String(exact.code);
      return `ENT_UNCONFIGURED::${ccSite.name}`;
    }
  }
  return resolveFallback();
}

function getGeneralEntityLabel(entityId) {
  if (!entityId) return '';
  const ent = AWADENO.entities.find((e) => e.id === entityId);
  if (ent) return `${ent.code} - ${ent.name}`;
  const dept = (AWADENO.departments || []).find((d) => d.id === entityId || d.code === entityId);
  if (dept) return `${dept.code} - ${dept.name}`;
  const whSite = (AWADENO.warehouses || []).find((w) => w.id === entityId);
  if (whSite) return `${whSite.code} - ${whSite.name}`;
  const ccSite = (AWADENO.costCenters || []).find((c) => c.id === entityId);
  if (ccSite) return `${ccSite.code} - ${ccSite.name}`;
  return String(entityId);
}

function resolveDefaultPartnerAccount(entityId, isSales) {
  return resolveGeneralEntityAccount(entityId, isSales ? 'CUSTOMERS' : 'SUPPLIERS', isSales);
}

window.openCommercialModal = function (domain, editId = null) {
  if (!AWADENO.items.length) return alert(AWADENO.lang === 'ar' ? 'يرجى تكويد صنف أولاً من بند الأصناف.' : 'Please add an item first.');
  const existing = editId ? AWADENO.transactions.find((x) => x.id === editId) : null;
  const isSales = domain === 'SALES';
  const defaultType = existing?.type || (isSales ? 'SALE' : 'PURCHASE');
  const defaultWhId = existing?.warehouseId || AWADENO.warehouses[0]?.id || 'WH-01';
  const defaultEntId = existing?.entityId || '';
  const initialLines = Array.isArray(existing?.lines) && existing.lines.length
    ? deepClone(existing.lines)
    : [{
        itemId: existing?.itemId || AWADENO.items[0]?.id || '',
        qty: existing?.qty ?? '',
        unitPrice: existing?.unitPrice ?? (isSales ? calculateSuggestedSalePrice(AWADENO.items[0] || {}) : ''),
        discount: existing?.discount ?? 0
      }];

  AWADENO.regPage = {
    active: true,
    kind: 'COMMERCIAL',
    returnTab: isSales ? 'sales' : 'purchases',
    draft: {
      id: existing?.id || '',
      docNo: existing?.docNo || '',
      domain,
      type: defaultType,
      date: existing?.date || new Date().toISOString().slice(0, 10),
      entityId: defaultEntId,
      warehouseId: defaultWhId,
      lines: initialLines,
      headerDiscount: existing?.headerDiscount ?? 0,
      vatRate: existing?.vatRate ?? 14,
      whtRate: existing?.whtRate ?? 0,
      notes: existing?.notes || '',
      departmentId: existing?.departmentId || '',
      costCenterId: existing?.costCenterId || ''
    }
  };
  renderApp();
};

window.addRegDocLine = function () {
  const d = AWADENO.regPage?.draft;
  if (!d) return;
  if (!Array.isArray(d.lines)) d.lines = [];
  const firstItem = AWADENO.items[0];
  const isSalesDoc = d.domain === 'SALES' || getDocMeta(d.type).domain === 'SALES';
  d.lines.push({ itemId: firstItem?.id || '', qty: 1, unitPrice: isSalesDoc && firstItem ? calculateSuggestedSalePrice(firstItem) : '', discount: 0 });
  renderApp();
};

window.removeRegDocLine = function (idx) {
  const d = AWADENO.regPage?.draft;
  if (!d || !Array.isArray(d.lines) || d.lines.length <= 1) return;
  d.lines.splice(idx, 1);
  renderApp();
};

window.updateRegDocLineField = function (idx, field, value) {
  const d = AWADENO.regPage?.draft;
  if (!d || !Array.isArray(d.lines) || !d.lines[idx]) return;
  d.lines[idx][field] = value;
  if (field === 'itemId' && getDocMeta(d.type).domain === 'SALES') {
    const selectedItem = AWADENO.items.find((it) => it.id === value);
    if (selectedItem) d.lines[idx].unitPrice = calculateSuggestedSalePrice(selectedItem);
  }
  const rowTotalEl = $(`reg-line-total-${idx}`);
  if (rowTotalEl) {
    const q = Number(d.lines[idx].qty || 0);
    const p = Number(d.lines[idx].unitPrice || 0);
    const disc = Number(d.lines[idx].discount || 0);
    rowTotalEl.textContent = fmtNum(Math.max(0, q * p - disc));
  }
  if (typeof window.refreshRegLivePreview === 'function') {
    window.refreshRegLivePreview();
  }
};

window.submitCommercialModal = function (editId) {
  const d = AWADENO.regPage.draft || {};
  const ok = window.saveCommercialOrStockTx({
    id: (editId || d.id) || null,
    type: $('doc-type') ? $('doc-type').value : d.type,
    date: $('doc-date') ? $('doc-date').value : d.date,
    entityId: $('doc-partner') ? $('doc-partner').value : (d.entityId || ''),
    warehouseId: $('doc-wh') ? $('doc-wh').value : d.warehouseId,
    lines: d.lines || [],
    headerDiscount: Number($('doc-disc') ? $('doc-disc').value : (d.headerDiscount || 0)),
    vatRate: Number($('doc-vat') ? $('doc-vat').value : (d.vatRate ?? 14)),
    whtRate: Number($('doc-wht') ? $('doc-wht').value : (d.whtRate ?? 0)),
    notes: $('doc-notes') ? $('doc-notes').value : (d.notes || ''),
    departmentId: $('reg-department') ? $('reg-department').value : (d.departmentId || ''),
    costCenterId: $('reg-cost-center') ? $('reg-cost-center').value : (d.costCenterId || ''),
    inventoryAccountCode: d.inventoryAccountCode || '',
    partnerAccountCode: d.partnerAccountCode || '',
    revenueAccountCode: d.revenueAccountCode || '',
    vatAccountCode: d.vatAccountCode || '',
    whtAccountCode: d.whtAccountCode || '',
    cogsAccountCode: d.cogsAccountCode || '',
    discountAccountCode: d.discountAccountCode || ''
  });
  if (ok) {
    AWADENO.regPage.active = false;
    AWADENO.regPage.kind = null;
    AWADENO.regPage.draft = {};
    renderApp();
  }
};

window.openStockVoucherModal = function (editId = null) {
  if (!AWADENO.items.length) return alert(AWADENO.lang === 'ar' ? 'يرجى تكويد صنف أولاً من بند الأصناف.' : 'Please add an item first.');
  const existing = editId ? AWADENO.transactions.find((x) => x.id === editId) : null;
  const defType = existing?.type || 'IN';
  const defWhId = existing?.warehouseId || AWADENO.warehouses[0]?.id || 'WH-01';
  const initialLines = Array.isArray(existing?.lines) && existing.lines.length
    ? deepClone(existing.lines)
    : [{
        itemId: existing?.itemId || AWADENO.items[0]?.id || '',
        qty: existing?.qty ?? '',
        unitPrice: existing?.unitPrice ?? '',
        discount: 0
      }];
  AWADENO.regPage = {
    active: true,
    kind: 'STOCK',
    returnTab: 'inventory',
    draft: {
      id: existing?.id || '',
      docNo: existing?.docNo || '',
      type: defType,
      date: existing?.date || new Date().toISOString().slice(0, 10),
      warehouseId: defWhId,
      entityId: existing?.entityId || '',
      lines: initialLines,
      notes: existing?.notes || ''
    }
  };
  renderApp();
};

window.submitStockVoucherModal = function (editId) {
  const d = AWADENO.regPage.draft || {};
  const ok = window.saveCommercialOrStockTx({
    id: (editId || d.id) || null,
    type: $('stk-type') ? $('stk-type').value : d.type,
    date: $('stk-date') ? $('stk-date').value : d.date,
    warehouseId: $('stk-wh') ? $('stk-wh').value : d.warehouseId,
    entityId: $('stk-partner') ? $('stk-partner').value : (d.entityId || ''),
    lines: d.lines || [],
    notes: $('stk-notes') ? $('stk-notes').value : (d.notes || ''),
    departmentId: $('reg-department') ? $('reg-department').value : (d.departmentId || ''),
    costCenterId: $('reg-cost-center') ? $('reg-cost-center').value : (d.costCenterId || ''),
    inventoryAccountCode: d.inventoryAccountCode || '',
    stockContraAccountCode: d.stockContraAccountCode || ''
  });
  if (ok) {
    AWADENO.regPage.active = false;
    AWADENO.regPage.kind = null;
    AWADENO.regPage.draft = {};
    renderApp();
  }
};

window.exportVouchersExcel = function () {
  window.exportToExcelSheet('Cash_Vouchers', 'Vouchers', ['Voucher', 'Date', 'Type', 'Contra', 'Amount'],
    AWADENO.cashVouchers.map((v) => [v.voucherNo, v.date, v.type, getAccountName(v.contraAccount), v.amount]));
};

window.exportStatementExcel = function () {
  const { accountCode, fromDate, toDate } = AWADENO.statementFilters;
  const stmt = computeAccountStatement(accountCode, fromDate, toDate);
  if (!stmt) return;
  window.exportToExcelSheet(`Statement_${accountCode}`, 'Statement', ['Date', 'Ref', 'Desc', 'Debit', 'Credit', 'Balance'],
    stmt.movements.map((m) => [m.date, m.reference, m.description, m.debit, m.credit, m.runningBalance]));
};

window.exportCashFlowExcel = function () {
  const { fromDate, toDate } = AWADENO.cashFlowFilters;
  const cf = computeStatementOfCashFlows(fromDate, toDate);
  window.exportToExcelSheet('Cash_Flow_IAS7', 'CashFlow', ['Activity', 'Net'], [
    ['Operating', cf.operating.netCash],
    ['Investing', cf.investing.netCash],
    ['Financing', cf.financing.netCash],
    ['Closing Cash', cf.closingCash]
  ]);
};

window.exportIncomeStatementExcel = function () {
  const pnl = computeIncomeStatement(AWADENO.incomeFilters);
  const rows = [
    ['Net Sales', pnl.netSales],
    ['COGS', -pnl.cogs],
    ['Gross Profit', pnl.grossProfit],
    ['Other Revenues', pnl.otherRevenues],
    ['Operating Expenses', -pnl.operatingExpenses],
    ['Net Profit', pnl.netProfit]
  ];
  window.exportToExcelSheet('Income_Statement', 'Income', ['Item', 'Amount'], rows);
};

window.exportItemCardExcel = function () {
  const card = computeItemMovementCard(AWADENO.itemCardFilters);
  if (!card) return;
  window.exportToExcelSheet(
    `Item_Card_${card.item.code}`,
    'ItemCard',
    ['Date', 'Doc #', 'Type', 'Warehouse', 'Partner / Notes', 'In (+)', 'Out (-)', 'Running Qty', 'Balance Value'],
    card.rows.map((r) => [r.date, r.docNo, r.docLabel, r.warehouseName, `${r.partnerName} ${r.notes || ''}`.trim(), r.qtyIn, r.qtyOut, r.runningQty, r.runningValue])
  );
};

window.exportStagnantExcel = function () {
  const f = AWADENO.stagnantFilters;
  const { stagnantItems } = computeStagnantAndTurnoverReport({ daysThreshold: f.days, warehouseId: f.warehouseId });
  window.exportToExcelSheet(
    'Stagnant_Items',
    'StagnantStock',
    ['Code', 'Item', 'Stock Qty', 'Avg Cost', 'Frozen Value', 'Last Out Date', 'Idle Days'],
    stagnantItems.map((s) => [s.item.code, s.item.name, s.stockQty, s.avgCost, s.stockValue, s.lastOutDate, s.idleDays])
  );
};

window.exportTurnoverExcel = function () {
  const f = AWADENO.turnoverFilters;
  const { fastestItems } = computeStagnantAndTurnoverReport({ warehouseId: f.warehouseId, fromDate: f.fromDate, toDate: f.toDate });
  window.exportToExcelSheet(
    'Inventory_Turnover',
    'Turnover',
    ['Code', 'Item', 'Issued Qty', 'Current Stock', 'Turnover Rate', 'Days of Supply'],
    fastestItems.map((r) => [r.item.code, r.item.name, r.outQty, r.stockQty, r.turnoverRate, r.daysOfSupply])
  );
};

window.exportComprehensiveStockExcel = function () {
  const ledger = computeComprehensiveStockLedger(AWADENO.stockLedgerFilters);
  window.exportToExcelSheet(
    'Comprehensive_Stock_Ledger',
    'StockLedger',
    ['Date', 'Doc #', 'Type', 'Warehouse', 'Item', 'Qty', 'Unit Price', 'Total Value', 'Statement Details'],
    ledger.rows.map((r) => [r.date, r.docNo, r.docLabel, r.warehouseName, r.itemName, r.qty, r.unitPrice, r.totalValue, r.statementDetail])
  );
};

window.downloadJsonBackup = function () {
  const blob = new Blob([JSON.stringify({
    accounts: AWADENO.accounts,
    journalEntries: AWADENO.journalEntries,
    cashVouchers: AWADENO.cashVouchers,
    warehouses: AWADENO.warehouses,
    items: AWADENO.items,
    entities: AWADENO.entities,
    transactions: AWADENO.transactions
  }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `AWADENO_Backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

/* =========================================================
   ROLES & GRANULAR PERMISSIONS ENGINE (RBAC) + AUDIT LOG
   ========================================================= */

const ROLE_TEMPLATES = {
  ADMIN: {
    label_ar: 'مدير النظام (صلاحيات كاملة لكل الأنشطة)',
    label_en: 'System Admin (All Sectors)',
    modules: ['dashboard', 'ai_copilot', 'accounts', 'treasury', 'sales', 'purchases', 'inventory', 'manufacturing', 'contracting', 'activity_settings', 'hospitals', 'pharmacies', 'shops', 'malls', 'partners', 'tax', 'reports', 'settings', 'permissions'],
    actions: {
      create: true, edit: true, delete: true, approve: true, sync: true, export: true, audit_view: true, settings_manage: true,
      mfg_manage: true, contracting_manage: true, activity_manage: true, hospital_manage: true, pharmacy_manage: true, shop_manage: true, mall_manage: true, cost_center_manage: true, print: true, edit_after_post: true, delete_after_post: true, print_logo_manage: true, change_own_password: true, change_others_password: true,
      prevent_zero_stock_out: true, prevent_zero_cash_out: true, report_export_print: true, move_coa_account: true
    }
  },
  ACCOUNTANT: {
    label_ar: 'محاسب عام / رئيس حسابات',
    label_en: 'General / Chief Accountant',
    modules: ['dashboard', 'ai_copilot', 'accounts', 'treasury', 'sales', 'purchases', 'inventory', 'manufacturing', 'contracting', 'hospitals', 'pharmacies', 'shops', 'malls', 'partners', 'tax', 'reports'],
    actions: {
      create: true, edit: true, delete: false, approve: true, sync: true, export: true, audit_view: true, settings_manage: false,
      mfg_manage: true, contracting_manage: true, activity_manage: false, hospital_manage: true, pharmacy_manage: true, shop_manage: true, mall_manage: true, print: true, edit_after_post: true, delete_after_post: true, print_logo_manage: true, change_own_password: true, change_others_password: true,
      prevent_zero_stock_out: true, prevent_zero_cash_out: true, report_export_print: true, move_coa_account: true
    }
  },
  TREASURY: {
    label_ar: 'مسؤول خزينة وبنوك',
    label_en: 'Treasury & Cash Officer',
    modules: ['dashboard', 'ai_copilot', 'treasury', 'accounts', 'reports'],
    actions: {
      create: true, edit: true, delete: false, approve: false, sync: false, export: true, audit_view: false, settings_manage: false,
      mfg_manage: false, contracting_manage: false, activity_manage: false, hospital_manage: false, pharmacy_manage: false, shop_manage: false, mall_manage: false, print: true
    }
  },
  COMMERCIAL: {
    label_ar: 'مسؤول مبيعات ومخازن ومحلات ومعارض',
    label_en: 'Commercial, Stock, Shops & Malls Officer',
    modules: ['dashboard', 'ai_copilot', 'sales', 'purchases', 'inventory', 'manufacturing', 'shops', 'malls', 'partners', 'reports'],
    actions: {
      create: true, edit: true, delete: false, approve: false, sync: false, export: true, audit_view: false, settings_manage: false,
      mfg_manage: true, hospital_manage: false, pharmacy_manage: false, shop_manage: true, mall_manage: true
    }
  },
  MEDICAL_PHARMA: {
    label_ar: 'مسؤول مستشفيات وصيدليات',
    label_en: 'Hospital & Pharmacy Officer',
    modules: ['dashboard', 'hospitals', 'pharmacies', 'inventory', 'reports'],
    actions: {
      create: true, edit: true, delete: false, approve: true, sync: false, export: true, audit_view: false, settings_manage: false,
      mfg_manage: false, hospital_manage: true, pharmacy_manage: true, shop_manage: false, mall_manage: false
    }
  },
  VIEWER: {
    label_ar: 'مراجع / عرض فقط',
    label_en: 'Viewer (Read-Only)',
    modules: ['dashboard', 'ai_copilot', 'accounts', 'treasury', 'sales', 'purchases', 'inventory', 'partners', 'tax', 'reports'],
    actions: {
      create: false, edit: false, delete: false, approve: false, sync: false, export: true, audit_view: false, settings_manage: false,
      mfg_manage: false, contracting_manage: false, activity_manage: false, hospital_manage: false, pharmacy_manage: false, shop_manage: false, mall_manage: false, print: true
    }
  }
};

const DEFAULT_SYSTEM_USERS = [
  {
    id: 'USR-ADMIN',
    name: 'مدير النظام العام',
    email: 'admin@awadeno.local',
    role: 'ADMIN',
    active: true,
    allowedModules: [...ROLE_TEMPLATES.ADMIN.modules],
    actions: { ...ROLE_TEMPLATES.ADMIN.actions }
  },
  {
    id: 'USR-ACC',
    name: 'محاسب عام',
    email: 'accountant@awadeno.local',
    role: 'ACCOUNTANT',
    active: true,
    allowedModules: [...ROLE_TEMPLATES.ACCOUNTANT.modules],
    actions: { ...ROLE_TEMPLATES.ACCOUNTANT.actions }
  },
  {
    id: 'USR-VIEW',
    name: 'مراجع مالي (عرض فقط)',
    email: 'viewer@awadeno.local',
    role: 'VIEWER',
    active: true,
    allowedModules: [...ROLE_TEMPLATES.VIEWER.modules],
    actions: { ...ROLE_TEMPLATES.VIEWER.actions }
  }
];

function loadSystemUsers() {
  const saved = safeGetStorage(STORAGE_KEYS.users, null);
  AWADENO.systemUsers = Array.isArray(saved) && saved.length ? saved : deepClone(DEFAULT_SYSTEM_USERS);
  const savedAudit = safeGetStorage(STORAGE_KEYS.audit, []);
  AWADENO.roleAuditLog = Array.isArray(savedAudit) ? savedAudit : [];
}

function persistSystemUsers() {
  safeSetStorage(STORAGE_KEYS.users, AWADENO.systemUsers);
  safeSetStorage(STORAGE_KEYS.audit, AWADENO.roleAuditLog);
}

function recordRoleAudit({ actionType, targetUser, details }) {
  const actor = getCurrentUserProfile();
  const entry = {
    id: uid('AUD'),
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    changedBy: actor ? `${actor.name} (${actor.email})` : (AWADENO.user?.email || 'System'),
    actionType,
    targetUser: targetUser || '-',
    details: details || ''
  };
  AWADENO.roleAuditLog.unshift(entry);
  if (AWADENO.roleAuditLog.length > 200) {
    AWADENO.roleAuditLog = AWADENO.roleAuditLog.slice(0, 200);
  }
}

function getCurrentUserProfile() {
  if (!AWADENO.user) return null;
  const matched = AWADENO.systemUsers.find(
    (u) => String(u.email || '').toLowerCase() === String(AWADENO.user.email || '').toLowerCase()
  );
  if (matched) return matched;
  return {
    id: 'USR-CURRENT',
    name: AWADENO.user.name || AWADENO.user.email,
    email: AWADENO.user.email,
    role: 'ADMIN',
    active: true,
    allowedModules: [...ROLE_TEMPLATES.ADMIN.modules],
    actions: { ...ROLE_TEMPLATES.ADMIN.actions }
  };
}

const ACTIVITY_MODULE_MAP = {
  sales: 'trade', purchases: 'trade', inventory: 'trade', partners: 'trade',
  manufacturing: 'manufacturing', contracting: 'contracting',
  import_export: 'import_export', services: 'services',
  hospitals: 'healthcare', pharmacies: 'pharmacy', shops: 'retail', malls: 'malls'
};
function isActivityEnabledForModule(modId) {
  const key = ACTIVITY_MODULE_MAP[modId];
  return !key || AWADENO.activities?.[key] !== false;
}

function hasModulePermission(modId) {
  const prof = getCurrentUserProfile();
  if (!prof || prof.active === false) return false;
  if (!isActivityEnabledForModule(modId)) return false;
  if (prof.role === 'ADMIN') return true;
  return Array.isArray(prof.allowedModules) && prof.allowedModules.includes(modId);
}

function hasActionPermission(actionName) {
  const prof = getCurrentUserProfile();
  if (!prof || prof.active === false) return false;
  if (prof.role === 'ADMIN') return true;
  return Boolean(prof.actions && prof.actions[actionName]);
}

function guardAction(actionName, labelAr = 'هذا الإجراء') {
  if (hasActionPermission(actionName)) return true;
  alert(AWADENO.lang === 'ar'
    ? `⛔ لا تملك صلاحية تنفيذ (${labelAr}) وفق إعدادات المستخدم الحالية.`
    : `⛔ Permission denied for (${labelAr}) under your current user role.`);
  return false;
}

function canEditRecord(isPosted = false) {
  if (!hasActionPermission('edit')) return false;
  if (isPosted && !hasActionPermission('edit_after_post')) return false;
  return true;
}

function canDeleteRecord(isPosted = false) {
  if (!hasActionPermission('delete')) return false;
  if (isPosted && !hasActionPermission('delete_after_post')) return false;
  return true;
}

function guardPostSaveMutation(mode, labelAr = 'تعديل/حذف بعد التسجيل') {
  if (mode === 'edit') {
    if (!hasActionPermission('edit') || !hasActionPermission('edit_after_post')) {
      alert(AWADENO.lang === 'ar'
        ? `⛔ لا تملك صلاحية (${labelAr}) بعد التسجيل.`
        : `⛔ No permission for (${labelAr}) after posting.`);
      return false;
    }
    return true;
  }
  if (mode === 'delete') {
    if (!hasActionPermission('delete') || !hasActionPermission('delete_after_post')) {
      alert(AWADENO.lang === 'ar'
        ? `⛔ لا تملك صلاحية (${labelAr}) بعد التسجيل.`
        : `⛔ No permission for (${labelAr}) after posting.`);
      return false;
    }
    return true;
  }
  return true;
}

window.saveSystemUserRole = function (userData) {
  if (!guardAction('create', 'إدارة المستخدمين والصلاحيات')) return false;
  const name = String(userData.name || '').trim();
  const email = String(userData.email || '').trim();
  const role = String(userData.role || 'VIEWER').toUpperCase();
  if (!name || !email) return alert(AWADENO.lang === 'ar' ? 'يرجى إدخال اسم المستخدم والبريد الإلكتروني.' : 'Please enter name and email.');

  const tpl = ROLE_TEMPLATES[role] || ROLE_TEMPLATES.VIEWER;
  const allowedModules = Array.isArray(userData.allowedModules) ? userData.allowedModules : [...tpl.modules];
  const actions = userData.actions || { ...tpl.actions };

  if (userData.id) {
    const idx = AWADENO.systemUsers.findIndex((u) => u.id === userData.id);
    if (idx >= 0) {
      const prev = AWADENO.systemUsers[idx];
      AWADENO.systemUsers[idx] = { ...prev, name, email, role, active: Boolean(userData.active), allowedModules, actions };
      const actSummary = Object.entries(actions).filter(([, v]) => v).map(([k]) => k).join(', ') || 'none';
      recordRoleAudit({
        actionType: 'UPDATE_PERMISSIONS',
        targetUser: `${name} (${email})`,
        details: `Role: ${prev.role} -> ${role} | Active: ${Boolean(userData.active)} | Actions: [${actSummary}] | Modules: ${allowedModules.length}`
      });
    }
  } else {
    AWADENO.systemUsers.push({
      id: uid('USR'),
      name,
      email,
      role,
      active: userData.active !== false,
      allowedModules,
      actions
    });
    const actSummary = Object.entries(actions).filter(([, v]) => v).map(([k]) => k).join(', ') || 'none';
    recordRoleAudit({
      actionType: 'CREATE_USER',
      targetUser: `${name} (${email})`,
      details: `Assigned Role: ${role} | Actions: [${actSummary}] | Modules: ${allowedModules.length}`
    });
  }
  persistSystemUsers();
  renderApp();
  return true;
};

window.deleteSystemUser = function (id) {
  if (!guardAction('delete', 'حذف مستخدم')) return;
  if (AWADENO.systemUsers.length <= 1) return alert(AWADENO.lang === 'ar' ? 'يجب الإبقاء على مستخدم واحد على الأقل.' : 'At least one user must remain.');
  if (!confirm(AWADENO.lang === 'ar' ? 'تأكيد حذف هذا المستخدم؟' : 'Confirm deleting this user?')) return;
  const target = AWADENO.systemUsers.find((u) => u.id === id);
  AWADENO.systemUsers = AWADENO.systemUsers.filter((u) => u.id !== id);
  recordRoleAudit({
    actionType: 'DELETE_USER',
    targetUser: target ? `${target.name} (${target.email})` : id,
    details: `Removed user account (Previous role: ${target?.role || '-'})`
  });
  persistSystemUsers();
  renderApp();
};

window.openChangePasswordModal = function (targetUserId = null) {
  const isAr = AWADENO.lang === 'ar';
  const curProf = getCurrentUserProfile();
  const targetUser = targetUserId
    ? AWADENO.systemUsers.find((u) => u.id === targetUserId)
    : (AWADENO.systemUsers.find((u) => String(u.email || '').toLowerCase() === String(AWADENO.user?.email || '').toLowerCase()) || curProf);

  const isSelf = !targetUser || !AWADENO.user || String(targetUser.email || '').toLowerCase() === String(AWADENO.user.email || '').toLowerCase();
  const allowed = isSelf
    ? (hasActionPermission('change_own_password') || curProf?.role === 'ADMIN')
    : (hasActionPermission('change_others_password') || curProf?.role === 'ADMIN');

  if (!allowed) {
    return alert(isAr
      ? '⛔ لا تملك صلاحية تغيير كلمة المرور المطلوبة.'
      : '⛔ You do not have permission to change this password.');
  }

  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:430px;padding:20px;">
        <h3 style="margin:0 0 10px 0;">🔑 ${isAr ? 'تغيير كلمة مرور النظام' : 'Change System Password'}</h3>
        <div style="font-size:0.82rem;opacity:0.82;margin-bottom:12px;">
          ${isAr ? 'المستخدم:' : 'User:'} <strong>${escHtml(targetUser?.name || AWADENO.user?.name || '')}</strong> (${escHtml(targetUser?.email || AWADENO.user?.email || '')})
        </div>
        <div style="display:grid;gap:10px;">
          <input id="pwd-new" type="password" class="aw-input" placeholder="${isAr ? 'كلمة المرور الجديدة' : 'New Password'}" />
          <input id="pwd-confirm" type="password" class="aw-input" placeholder="${isAr ? 'تأكيد كلمة المرور الجديدة' : 'Confirm New Password'}" />
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitChangePasswordModal('${escHtml(targetUser?.id || '')}')">💾 ${isAr ? 'حفظ كلمة المرور' : 'Save Password'}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitChangePasswordModal = function (targetUserId) {
  const isAr = AWADENO.lang === 'ar';
  const p1 = $('pwd-new') ? String($('pwd-new').value || '').trim() : '';
  const p2 = $('pwd-confirm') ? String($('pwd-confirm').value || '').trim() : '';
  if (!p1 || p1.length < 4) {
    return alert(isAr ? 'يرجى إدخال كلمة مرور جديدة (4 أحرف أو أكثر).' : 'Please enter a password of at least 4 characters.');
  }
  if (p1 !== p2) {
    return alert(isAr ? 'كلمة المرور وتأكيدها غير متطابقين.' : 'Passwords do not match.');
  }

  const idx = AWADENO.systemUsers.findIndex((u) => u.id === targetUserId);
  if (idx >= 0) {
    AWADENO.systemUsers[idx].password = p1;
  }
  if (AWADENO.user && (idx < 0 || String(AWADENO.systemUsers[idx]?.email || '').toLowerCase() === String(AWADENO.user.email || '').toLowerCase())) {
    AWADENO.user.password = p1;
    safeSetStorage(STORAGE_KEYS.session, AWADENO.user);
  }
  recordRoleAudit({
    actionType: 'CHANGE_PASSWORD',
    targetUser: idx >= 0 ? `${AWADENO.systemUsers[idx].name} (${AWADENO.systemUsers[idx].email})` : (AWADENO.user?.email || 'Current User'),
    details: 'System password updated via Permissions & Security module'
  });
  persistSystemUsers();
  closeAwadenoModal();
  alert(isAr ? '✅ تم تحديث كلمة المرور بنجاح.' : '✅ Password updated successfully.');
  renderApp();
};

window.openUserPermissionModal = function (editId = null) {
  if (!guardAction('create', 'إضافة أو تعديل مستخدم وصلاحياته')) return;
  const existing = editId ? AWADENO.systemUsers.find((u) => u.id === editId) : null;
  const currentRole = existing?.role || 'ACCOUNTANT';
  const currentMods = new Set(existing?.allowedModules || ROLE_TEMPLATES[currentRole]?.modules || []);
  const currentActs = existing?.actions || ROLE_TEMPLATES[currentRole]?.actions || { create: true, edit: true, delete: false, sync: false, export: true };

  const allModOptions = [
    ...MODULES,
    { id: 'permissions', icon: '🔐', ar: 'المستخدمون والصلاحيات', en: 'Users & Permissions' }
  ];

  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:540px;max-height:90vh;overflow-y:auto;padding:20px;">
        <h3 style="margin:0 0 12px 0;">🔐 ${existing ? (AWADENO.lang === 'ar' ? 'تعديل صلاحيات مستخدم' : 'Edit User Permissions') : (AWADENO.lang === 'ar' ? 'إضافة مستخدم جديد وتحديد صلاحياته' : 'Add User & Permissions')}</h3>
        <div style="display:grid;gap:10px;">
          <input id="usr-name" class="aw-input" value="${existing ? escHtml(existing.name) : ''}" placeholder="${AWADENO.lang === 'ar' ? 'اسم المستخدم' : 'User Name'}" />
          <input id="usr-email" class="aw-input" value="${existing ? escHtml(existing.email) : ''}" placeholder="${AWADENO.lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}" />
          ${!existing ? `<input id="usr-pass" type="password" class="aw-input" placeholder="${AWADENO.lang === 'ar' ? 'كلمة مرور المستخدم الجديدة' : 'Initial Password'}" />` : ''}
          <div>
            <label style="display:block;font-size:0.82rem;margin-bottom:4px;">${AWADENO.lang === 'ar' ? 'الدور الوظيفي:' : 'Role:'}</label>
            <select id="usr-role" class="aw-input">
              ${Object.entries(ROLE_TEMPLATES).map(([k, v]) => `<option value="${k}" ${currentRole === k ? 'selected' : ''}>${AWADENO.lang === 'ar' ? v.label_ar : v.label_en}</option>`).join('')}
            </select>
          </div>
          <label style="font-size:0.84rem;"><input id="usr-active" type="checkbox" ${existing ? (existing.active ? 'checked' : '') : 'checked'} /> ${AWADENO.lang === 'ar' ? 'حساب نشط' : 'Active Account'}</label>

          <div style="border:1px solid var(--border);border-radius:8px;padding:10px;">
            <strong style="display:block;font-size:0.84rem;margin-bottom:6px;">${AWADENO.lang === 'ar' ? 'صلاحيات الإجراءات على النظام:' : 'System Action Permissions:'}</strong>
            <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:0.83rem;">
              <label><input id="act-create" type="checkbox" ${currentActs.create ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'إضافة / تسجيل' : 'Create'}</label>
              <label><input id="act-edit" type="checkbox" ${currentActs.edit ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'تعديل' : 'Edit'}</label>
              <label><input id="act-delete" type="checkbox" ${currentActs.delete ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'حذف' : 'Delete'}</label>
              <label><input id="act-approve" type="checkbox" ${currentActs.approve ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'اعتماد وترحيل القيود' : 'Approve & Post'}</label>
              <label><input id="act-sync" type="checkbox" ${currentActs.sync ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'مزامنة سحابية' : 'Cloud Sync'}</label>
              <label><input id="act-edit-post" type="checkbox" ${currentActs.edit_after_post !== false ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'تعديل بعد التسجيل' : 'Edit After Post'}</label>
              <label><input id="act-del-post" type="checkbox" ${currentActs.delete_after_post !== false ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'حذف بعد التسجيل' : 'Delete After Post'}</label>
              <label><input id="act-export" type="checkbox" ${currentActs.export ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'تصدير تقارير' : 'Export'}</label>
              <label><input id="act-audit" type="checkbox" ${currentActs.audit_view ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'عرض سجل التدقيق' : 'Audit Log'}</label>
              <label><input id="act-settings" type="checkbox" ${currentActs.settings_manage ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'إدارة الإعدادات' : 'Settings'}</label>
              <label><input id="act-pricing" type="checkbox" ${currentActs.pricing_manage ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'إدارة التسعير وتعديل الأسعار' : 'Manage Pricing & Sale Prices'}</label>
              <label><input id="act-landed" type="checkbox" ${currentActs.landed_cost_manage ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'تحميل مصروفات الاستيراد على المخزون' : 'Allocate Landed Costs'}</label>
              <label><input id="act-mfg" type="checkbox" ${currentActs.mfg_manage ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'إدارة التصنيع والإنتاج' : 'Manufacturing'}</label>
              <label><input id="act-hosp" type="checkbox" ${currentActs.hospital_manage ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'إدارة المستشفيات' : 'Hospitals'}</label>
              <label><input id="act-pharm" type="checkbox" ${currentActs.pharmacy_manage ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'إدارة الصيدليات' : 'Pharmacies'}</label>
              <label><input id="act-shop" type="checkbox" ${currentActs.shop_manage ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'إدارة المحلات' : 'Shops'}</label>
              <label><input id="act-mall" type="checkbox" ${currentActs.mall_manage ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'إدارة المعارض والمولات' : 'Malls'}</label>
              <label><input id="act-print" type="checkbox" ${currentActs.print !== false ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'طباعة التقارير والوثائق' : 'Print'}</label>
              <label><input id="act-prt-logo" type="checkbox" ${currentActs.print_logo_manage !== false ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'إزالة/إضافة لوجو الطباعة' : 'Print Logo Control'}</label>
              <label><input id="act-pwd-own" type="checkbox" ${currentActs.change_own_password !== false ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'تغيير باسورد حسابه' : 'Change Own Password'}</label>
              <label><input id="act-pwd-oth" type="checkbox" ${currentActs.change_others_password ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'تغيير باسورد المستخدمين' : 'Change Others Password'}</label>
              <label style="color:#f59e0b;font-weight:700;"><input id="act-no-zero-stk" type="checkbox" ${currentActs.prevent_zero_stock_out !== false ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'منع الصرف/البيع من المخزن والرصيد صفر' : 'Block Zero-Stock Issue/Sale'}</label>
              <label style="color:#f59e0b;font-weight:700;"><input id="act-no-zero-cash" type="checkbox" ${currentActs.prevent_zero_cash_out !== false ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'منع الصرف من الخزينة والرصيد صفر' : 'Block Zero-Cash Payment'}</label>
              <label style="color:#0284c7;font-weight:700;"><input id="act-rep-exp-prt" type="checkbox" ${currentActs.report_export_print !== false ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'تصدير أكسل وطباعة أي تقرير (مفصل ومختصر)' : 'Export Excel & Print Any Report (Detailed/Summary)'}</label>
              <label style="color:#10b981;font-weight:700;"><input id="act-move-coa" type="checkbox" ${currentActs.move_coa_account !== false ? 'checked' : ''} /> ${AWADENO.lang === 'ar' ? 'نقل وتحريك الحسابات بعد التكويد في دليل الحسابات' : 'Move / Re-parent COA Accounts After Coding'}</label>
            </div>
          </div>

          <div style="border:1px solid var(--border);border-radius:8px;padding:10px;">
            <strong style="display:block;font-size:0.84rem;margin-bottom:6px;">${AWADENO.lang === 'ar' ? 'الأقسام المسموح بالوصول إليها:' : 'Allowed Modules:'}</strong>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:6px;font-size:0.82rem;">
              ${allModOptions.map((m) => `
                <label><input type="checkbox" class="usr-mod-chk" value="${m.id}" ${currentMods.has(m.id) ? 'checked' : ''} /> ${m.icon} ${AWADENO.lang === 'ar' ? m.ar : m.en}</label>
              `).join('')}
            </div>
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitUserPermissionModal('${editId || ''}')">${t('saveBtn')}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitUserPermissionModal = function (editId) {
  const checkedMods = Array.from(document.querySelectorAll('.usr-mod-chk:checked')).map((el) => el.value);
  const ok = window.saveSystemUserRole({
    id: editId || null,
    name: $('usr-name').value,
    email: $('usr-email').value,
    role: $('usr-role').value,
    active: $('usr-active').checked,
    allowedModules: checkedMods,
    actions: {
      create: $('act-create').checked,
      edit: $('act-edit').checked,
      delete: $('act-delete').checked,
      approve: $('act-approve').checked,
      sync: $('act-sync').checked,
      edit_after_post: $('act-edit-post').checked,
      delete_after_post: $('act-del-post').checked,
      export: $('act-export').checked,
      audit_view: $('act-audit').checked,
      settings_manage: $('act-settings').checked,
      pricing_manage: $('act-pricing') ? $('act-pricing').checked : false,
      landed_cost_manage: $('act-landed') ? $('act-landed').checked : false,
      mfg_manage: $('act-mfg').checked,
      hospital_manage: $('act-hosp').checked,
      pharmacy_manage: $('act-pharm').checked,
      shop_manage: $('act-shop').checked,
      mall_manage: $('act-mall').checked,
      print: $('act-print').checked,
      print_logo_manage: $('act-prt-logo').checked,
      change_own_password: $('act-pwd-own').checked,
      change_others_password: $('act-pwd-oth').checked,
      prevent_zero_stock_out: $('act-no-zero-stk') ? $('act-no-zero-stk').checked : true,
      prevent_zero_cash_out: $('act-no-zero-cash') ? $('act-no-zero-cash').checked : true,
      report_export_print: $('act-rep-exp-prt') ? $('act-rep-exp-prt').checked : true,
      move_coa_account: $('act-move-coa') ? $('act-move-coa').checked : true
    }
  });
  if (ok) closeAwadenoModal();
};

window.exportRoleAuditExcel = function () {
  if (!guardAction('export', 'تصدير سجل تدقيق الصلاحيات')) return;
  window.exportToExcelSheet(
    'AWADENO_Role_Audit_Log',
    'Role_Audit_Log',
    ['Time', 'Changed By', 'Action', 'Target User', 'Details'],
    AWADENO.roleAuditLog.map((r) => [r.timestamp, r.changedBy, r.actionType, r.targetUser, r.details])
  );
};

function renderPermissionsView() {
  const canManage = hasActionPermission('create');
  return `
    <div class="aw-card" style="padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div>
          <h2 style="margin:0 0 4px 0;">🔐 ${AWADENO.lang === 'ar' ? 'إدارة المستخدمين وصلاحيات التحكم في النظام' : 'Users & System Permissions'}</h2>
          <p style="margin:0;opacity:0.75;font-size:0.84rem;">${AWADENO.lang === 'ar' ? 'تحكم كامل في الأدوار والوصول للأقسام وصلاحيات الإضافة والتعديل والحذف والمزامنة' : 'Full control over roles, module access, create/edit/delete, and sync'}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="openChangePasswordModal()">🔑 ${AWADENO.lang === 'ar' ? 'تغيير كلمة مروري' : 'Change My Password'}</button>
          ${canManage ? `<button type="button" class="aw-btn aw-btn-primary" onclick="openUserPermissionModal()">➕ ${AWADENO.lang === 'ar' ? 'إضافة مستخدم / صلاحية' : 'Add User / Role'}</button>` : ''}
        </div>
      </div>

      <div style="overflow-x:auto;">
        <table class="aw-table">
          <thead>
            <tr>
              <th>${AWADENO.lang === 'ar' ? 'المستخدم' : 'User'}</th>
              <th>${AWADENO.lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}</th>
              <th>${AWADENO.lang === 'ar' ? 'الدور' : 'Role'}</th>
              <th>${AWADENO.lang === 'ar' ? 'الصلاحيات' : 'Actions'}</th>
              <th>${AWADENO.lang === 'ar' ? 'الحالة' : 'Status'}</th>
              <th>${AWADENO.lang === 'ar' ? 'إجراءات' : 'Manage'}</th>
            </tr>
          </thead>
          <tbody>
            ${AWADENO.systemUsers.map((u) => {
              const acts = [];
              if (u.actions?.create) acts.push(AWADENO.lang === 'ar' ? 'إضافة' : 'Create');
              if (u.actions?.edit) acts.push(AWADENO.lang === 'ar' ? 'تعديل' : 'Edit');
              if (u.actions?.delete) acts.push(AWADENO.lang === 'ar' ? 'حذف' : 'Delete');
              if (u.actions?.approve) acts.push(AWADENO.lang === 'ar' ? 'اعتماد' : 'Approve');
              if (u.actions?.sync) acts.push(AWADENO.lang === 'ar' ? 'مزامنة' : 'Sync');
              if (u.actions?.export) acts.push(AWADENO.lang === 'ar' ? 'تصدير' : 'Export');
              if (u.actions?.audit_view) acts.push(AWADENO.lang === 'ar' ? 'تدقيق' : 'Audit');
              if (u.actions?.settings_manage) acts.push(AWADENO.lang === 'ar' ? 'إعدادات' : 'Settings');
              if (u.actions?.mfg_manage) acts.push(AWADENO.lang === 'ar' ? 'تصنيع' : 'Manufacturing');
              if (u.actions?.hospital_manage) acts.push(AWADENO.lang === 'ar' ? 'مستشفيات' : 'Hospitals');
              if (u.actions?.pharmacy_manage) acts.push(AWADENO.lang === 'ar' ? 'صيدليات' : 'Pharmacies');
              if (u.actions?.shop_manage) acts.push(AWADENO.lang === 'ar' ? 'محلات' : 'Shops');
              if (u.actions?.mall_manage) acts.push(AWADENO.lang === 'ar' ? 'معارض ومولات' : 'Malls');
              if (u.actions?.print !== false) acts.push(AWADENO.lang === 'ar' ? 'طباعة' : 'Print');
              if (u.actions?.edit_after_post !== false) acts.push(AWADENO.lang === 'ar' ? 'تعديل بعد التسجيل' : 'Edit Post');
              if (u.actions?.delete_after_post !== false) acts.push(AWADENO.lang === 'ar' ? 'حذف بعد التسجيل' : 'Delete Post');
              return `
                <tr>
                  <td><strong>${escHtml(u.name)}</strong></td>
                  <td>${escHtml(u.email)}</td>
                  <td>${escHtml(ROLE_TEMPLATES[u.role]?.[AWADENO.lang === 'ar' ? 'label_ar' : 'label_en'] || u.role)}</td>
                  <td>${escHtml(acts.join(' • ') || '-')}</td>
                  <td><span style="color:${u.active ? '#10b981' : '#ef4444'};font-weight:700;">${u.active ? (AWADENO.lang === 'ar' ? 'نشط' : 'Active') : (AWADENO.lang === 'ar' ? 'موقوف' : 'Inactive')}</span></td>
                  <td style="display:flex;gap:6px;flex-wrap:wrap;">
                    ${(hasActionPermission('change_others_password') || String(u.email || '').toLowerCase() === String(AWADENO.user?.email || '').toLowerCase()) ? `<button type="button" class="aw-btn-sm" onclick="openChangePasswordModal('${u.id}')">🔑</button>` : ''}
                    ${canManage ? `<button type="button" class="aw-btn-sm" onclick="openUserPermissionModal('${u.id}')">${t('editBtn')}</button>` : ''}
                    ${canManage ? `<button type="button" class="aw-btn-sm aw-btn-danger" onclick="deleteSystemUser('${u.id}')">${t('deleteBtn')}</button>` : ''}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      <div style="margin-top:22px;border-top:1px solid var(--border);padding-top:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <div>
            <h3 style="margin:0 0 3px 0;font-size:1.02rem;">🕒 ${AWADENO.lang === 'ar' ? 'سجل تدقيق تغييرات الصلاحيات (Role-Change Audit Log)' : 'Role-Change Audit Log'}</h3>
            <p style="margin:0;opacity:0.75;font-size:0.8rem;">${AWADENO.lang === 'ar' ? 'تتبع من قام بتغيير الصلاحيات ومتى تم التغيير وتفاصيل التعديل' : 'Tracks who changed permissions, when it occurred, and what changed'}</p>
          </div>
          <button type="button" class="aw-btn aw-btn-outline" onclick="exportRoleAuditExcel()">📥 Excel</button>
        </div>
        <div style="overflow-x:auto;">
          <table class="aw-table">
            <thead>
              <tr>
                <th>${AWADENO.lang === 'ar' ? 'الوقت والتاريخ' : 'Timestamp'}</th>
                <th>${AWADENO.lang === 'ar' ? 'تم التغيير بواسطة' : 'Changed By'}</th>
                <th>${AWADENO.lang === 'ar' ? 'نوع العملية' : 'Action'}</th>
                <th>${AWADENO.lang === 'ar' ? 'المستخدم المستهدف' : 'Target User'}</th>
                <th>${AWADENO.lang === 'ar' ? 'تفاصيل التغيير' : 'Change Details'}</th>
              </tr>
            </thead>
            <tbody>
              ${AWADENO.roleAuditLog.length === 0
                ? `<tr><td colspan="5" style="text-align:center;opacity:0.7;">${AWADENO.lang === 'ar' ? 'لا توجد تغييرات مسجلة على الصلاحيات حتى الآن.' : 'No role or permission changes recorded yet.'}</td></tr>`
                : AWADENO.roleAuditLog.map((log) => `
                    <tr>
                      <td>${escHtml(log.timestamp)}</td>
                      <td><strong>${escHtml(log.changedBy)}</strong></td>
                      <td><span style="padding:2px 8px;border-radius:6px;background:rgba(2,132,199,0.14);color:var(--accent);font-size:0.78rem;font-weight:700;">${escHtml(log.actionType)}</span></td>
                      <td>${escHtml(log.targetUser)}</td>
                      <td style="white-space:normal;min-width:220px;">${escHtml(log.details)}</td>
                    </tr>
                  `).join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

/* =========================================================
   THEMES & RESPONSIVE RENDER ENGINE
   ========================================================= */


if (!AWADENO.regPage) {
  AWADENO.regPage = {
    active: false,
    kind: null, // 'COMMERCIAL' | 'STOCK' | 'VOUCHER' | 'JOURNAL'
    returnTab: 'sales',
    draft: {}
  };
}

window.closeRegistrationPage = function () {
  AWADENO.regPage.active = false;
  AWADENO.regPage.kind = null;
  AWADENO.regPage.draft = {};
  if (AWADENO.regPage.returnTab) {
    AWADENO.currentTab = AWADENO.regPage.returnTab;
  }
  renderApp();
};

window.updateRegDraftField = function (field, value) {
  if (!AWADENO.regPage.draft) AWADENO.regPage.draft = {};
  AWADENO.regPage.draft[field] = value;
  if (typeof window.refreshRegLivePreview === 'function') {
    window.refreshRegLivePreview();
  }
};

window.refreshRegLivePreview = function () {
  const isAr = AWADENO.lang === 'ar';
  const kind = AWADENO.regPage?.kind;
  const d = AWADENO.regPage?.draft || {};
  const summaryContainer = $('reg-live-summary-box');
  const jeContainer = $('reg-live-je-box');
  if (!summaryContainer && !jeContainer) return;

  if (kind === 'COMMERCIAL') {
    const prev = computeCommercialDraftPreview(d);
    const selectedWh = AWADENO.warehouses.find((w) => w.id === d.warehouseId);
    const selectedPartner = AWADENO.entities.find((e) => e.id === d.entityId);
    if (summaryContainer) {
      summaryContainer.innerHTML = renderCommercialSummaryInner(d, prev, selectedWh, selectedPartner, isAr);
    }
    if (jeContainer) {
      jeContainer.innerHTML = renderJournalPreviewBox(prev.lines, prev.totalDebit, prev.totalCredit, isAr);
    }
  } else if (kind === 'STOCK') {
    const prev = computeCommercialDraftPreview({ ...d, domain: 'INVENTORY', headerDiscount: 0, vatRate: 0, whtRate: 0 });
    if (jeContainer) {
      jeContainer.innerHTML = renderJournalPreviewBox(prev.lines, prev.totalDebit, prev.totalCredit, isAr);
    }
  } else if (kind === 'VOUCHER') {
    const isRec = (d.type || 'CASH_RECEIPT') === 'CASH_RECEIPT';
    const trCode = extractAccountCodeFromInput(d.treasuryDisplay || d.treasuryAccount || '1101');
    const fx = getFxConversionInfo(d, [trCode]);
    const baseMemo = d.notes || (isRec ? 'سند استلام نقدية' : 'سند صرف نقدية');
    const vLines = (Array.isArray(d.vchLines) ? d.vchLines : [])
      .map((ln) => {
        const rawA = Number(ln.amount || 0);
        const egpA = fx.isForeign ? Number((rawA * fx.rate).toFixed(2)) : rawA;
        const tag = fx.isForeign && rawA > 0 ? ` (${fmtNum(rawA, 2)} ${fx.currency} × ${fx.rate})` : '';
        return {
          contraAccount: extractAccountCodeFromInput(ln.contraAccount || ''),
          rawAmount: rawA,
          amount: egpA,
          memo: (String(ln.memo || '').trim() || baseMemo) + tag
        };
      })
      .filter((ln) => ln.contraAccount && ln.amount > 0 && ln.contraAccount !== trCode);
    const rawTot = Number(vLines.reduce((s, l) => s + l.rawAmount, 0).toFixed(2));
    const tot = Number(vLines.reduce((s, l) => s + l.amount, 0).toFixed(2));
    const egpBadge = $('vch-egp-equiv-badge');
    if (egpBadge) {
      egpBadge.innerHTML = fx.isForeign
        ? `${isAr ? 'المعادل بالجنيه المصري:' : 'EGP Equivalent:'} <strong>${fmtNum(tot, 2)} EGP</strong> (${fmtNum(rawTot, 2)} ${fx.currency} × ${fx.rate})`
        : '';
    }
    vLines.forEach((ln, idx) => {
      const rowEq = $(`vch-line-egp-${idx}`);
      if (rowEq) {
        rowEq.textContent = fx.isForeign && ln.rawAmount > 0 ? `= ${fmtNum(ln.amount, 2)} EGP` : '';
      }
    });
    const lines = (tot > 0 && trCode && vLines.length)
      ? (isRec
          ? [{ accountCode: trCode, debit: tot, credit: 0, memo: baseMemo }, ...vLines.map((ln) => ({ accountCode: ln.contraAccount, debit: 0, credit: ln.amount, memo: ln.memo }))]
          : [...vLines.map((ln) => ({ accountCode: ln.contraAccount, debit: ln.amount, credit: 0, memo: ln.memo })), { accountCode: trCode, debit: 0, credit: tot, memo: baseMemo }])
      : [];
    if (jeContainer) {
      jeContainer.innerHTML = renderJournalPreviewBox(lines, tot, tot, isAr);
    }
  } else if (kind === 'JOURNAL') {
    const rawAmt = Number(d.amount || 0);
    const drCode = extractAccountCodeFromInput(d.drDisplay || d.drCode || '');
    const crCode = extractAccountCodeFromInput(d.crDisplay || d.crCode || '');
    const fx = getFxConversionInfo(d, [drCode, crCode]);
    const amt = fx.isForeign ? Number((rawAmt * fx.rate).toFixed(2)) : rawAmt;
    const jeBadge = $('je-egp-equiv-badge');
    if (jeBadge) {
      jeBadge.innerHTML = fx.isForeign
        ? `${isAr ? 'المعادل بالجنيه المصري:' : 'EGP Equivalent:'} <strong>${fmtNum(amt, 2)} EGP</strong> (${fmtNum(rawAmt, 2)} ${fx.currency} × ${fx.rate})`
        : '';
    }
    const baseDesc = d.description || (isAr ? 'قيد يومية يدوي' : 'Manual Journal Entry');
    const desc = fx.isForeign && rawAmt > 0 ? `${baseDesc} (${fmtNum(rawAmt, 2)} ${fx.currency} × ${fx.rate})` : baseDesc;
    const lines = (amt > 0 && drCode && crCode && drCode !== crCode)
      ? [{ accountCode: drCode, debit: amt, credit: 0, memo: desc }, { accountCode: crCode, debit: 0, credit: amt, memo: desc }]
      : [];
    const tot = amt > 0 && lines.length ? amt : 0;
    if (jeContainer) {
      jeContainer.innerHTML = renderJournalPreviewBox(lines, tot, tot, isAr);
    }
  }
};

function resolveWarehouseInventoryAccount(warehouseId) {
  const wh = AWADENO.warehouses.find((w) => w.id === warehouseId);
  if (!wh) return resolveAccountByRole('INVENTORY');
  if (wh.glAccountCode && AWADENO.accounts.some((a) => String(a.code) === String(wh.glAccountCode))) {
    return String(wh.glAccountCode);
  }
  const whName = String(wh.name || '').trim();
  if (whName) {
    const exactMatch = AWADENO.accounts.find((a) => String(a.name_ar || '').trim() === whName);
    if (exactMatch) return String(exactMatch.code);
    const partialMatch = AWADENO.accounts.find((a) => String(a.name_ar || '').includes(whName));
    if (partialMatch) return String(partialMatch.code);
    const bareName = whName.replace(/^مخزن\s+/, '').trim();
    if (bareName) {
      const invMatch = AWADENO.accounts.find((a) => a.category === 'ASSET' && String(a.name_ar || '').includes(bareName));
      if (invMatch) return String(invMatch.code);
    }
    return `WH_UNCONFIGURED::${whName}`;
  }
  return resolveAccountByRole('INVENTORY');
}

function computeCommercialDraftPreview(d) {
  const type = String(d.type || 'SALE').toUpperCase();
  const meta = getDocMeta(type);
  const rawLines = Array.isArray(d.lines) && d.lines.length
    ? d.lines
    : [{ itemId: d.itemId, qty: d.qty, unitPrice: d.unitPrice, discount: d.discount || 0 }];

  const cleanLines = rawLines.map((ln) => {
    const q = Number(ln.qty || 0);
    const p = Number(ln.unitPrice || 0);
    const disc = Number(ln.discount || 0);
    const sub = Number((q * p).toFixed(2));
    return { itemId: ln.itemId || '', qty: q, unitPrice: p, discount: disc, subtotal: sub };
  });

  const subtotal = Number(cleanLines.reduce((s, l) => s + l.subtotal, 0).toFixed(2));
  const totalLineDiscount = Number(cleanLines.reduce((s, l) => s + l.discount, 0).toFixed(2));
  const headerDiscount = Number(d.headerDiscount || 0);
  const discount = Number((totalLineDiscount + headerDiscount).toFixed(2));
  const vatRate = Number(d.vatRate || 0);
  const whtRate = Number(d.whtRate || 0);

  const netBeforeTax = Number(Math.max(0, subtotal - discount).toFixed(2));
  const vatAmount = Number(((netBeforeTax * vatRate) / 100).toFixed(2));
  const whtAmount = Number(((netBeforeTax * whtRate) / 100).toFixed(2));
  const grandTotal = Number((netBeforeTax + vatAmount - whtAmount).toFixed(2));

  const { itemSummary } = computeStockSnapshot();
  let cogsValue = 0;
  cleanLines.forEach((ln) => {
    if (ln.qty > 0) {
      const avgCost = Number(itemSummary[ln.itemId]?.avgCost || ln.unitPrice || 0);
      cogsValue += ln.qty * avgCost;
    }
  });
  cogsValue = Number(cogsValue.toFixed(2));
  const docRef = d.docNo || (type.slice(0, 3) + '-NEW');

  const invAccCode = String(d.inventoryAccountCode || '').trim() || resolveWarehouseInventoryAccount(d.warehouseId);
  const linkedWhObj = AWADENO.warehouses.find((w) => w.id === d.warehouseId);
  const partnerAccCode = String(d.partnerAccountCode || '').trim() || resolveDefaultPartnerAccount(d.entityId, meta.domain === 'SALES');
  const revAccCode = resolveAccountByRole(type === 'SALES_RETURN' ? 'SALES_RETURN' : 'SALES_REV', d.revenueAccountCode);
  const discAccCode = resolveAccountByRole('SALES_DISC', d.discountAccountCode);
  const vatAccCode = resolveAccountByRole(meta.domain === 'SALES' ? 'VAT_OUT' : 'VAT_IN', d.vatAccountCode);
  const whtAccCode = resolveAccountByRole('WHT', d.whtAccountCode);
  const cogsAccCode = resolveAccountByRole('COGS', d.cogsAccountCode);
  const defaultStkRole = type === 'OUT' ? 'STOCK_OUT_CONTRA' : 'STOCK_IN_CONTRA';
  const stkContraCode = String(d.stockContraAccountCode || '').trim() || resolveGeneralEntityAccount(d.entityId, defaultStkRole, false);

  const partnerLabel = d.entityId ? getGeneralEntityLabel(d.entityId) : '';
  const whLabel = linkedWhObj ? `${linkedWhObj.code} - ${linkedWhObj.name}` : '';
  const contextSuffix = [partnerLabel, whLabel].filter(Boolean).join(' | ');
  const suffixText = contextSuffix ? ` (${contextSuffix})` : '';

  const lines = [];
  if (type === 'SALE') {
    if (grandTotal > 0) lines.push({ accountCode: partnerAccCode, debit: grandTotal, credit: 0, memo: `فاتورة مبيعات ${docRef}${suffixText}` });
    if (subtotal > 0) lines.push({ accountCode: revAccCode, debit: 0, credit: subtotal, memo: `إيراد مبيعات ${docRef}${suffixText}` });
    if (discount > 0) lines.push({ accountCode: discAccCode, debit: discount, credit: 0, memo: `خصم مسموح به ${docRef}${suffixText}` });
    if (vatAmount > 0) lines.push({ accountCode: vatAccCode, debit: 0, credit: vatAmount, memo: `ض.ق.م مخرجات ${docRef}${suffixText}` });
    if (whtAmount > 0) lines.push({ accountCode: whtAccCode, debit: whtAmount, credit: 0, memo: `خصم ضريبة منبع (مبيعات) ${docRef}${suffixText}` });
    if (cogsValue > 0) {
      lines.push({ accountCode: cogsAccCode, debit: cogsValue, credit: 0, memo: `تكلفة بضاعة مباعة ${docRef}${suffixText}` });
      lines.push({ accountCode: invAccCode, debit: 0, credit: cogsValue, memo: `صرف مخزني ${docRef}${suffixText}` });
    }
  } else if (type === 'SALES_RETURN') {
    if (netBeforeTax > 0) lines.push({ accountCode: revAccCode, debit: netBeforeTax, credit: 0, memo: `مردود مبيعات ${docRef}${suffixText}` });
    if (grandTotal > 0) lines.push({ accountCode: partnerAccCode, debit: 0, credit: grandTotal, memo: `إشعار دائن عميل ${docRef}${suffixText}` });
    if (vatAmount > 0) lines.push({ accountCode: vatAccCode, debit: vatAmount, credit: 0, memo: `تسوية ض.ق.م ${docRef}${suffixText}` });
    if (whtAmount > 0) lines.push({ accountCode: whtAccCode, debit: 0, credit: whtAmount, memo: `عكس خصم ضريبة منبع ${docRef}${suffixText}` });
    if (cogsValue > 0) {
      lines.push({ accountCode: invAccCode, debit: cogsValue, credit: 0, memo: `إعادة للمخزون ${docRef}${suffixText}` });
      lines.push({ accountCode: cogsAccCode, debit: 0, credit: cogsValue, memo: `عكس تكلفة مبيعات ${docRef}${suffixText}` });
    }
  } else if (type === 'PURCHASE') {
    if (netBeforeTax > 0) lines.push({ accountCode: invAccCode, debit: netBeforeTax, credit: 0, memo: `مشتريات مخزنية ${docRef}${suffixText}` });
    if (grandTotal > 0) lines.push({ accountCode: partnerAccCode, debit: 0, credit: grandTotal, memo: `استحقاق مورد ${docRef}${suffixText}` });
    if (vatAmount > 0) lines.push({ accountCode: vatAccCode, debit: vatAmount, credit: 0, memo: `ض.ق.م مدخلات ${docRef}${suffixText}` });
    if (whtAmount > 0) lines.push({ accountCode: whtAccCode, debit: 0, credit: whtAmount, memo: `خصم ضريبة منبع (مشتريات) ${docRef}${suffixText}` });
  } else if (type === 'PURCHASE_RETURN') {
    if (grandTotal > 0) lines.push({ accountCode: partnerAccCode, debit: grandTotal, credit: 0, memo: `إشعار مدين مورد ${docRef}${suffixText}` });
    if (netBeforeTax > 0) lines.push({ accountCode: invAccCode, debit: 0, credit: netBeforeTax, memo: `مردود مشتريات ${docRef}${suffixText}` });
    if (vatAmount > 0) lines.push({ accountCode: vatAccCode, debit: 0, credit: vatAmount, memo: `تسوية ض.ق.م مدخلات ${docRef}${suffixText}` });
    if (whtAmount > 0) lines.push({ accountCode: whtAccCode, debit: whtAmount, credit: 0, memo: `عكس خصم ضريبة منبع ${docRef}${suffixText}` });
  } else if (type === 'IN' || type === 'DEPT_RETURN') {
    if (subtotal > 0) {
      lines.push({ accountCode: invAccCode, debit: subtotal, credit: 0, memo: `${meta.ar} ${docRef}${suffixText}` });
      lines.push({ accountCode: stkContraCode, debit: 0, credit: subtotal, memo: `${partnerLabel ? `حساب الجهة (${partnerLabel})` : 'تسوية إضافة مخزنية'} ${docRef}${suffixText}` });
    }
  } else if (type === 'OUT') {
    const outVal = cogsValue || subtotal;
    if (outVal > 0) {
      lines.push({ accountCode: stkContraCode, debit: outVal, credit: 0, memo: `${partnerLabel ? `حساب الجهة (${partnerLabel})` : 'منصرف تشغيل/إداري'} ${docRef}${suffixText}` });
      lines.push({ accountCode: invAccCode, debit: 0, credit: outVal, memo: `صرف مخزني ${docRef}${suffixText}` });
    }
  }

  const totalDebit = Number(lines.reduce((s, l) => s + Number(l.debit || 0), 0).toFixed(2));
  const totalCredit = Number(lines.reduce((s, l) => s + Number(l.credit || 0), 0).toFixed(2));
  return { subtotal, discount, netBeforeTax, vatAmount, whtAmount, grandTotal, cogsValue, lines, totalDebit, totalCredit, balanced: Math.abs(totalDebit - totalCredit) < 0.02 };
}


window.rebuildDraftEntryAndSyncAfterCoding = function () {
  if (typeof loadLocalData === 'function') {
    try { loadLocalData(); } catch (_) {}
  }
  if (typeof loadSystemUsers === 'function') {
    try { loadSystemUsers(); } catch (_) {}
  }

  const d = AWADENO.regPage && AWADENO.regPage.draft ? AWADENO.regPage.draft : null;
  if (d) {
    d.inventoryAccountCode = '';
    d.partnerAccountCode = '';
    d.revenueAccountCode = '';
    d.vatAccountCode = '';
    d.whtAccountCode = '';
    d.cogsAccountCode = '';
    d.discountAccountCode = '';
    d.stockContraAccountCode = '';

    if (d.id) {
      const existingTx = AWADENO.transactions.find((x) => x.id === d.id);
      if (existingTx) {
        const rebuilt = computeCommercialDraftPreview({ ...existingTx, ...d });
        if (rebuilt && Array.isArray(rebuilt.lines) && rebuilt.lines.length && rebuilt.balanced) {
          const uncoded = getUncodedAccounts(rebuilt.lines.map((l) => l.accountCode));
          if (!uncoded.length) {
            postJournalEntry({
              sourceId: existingTx.id,
              sourceType: existingTx.type,
              date: d.date || existingTx.date,
              reference: existingTx.docNo,
              description: existingTx.notes || `${getDocMeta(existingTx.type).ar} ${existingTx.docNo}`,
              lines: rebuilt.lines
            });
            if (typeof persistAllData === 'function') {
              persistAllData();
            }
          }
        }
      }
    }
  }

  AWADENO._postCodingRebuildNotice = AWADENO.lang === 'ar'
    ? '🔄 تم إعادة بناء القيد وتحديث بيانات الشجرة والحسابات تلقائيًا.'
    : '🔄 Journal entry rebuilt and COA / master data refreshed automatically.';

  renderApp();
  if (typeof window.refreshRegLivePreview === 'function') {
    setTimeout(() => { try { window.refreshRegLivePreview(); } catch (_) {} }, 20);
  }
};

function renderJournalPreviewBox(lines, totalDebit, totalCredit, isAr) {
  const balanced = Math.abs((totalDebit || 0) - (totalCredit || 0)) < 0.02 && (totalDebit > 0 || totalCredit > 0);
  const diffVal = Math.abs((totalDebit || 0) - (totalCredit || 0));
  return `
    <div class="aw-card" style="padding:18px;border:1.5px solid ${balanced ? 'rgba(16,185,129,0.45)' : 'rgba(245,158,11,0.45)'};border-top:4px solid ${balanced ? '#10b981' : '#f59e0b'};border-radius:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding-bottom:12px;margin-bottom:12px;border-bottom:1px dashed var(--border);">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="font-size:1.15rem;">📒</span>
          <div>
            <h4 style="margin:0;font-size:0.96rem;">${isAr ? 'ورقة القيد المحاسبي التلقائي (مزدوج ومطابق للمستند)' : 'Automatic Double-Entry Accounting Voucher'}</h4>
            <div style="font-size:0.74rem;opacity:0.75;">${isAr ? 'توزيع تلقائي للحسابات المدينة والدائنة وفق شجرة الحسابات' : 'Auto-mapped Debit & Credit lines per Chart of Accounts'}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" class="aw-btn-sm aw-btn-outline" onclick="rebuildDraftEntryAndSyncAfterCoding()">🔄 ${isAr ? 'إعادة بناء القيد وتحديث البيانات بعد التكويد' : 'Rebuild Entry & Sync'}</button>
          <span style="font-size:0.78rem;font-weight:800;padding:4px 10px;border-radius:20px;background:${balanced ? 'rgba(16,185,129,0.16)' : 'rgba(245,158,11,0.16)'};color:${balanced ? '#10b981' : '#f59e0b'};">
            ${balanced ? (isAr ? '✅ متوازن وجاهز للترحيل' : '✅ Balanced') : (isAr ? '⏳ بانتظار اكتمال البيانات' : '⏳ Incomplete')}
          </span>
        </div>
        ${AWADENO._postCodingRebuildNotice ? `<div style="width:100%;padding:8px 12px;border-radius:8px;background:rgba(16,185,129,0.12);color:#10b981;font-size:0.8rem;font-weight:700;">${escHtml(AWADENO._postCodingRebuildNotice)}</div>` : ''}
      </div>

      <div style="overflow-x:auto;border:1px solid var(--border);border-radius:10px;">
        <table class="aw-table" style="width:100%;border-collapse:collapse;font-size:0.84rem;">
          <thead>
            <tr style="background:var(--bg-kpi);">
              <th style="width:36px;text-align:center;">#</th>
              <th style="min-width:190px;">${isAr ? 'كود واسم الحساب' : 'Account Code & Name'}</th>
              <th style="min-width:110px;text-align:end;white-space:nowrap;">${isAr ? 'مدين (Debit)' : 'Debit'}</th>
              <th style="min-width:110px;text-align:end;white-space:nowrap;">${isAr ? 'دائن (Credit)' : 'Credit'}</th>
              <th style="min-width:210px;">${isAr ? 'شرح القيد / البيان' : 'Description / Memo'}</th>
            </tr>
          </thead>
          <tbody>
            ${(!lines || lines.length === 0)
              ? `<tr><td colspan="5" style="text-align:center;opacity:0.72;padding:18px;">${isAr ? 'ستظهر سطور القيد المحاسبي المنسقة تلقائيًا بمجرد إدخال الأطراف والمبالغ' : 'Formatted journal lines will appear automatically'}</td></tr>`
              : lines.map((l, idx) => {
                  const isDr = Number(l.debit || 0) > 0;
                  const rawCode = String(l.accountCode || '');
                  const isUncoded = rawCode.includes('UNCONFIGURED::');
                  return `
                    <tr style="background:${idx % 2 === 1 ? 'rgba(128,128,128,0.04)' : 'transparent'};">
                      <td style="text-align:center;opacity:0.7;font-weight:700;">${idx + 1}</td>
                      <td style="padding-inline-start:${isDr ? '10px' : '24px'};">
                        <span style="display:inline-block;padding:2px 6px;border-radius:4px;font-size:0.7rem;font-weight:800;margin-inline-end:5px;background:${isDr ? 'rgba(2,132,199,0.14)' : 'rgba(16,185,129,0.14)'};color:${isDr ? '#0284c7' : '#10b981'};">
                          ${isDr ? (isAr ? 'من حـ/' : 'Dr') : (isAr ? 'إلى حـ/' : 'Cr')}
                        </span>
                        <strong style="color:${isUncoded ? '#f59e0b' : 'inherit'};">${escHtml(getAccountName(l.accountCode))}</strong>
                      </td>
                      <td style="text-align:end;white-space:nowrap;font-variant-numeric:tabular-nums;color:#0284c7;font-weight:800;">
                        ${isDr ? fmtNum(l.debit) : '—'}
                      </td>
                      <td style="text-align:end;white-space:nowrap;font-variant-numeric:tabular-nums;color:#10b981;font-weight:800;">
                        ${Number(l.credit || 0) > 0 ? fmtNum(l.credit) : '—'}
                      </td>
                      <td style="white-space:normal;line-height:1.45;font-size:0.8rem;opacity:0.9;">
                        ${escHtml(l.memo || '')}
                      </td>
                    </tr>
                  `;
                }).join('')
            }
          </tbody>
          <tfoot>
            <tr style="font-weight:900;background:var(--bg-kpi);border-top:2px solid var(--border);">
              <td colspan="2" style="padding:10px;">${isAr ? 'إجمالي طرفي القيد المحاسبي' : 'Total Journal Entry'}</td>
              <td style="text-align:end;white-space:nowrap;font-variant-numeric:tabular-nums;color:#0284c7;font-size:0.92rem;">${fmtNum(totalDebit || 0)}</td>
              <td style="text-align:end;white-space:nowrap;font-variant-numeric:tabular-nums;color:#10b981;font-size:0.92rem;">${fmtNum(totalCredit || 0)}</td>
              <td style="font-size:0.78rem;color:${balanced ? '#10b981' : '#ef4444'};">
                ${balanced ? (isAr ? '✔ الفرق = 0.00 (قيد متوازن)' : '✔ Diff = 0.00') : (isAr ? `⚠️ فرق التوازن: ${fmtNum(diffVal)}` : `⚠️ Diff: ${fmtNum(diffVal)}`)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  `;
}

function renderCommercialSummaryInner(d, prev, selectedWh, selectedPartner, isAr) {
  const itemLines = Array.isArray(d.lines) ? d.lines : [];
  const vatR = Number(d.vatRate ?? 14);
  const whtR = Number(d.whtRate ?? 0);
  return `
    <h4 style="margin:0 0 10px 0;">🧾 ${isAr ? 'ملخص الفاتورة التفصيلي أثناء التسجيل' : 'Detailed Invoice Breakdown'}</h4>
    <div style="display:grid;gap:7px;font-size:0.86rem;">
      <div style="display:flex;justify-content:space-between;"><span>${isAr ? 'الجهة (العميل / المورد):' : 'Partner:'}</span><strong>${escHtml(selectedPartner ? `${selectedPartner.code} — ${selectedPartner.name}` : '—')}</strong></div>
      <div style="display:flex;justify-content:space-between;"><span>${isAr ? 'المخزن:' : 'Warehouse:'}</span><strong>${escHtml(selectedWh ? `${selectedWh.code} — ${selectedWh.name}` : '—')}</strong></div>
      <div style="display:flex;justify-content:space-between;"><span>${isAr ? 'عدد الأصناف بالفاتورة:' : 'Items Count:'}</span><strong>${itemLines.length}</strong></div>
      <div style="display:flex;justify-content:space-between;"><span>${isAr ? 'الإجمالي الفرعي للأصناف:' : 'Subtotal:'}</span><strong>${fmtNum(prev.subtotal)} EGP</strong></div>
      <div style="display:flex;justify-content:space-between;"><span>${isAr ? 'إجمالي الخصومات:' : 'Total Discount:'}</span><span>-${fmtNum(prev.discount)} EGP</span></div>
      <div style="display:flex;justify-content:space-between;"><span>${isAr ? `ضريبة القيمة المضافة (${vatR}%):` : `VAT (${vatR}%):`}</span><span>+${fmtNum(prev.vatAmount)} EGP</span></div>
      ${prev.whtAmount > 0 ? `<div style="display:flex;justify-content:space-between;color:#f59e0b;font-weight:700;"><span>${isAr ? `خصم ضريبة المنبع (${whtR}%):` : `WHT (${whtR}%):`}</span><span>-${fmtNum(prev.whtAmount)} EGP</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;padding-top:8px;border-top:1px solid var(--border);font-size:1.05rem;font-weight:800;color:#10b981;">
        <span>${isAr ? 'صافي قيمة الفاتورة:' : 'Net Invoice Total:'}</span>
        <span>${fmtNum(prev.grandTotal)} EGP</span>
      </div>
    </div>
  `;
}

function renderMultiLinesEditorTable(lines, isAr, includeDiscount = true) {
  const rows = Array.isArray(lines) && lines.length ? lines : [{ itemId: AWADENO.items[0]?.id || '', qty: '', unitPrice: '', discount: 0 }];
  return `
    <div style="border:1px solid var(--border);border-radius:10px;padding:10px;background:var(--bg-kpi);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong style="font-size:0.84rem;color:var(--accent);">📦 ${isAr ? 'أصناف الفاتورة / الحركة (يمكنك إضافة أكثر من صنف)' : 'Document Items (Add Multiple Items)'}</strong>
        <button type="button" class="aw-btn-sm aw-btn-success" onclick="addRegDocLine()">➕ ${isAr ? 'إضافة صنف آخر' : 'Add Item Row'}</button>
      </div>
      <div style="overflow-x:auto;">
        <table class="aw-table" style="font-size:0.83rem;">
          <thead>
            <tr>
              <th>#</th>
              <th style="min-width:160px;">${isAr ? 'الصنف' : 'Item'}</th>
              <th style="min-width:85px;">${isAr ? 'الكمية' : 'Qty'}</th>
              <th style="min-width:95px;">${isAr ? 'السعر' : 'Price'}</th>
              ${includeDiscount ? `<th style="min-width:80px;">${isAr ? 'خصم' : 'Disc'}</th>` : ''}
              <th>${isAr ? 'الإجمالي' : 'Total'}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((ln, idx) => {
              const lineNet = Math.max(0, Number(ln.qty || 0) * Number(ln.unitPrice || 0) - Number(ln.discount || 0));
              return `
                <tr>
                  <td>${idx + 1}</td>
                  <td>
                    <select class="aw-input" style="padding:6px 8px;" onchange="updateRegDocLineField(${idx}, 'itemId', this.value)">
                      ${AWADENO.items.map((it) => `<option value="${it.id}" ${ln.itemId === it.id ? 'selected' : ''}>${escHtml(it.code)} — ${escHtml(it.name)}</option>`).join('')}
                    </select>
                  </td>
                  <td><input type="number" step="0.01" class="aw-input" style="padding:6px 8px;" value="${escHtml(ln.qty ?? '')}" oninput="updateRegDocLineField(${idx}, 'qty', this.value)" /></td>
                  <td><input type="number" step="0.01" class="aw-input" style="padding:6px 8px;" value="${escHtml(ln.unitPrice ?? '')}" oninput="updateRegDocLineField(${idx}, 'unitPrice', this.value)" /></td>
                  ${includeDiscount ? `<td><input type="number" step="0.01" class="aw-input" style="padding:6px 8px;" value="${escHtml(ln.discount ?? 0)}" oninput="updateRegDocLineField(${idx}, 'discount', this.value)" /></td>` : ''}
                  <td id="reg-line-total-${idx}" style="font-weight:700;">${fmtNum(lineNet)}</td>
                  <td>${rows.length > 1 ? `<button type="button" class="aw-btn-sm aw-btn-danger" onclick="removeRegDocLine(${idx})">✕</button>` : ''}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderRegistrationPageView() {
  const isAr = AWADENO.lang === 'ar';
  const kind = AWADENO.regPage.kind;
  const d = AWADENO.regPage.draft || {};

  if (kind === 'COMMERCIAL') {
    const isSales = d.domain === 'SALES';
    const types = isSales
      ? [
          { code: 'QUOTATION', label: isAr ? 'عرض سعر' : 'Quotation' },
          { code: 'SALES_ORDER', label: isAr ? 'أمر بيع' : 'Sales Order' },
          { code: 'SALE', label: isAr ? 'فاتورة مبيعات (-)' : 'Sales Invoice (-)' },
          { code: 'SALES_RETURN', label: isAr ? 'مردود مبيعات (+)' : 'Sales Return (+)' }
        ]
      : [
          { code: 'PURCHASE_REQ', label: isAr ? 'طلب شراء' : 'Requisition' },
          { code: 'PURCHASE_ORDER', label: isAr ? 'أمر توريد' : 'Purchase Order' },
          { code: 'PURCHASE', label: isAr ? 'فاتورة مشتريات (+)' : 'Purchase Invoice (+)' },
          { code: 'PURCHASE_RETURN', label: isAr ? 'مردود مشتريات (-)' : 'Purchase Return (-)' }
        ];

    const prev = computeCommercialDraftPreview(d);
    const selectedWh = AWADENO.warehouses.find((w) => w.id === d.warehouseId);
    const selectedPartner = AWADENO.entities.find((e) => e.id === d.entityId);

    return `
      <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid var(--accent);">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <h2 style="margin:0 0 4px 0;">${isSales ? '🧾' : '🛍️'} ${isAr ? (d.id ? 'تعديل مستند / فاتورة متعددة الأصناف' : 'صفحة تسجيل مستند / فاتورة متعددة الأصناف') : 'Full Multi-Item Document Registration Page'}</h2>
            <p style="margin:0;opacity:0.78;font-size:0.83rem;">${isAr ? 'سجل أكثر من صنف في الفاتورة الواحدة مع توليد القيد المحاسبي تلقائيًا وفق المورد/العميل والمخزن' : 'Add multiple items in one invoice with automatic GL entry generation'}</p>
          </div>
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">← ${isAr ? 'رجوع للسجل' : 'Back to List'}</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:14px;align-items:start;">
        <div class="aw-card" style="padding:18px;">
          <h3 style="margin:0 0 12px 0;">📝 ${isAr ? 'بيانات الفاتورة / المستند' : 'Invoice & Document Entry'}</h3>
          <div style="display:grid;gap:10px;">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div>
                <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'نوع المستند:' : 'Document Type:'}</label>
                <select id="doc-type" class="aw-input" onchange="updateRegDraftField('type', this.value)">
                  ${types.map((tp) => `<option value="${tp.code}" ${d.type === tp.code ? 'selected' : ''}>${tp.label}</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'التاريخ:' : 'Date:'}</label>
                <input id="doc-date" type="date" class="aw-input" value="${escHtml(d.date || new Date().toISOString().slice(0, 10))}" onchange="updateRegDraftField('date', this.value)" />
              </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div>
                <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? (isSales ? 'الجهة (عميل / قسم / موقع):' : 'الجهة (مورد / قسم / موقع):') : 'Entity:'}</label>
                <select id="doc-partner" class="aw-input" onchange="updateRegDraftField('entityId', this.value)">
                  <option value="">${isAr ? '— اختر الجهة —' : '— Select Entity —'}</option>
                  ${AWADENO.entities.filter((e) => e.type === (isSales ? 'CUSTOMER' : 'SUPPLIER')).map((p) => `<option value="${p.id}" ${d.entityId === p.id ? 'selected' : ''}>${escHtml(p.code)} — ${escHtml(p.name)} (${p.type === 'CUSTOMER' ? (isAr ? 'عميل' : 'Customer') : (isAr ? 'مورد' : 'Supplier')})</option>`).join('')}
                  ${AWADENO.entities.filter((e) => e.type !== (isSales ? 'CUSTOMER' : 'SUPPLIER')).map((p) => `<option value="${p.id}" ${d.entityId === p.id ? 'selected' : ''}>${escHtml(p.code)} — ${escHtml(p.name)} (${p.type === 'CUSTOMER' ? (isAr ? 'عميل' : 'Customer') : (isAr ? 'مورد' : 'Supplier')})</option>`).join('')}
                  ${(AWADENO.departments || []).map((dp) => `<option value="${dp.id}" ${d.entityId === dp.id ? 'selected' : ''}>${escHtml(dp.code)} — ${escHtml(dp.name)} (${isAr ? 'قسم' : 'Dept'})</option>`).join('')}
                  ${(AWADENO.costCenters || []).map((cc) => `<option value="${cc.id}" ${d.entityId === cc.id ? 'selected' : ''}>${escHtml(cc.code)} — ${escHtml(cc.name)} (${isAr ? 'موقع / مركز تكلفة' : 'Site / CC'})</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'المخزن:' : 'Warehouse:'}</label>
                <select id="doc-wh" class="aw-input" onchange="updateRegDraftField('warehouseId', this.value)">
                  ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${d.warehouseId === w.id ? 'selected' : ''}>${w.code} — ${escHtml(w.name)}</option>`).join('')}
                </select>
              </div>
            </div>

            ${renderMultiLinesEditorTable(d.lines, isAr, true)}

            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
              <div>
                <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'خصم إضافي على الفاتورة:' : 'Extra Discount:'}</label>
                <input id="doc-disc" type="number" step="0.01" class="aw-input" value="${escHtml(d.headerDiscount ?? 0)}" oninput="updateRegDraftField('headerDiscount', this.value)" />
              </div>
              <div>
                <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'ضريبة القيمة المضافة VAT (%):' : 'VAT (%):'}</label>
                <input id="doc-vat" type="number" step="0.01" class="aw-input" value="${escHtml(d.vatRate ?? 14)}" oninput="updateRegDraftField('vatRate', this.value)" />
              </div>
              <div>
                <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'خصم ضريبة المنبع (%):' : 'WHT (%):'}</label>
                <input id="doc-wht" type="number" step="0.01" class="aw-input" value="${escHtml(d.whtRate ?? 0)}" placeholder="0" oninput="updateRegDraftField('whtRate', this.value)" />
              </div>
            </div>
            <div>
              <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'البيان / ملاحظات الفاتورة:' : 'Notes / Description:'}</label>
              <input id="doc-notes" type="text" class="aw-input" value="${escHtml(d.notes || '')}" oninput="updateRegDraftField('notes', this.value)" />
            </div>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
              <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">${t('cancelBtn')}</button>
              <button type="button" class="aw-btn aw-btn-primary" onclick="submitCommercialModal('${d.id || ''}')">💾 ${isAr ? 'حفظ واعتماد الفاتورة والقيد' : 'Save & Post Invoice & JE'}</button>
            </div>
          </div>
        </div>

        <div style="display:grid;gap:14px;">
          <div id="reg-live-summary-box" class="aw-card" style="padding:16px;border-inline-start:4px solid #0284c7;">
            ${renderCommercialSummaryInner(d, prev, selectedWh, selectedPartner, isAr)}
          </div>

          <div id="reg-live-je-box">
            ${renderJournalPreviewBox(prev.lines, prev.totalDebit, prev.totalCredit, isAr)}
          </div>
        </div>
      </div>
    `;
  }

  if (kind === 'STOCK') {
    const prev = computeCommercialDraftPreview({ ...d, domain: 'INVENTORY', headerDiscount: 0, vatRate: 0, whtRate: 0 });
    return `
      <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid var(--accent);">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <h2 style="margin:0 0 4px 0;">🔄 ${isAr ? 'صفحة تسجيل إذن حركة مخزنية متعددة الأصناف' : 'Full Multi-Item Stock Voucher Page'}</h2>
            <p style="margin:0;opacity:0.78;font-size:0.83rem;">${isAr ? 'تسجيل أكثر من صنف في الإذن المخزني مع توليد القيد تلقائيًا حسب المخزن' : 'Enter multiple items in one stock voucher with automatic GL entry'}</p>
          </div>
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">← ${isAr ? 'رجوع للسجل' : 'Back to List'}</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:14px;align-items:start;">
        <div class="aw-card" style="padding:18px;display:grid;gap:10px;">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
            <div>
              <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'نوع الإذن / الحركة المخزنية:' : 'Voucher / Movement Type:'}</label>
              <select id="stk-type" class="aw-input" onchange="updateRegDraftField('type', this.value)">
                <option value="IN" ${d.type === 'IN' ? 'selected' : ''}>${isAr ? 'إذن إضافة مخزنية (+)' : 'Stock In (+)'}</option>
                <option value="OUT" ${d.type === 'OUT' ? 'selected' : ''}>${isAr ? 'إذن صرف مخزني (-)' : 'Stock Out (-)'}</option>
                <option value="DEPT_RETURN" ${d.type === 'DEPT_RETURN' ? 'selected' : ''}>${isAr ? 'مرتجع مخزني / من الأقسام (+)' : 'Stock / Dept Return (+)'}</option>
                <option value="PURCHASE" ${d.type === 'PURCHASE' ? 'selected' : ''}>${isAr ? 'مشتريات (+)' : 'Purchase (+)'}</option>
                <option value="PURCHASE_RETURN" ${d.type === 'PURCHASE_RETURN' ? 'selected' : ''}>${isAr ? 'مردود مشتريات (-)' : 'Purchase Return (-)'}</option>
                <option value="SALE" ${d.type === 'SALE' ? 'selected' : ''}>${isAr ? 'مبيعات (-)' : 'Sales (-)'}</option>
                <option value="SALES_RETURN" ${d.type === 'SALES_RETURN' ? 'selected' : ''}>${isAr ? 'مردود مبيعات (+)' : 'Sales Return (+)'}</option>
              </select>
            </div>
            <div>
              <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'التاريخ:' : 'Date:'}</label>
              <input id="stk-date" type="date" class="aw-input" value="${escHtml(d.date || new Date().toISOString().slice(0, 10))}" onchange="updateRegDraftField('date', this.value)" />
            </div>
            <div>
              <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'المخزن:' : 'Warehouse:'}</label>
              <select id="stk-wh" class="aw-input" onchange="updateRegDraftField('warehouseId', this.value)">
                ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${d.warehouseId === w.id ? 'selected' : ''}>${w.code} — ${escHtml(w.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'الجهة (عميل / مورد / قسم / موقع):' : 'Entity (Customer / Supplier / Dept / Site):'}</label>
              <select id="stk-partner" class="aw-input" onchange="updateRegDraftField('entityId', this.value)">
                <option value="">${isAr ? '— اختر الجهة (عميل / مورد / قسم / موقع) —' : '— Select Entity (Optional) —'}</option>
                ${AWADENO.entities.map((p) => `<option value="${p.id}" ${d.entityId === p.id ? 'selected' : ''}>${escHtml(p.code)} — ${escHtml(p.name)} (${p.type === 'CUSTOMER' ? (isAr ? 'عميل' : 'Customer') : (isAr ? 'مورد' : 'Supplier')})</option>`).join('')}
                ${(AWADENO.departments || []).map((dp) => `<option value="${dp.id}" ${d.entityId === dp.id ? 'selected' : ''}>${escHtml(dp.code)} — ${escHtml(dp.name)} (${isAr ? 'قسم' : 'Dept'})</option>`).join('')}
                ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${d.entityId === w.id ? 'selected' : ''}>${escHtml(w.code)} — ${escHtml(w.name)} (${isAr ? 'مخزن / موقع' : 'Site / Warehouse'})</option>`).join('')}
                ${(AWADENO.costCenters || []).map((cc) => `<option value="${cc.id}" ${d.entityId === cc.id ? 'selected' : ''}>${escHtml(cc.code)} — ${escHtml(cc.name)} (${isAr ? 'موقع / مركز تكلفة' : 'Site / Cost Center'})</option>`).join('')}
              </select>
            </div>
          </div>

          ${renderMultiLinesEditorTable(d.lines, isAr, false)}

          <input id="stk-notes" type="text" class="aw-input" value="${escHtml(d.notes || '')}" placeholder="${isAr ? 'ملاحظات الإذن المخزني' : 'Notes'}" oninput="updateRegDraftField('notes', this.value)" />
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
            <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">${t('cancelBtn')}</button>
            <button type="button" class="aw-btn aw-btn-primary" onclick="submitStockVoucherModal('${d.id || ''}')">${t('saveBtn')}</button>
          </div>
        </div>
        <div id="reg-live-je-box">${renderJournalPreviewBox(prev.lines, prev.totalDebit, prev.totalCredit, isAr)}</div>
      </div>
    `;
  }

  if (kind === 'VOUCHER') {
    const isRec = (d.type || 'CASH_RECEIPT') === 'CASH_RECEIPT';
    const trCode = extractAccountCodeFromInput(d.treasuryDisplay || d.treasuryAccount || '1101');
    const fx = getFxConversionInfo(d, [trCode]);
    const baseMemo = d.notes || (isRec ? 'سند استلام نقدية' : 'سند صرف نقدية');
    const vRows = Array.isArray(d.vchLines) && d.vchLines.length
      ? d.vchLines
      : [{ contraAccount: '', amount: '', memo: '' }];
    const validV = vRows
      .map((ln) => {
        const rawA = Number(ln.amount || 0);
        const egpA = fx.isForeign ? Number((rawA * fx.rate).toFixed(2)) : rawA;
        return {
          contraAccount: extractAccountCodeFromInput(ln.contraAccount || ''),
          rawAmount: rawA,
          amount: egpA,
          memo: String(ln.memo || '').trim() || baseMemo
        };
      })
      .filter((ln) => ln.contraAccount && ln.amount > 0 && ln.contraAccount !== trCode);
    const rawTot = Number(validV.reduce((s, l) => s + l.rawAmount, 0).toFixed(2));
    const tot = Number(validV.reduce((s, l) => s + l.amount, 0).toFixed(2));
    const lines = (tot > 0 && trCode && validV.length)
      ? (isRec
          ? [{ accountCode: trCode, debit: tot, credit: 0, memo: baseMemo }, ...validV.map((ln) => ({ accountCode: ln.contraAccount, debit: 0, credit: ln.amount, memo: ln.memo }))]
          : [...validV.map((ln) => ({ accountCode: ln.contraAccount, debit: ln.amount, credit: 0, memo: ln.memo })), { accountCode: trCode, debit: 0, credit: tot, memo: baseMemo }])
      : [];

    return `
      <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid var(--accent);">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <h2 style="margin:0 0 4px 0;">🏦 ${isAr ? (isRec ? 'صفحة تسجيل سند استلام نقدية (متعدد البنود)' : 'صفحة تسجيل سند صرف نقدية (متعدد البنود)') : 'Cash Voucher Registration Page'}</h2>
            <p style="margin:0;opacity:0.78;font-size:0.83rem;">${isAr ? 'يمكنك إضافة أكثر من بند بحسابات ومبالغ مختلفة، وعند اختيار خزينة دولار أو يورو يظهر مربع سعر الصرف (الريت) والمعادل بالمصري' : 'Add multiple lines; FX rate box appears automatically for USD/EUR treasuries'}</p>
          </div>
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">← ${isAr ? 'رجوع للسجل' : 'Back to List'}</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:14px;align-items:start;">
        <div class="aw-card" style="padding:18px;display:grid;gap:10px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <select id="vch-type" class="aw-input" onchange="updateRegDraftField('type', this.value); renderApp();">
              <option value="CASH_RECEIPT" ${isRec ? 'selected' : ''}>${isAr ? 'سند استلام نقدية' : 'Cash Receipt'}</option>
              <option value="CASH_PAYMENT" ${!isRec ? 'selected' : ''}>${isAr ? 'سند صرف نقدية' : 'Cash Payment'}</option>
            </select>
            <input id="vch-date" type="date" class="aw-input" value="${escHtml(d.date || new Date().toISOString().slice(0, 10))}" onchange="updateRegDraftField('date', this.value)" />
          </div>
          ${renderAccountSearchInput('vch-treasury-input', trCode, isAr ? 'حساب الخزينة / البنك:' : 'Cash/Bank Account:')}

          ${fx.isForeign ? `
            <div style="padding:10px 12px;border-radius:10px;background:rgba(2,132,199,0.12);border:1px solid var(--accent);display:grid;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
                <strong style="font-size:0.84rem;color:var(--accent);">💱 ${isAr ? `خزينة عملة أجنبية (${fx.currency}) — أدخل سعر الصرف (الريت)` : `Foreign Currency Treasury (${fx.currency}) — Enter FX Rate`}</strong>
                <span style="font-size:0.78rem;opacity:0.85;">1 ${escHtml(fx.currency)} = ? EGP</span>
              </div>
              <div style="display:grid;grid-template-columns:140px 1fr;gap:8px;align-items:center;">
                <input id="vch-fx-rate" type="number" step="0.0001" class="aw-input" value="${escHtml(d.fxRate ?? '')}" placeholder="${isAr ? 'الريت (مثال: 50.50)' : 'FX Rate'}" oninput="updateRegDraftField('fxRate', this.value)" />
                <div id="vch-egp-equiv-badge" style="font-size:0.86rem;font-weight:700;color:#10b981;">
                  ${isAr ? 'المعادل بالجنيه المصري:' : 'EGP Equivalent:'} <strong>${fmtNum(tot, 2)} EGP</strong> (${fmtNum(rawTot, 2)} ${fx.currency} × ${fx.rate})
                </div>
              </div>
            </div>
          ` : ''}

          <div style="border:1px solid var(--border);border-radius:10px;padding:10px;background:var(--bg-kpi);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <strong style="font-size:0.84rem;color:var(--accent);">📋 ${isAr ? 'بنود السند (الحساب المقابل / المبلغ / بيان البند)' : 'Voucher Lines'}</strong>
              <button type="button" class="aw-btn-sm aw-btn-success" onclick="addVoucherLine()">➕ ${isAr ? 'إضافة بند' : 'Add Line'}</button>
            </div>
            <div style="display:grid;gap:8px;">
              ${vRows.map((ln, idx) => {
                const rawLineAmt = Number(ln.amount || 0);
                const egpLineAmt = fx.isForeign ? Number((rawLineAmt * fx.rate).toFixed(2)) : rawLineAmt;
                return `
                  <div style="border:1px solid var(--border);border-radius:8px;padding:8px;background:var(--bg-card);display:grid;gap:6px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <span style="font-size:0.78rem;font-weight:700;">${isAr ? `بند #${idx + 1}` : `Line #${idx + 1}`}</span>
                      ${vRows.length > 1 ? `<button type="button" class="aw-btn-sm aw-btn-danger" onclick="removeVoucherLine(${idx})">✕</button>` : ''}
                    </div>
                    ${renderAccountSearchInput(`vch-line-acc-${idx}`, ln.contraAccount || '', isAr ? 'الحساب المقابل:' : 'Contra GL:')}
                    <div style="display:grid;grid-template-columns:130px 1fr;gap:8px;align-items:center;">
                      <div>
                        <input id="vch-line-amt-${idx}" type="number" step="0.01" class="aw-input" value="${escHtml(ln.amount ?? '')}" placeholder="${fx.isForeign ? `${isAr ? 'المبلغ بـ' : 'Amt in'} ${fx.currency}` : (isAr ? 'المبلغ' : 'Amount')}" oninput="updateVoucherLineField(${idx}, 'amount', this.value)" />
                        ${fx.isForeign ? `<div id="vch-line-egp-${idx}" style="font-size:0.76rem;font-weight:800;color:#10b981;margin-top:3px;">${rawLineAmt > 0 ? `= ${fmtNum(egpLineAmt, 2)} EGP` : ''}</div>` : ''}
                      </div>
                      <input id="vch-line-memo-${idx}" type="text" class="aw-input" value="${escHtml(ln.memo || '')}" placeholder="${isAr ? 'بيان البند (اختياري)' : 'Line memo'}" oninput="updateVoucherLineField(${idx}, 'memo', this.value)" />
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <input id="vch-notes" type="text" class="aw-input" value="${escHtml(d.notes || '')}" placeholder="${isAr ? 'البيان العام للسند' : 'General Voucher Notes'}" oninput="updateRegDraftField('notes', this.value)" />
          <div style="display:flex;justify-content:space-between;align-items:center;padding-top:6px;flex-wrap:wrap;gap:8px;">
            <div style="font-size:0.92rem;font-weight:800;color:#10b981;">
              ${fx.isForeign
                ? `${isAr ? 'الإجمالي:' : 'Total:'} ${fmtNum(rawTot, 2)} ${fx.currency} (${fmtNum(tot, 2)} EGP)`
                : `${isAr ? 'إجمالي السند:' : 'Total:'} ${fmtNum(tot, 2)} EGP`}
            </div>
            <div style="display:flex;gap:8px;">
              <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">${t('cancelBtn')}</button>
              <button type="button" class="aw-btn aw-btn-primary" onclick="submitCashVoucherModal('${d.id || ''}')">${t('saveBtn')}</button>
            </div>
          </div>
        </div>
        <div id="reg-live-je-box">${renderJournalPreviewBox(lines, tot, tot, isAr)}</div>
      </div>
    `;
  }

  if (kind === 'JOURNAL') {
    const rawAmt = Number(d.amount || 0);
    const drCode = extractAccountCodeFromInput(d.drDisplay || d.drCode || '');
    const crCode = extractAccountCodeFromInput(d.crDisplay || d.crCode || '');
    const fx = getFxConversionInfo(d, [drCode, crCode]);
    const amt = fx.isForeign ? Number((rawAmt * fx.rate).toFixed(2)) : rawAmt;
    const baseDesc = d.description || (isAr ? 'قيد يومية يدوي' : 'Manual Journal Entry');
    const desc = fx.isForeign && rawAmt > 0 ? `${baseDesc} (${fmtNum(rawAmt, 2)} ${fx.currency} × ${fx.rate})` : baseDesc;
    const lines = (amt > 0 && drCode && crCode && drCode !== crCode)
      ? [{ accountCode: drCode, debit: amt, credit: 0, memo: desc }, { accountCode: crCode, debit: 0, credit: amt, memo: desc }]
      : [];
    const tot = amt > 0 && lines.length ? amt : 0;

    return `
      <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid var(--accent);">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <h2 style="margin:0 0 4px 0;">📒 ${isAr ? 'صفحة تسجيل قيد يومية يدوي كاملة' : 'Full Manual Journal Entry Page'}</h2>
            <p style="margin:0;opacity:0.78;font-size:0.83rem;">${isAr ? 'راجع أطراف القيد المدين والدائن وتوازنه قبل الحفظ والترحيل' : 'Review debit/credit lines and balance before posting'}</p>
          </div>
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">← ${isAr ? 'رجوع للسجل' : 'Back to List'}</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:14px;align-items:start;">
        <div class="aw-card" style="padding:18px;display:grid;gap:10px;">
          <input id="je-date" type="date" class="aw-input" value="${escHtml(d.date || new Date().toISOString().slice(0, 10))}" onchange="updateRegDraftField('date', this.value)" />
          ${renderAccountSearchInput('je-dr-input', drCode, isAr ? 'الحساب المدين:' : 'Debit Account:')}
          ${renderAccountSearchInput('je-cr-input', crCode, isAr ? 'الحساب الدائن:' : 'Credit Account:')}

          ${fx.isForeign ? `
            <div style="padding:10px 12px;border-radius:10px;background:rgba(2,132,199,0.12);border:1px solid var(--accent);display:grid;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="font-size:0.84rem;color:var(--accent);">💱 ${isAr ? `قيد بعملة أجنبية (${fx.currency}) — أدخل سعر الصرف (الريت)` : `FX Journal (${fx.currency}) — Enter FX Rate`}</strong>
                <span style="font-size:0.78rem;opacity:0.85;">1 ${escHtml(fx.currency)} = ? EGP</span>
              </div>
              <input id="je-fx-rate" type="number" step="0.0001" class="aw-input" value="${escHtml(d.fxRate ?? '')}" placeholder="${isAr ? 'الريت (مثال: 50.50)' : 'FX Rate'}" oninput="updateRegDraftField('fxRate', this.value)" />
            </div>
          ` : ''}

          <div style="display:grid;grid-template-columns:${fx.isForeign ? '1fr 1fr' : '1fr'};gap:8px;align-items:center;">
            <input id="je-amount" type="number" step="0.01" class="aw-input" value="${escHtml(d.amount ?? '')}" placeholder="${fx.isForeign ? `${isAr ? 'المبلغ بـ' : 'Amount in'} ${fx.currency}` : (isAr ? 'المبلغ (EGP)' : 'Amount')}" oninput="updateRegDraftField('amount', this.value); updateRegDraftField('drDisplay', $('je-dr-input')?.value || ''); updateRegDraftField('crDisplay', $('je-cr-input')?.value || '');" />
            ${fx.isForeign ? `<div id="je-egp-equiv-badge" style="padding:9px 11px;border-radius:8px;background:rgba(16,185,129,0.14);color:#10b981;font-weight:800;font-size:0.86rem;">${isAr ? 'المعادل بالمصري:' : 'EGP:'} ${fmtNum(amt, 2)} EGP</div>` : ''}
          </div>

          <input id="je-desc" type="text" class="aw-input" value="${escHtml(d.description || '')}" placeholder="${isAr ? 'شرح القيد' : 'Description'}" oninput="updateRegDraftField('description', this.value)" />
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
            <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">${t('cancelBtn')}</button>
            <button type="button" class="aw-btn aw-btn-primary" onclick="submitManualJournalModal('${d.editId || ''}')">${t('saveBtn')}</button>
          </div>
        </div>
        <div id="reg-live-je-box">${renderJournalPreviewBox(lines, tot, tot, isAr)}</div>
      </div>
    `;
  }

  if (kind === 'PARTNER') {
    return `
      <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid var(--accent);">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <h2 style="margin:0;">🤝 ${isAr ? 'صفحة تكويد عميل / مورد وربطه المرن' : 'Full Partner Registration Page'}</h2>
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">← ${isAr ? 'رجوع' : 'Back'}</button>
        </div>
      </div>
      <div class="aw-card" style="padding:18px;max-width:680px;display:grid;gap:10px;">
        <input id="prt-code" class="aw-input" placeholder="${isAr ? 'الكود (مثال: CUST-01 أو SUP-01)' : 'Code'}" />
        <input id="prt-name" class="aw-input" placeholder="${isAr ? 'الاسم (مثال: شركة النور للمقاولات)' : 'Name'}" />
        <select id="prt-type" class="aw-input">
          <option value="CUSTOMER">${isAr ? 'عميل (CUSTOMER)' : 'CUSTOMER'}</option>
          <option value="SUPPLIER">${isAr ? 'مورد (SUPPLIER)' : 'SUPPLIER'}</option>
        </select>
        ${renderAccountSearchInput('prt-gl', '1103', isAr ? 'ربط بحساب في دليل الحسابات (اختياري):' : 'Link to GL Account (Optional):')}
        <select id="prt-wh" class="aw-input">
          <option value="">${isAr ? '— ربط بمخزن (اختياري) —' : '— Link Warehouse (Optional) —'}</option>
          ${AWADENO.warehouses.map((w) => `<option value="${w.id}">${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
        </select>
        <select id="prt-dept" class="aw-input">
          <option value="">${isAr ? '— ربط بقسم (اختياري) —' : '— Link Department (Optional) —'}</option>
          ${(AWADENO.departments || []).map((dp) => `<option value="${dp.id}">${escHtml(dp.code)} — ${escHtml(dp.name)}</option>`).join('')}
        </select>
        <select id="prt-cc" class="aw-input">
          <option value="">${isAr ? '— ربط بمركز تكلفة (اختياري) —' : '— Link Cost Center (Optional) —'}</option>
          ${(AWADENO.costCenters || []).map((c) => `<option value="${c.id}">${escHtml(c.code)} — ${escHtml(c.name)}</option>`).join('')}
        </select>
        <label style="font-size:0.84rem;"><input id="prt-auto-gl" type="checkbox" checked /> ${isAr ? 'إنشاء وربط حساب فرعي باسم الجهة تلقائيًا في دليل الحسابات (تحت 1103 للعميل أو 2101 للمورد)' : 'Auto-create & link sub-account in COA'}</label>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitAddPartnerModal()">${t('saveBtn')}</button>
        </div>
      </div>
    `;
  }

  if (kind === 'ITEM') {
    return `
      <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid var(--accent);">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <h2 style="margin:0;">🏷️ ${isAr ? 'صفحة تكويد صنف جديد' : 'Full Item Registration Page'}</h2>
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">← ${isAr ? 'رجوع' : 'Back'}</button>
        </div>
      </div>
      <div class="aw-card" style="padding:18px;max-width:620px;display:grid;gap:10px;">
        <input id="itm-code" class="aw-input" placeholder="${isAr ? 'كود الصنف' : 'Code'}" />
        <input id="itm-name" class="aw-input" placeholder="${isAr ? 'اسم الصنف' : 'Name'}" />
        <input id="itm-unit" class="aw-input" value="قطعة" placeholder="${isAr ? 'الوحدة' : 'Unit'}" /> 
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;">
          <select id="itm-source" class="aw-input"><option value="IMPORT">مستورد</option><option value="LOCAL" selected>شراء محلي</option><option value="MANUFACTURED">منتج تصنيع</option><option value="SERVICE">خدمة</option></select>
          <select id="itm-type" class="aw-input"><option value="RAW">خامة</option><option value="FINISHED">منتج تام</option><option value="TRADED" selected>بضاعة للاتجار</option><option value="SUPPLY">مستلزمات</option><option value="SERVICE">خدمة</option></select>
          <select id="itm-activity" class="aw-input">${PRICING_ACTIVITIES.map(([v,l]) => `<option value="${v}">${l}</option>`).join('')}</select>
          <select id="itm-usage" class="aw-input"><option value="DIRECT_SALE">للبيع المباشر</option><option value="MANUFACTURING_INPUT">يدخل في التصنيع</option><option value="BOTH">للبيع والتصنيع</option><option value="INTERNAL_USE">استخدام داخلي</option></select>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <input id="itm-sale-price" type="number" min="0" step="0.01" class="aw-input" placeholder="سعر البيع الأساسي" />
          <input id="itm-min-price" type="number" min="0" step="0.01" class="aw-input" placeholder="الحد الأدنى لسعر البيع" />
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'الرصيد الافتتاحي (اختياري):' : 'Opening Qty (Optional):'}</label>
            <input id="itm-open-qty" type="number" step="0.01" class="aw-input" placeholder="${isAr ? '0 (اختياري)' : '0 (Optional)'}" />
          </div>
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'تكلفة الوحدة الافتتاحية (اختياري):' : 'Opening Unit Cost (Optional):'}</label>
            <input id="itm-open-cost" type="number" step="0.01" class="aw-input" placeholder="${isAr ? '0.00 (اختياري)' : '0.00 (Optional)'}" />
          </div>
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'ربط بمخزن (اختياري):' : 'Link to Warehouse (Optional):'}</label>
          <select id="itm-wh" class="aw-input">
            <option value="">${isAr ? '— بدون تحديد مخزن (اختياري) —' : '— None (Optional) —'}</option>
            ${AWADENO.warehouses.map((w) => `<option value="${w.id}">${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
          </select>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitAddItemModal()">${t('saveBtn')}</button>
        </div>
      </div>
    `;
  }

  if (kind === 'WAREHOUSE') {
    const existing = d.editId ? AWADENO.warehouses.find((w) => w.id === d.editId) : null;
    return `
      <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid var(--accent);">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <h2 style="margin:0;">🏢 ${existing ? (isAr ? 'صفحة تعديل مخزن وربطه' : 'Edit Warehouse') : (isAr ? 'صفحة تكويد مخزن جديد وربطه' : 'New Warehouse Page')}</h2>
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">← ${isAr ? 'رجوع' : 'Back'}</button>
        </div>
      </div>
      <div class="aw-card" style="padding:18px;max-width:640px;display:grid;gap:10px;">
        <input id="wh-code" class="aw-input" value="${existing ? escHtml(existing.code) : ''}" placeholder="${isAr ? 'كود المخزن (مثال: WH-02)' : 'Code'}" />
        <input id="wh-name" class="aw-input" value="${existing ? escHtml(existing.name) : ''}" placeholder="${isAr ? 'اسم المخزن' : 'Name'}" />
        <input id="wh-loc" class="aw-input" value="${existing ? escHtml(existing.location || '') : ''}" placeholder="${isAr ? 'الموقع / الفرع' : 'Location'}" />
        ${renderAccountSearchInput('wh-gl', existing?.glAccountCode || '', isAr ? 'ربط بحساب في دليل الحسابات (اختياري):' : 'Link to GL Account (Optional):')}
        <select id="wh-dept" class="aw-input">
          <option value="">${isAr ? '— ربط بقسم إداري/تشغيلي (اختياري) —' : '— Link to Department (Optional) —'}</option>
          ${(AWADENO.departments || []).map((dp) => `<option value="${dp.id}" ${existing?.departmentId === dp.id ? 'selected' : ''}>${escHtml(dp.code)} — ${escHtml(dp.name)}</option>`).join('')}
        </select>
        <select id="wh-cc" class="aw-input">
          <option value="">${isAr ? '— ربط بمركز تكلفة (اختياري) —' : '— Link to Cost Center (Optional) —'}</option>
          ${(AWADENO.costCenters || []).map((c) => `<option value="${c.id}" ${existing?.costCenterId === c.id ? 'selected' : ''}>${escHtml(c.code)} — ${escHtml(c.name)}</option>`).join('')}
        </select>
        <label style="font-size:0.84rem;"><input id="wh-auto-gl" type="checkbox" ${!existing?.glAccountCode ? 'checked' : ''} /> ${isAr ? 'إنشاء وربط حساب فرعي تلقائيًا في دليل الحسابات إذا لم يتم اختيار حساب' : 'Auto-create & link COA account if none chosen'}</label>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitWarehouseModal('${d.editId || ''}')">${t('saveBtn')}</button>
        </div>
      </div>
    `;
  }

  if (kind === 'COST_CENTER') {
    const existing = d.editId ? (AWADENO.costCenters || []).find((c) => c.id === d.editId) : null;
    return `
      <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid var(--accent);">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <h2 style="margin:0;">🎯 ${existing ? (isAr ? 'صفحة تعديل مركز تكلفة' : 'Edit Cost Center') : (isAr ? 'صفحة إضافة مركز تكلفة جديد' : 'New Cost Center Page')}</h2>
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">← ${isAr ? 'رجوع' : 'Back'}</button>
        </div>
      </div>
      <div class="aw-card" style="padding:18px;max-width:640px;display:grid;gap:10px;">
        <input id="cc-code" class="aw-input" value="${existing ? escHtml(existing.code) : ''}" placeholder="${isAr ? 'كود مركز التكلفة (مثال: CC-02)' : 'Cost Center Code'}" />
        <input id="cc-name" class="aw-input" value="${existing ? escHtml(existing.name) : ''}" placeholder="${isAr ? 'اسم مركز التكلفة' : 'Cost Center Name'}" />
        <select id="cc-dept" class="aw-input">
          <option value="">${isAr ? '— القسم المرتبط —' : '— Linked Department —'}</option>
          ${(AWADENO.departments || []).map((dp) => `<option value="${escHtml(dp.code)}" ${existing?.deptCode === dp.code ? 'selected' : ''}>${escHtml(dp.code)} — ${escHtml(dp.name)}</option>`).join('')}
        </select>
        <select id="cc-wh" class="aw-input">
          <option value="">${isAr ? '— المخزن المرتبط —' : '— Linked Warehouse —'}</option>
          ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${existing?.warehouseId === w.id ? 'selected' : ''}>${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
        </select>
        ${renderAccountSearchInput('cc-gl', existing?.glAccountCode || '', isAr ? 'حساب دليل الحسابات المرتبط:' : 'Linked GL Account:')}
        <label style="font-size:0.84rem;"><input id="cc-active" type="checkbox" ${existing ? (existing.active !== false ? 'checked' : '') : 'checked'} /> ${isAr ? 'مركز تكلفة نشط' : 'Active Cost Center'}</label>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitCostCenterModal('${d.editId || ''}')">${t('saveBtn')}</button>
        </div>
      </div>
    `;
  }

  if (kind === 'DEPARTMENT') {
    const existing = d.editId ? (AWADENO.departments || []).find((dp) => dp.id === d.editId) : null;
    return `
      <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid var(--accent);">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <h2 style="margin:0;">🏛️ ${existing ? (isAr ? 'صفحة تعديل قسم' : 'Edit Department') : (isAr ? 'صفحة إضافة قسم جديد' : 'New Department Page')}</h2>
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">← ${isAr ? 'رجوع' : 'Back'}</button>
        </div>
      </div>
      <div class="aw-card" style="padding:18px;max-width:640px;display:grid;gap:10px;">
        <input id="dp-code" class="aw-input" value="${existing ? escHtml(existing.code) : ''}" placeholder="${isAr ? 'كود القسم (مثال: DEPT-02)' : 'Department Code'}" />
        <input id="dp-name" class="aw-input" value="${existing ? escHtml(existing.name) : ''}" placeholder="${isAr ? 'اسم القسم' : 'Department Name'}" />
        <select id="dp-cc" class="aw-input">
          <option value="">${isAr ? '— مركز التكلفة المرتبط —' : '— Linked Cost Center —'}</option>
          ${(AWADENO.costCenters || []).map((c) => `<option value="${c.id}" ${existing?.costCenterId === c.id ? 'selected' : ''}>${escHtml(c.code)} — ${escHtml(c.name)}</option>`).join('')}
        </select>
        <select id="dp-wh" class="aw-input">
          <option value="">${isAr ? '— المخزن المرتبط —' : '— Linked Warehouse —'}</option>
          ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${existing?.warehouseId === w.id ? 'selected' : ''}>${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
        </select>
        ${renderAccountSearchInput('dp-gl', existing?.glAccountCode || '', isAr ? 'حساب دليل الحسابات المرتبط:' : 'Linked GL Account:')}
        <label style="font-size:0.84rem;"><input id="dp-active" type="checkbox" ${existing ? (existing.active !== false ? 'checked' : '') : 'checked'} /> ${isAr ? 'قسم نشط' : 'Active Department'}</label>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeRegistrationPage()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitDepartmentModal('${d.editId || ''}')">${t('saveBtn')}</button>
        </div>
      </div>
    `;
  }

  return '';
}
function getThemeCssVariables() {
  if (AWADENO.theme === 'sky') {
    return `
      --bg-main: #e0f2fe;
      --bg-card: #ffffff;
      --bg-sidebar: #bae6fd;
      --bg-kpi: #f0f9ff;
      --bg-input: #f8fafc;
      --text-main: #0f172a;
      --text-muted: #334155;
      --border: #7dd3fc;
      --accent: #0284c7;
      --accent-text: #ffffff;
    `;
  }
  return `
    --bg-main: #060d1f;
    --bg-card: #0c1936;
    --bg-sidebar: #091329;
    --bg-kpi: #102247;
    --bg-input: #060d1f;
    --text-main: #f1f5f9;
    --text-muted: #94a3b8;
    --border: #1e3a6e;
    --accent: #38bdf8;
    --accent-text: #060d1f;
  `;
}


/* =========================================================
   MANUFACTURING & PRODUCTION MODULE (BOM + WORK ORDERS + GL)
   ========================================================= */

window.saveBomDefinition = function ({ id = null, code = '', name = '', finishedItemId = '', outputQty = 1, laborCost = 0, overheadCost = 0, components = [] }) {
  if (!guardAction('mfg_manage', 'إدارة قوائم المواد BOM')) return false;
  if (!guardAction(id ? 'edit' : 'create', id ? 'تعديل قائمة مواد' : 'إضافة قائمة مواد')) return false;

  const cleanCode = String(code || '').trim();
  const cleanName = String(name || '').trim();
  const outQty = Math.max(0.0001, Number(outputQty || 1));
  const labCost = Math.max(0, Number(laborCost || 0));
  const ovhCost = Math.max(0, Number(overheadCost || 0));
  const validComps = (Array.isArray(components) ? components : [])
    .map((c) => ({ itemId: String(c.itemId || '').trim(), qty: Math.max(0, Number(c.qty || 0)) }))
    .filter((c) => c.itemId && c.qty > 0);

  if (!cleanCode || !cleanName || !finishedItemId) {
    alert(AWADENO.lang === 'ar' ? 'يرجى إدخال كود واسم قائمة المواد واختيار الصنف النهائي.' : 'Please enter BOM code, name, and finished item.');
    return false;
  }
  if (!validComps.length) {
    alert(AWADENO.lang === 'ar' ? 'يرجى إضافة خامة واحدة على الأقل بكمية أكبر من صفر.' : 'Please add at least one raw material component.');
    return false;
  }

  const record = {
    id: id || uid('BOM'),
    code: cleanCode,
    name: cleanName,
    finishedItemId,
    outputQty: outQty,
    laborCost: Number(labCost.toFixed(2)),
    overheadCost: Number(ovhCost.toFixed(2)),
    components: validComps
  };

  const idx = AWADENO.manufacturing.boms.findIndex((b) => b.id === record.id);
  if (idx >= 0) AWADENO.manufacturing.boms[idx] = record;
  else AWADENO.manufacturing.boms.unshift(record);

  persistAllData();
  renderApp();
  return true;
};

window.deleteBomDefinition = function (bomId) {
  if (!guardAction('mfg_manage', 'إدارة التصنيع')) return;
  if (!guardAction('delete', 'حذف قائمة مواد')) return;
  if (AWADENO.manufacturing.workOrders.some((wo) => wo.bomId === bomId)) {
    return alert(AWADENO.lang === 'ar' ? 'لا يمكن حذف قائمة مواد مرتبطة بأوامر إنتاج.' : 'Cannot delete BOM linked to existing work orders.');
  }
  if (!confirm(AWADENO.lang === 'ar' ? 'تأكيد حذف قائمة المواد؟' : 'Confirm deleting this BOM?')) return;
  AWADENO.manufacturing.boms = AWADENO.manufacturing.boms.filter((b) => b.id !== bomId);
  persistAllData();
  renderApp();
};

window.executeWorkOrder = function ({ bomId = '', warehouseId = '', qty = 1, date = '', notes = '' }) {
  if (!guardAction('mfg_manage', 'تنفيذ أوامر الإنتاج')) return false;
  if (!guardAction('create', 'تسجيل أمر إنتاج')) return false;
  if (!guardAction('approve', 'اعتماد وترحيل قيود التصنيع')) return false;

  const bom = AWADENO.manufacturing.boms.find((b) => b.id === bomId);
  if (!bom) {
    alert(AWADENO.lang === 'ar' ? 'يرجى اختيار قائمة مواد (BOM) صحيحة.' : 'Please select a valid BOM.');
    return false;
  }

  const prodQty = Number(qty || 0);
  if (prodQty <= 0) {
    alert(AWADENO.lang === 'ar' ? 'يرجى إدخال كمية إنتاج صحيحة أكبر من صفر.' : 'Please enter a positive production quantity.');
    return false;
  }

  const whId = warehouseId || AWADENO.warehouses[0]?.id || 'WH-01';
  const txDate = date || new Date().toISOString().slice(0, 10);
  const factor = prodQty / Math.max(0.0001, Number(bom.outputQty || 1));

  const { itemSummary } = computeStockSnapshot();

  // Validate raw material stock availability before consuming
  for (const comp of bom.components) {
    const reqQty = Number((comp.qty * factor).toFixed(4));
    const avail = Number(itemSummary[comp.itemId]?.qty || 0);
    if (avail < reqQty) {
      const compItem = AWADENO.items.find((i) => i.id === comp.itemId);
      alert(AWADENO.lang === 'ar'
        ? `رصيد الخامة (${compItem?.name || comp.itemId}) غير كافٍ: المطلوب ${fmtNum(reqQty, 2)} والمتاح ${fmtNum(avail, 2)}.`
        : `Insufficient stock for ${compItem?.name || comp.itemId}: required ${fmtNum(reqQty, 2)}, available ${fmtNum(avail, 2)}.`);
      return false;
    }
  }

  const woId = uid('WO');
  const woNo = `WO-${String(AWADENO.manufacturing.workOrders.length + 1).padStart(5, '0')}`;
  let rawMaterialsTotalCost = 0;

  // 1. Issue raw materials from inventory (OUT)
  bom.components.forEach((comp, idx) => {
    const reqQty = Number((comp.qty * factor).toFixed(4));
    const unitCost = Number(itemSummary[comp.itemId]?.avgCost || 0);
    const lineCost = Number((reqQty * unitCost).toFixed(2));
    rawMaterialsTotalCost += lineCost;

    AWADENO.transactions.unshift({
      id: `${woId}-RM-${idx + 1}`,
      docNo: woNo,
      type: 'OUT',
      domain: 'INVENTORY',
      date: txDate,
      warehouseId: whId,
      itemId: comp.itemId,
      entityId: '',
      qty: reqQty,
      unitPrice: unitCost,
      discount: 0,
      vatRate: 0,
      whtRate: 0,
      subtotal: lineCost,
      vatAmount: 0,
      whtAmount: 0,
      grandTotal: lineCost,
      notes: notes || `صرف خامات لأمر إنتاج ${woNo} (${bom.code})`
    });
  });

  const laborTotal = Number((Number(bom.laborCost || 0) * factor).toFixed(2));
  const overheadTotal = Number((Number(bom.overheadCost || 0) * factor).toFixed(2));
  const totalManufacturingCost = Number((rawMaterialsTotalCost + laborTotal + overheadTotal).toFixed(2));
  const finishedUnitCost = Number((totalManufacturingCost / prodQty).toFixed(VALUATION_POLICY.costDecimals));

  // 2. Receive finished goods into inventory (IN)
  AWADENO.transactions.unshift({
    id: `${woId}-FG`,
    docNo: woNo,
    type: 'IN',
    domain: 'INVENTORY',
    date: txDate,
    warehouseId: whId,
    itemId: bom.finishedItemId,
    entityId: '',
    qty: prodQty,
    unitPrice: finishedUnitCost,
    discount: 0,
    vatRate: 0,
    whtRate: 0,
    subtotal: totalManufacturingCost,
    vatAmount: 0,
    whtAmount: 0,
    grandTotal: totalManufacturingCost,
    notes: notes || `إضافة إنتاج تام لأمر إنتاج ${woNo} (${bom.name})`
  });

  // 3. Post balanced IFRS Journal Entry for Manufacturing
  // Dr Inventory (1104) = Total Manufacturing Cost
  // Cr Inventory Raw Materials (1104) = rawMaterialsTotalCost
  // Cr General/Admin or Direct Labor/Overhead (5103) = laborTotal + overheadTotal
  const mfgInvAcc = resolveWarehouseInventoryAccount(whId);
  const jeLines = [];
  if (totalManufacturingCost > 0) {
    jeLines.push({ accountCode: mfgInvAcc, debit: totalManufacturingCost, credit: 0, memo: `تكلفة إنتاج تام ${woNo}` });
  }
  if (rawMaterialsTotalCost > 0) {
    jeLines.push({ accountCode: mfgInvAcc, debit: 0, credit: rawMaterialsTotalCost, memo: `منصرف خامات تصنيع ${woNo}` });
  }
  const convCost = Number((laborTotal + overheadTotal).toFixed(2));
  if (convCost > 0) {
    jeLines.push({ accountCode: '5103', debit: 0, credit: convCost, memo: `تحميل أجور وتكاليف صناعية غير مباشرة ${woNo}` });
  }

  if (jeLines.length >= 2) {
    postJournalEntry({
      sourceId: woId,
      sourceType: 'MANUFACTURING_WO',
      date: txDate,
      reference: woNo,
      description: `أمر إنتاج ${woNo} — ${bom.name}`,
      lines: jeLines
    });
  }

  AWADENO.manufacturing.workOrders.unshift({
    id: woId,
    woNo,
    bomId: bom.id,
    bomName: bom.name,
    finishedItemId: bom.finishedItemId,
    warehouseId: whId,
    date: txDate,
    qty: prodQty,
    rawMaterialsCost: Number(rawMaterialsTotalCost.toFixed(2)),
    laborCost: laborTotal,
    overheadCost: overheadTotal,
    totalCost: totalManufacturingCost,
    unitCost: finishedUnitCost,
    notes
  });

  persistAllData();
  renderApp();
  return true;
};

window.deleteWorkOrder = function (woId) {
  if (!guardAction('mfg_manage', 'إدارة التصنيع')) return;
  if (!guardAction('delete', 'حذف أمر إنتاج')) return;
  if (!confirm(AWADENO.lang === 'ar' ? 'تأكيد حذف أمر الإنتاج وعكس حركاته المخزنية والقيد المحاسبي؟' : 'Confirm deleting Work Order and reversing stock & GL entries?')) return;

  AWADENO.manufacturing.workOrders = AWADENO.manufacturing.workOrders.filter((w) => w.id !== woId);
  AWADENO.transactions = AWADENO.transactions.filter((tx) => !String(tx.id).startsWith(`${woId}-`));
  deleteJournalBySource(woId);
  persistAllData();
  renderApp();
};

window.openBomModal = function (editId = null) {
  if (!guardAction('mfg_manage', 'إدارة قوائم المواد BOM')) return;
  if (AWADENO.items.length < 2) {
    return alert(AWADENO.lang === 'ar' ? 'يرجى تكويد صنفين على الأقل (خامة وصنف نهائي) من بند الأصناف أولاً.' : 'Please code at least two items (raw material and finished product) first.');
  }
  const existing = editId ? AWADENO.manufacturing.boms.find((b) => b.id === editId) : null;
  const firstComp = existing?.components?.[0] || { itemId: AWADENO.items[0]?.id || '', qty: 1 };
  const secondComp = existing?.components?.[1] || { itemId: '', qty: 0 };

  const itemOpts = (selectedId) => AWADENO.items
    .map((it) => `<option value="${it.id}" ${String(selectedId) === String(it.id) ? 'selected' : ''}>${escHtml(it.code)} — ${escHtml(it.name)}</option>`)
    .join('');

  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:520px;max-height:90vh;overflow-y:auto;padding:20px;">
        <h3 style="margin:0 0 12px 0;">🏭 ${existing ? (AWADENO.lang === 'ar' ? 'تعديل قائمة مواد (BOM)' : 'Edit BOM') : (AWADENO.lang === 'ar' ? 'إضافة قائمة مواد جديدة (BOM)' : 'New Bill of Materials')}</h3>
        <div style="display:grid;gap:10px;">
          <input id="bom-code" class="aw-input" value="${existing ? escHtml(existing.code) : ''}" placeholder="${AWADENO.lang === 'ar' ? 'كود القائمة (مثال: BOM-01)' : 'BOM Code'}" />
          <input id="bom-name" class="aw-input" value="${existing ? escHtml(existing.name) : ''}" placeholder="${AWADENO.lang === 'ar' ? 'اسم وصفة/قائمة التصنيع' : 'BOM Name'}" />
          <div>
            <label style="display:block;font-size:0.8rem;margin-bottom:4px;">${AWADENO.lang === 'ar' ? 'المنتج النهائي:' : 'Finished Good:'}</label>
            <select id="bom-fg" class="aw-input">${itemOpts(existing?.finishedItemId || AWADENO.items[0]?.id)}</select>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
            <div>
              <label style="display:block;font-size:0.76rem;margin-bottom:4px;">${AWADENO.lang === 'ar' ? 'كمية المخرجات:' : 'Output Qty:'}</label>
              <input id="bom-out-qty" type="number" step="0.01" class="aw-input" value="${existing ? existing.outputQty : 1}" />
            </div>
            <div>
              <label style="display:block;font-size:0.76rem;margin-bottom:4px;">${AWADENO.lang === 'ar' ? 'أجور مباشرة:' : 'Direct Labor:'}</label>
              <input id="bom-labor" type="number" step="0.01" class="aw-input" value="${existing ? existing.laborCost : 0}" />
            </div>
            <div>
              <label style="display:block;font-size:0.76rem;margin-bottom:4px;">${AWADENO.lang === 'ar' ? 'تكاليف غير مباشرة:' : 'Overhead:'}</label>
              <input id="bom-ovh" type="number" step="0.01" class="aw-input" value="${existing ? existing.overheadCost : 0}" />
            </div>
          </div>
          <div style="border:1px solid var(--border);border-radius:8px;padding:10px;display:grid;gap:8px;">
            <strong style="font-size:0.82rem;">${AWADENO.lang === 'ar' ? 'المواد الخام الداخلة في التصنيع:' : 'Raw Material Components:'}</strong>
            <div style="display:grid;grid-template-columns:2fr 1fr;gap:8px;">
              <select id="bom-rm1-item" class="aw-input">${itemOpts(firstComp.itemId)}</select>
              <input id="bom-rm1-qty" type="number" step="0.01" class="aw-input" value="${firstComp.qty}" placeholder="${AWADENO.lang === 'ar' ? 'كمية الخامة 1' : 'Qty 1'}" />
            </div>
            <div style="display:grid;grid-template-columns:2fr 1fr;gap:8px;">
              <select id="bom-rm2-item" class="aw-input">
                <option value="">${AWADENO.lang === 'ar' ? '— خامة إضافية اختيارية —' : '— Optional Raw Material —'}</option>
                ${itemOpts(secondComp.itemId)}
              </select>
              <input id="bom-rm2-qty" type="number" step="0.01" class="aw-input" value="${secondComp.qty || ''}" placeholder="${AWADENO.lang === 'ar' ? 'كمية الخامة 2' : 'Qty 2'}" />
            </div>
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitBomModal('${editId || ''}')">${t('saveBtn')}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitBomModal = function (editId) {
  const comps = [];
  const rm1Id = $('bom-rm1-item').value;
  const rm1Qty = Number($('bom-rm1-qty').value || 0);
  if (rm1Id && rm1Qty > 0) comps.push({ itemId: rm1Id, qty: rm1Qty });

  const rm2Id = $('bom-rm2-item').value;
  const rm2Qty = Number($('bom-rm2-qty').value || 0);
  if (rm2Id && rm2Qty > 0) comps.push({ itemId: rm2Id, qty: rm2Qty });

  const ok = window.saveBomDefinition({
    id: editId || null,
    code: $('bom-code').value,
    name: $('bom-name').value,
    finishedItemId: $('bom-fg').value,
    outputQty: Number($('bom-out-qty').value || 1),
    laborCost: Number($('bom-labor').value || 0),
    overheadCost: Number($('bom-ovh').value || 0),
    components: comps
  });
  if (ok) closeAwadenoModal();
};

window.openWorkOrderModal = function () {
  if (!guardAction('mfg_manage', 'تنفيذ أوامر الإنتاج')) return;
  if (!AWADENO.manufacturing.boms.length) {
    return alert(AWADENO.lang === 'ar' ? 'يرجى إنشاء قائمة مواد (BOM) أولاً.' : 'Please create a BOM first.');
  }
  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:450px;padding:18px;">
        <h3 style="margin:0 0 12px 0;">⚙️ ${AWADENO.lang === 'ar' ? 'تشغيل أمر إنتاج جديد' : 'Run Production Work Order'}</h3>
        <div style="display:grid;gap:10px;">
          <div>
            <label style="display:block;font-size:0.8rem;margin-bottom:4px;">${AWADENO.lang === 'ar' ? 'قائمة المواد (BOM):' : 'BOM:'}</label>
            <select id="wo-bom" class="aw-input">
              ${AWADENO.manufacturing.boms.map((b) => `<option value="${b.id}">${escHtml(b.code)} — ${escHtml(b.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label style="display:block;font-size:0.8rem;margin-bottom:4px;">${AWADENO.lang === 'ar' ? 'المخزن:' : 'Warehouse:'}</label>
            <select id="wo-wh" class="aw-input">
              ${AWADENO.warehouses.map((w) => `<option value="${w.id}">${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
            </select>
          </div>
          <input id="wo-date" type="date" class="aw-input" value="${new Date().toISOString().slice(0, 10)}" />
          <input id="wo-qty" type="number" step="0.01" class="aw-input" placeholder="${AWADENO.lang === 'ar' ? 'الكمية المطلوب تصنيعها' : 'Production Qty'}" />
          <input id="wo-notes" type="text" class="aw-input" placeholder="${AWADENO.lang === 'ar' ? 'ملاحظات أمر الإنتاج' : 'Notes'}" />
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitWorkOrderModal()">${t('saveBtn')}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitWorkOrderModal = function () {
  const ok = window.executeWorkOrder({
    bomId: $('wo-bom').value,
    warehouseId: $('wo-wh').value,
    date: $('wo-date').value,
    qty: Number($('wo-qty').value || 0),
    notes: $('wo-notes').value
  });
  if (ok) closeAwadenoModal();
};


/* =========================================================
   MULTI-SECTOR OPERATIONS ENGINE (HOSPITALS, PHARMACIES, SHOPS, MALLS)
   ========================================================= */

const SECTOR_CONFIG = {
  hospitals: {
    permKey: 'hospital_manage',
    icon: '🏥',
    titleAr: 'نظام المستشفيات والعيادات الطبية',
    titleEn: 'Hospitals & Clinics Management',
    descAr: 'تسجيل الكشوفات والخدمات الطبية والإقامة والعمليات وترحيل إيراداتها ومحاسبتها تلقائيًا',
    descEn: 'Record medical services, clinics, inpatient & procedures with automatic GL posting',
    docPrefix: 'HSP',
    sourceType: 'HOSPITAL_BILL',
    debitCode: '1103',
    creditCode: '4101',
    refLabelAr: 'اسم المريض / القسم الطبي',
    refLabelEn: 'Patient / Medical Dept',
    svcLabelAr: 'نوع الخدمة الطبية (كشف / عملية / إقامة)',
    svcLabelEn: 'Medical Service Type',
    listKey: 'hospitals'
  },
  pharmacies: {
    permKey: 'pharmacy_manage',
    icon: '💊',
    titleAr: 'نظام الصيدليات وصرف الأدوية',
    titleEn: 'Pharmacies & Medicine Dispensing',
    descAr: 'إدارة مبيعات الأدوية والوصفات الطبية ورقابة التشغيلة/الصلاحية مع ترحيل الإيرادات والقيود',
    descEn: 'Manage medicine sales, prescriptions, batch/expiry tracking & automatic GL entries',
    docPrefix: 'PHR',
    sourceType: 'PHARMACY_SALE',
    debitCode: '1101',
    creditCode: '4101',
    refLabelAr: 'رقم الوصفة / رقم التشغيلة (Batch)',
    refLabelEn: 'Prescription / Batch #',
    svcLabelAr: 'الصنف الدوائي / الوصفة',
    svcLabelEn: 'Medicine / Prescription',
    listKey: 'pharmacies'
  },
  shops: {
    permKey: 'shop_manage',
    icon: '🏪',
    titleAr: 'نظام المحلات التجارية ونقاط البيع',
    titleEn: 'Retail Shops & POS Operations',
    descAr: 'تسجيل فواتير وحركات البيع اليومية للمحلات التجارية مع ترحيل القيد المحاسبي تلقائيًا',
    descEn: 'Record daily retail shop sales & transactions with automatic accounting posting',
    docPrefix: 'SHP',
    sourceType: 'SHOP_SALE',
    debitCode: '1101',
    creditCode: '4101',
    refLabelAr: 'رقم الفاتورة / الكاشير / العميل',
    refLabelEn: 'Invoice / Cashier / Customer',
    svcLabelAr: 'البيان / الصنف المباع',
    svcLabelEn: 'Item / Sales Description',
    listKey: 'shops'
  },
  malls: {
    permKey: 'mall_manage',
    icon: '🏬',
    titleAr: 'نظام المعارض والمولات التجارية',
    titleEn: 'Exhibitions & Commercial Malls',
    descAr: 'إدارة وحدات وأجنحة المعارض والمولات، عقود الإيجار والخدمات والصيانة، والترحيل المحاسبي',
    descEn: 'Manage mall/exhibition units, lease contracts, service charges & automatic GL entries',
    docPrefix: 'MLL',
    sourceType: 'MALL_LEASE',
    debitCode: '1103',
    creditCode: '4104',
    refLabelAr: 'كود الوحدة / اسم المستأجر أو العارض',
    refLabelEn: 'Unit Code / Tenant / Exhibitor',
    svcLabelAr: 'نوع المطالبة (إيجار / صيانة / خدمات معرض)',
    svcLabelEn: 'Charge Type (Rent / Maintenance / Booth)',
    listKey: 'malls'
  }
};

window.saveSectorRecord = function (sectorKey, { id = null, date = '', reference = '', serviceName = '', amount = 0, notes = '' }) {
  const cfg = SECTOR_CONFIG[sectorKey];
  if (!cfg) return false;
  if (!guardAction(cfg.permKey, `صلاحية ${cfg.titleAr}`)) return false;
  if (!guardAction(id ? 'edit' : 'create', id ? 'تعديل حركة نشاط' : 'تسجيل حركة نشاط')) return false;
  if (!guardAction('approve', 'اعتماد وترحيل القيد المحاسبي')) return false;

  const cleanRef = String(reference || '').trim();
  const cleanSvc = String(serviceName || '').trim();
  const val = Number(amount || 0);
  const txDate = date || new Date().toISOString().slice(0, 10);

  if (!cleanRef || !cleanSvc || val <= 0) {
    alert(AWADENO.lang === 'ar' ? 'يرجى إدخال المرجع والبيان ومبلغ صحيح أكبر من صفر.' : 'Please enter reference, description, and valid amount > 0.');
    return false;
  }

  const list = AWADENO.sectors[cfg.listKey] || [];
  const existingIdx = id ? list.findIndex((r) => r.id === id) : -1;
  const recId = existingIdx >= 0 ? list[existingIdx].id : uid(cfg.docPrefix);
  const docNo = existingIdx >= 0
    ? list[existingIdx].docNo
    : `${cfg.docPrefix}-${String(list.length + 1).padStart(5, '0')}`;

  const activeSubCat = AWADENO.sectors?.subTabs?.[sectorKey] || '';
  const record = {
    id: recId,
    docNo,
    sector: sectorKey,
    subCategory: activeSubCat,
    date: txDate,
    reference: cleanRef,
    serviceName: cleanSvc,
    amount: Number(val.toFixed(2)),
    notes: String(notes || '').trim()
  };

  if (existingIdx >= 0) list[existingIdx] = record;
  else list.unshift(record);
  AWADENO.sectors[cfg.listKey] = list;

  const desc = `${cfg.titleAr} — ${docNo} (${cleanRef} | ${cleanSvc})`;
  postJournalEntry({
    sourceId: recId,
    sourceType: cfg.sourceType,
    date: txDate,
    reference: docNo,
    description: desc,
    lines: [
      { accountCode: cfg.debitCode, debit: record.amount, credit: 0, memo: desc },
      { accountCode: cfg.creditCode, debit: 0, credit: record.amount, memo: desc }
    ]
  });

  persistAllData();
  renderApp();
  return true;
};

window.deleteSectorRecord = function (sectorKey, recId) {
  const cfg = SECTOR_CONFIG[sectorKey];
  if (!cfg) return;
  if (!guardAction(cfg.permKey, `صلاحية ${cfg.titleAr}`)) return;
  if (!guardAction('delete', 'حذف سجل نشاط')) return;
  if (!confirm(AWADENO.lang === 'ar' ? 'تأكيد حذف هذا السجل وعكس قيده المحاسبي؟' : 'Confirm deleting record and reversing GL entry?')) return;

  AWADENO.sectors[cfg.listKey] = (AWADENO.sectors[cfg.listKey] || []).filter((r) => r.id !== recId);
  deleteJournalBySource(recId);
  persistAllData();
  renderApp();
};

window.openSectorRecordModal = function (sectorKey, editId = null) {
  const cfg = SECTOR_CONFIG[sectorKey];
  if (!cfg) return;
  if (!guardAction(cfg.permKey, `صلاحية ${cfg.titleAr}`)) return;
  const isAr = AWADENO.lang === 'ar';
  const list = AWADENO.sectors[cfg.listKey] || [];
  const existing = editId ? list.find((r) => r.id === editId) : null;

  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:460px;padding:18px;">
        <h3 style="margin:0 0 12px 0;">${cfg.icon} ${isAr ? (existing ? 'تعديل حركة' : 'تسجيل حركة جديدة') : (existing ? 'Edit Record' : 'New Record')} — ${isAr ? cfg.titleAr : cfg.titleEn}</h3>
        <div style="display:grid;gap:10px;">
          <input id="sec-date" type="date" class="aw-input" value="${existing ? existing.date : new Date().toISOString().slice(0, 10)}" />
          <input id="sec-ref" class="aw-input" value="${existing ? escHtml(existing.reference) : ''}" placeholder="${isAr ? cfg.refLabelAr : cfg.refLabelEn}" />
          <input id="sec-svc" class="aw-input" value="${existing ? escHtml(existing.serviceName) : ''}" placeholder="${isAr ? cfg.svcLabelAr : cfg.svcLabelEn}" />
          <input id="sec-amt" type="number" step="0.01" class="aw-input" value="${existing ? existing.amount : ''}" placeholder="${isAr ? 'القيمة المالية (EGP)' : 'Amount (EGP)'}" />
          <input id="sec-notes" class="aw-input" value="${existing ? escHtml(existing.notes || '') : ''}" placeholder="${isAr ? 'ملاحظات إضافية' : 'Notes'}" />
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitSectorRecordModal('${sectorKey}', '${editId || ''}')">${t('saveBtn')}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitSectorRecordModal = function (sectorKey, editId) {
  const ok = window.saveSectorRecord(sectorKey, {
    id: editId || null,
    date: $('sec-date').value,
    reference: $('sec-ref').value,
    serviceName: $('sec-svc').value,
    amount: Number($('sec-amt').value || 0),
    notes: $('sec-notes').value
  });
  if (ok) closeAwadenoModal();
};

function renderSectorModuleView(sectorKey) {
  const cfg = SECTOR_CONFIG[sectorKey];
  if (!cfg) return '';
  const isAr = AWADENO.lang === 'ar';
  const canManage = hasActionPermission(cfg.permKey);
  const canDel = hasActionPermission('delete');
  const rows = AWADENO.sectors[cfg.listKey] || [];
  const totalAmt = rows.reduce((s, r) => s + Number(r.amount || 0), 0);

  return `
    <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid var(--accent);">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <h2 style="margin:0 0 4px 0;">${cfg.icon} ${isAr ? cfg.titleAr : cfg.titleEn}</h2>
          <p style="margin:0;opacity:0.75;font-size:0.84rem;">${isAr ? cfg.descAr : cfg.descEn}</p>
        </div>
        ${canManage ? `<button type="button" class="aw-btn aw-btn-primary" onclick="openSectorRecordModal('${sectorKey}')">➕ ${isAr ? 'تسجيل حركة جديدة' : 'New Entry'}</button>` : ''}
      </div>

      <div class="aw-kpi-grid" style="margin-top:14px;">
        <div class="aw-kpi-card">
          <div class="aw-kpi-label">${isAr ? 'عدد الحركات المسجلة' : 'Total Entries'}</div>
          <div class="aw-kpi-val">${rows.length}</div>
        </div>
        <div class="aw-kpi-card">
          <div class="aw-kpi-label">${isAr ? 'إجمالي قيمة النشاط' : 'Total Sector Volume'}</div>
          <div class="aw-kpi-val" style="color:#10b981;">${fmtNum(totalAmt)} EGP</div>
        </div>
        <div class="aw-kpi-card">
          <div class="aw-kpi-label">${isAr ? 'حالة الصلاحية لهذا النشاط' : 'Sector Permission'}</div>
          <div class="aw-kpi-val" style="font-size:0.95rem;color:${canManage ? '#10b981' : '#ef4444'};">${canManage ? (isAr ? '✅ مصرح بالتشغيل' : '✅ Authorized') : (isAr ? '⛔ عرض فقط / غير مصرح' : '⛔ Restricted')}</div>
        </div>
      </div>
    </div>

    <div class="aw-card" style="padding:18px;overflow-x:auto;">
      <h3 style="margin:0 0 12px 0;">📋 ${isAr ? 'سجل حركات النشاط والترحيل المحاسبي' : 'Sector Activity & GL Ledger'}</h3>
      <table class="aw-table">
        <thead>
          <tr>
            <th>${isAr ? 'رقم المستند' : 'Doc #'}</th>
            <th>${isAr ? 'التاريخ' : 'Date'}</th>
            <th>${isAr ? cfg.refLabelAr : cfg.refLabelEn}</th>
            <th>${isAr ? cfg.svcLabelAr : cfg.svcLabelEn}</th>
            <th>${isAr ? 'المبلغ' : 'Amount'}</th>
            <th>${isAr ? 'إجراءات' : 'Actions'}</th>
          </tr>
        </thead>
        <tbody>
          ${rows.length === 0
            ? `<tr><td colspan="6" style="text-align:center;opacity:0.7;">${isAr ? 'لا توجد حركات مسجلة لهذا النشاط بعد.' : 'No records found for this sector yet.'}</td></tr>`
            : rows.map((r) => `
                <tr>
                  <td><strong>${escHtml(r.docNo)}</strong></td>
                  <td>${escHtml(r.date)}</td>
                  <td>${escHtml(r.reference)}</td>
                  <td>${escHtml(r.serviceName)}</td>
                  <td style="font-weight:700;">${fmtNum(r.amount)} EGP</td>
                  <td style="display:flex;gap:6px;">
                    ${canManage ? `<button type="button" class="aw-btn-sm" onclick="openSectorRecordModal('${sectorKey}', '${r.id}')">${t('editBtn')}</button>` : ''}
                    ${canManage && canDel ? `<button type="button" class="aw-btn-sm aw-btn-danger" onclick="deleteSectorRecord('${sectorKey}', '${r.id}')">${t('deleteBtn')}</button>` : ''}
                  </td>
                </tr>
              `).join('')
          }
        </tbody>
      </table>
    </div>
  `;
}


/* =========================================================
   CONTRACTING & PROJECT CONTROL MODULE
   Local-first records; accounting posting is deliberately not
   fabricated until company GL mappings are configured.
   ========================================================= */
function ensureContractingState() {
  if (!AWADENO.contracting || typeof AWADENO.contracting !== 'object') AWADENO.contracting = { projects: [] };
  if (!Array.isArray(AWADENO.contracting.projects)) AWADENO.contracting.projects = [];
  return AWADENO.contracting;
}

window.saveContractProject = function (data) {
  if (!guardAction('contracting_manage', 'إدارة مشروعات المقاولات')) return false;
  if (!guardAction(data?.id ? 'edit' : 'create', 'حفظ بيانات المشروع')) return false;
  const code = String(data?.code || '').trim();
  const name = String(data?.name || '').trim();
  const contractValue = Number(data?.contractValue || 0);
  const estimatedCost = Number(data?.estimatedCost || 0);
  if (!code || !name || !Number.isFinite(contractValue) || contractValue <= 0) {
    alert(AWADENO.lang === 'ar' ? 'أدخل كود واسم المشروع وقيمة عقد صحيحة أكبر من صفر.' : 'Enter a project code, name and a valid contract value greater than zero.');
    return false;
  }
  const state = ensureContractingState();
  const duplicate = state.projects.find(p => p.code.toLowerCase() === code.toLowerCase() && p.id !== data.id);
  if (duplicate) {
    alert(AWADENO.lang === 'ar' ? 'كود المشروع مستخدم بالفعل.' : 'Project code already exists.');
    return false;
  }
  const old = state.projects.find(p => p.id === data.id);
  const record = {
    ...(old || {}),
    id: old?.id || uid('PRJ'),
    code, name,
    client: String(data.client || '').trim(),
    site: String(data.site || '').trim(),
    contractNo: String(data.contractNo || '').trim(),
    contractValue: Number(contractValue.toFixed(2)),
    estimatedCost: Number(Math.max(0, estimatedCost).toFixed(2)),
    startDate: String(data.startDate || ''),
    endDate: String(data.endDate || ''),
    status: String(data.status || 'ACTIVE'),
    progress: old ? Number(old.progress || 0) : 0,
    expenses: Array.isArray(old?.expenses) ? old.expenses : [],
    boq: Array.isArray(old?.boq) ? old.boq : [],
    updatedAt: new Date().toISOString(),
    createdAt: old?.createdAt || new Date().toISOString()
  };
  if (old) Object.assign(old, record);
  else state.projects.unshift(record);
  persistAllData();
  renderApp();
  return true;
};

window.addContractProjectExpense = function (projectId) {
  if (!guardAction('contracting_manage', 'تسجيل تكلفة مشروع')) return false;
  if (!guardAction('create', 'إضافة تكلفة مشروع')) return false;
  const project = ensureContractingState().projects.find(p => p.id === projectId);
  if (!project) return false;
  const description = prompt(AWADENO.lang === 'ar' ? 'بيان التكلفة (مثال: أجور عمالة / نقل / معدات):' : 'Expense description:');
  if (description === null || !String(description).trim()) return false;
  const rawAmount = prompt(AWADENO.lang === 'ar' ? 'قيمة التكلفة بالجنيه:' : 'Expense amount (EGP):', '0');
  if (rawAmount === null) return false;
  const amount = Number(String(rawAmount).replace(/,/g, '').trim());
  if (!Number.isFinite(amount) || amount <= 0) {
    alert(AWADENO.lang === 'ar' ? 'قيمة التكلفة غير صحيحة.' : 'Invalid expense amount.');
    return false;
  }
  project.expenses = Array.isArray(project.expenses) ? project.expenses : [];
  project.expenses.unshift({
    id: uid('PEX'), date: new Date().toISOString().slice(0, 10),
    description: String(description).trim(), amount: Number(amount.toFixed(2)),
    currency: 'EGP', status: 'UNPOSTED'
  });
  project.updatedAt = new Date().toISOString();
  persistAllData();
  renderApp();
  alert(AWADENO.lang === 'ar'
    ? 'تم تسجيل التكلفة التشغيلية للمشروع. لم يتم إنشاء قيد محاسبي تلقائي؛ يلزم ربط حسابات المشروع ومصدر المستند أولاً.'
    : 'Project cost saved. No journal entry was generated; configure project GL mappings and source documents first.');
  return true;
};

window.updateContractProjectProgress = function (projectId) {
  if (!guardAction('contracting_manage', 'تحديث نسبة الإنجاز')) return false;
  const project = ensureContractingState().projects.find(p => p.id === projectId);
  if (!project) return false;
  const raw = prompt(AWADENO.lang === 'ar' ? 'أدخل نسبة الإنجاز الفعلية من 0 إلى 100:' : 'Enter actual completion percentage (0–100):', String(project.progress || 0));
  if (raw === null) return false;
  const progress = Number(raw);
  if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
    alert(AWADENO.lang === 'ar' ? 'النسبة يجب أن تكون بين 0 و100.' : 'Percentage must be between 0 and 100.');
    return false;
  }
  project.progress = Number(progress.toFixed(2));
  project.updatedAt = new Date().toISOString();
  persistAllData();
  renderApp();
  return true;
};

window.deleteContractProject = function (projectId) {
  if (!guardAction('contracting_manage', 'حذف مشروع')) return false;
  if (!guardAction('delete', 'حذف مشروع')) return false;
  const state = ensureContractingState();
  const project = state.projects.find(p => p.id === projectId);
  if (!project) return false;
  if ((project.expenses || []).length && !confirm(AWADENO.lang === 'ar'
    ? 'المشروع يحتوي على تكاليف مسجلة. سيتم حذف سجل المشروع المحلي بالكامل. هل أنت متأكد؟'
    : 'This project has recorded costs. Delete the complete local project record?')) return false;
  if (!(project.expenses || []).length && !confirm(AWADENO.lang === 'ar' ? 'تأكيد حذف المشروع؟' : 'Confirm project deletion?')) return false;
  state.projects = state.projects.filter(p => p.id !== projectId);
  persistAllData();
  renderApp();
  return true;
};

function renderContractingView() {
  const isAr = AWADENO.lang === 'ar';
  const canManage = hasActionPermission('contracting_manage');
  const projects = ensureContractingState().projects;
  const money = n => `${fmtNum(n || 0)} ${isAr ? 'ج.م' : 'EGP'}`;
  const totalContracts = projects.reduce((n,p) => n + Number(p.contractValue || 0), 0);
  const totalEstimated = projects.reduce((n,p) => n + Number(p.estimatedCost || 0), 0);
  const totalActual = projects.reduce((n,p) => n + (p.expenses || []).reduce((a,e) => a + Number(e.amount || 0), 0), 0);
  const activeCount = projects.filter(p => p.status === 'ACTIVE').length;
  return `
    <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid #d49a28;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
        <div>
          <h2 style="margin:0 0 5px;">🏗️ ${isAr ? 'إدارة المقاولات والمشروعات' : 'Contracting & Project Management'}</h2>
          <p style="margin:0;opacity:.75;font-size:.85rem;">${isAr ? 'إدارة العقود والمشروعات والتكاليف ونسب الإنجاز ومتابعة الأداء.' : 'Manage contracts, projects, costs, progress and project performance.'}</p>
        </div>
        ${canManage ? `<button class="aw-btn aw-btn-primary" type="button" onclick="openContractProjectForm()">➕ ${isAr ? 'مشروع جديد' : 'New Project'}</button>` : ''}
      </div>
    </div>
    <div class="aw-kpi-grid" style="margin-bottom:14px;">
      <div class="aw-kpi-card"><div class="aw-kpi-label">${isAr ? 'عدد المشروعات' : 'Projects'}</div><div class="aw-kpi-val">${projects.length}</div></div>
      <div class="aw-kpi-card"><div class="aw-kpi-label">${isAr ? 'المشروعات النشطة' : 'Active Projects'}</div><div class="aw-kpi-val">${activeCount}</div></div>
      <div class="aw-kpi-card"><div class="aw-kpi-label">${isAr ? 'إجمالي قيمة العقود' : 'Contract Value'}</div><div class="aw-kpi-val">${money(totalContracts)}</div></div>
      <div class="aw-kpi-card"><div class="aw-kpi-label">${isAr ? 'التكلفة التقديرية' : 'Estimated Cost'}</div><div class="aw-kpi-val">${money(totalEstimated)}</div></div>
      <div class="aw-kpi-card"><div class="aw-kpi-label">${isAr ? 'التكاليف المسجلة' : 'Recorded Costs'}</div><div class="aw-kpi-val">${money(totalActual)}</div></div>
    </div>
    <div class="aw-card" style="padding:16px;overflow-x:auto;">
      <h3 style="margin:0 0 12px;">${isAr ? 'سجل المشروعات والعقود' : 'Projects & Contracts Register'}</h3>
      <table class="aw-table">
        <thead><tr>
          <th>${isAr ? 'كود المشروع' : 'Project Code'}</th><th>${isAr ? 'المشروع' : 'Project'}</th>
          <th>${isAr ? 'العميل' : 'Client'}</th><th>${isAr ? 'الموقع' : 'Site'}</th>
          <th>${isAr ? 'قيمة العقد' : 'Contract Value'}</th><th>${isAr ? 'التكلفة التقديرية' : 'Estimated Cost'}</th>
          <th>${isAr ? 'التكلفة المسجلة' : 'Recorded Cost'}</th><th>${isAr ? 'الإنجاز' : 'Progress'}</th>
          <th>${isAr ? 'الحالة / الإجراءات' : 'Status / Actions'}</th>
        </tr></thead>
        <tbody>
          ${projects.length ? projects.map(p => {
            const actual = (p.expenses || []).reduce((n,e) => n + Number(e.amount || 0), 0);
            const expectedProfit = Number(p.contractValue || 0) - Number(p.estimatedCost || 0);
            return `<tr>
              <td><strong>${escHtml(p.code)}</strong><br><small>${escHtml(p.contractNo || '')}</small></td>
              <td>${escHtml(p.name)}</td><td>${escHtml(p.client || '-')}</td><td>${escHtml(p.site || '-')}</td>
              <td>${money(p.contractValue)}</td><td>${money(p.estimatedCost)}</td><td>${money(actual)}</td>
              <td><strong>${fmtNum(p.progress || 0, 1)}%</strong></td>
              <td><span>${p.status === 'COMPLETED' ? (isAr ? 'مكتمل' : 'Completed') : p.status === 'ON_HOLD' ? (isAr ? 'متوقف' : 'On Hold') : (isAr ? 'نشط' : 'Active')}</span>
                <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">
                  ${canManage ? `<button class="aw-btn-sm" onclick="openContractProjectForm('${p.id}')">${isAr ? 'تعديل' : 'Edit'}</button>
                  <button class="aw-btn-sm" onclick="addContractProjectExpense('${p.id}')">${isAr ? 'إضافة تكلفة' : 'Add Cost'}</button>
                  <button class="aw-btn-sm" onclick="updateContractProjectProgress('${p.id}')">${isAr ? 'تحديث الإنجاز' : 'Update Progress'}</button>
                  ${hasActionPermission('delete') ? `<button class="aw-btn-sm aw-btn-danger" onclick="deleteContractProject('${p.id}')">${isAr ? 'حذف' : 'Delete'}</button>` : ''}` : ''}
                </div>
              </td>
            </tr>
            <tr><td colspan="9" style="white-space:normal;background:var(--bg-kpi);font-size:.82rem;">
              ${isAr ? 'الربح التقديري:' : 'Estimated margin:'} <strong>${money(expectedProfit)}</strong>
              &nbsp; | &nbsp; ${isAr ? 'بداية:' : 'Start:'} ${escHtml(p.startDate || '-')}
              &nbsp; | &nbsp; ${isAr ? 'نهاية:' : 'End:'} ${escHtml(p.endDate || '-')}
              &nbsp; | &nbsp; ${isAr ? 'عدد بنود التكلفة:' : 'Cost entries:'} ${(p.expenses || []).length}
            </td></tr>`;
          }).join('') : `<tr><td colspan="9" style="text-align:center;opacity:.7;padding:24px;">${isAr ? 'لا توجد مشروعات مسجلة. ابدأ بإضافة مشروع جديد.' : 'No projects yet. Add your first project.'}</td></tr>`}
        </tbody>
      </table>
    </div>
    <div class="aw-card" style="padding:14px;margin-top:14px;font-size:.84rem;line-height:1.7;">
      <strong>ⓘ ${isAr ? 'ملاحظة محاسبية' : 'Accounting note'}</strong><br>
      ${isAr ? 'التكاليف المسجلة هنا متابعة تشغيلية للمشروع وليست قيودًا محاسبية مرحلة. ربط المستخلصات والمشتريات والمخازن والقيود الآلية يحتاج إعداد حسابات وربط المستندات قبل الترحيل، لذلك لا يتم إنشاء أرقام أو قيود افتراضية.' : 'Costs entered here are operational project tracking records, not posted journal entries. Automated posting requires configured GL mappings and source-document integration; no fictitious entries are generated.'}
    </div>
  `;
}

window.openContractProjectForm = function (projectId = null) {
  if (!guardAction('contracting_manage', 'إدارة المشروعات')) return;
  const isAr = AWADENO.lang === 'ar';
  const p = projectId ? ensureContractingState().projects.find(x => x.id === projectId) : null;
  const field = (id,label,value='',type='text',required=false) => `<div><label style="display:block;margin-bottom:4px;font-size:.82rem;">${label}</label><input class="aw-input" id="cp-${id}" type="${type}" value="${escHtml(value)}" ${required ? 'required' : ''}></div>`;
  const html = `<div class="aw-card" style="padding:18px;max-width:850px;margin:0 auto;">
    <h3 style="margin-top:0;">🏗️ ${p ? (isAr ? 'تعديل مشروع' : 'Edit Project') : (isAr ? 'إنشاء مشروع جديد' : 'Create Project')}</h3>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;">
      ${field('code',isAr?'كود المشروع':'Project Code',p?.code || '', 'text',true)}
      ${field('name',isAr?'اسم المشروع':'Project Name',p?.name || '', 'text',true)}
      ${field('client',isAr?'العميل / صاحب العمل':'Client / Employer',p?.client || '')}
      ${field('site',isAr?'موقع المشروع':'Project Site',p?.site || '')}
      ${field('contract',isAr?'رقم العقد':'Contract No.',p?.contractNo || '')}
      ${field('value',isAr?'قيمة العقد':'Contract Value',p?.contractValue ?? '', 'number',true)}
      ${field('estimate',isAr?'التكلفة التقديرية':'Estimated Cost',p?.estimatedCost ?? '', 'number')}
      ${field('start',isAr?'تاريخ البداية':'Start Date',p?.startDate || '', 'date')}
      ${field('end',isAr?'تاريخ النهاية':'End Date',p?.endDate || '', 'date')}
      <div><label style="display:block;margin-bottom:4px;font-size:.82rem;">${isAr?'حالة المشروع':'Project Status'}</label><select class="aw-input" id="cp-status">
        <option value="ACTIVE" ${!p || p.status==='ACTIVE'?'selected':''}>${isAr?'نشط':'Active'}</option>
        <option value="ON_HOLD" ${p?.status==='ON_HOLD'?'selected':''}>${isAr?'متوقف':'On Hold'}</option>
        <option value="COMPLETED" ${p?.status==='COMPLETED'?'selected':''}>${isAr?'مكتمل':'Completed'}</option>
      </select></div>
    </div>
    <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;">
      <button class="aw-btn aw-btn-primary" onclick="submitContractProjectForm('${p?.id || ''}')">${isAr?'حفظ المشروع':'Save Project'}</button>
      <button class="aw-btn aw-btn-outline" onclick="renderApp()">${isAr?'رجوع':'Back'}</button>
    </div>
  </div>`;
  const root = $('app');
  if (root) {
    const main = root.querySelector('.aw-main');
    if (main) main.insertAdjacentHTML('beforeend', `<div id="contract-project-form-overlay" style="position:fixed;inset:0;background:rgba(2,6,23,.72);z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;"><div style="width:100%;max-width:900px;">${html}</div></div>`);
  }
};

window.submitContractProjectForm = function (id) {
  const val = id => $(`cp-${id}`)?.value || '';
  const ok = window.saveContractProject({
    id: id || null, code: val('code'), name: val('name'), client: val('client'), site: val('site'),
    contractNo: val('contract'), contractValue: val('value'), estimatedCost: val('estimate'),
    startDate: val('start'), endDate: val('end'), status: val('status')
  });
  if (ok) renderApp();
};

function renderActivitySettingsView() {
  const isAr = AWADENO.lang === 'ar';
  const canManage = hasActionPermission('activity_manage');
  const rows = [
    ['trade', '🛒', 'التجارة والمبيعات والمشتريات والمخازن', 'Trading, Sales, Purchases & Inventory'],
    ['import_export', '🚢', 'الاستيراد والتصدير', 'Import & Export'],
    ['manufacturing', '🏭', 'التصنيع والإنتاج', 'Manufacturing & Production'],
    ['contracting', '🏗️', 'المقاولات وإدارة المشروعات', 'Contracting & Projects'],
    ['healthcare', '🏥', 'المستشفيات والعيادات', 'Hospitals & Clinics'],
    ['pharmacy', '💊', 'الصيدليات', 'Pharmacies'],
    ['retail', '🏪', 'التجزئة والمحلات', 'Retail Shops'],
    ['malls', '🏬', 'المعارض والمولات', 'Exhibitions & Malls'],
    ['services', '🧰', 'الخدمات والاستشارات', 'Services & Consulting']
  ];
  return `<div class="aw-card" style="padding:18px;">
    <h2 style="margin:0 0 6px;">🧩 ${isAr?'إعدادات الأنشطة والوحدات':'Activities & Modules Setup'}</h2>
    <p style="opacity:.75;font-size:.85rem;">${isAr?'فعّل الأنشطة التي تقدمها الشركة فقط. إيقاف النشاط يخفي وحداته من القائمة ويمنع فتحها، ولا يحذف بياناته.':'Enable only the activities used by the company. Disabling an activity hides and blocks its modules without deleting data.'}</p>
    ${!canManage ? `<p style="color:#dc2626;">${isAr?'لا تملك صلاحية إدارة الأنشطة.':'You do not have permission to manage activities.'}</p>` : `
      <div style="display:grid;gap:9px;">
        ${rows.map(([key,icon,ar,en])=>`<label style="display:flex;align-items:center;gap:10px;padding:10px;border:1px solid var(--border);border-radius:9px;">
          <input type="checkbox" id="activity-${key}" ${AWADENO.activities?.[key] !== false ? 'checked' : ''}>
          <span>${icon} ${isAr?ar:en}</span>
        </label>`).join('')}
      </div>
      <button class="aw-btn aw-btn-primary" style="margin-top:14px;" onclick="saveActivitySettings()">💾 ${isAr?'حفظ إعدادات الأنشطة':'Save Activity Settings'}</button>
    `}
    <p style="margin-top:12px;font-size:.82rem;opacity:.7;">${isAr?'ملاحظة: هذه إعدادات تفعيل على مستوى مساحة العمل الحالية. صلاحيات المستخدمين التفصيلية تظل من شاشة المستخدمين والصلاحيات.':'These are workspace-level activity switches. Individual user permissions remain controlled from Users & Permissions.'}</p>
  </div>`;
}

window.saveActivitySettings = function () {
  if (!guardAction('activity_manage', 'إعدادات الأنشطة')) return false;
  const keys = ['trade','import_export','manufacturing','contracting','healthcare','pharmacy','retail','malls','services'];
  const next = {};
  keys.forEach(k => { next[k] = Boolean($(`activity-${k}`)?.checked); });
  if (!keys.some(k => next[k])) {
    alert(AWADENO.lang === 'ar' ? 'يجب تفعيل نشاط واحد على الأقل.' : 'At least one activity must remain enabled.');
    return false;
  }
  AWADENO.activities = next;
  safeSetStorage(STORAGE_KEYS.activities, AWADENO.activities);
  persistAllData();
  if (!hasModulePermission(AWADENO.currentTab)) AWADENO.currentTab = 'dashboard';
  renderApp();
  return true;
};

function renderManufacturingView() {
  const isAr = AWADENO.lang === 'ar';
  const sub = AWADENO.manufacturing.activeSubTab || 'boms';
  const canMfg = hasActionPermission('mfg_manage');
  const canDel = hasActionPermission('delete');

  const getItemLabel = (id) => {
    const it = AWADENO.items.find((x) => x.id === id);
    return it ? `${it.code} — ${it.name}` : (id || '-');
  };

  return `
    <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid #f59e0b;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <h2 style="margin:0 0 4px 0;">🏭 ${isAr ? 'نظام التصنيع والإنتاج (قوائم المواد وأوامر الإنتاج)' : 'Manufacturing & Production (BOM & Work Orders)'}</h2>
          <p style="margin:0;opacity:0.75;font-size:0.84rem;">${isAr ? 'صرف الخامات تلقائيًا، إضافة المنتج النهائي وتقييم تكلفته، وترحيل القيود المحاسبية وفق الصلاحيات' : 'Automatic raw material issue, finished goods costing, and IFRS journal posting under RBAC'}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${canMfg ? `<button type="button" class="aw-btn aw-btn-primary" onclick="openBomModal()">➕ ${isAr ? 'قائمة مواد (BOM)' : 'New BOM'}</button>` : ''}
          ${canMfg ? `<button type="button" class="aw-btn aw-btn-success" onclick="openWorkOrderModal()">⚙️ ${isAr ? 'تشغيل أمر إنتاج' : 'New Work Order'}</button>` : ''}
        </div>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
        <button type="button" class="aw-btn-sm ${sub === 'boms' ? 'aw-btn-primary' : ''}" data-aw-mfg-tab="boms">📋 ${isAr ? 'قوائم المواد (BOM)' : 'Bills of Materials'}</button>
        <button type="button" class="aw-btn-sm ${sub === 'work_orders' ? 'aw-btn-primary' : ''}" data-aw-mfg-tab="work_orders">⚙️ ${isAr ? 'أوامر الإنتاج' : 'Work Orders'}</button>
      </div>
    </div>

    ${sub === 'boms' ? `
      <div class="aw-card" style="padding:18px;overflow-x:auto;">
        <h3 style="margin:0 0 12px 0;">📋 ${isAr ? 'قوائم المواد (Bills of Materials)' : 'Bills of Materials'}</h3>
        <table class="aw-table">
          <thead>
            <tr>
              <th>${isAr ? 'الكود' : 'Code'}</th>
              <th>${isAr ? 'الاسم' : 'Name'}</th>
              <th>${isAr ? 'المنتج النهائي' : 'Finished Good'}</th>
              <th>${isAr ? 'كمية المخرجات' : 'Output Qty'}</th>
              <th>${isAr ? 'أجور + غير مباشرة' : 'Labor + OVH'}</th>
              <th>${isAr ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody>
            ${AWADENO.manufacturing.boms.length === 0
              ? `<tr><td colspan="6" style="text-align:center;opacity:0.7;">${isAr ? 'لا توجد قوائم مواد مسجلة بعد.' : 'No BOMs defined yet.'}</td></tr>`
              : AWADENO.manufacturing.boms.map((b) => `
                  <tr>
                    <td><strong>${escHtml(b.code)}</strong></td>
                    <td>${escHtml(b.name)}</td>
                    <td>${escHtml(getItemLabel(b.finishedItemId))}</td>
                    <td>${fmtNum(b.outputQty, 2)}</td>
                    <td>${fmtNum((b.laborCost || 0) + (b.overheadCost || 0))} EGP</td>
                    <td style="display:flex;gap:6px;">
                      ${canMfg ? `<button type="button" class="aw-btn-sm" onclick="openBomModal('${b.id}')">${t('editBtn')}</button>` : ''}
                      ${canMfg && canDel ? `<button type="button" class="aw-btn-sm aw-btn-danger" onclick="deleteBomDefinition('${b.id}')">${t('deleteBtn')}</button>` : ''}
                    </td>
                  </tr>
                `).join('')
            }
          </tbody>
        </table>
      </div>
    ` : `
      <div class="aw-card" style="padding:18px;overflow-x:auto;">
        <h3 style="margin:0 0 12px 0;">⚙️ ${isAr ? 'سجل أوامر الإنتاج المنفذة' : 'Executed Work Orders'}</h3>
        <table class="aw-table">
          <thead>
            <tr>
              <th>${isAr ? 'رقم الأمر' : 'WO #'}</th>
              <th>${isAr ? 'التاريخ' : 'Date'}</th>
              <th>${isAr ? 'قائمة المواد' : 'BOM'}</th>
              <th>${isAr ? 'المنتج النهائي' : 'Finished Good'}</th>
              <th>${isAr ? 'الكمية' : 'Qty'}</th>
              <th>${isAr ? 'إجمالي التكلفة' : 'Total Cost'}</th>
              <th>${isAr ? 'تكلفة الوحدة' : 'Unit Cost'}</th>
              <th>${isAr ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody>
            ${AWADENO.manufacturing.workOrders.length === 0
              ? `<tr><td colspan="8" style="text-align:center;opacity:0.7;">${isAr ? 'لا توجد أوامر إنتاج منفذة بعد.' : 'No work orders executed yet.'}</td></tr>`
              : AWADENO.manufacturing.workOrders.map((w) => `
                  <tr>
                    <td><strong>${escHtml(w.woNo)}</strong></td>
                    <td>${escHtml(w.date)}</td>
                    <td>${escHtml(w.bomName)}</td>
                    <td>${escHtml(getItemLabel(w.finishedItemId))}</td>
                    <td>${fmtNum(w.qty, 2)}</td>
                    <td style="font-weight:700;">${fmtNum(w.totalCost)} EGP</td>
                    <td>${fmtNum(w.unitCost, 4)} EGP</td>
                    <td>${canMfg && canDel ? `<button type="button" class="aw-btn-sm aw-btn-danger" onclick="deleteWorkOrder('${w.id}')">${t('deleteBtn')}</button>` : '—'}</td>
                  </tr>
                `).join('')
            }
          </tbody>
        </table>
      </div>
    `}
  `;
}


/* =========================================================
   EXPANDED MULTI-SECTOR ENGINE & STANDALONE COA TREE VIEW
   ========================================================= */

function suggestNextChildCode(parentCode) {
  const p = String(parentCode || '').trim();
  const siblings = AWADENO.accounts.filter((a) => String(a.parentCode || '') === p);
  if (!p) {
    const rootNums = siblings
      .map((a) => parseInt(String(a.code).replace(/[^0-9]/g, ''), 10))
      .filter((n) => Number.isFinite(n) && n >= 1000 && n < 10000);
    const maxRoot = rootNums.length ? Math.max(...rootNums) : 5000;
    const nextRoot = Math.min(9999, Math.ceil((maxRoot + 1) / 1000) * 1000);
    return String(nextRoot);
  }
  const childCodes = siblings
    .map((a) => String(a.code))
    .filter((c) => c.startsWith(p));
  if (!childCodes.length) {
    return `${p}01`;
  }
  const suffixes = childCodes
    .map((c) => parseInt(c.slice(p.length), 10))
    .filter((n) => Number.isFinite(n));
  const nextNum = (suffixes.length ? Math.max(...suffixes) : 0) + 1;
  const padLen = Math.max(2, ...childCodes.map((c) => Math.max(2, c.length - p.length)));
  return `${p}${String(nextNum).padStart(padLen, '0')}`;
}

if (!AWADENO.coaState) {
  AWADENO.coaState = {
    quickParentCode: '',
    filterText: '',
    collapsedParents: {}
  };
}

window.quickAddSubAccountInline = function () {
  const isAr = AWADENO.lang === 'ar';
  const parentEl = $('coa-quick-parent');
  const codeEl = $('coa-quick-code');
  const nameArEl = $('coa-quick-name-ar');
  const nameEnEl = $('coa-quick-name-en');
  const modeEl = $('coa-quick-mode');
  const openEl = $('coa-quick-open');

  const parentCode = parentEl ? String(parentEl.value || '').trim() : String(AWADENO.coaState.quickParentCode || '');
  const code = codeEl ? String(codeEl.value || '').trim() : '';
  const name_ar = nameArEl ? String(nameArEl.value || '').trim() : '';
  const name_en = nameEnEl ? String(nameEnEl.value || '').trim() : name_ar;
  const billingMode = modeEl ? String(modeEl.value || 'GENERAL') : 'GENERAL';
  const opening_balance = openEl ? Number(openEl.value || 0) : 0;

  if (!code || !name_ar) {
    alert(isAr ? 'يرجى إدخال كود الحساب واسمه.' : 'Please enter account code and name.');
    return false;
  }
  if (AWADENO.accounts.some((a) => String(a.code).toLowerCase() === code.toLowerCase())) {
    alert(isAr ? 'كود الحساب موجود بالفعل، أدخل كودًا مختلفًا.' : 'Account code already exists.');
    return false;
  }

  const parentAcc = parentCode ? AWADENO.accounts.find((a) => String(a.code) === parentCode) : null;
  const isCash = billingMode === 'CASH';

  AWADENO.accounts.push({
    code,
    name_ar,
    name_en: name_en || name_ar,
    category: parentAcc ? parentAcc.category : 'ASSET',
    sub_category: parentAcc ? parentAcc.sub_category : 'CURRENT_ASSET',
    cash_flow_type: isCash ? 'CASH' : 'OPERATING',
    normal_balance: parentAcc ? parentAcc.normal_balance : 'DEBIT',
    opening_balance: Number.isFinite(opening_balance) ? opening_balance : 0,
    is_cash_bank: isCash,
    parentCode,
    billingMode
  });

  AWADENO.coaState.quickParentCode = parentCode;
  if (parentCode && AWADENO.coaState.collapsedParents) {
    AWADENO.coaState.collapsedParents[parentCode] = false;
  }

  persistAllData();
  renderApp();

  // Focus next name input smoothly so user can immediately add another sub-account under the same parent
  setTimeout(() => {
    const nextNameInput = $('coa-quick-name-ar');
    if (nextNameInput) nextNameInput.focus();
  }, 30);
  return true;
};

window.setQuickCoaParent = function (parentCode) {
  AWADENO.coaState.quickParentCode = String(parentCode || '');
  renderApp();
  setTimeout(() => {
    const nameInput = $('coa-quick-name-ar');
    if (nameInput) nameInput.focus();
  }, 30);
};

window.toggleCoaBranch = function (code) {
  const c = String(code || '');
  if (!AWADENO.coaState.collapsedParents) AWADENO.coaState.collapsedParents = {};
  AWADENO.coaState.collapsedParents[c] = !AWADENO.coaState.collapsedParents[c];
  renderApp();
};

window.deleteCoaAccount = function (code) { if (!guardAction('delete', 'حذف حساب من الشجرة')) return;
  const isAr = AWADENO.lang === 'ar';
  const targetCode = String(code || '');
  const hasChildren = AWADENO.accounts.some((a) => String(a.parentCode || '') === targetCode);
  if (hasChildren) {
    return alert(isAr ? 'لا يمكن حذف حساب لديه حسابات فرعية تحته؛ احذف الفروع أولًا.' : 'Cannot delete an account that has child accounts.');
  }
  const hasJournal = AWADENO.journalEntries.some((je) => je.lines.some((l) => String(l.accountCode) === targetCode));
  if (hasJournal) {
    return alert(isAr ? 'لا يمكن حذف حساب عليه قيود محاسبية مسجلة.' : 'Cannot delete an account that has posted journal entries.');
  }
  if (!confirm(isAr ? `تأكيد حذف الحساب (${targetCode})؟` : `Confirm deleting account (${targetCode})?`)) return;
  AWADENO.accounts = AWADENO.accounts.filter((a) => String(a.code) !== targetCode);
  persistAllData();
  renderApp();
};

function getAccountCategoryLabel(category, isAr = AWADENO.lang === 'ar') {
  const labels = isAr
    ? { ASSET: 'أصول', LIABILITY: 'التزامات', EQUITY: 'حقوق ملكية', REVENUE: 'إيرادات', EXPENSE: 'مصروفات' }
    : { ASSET: 'Assets', LIABILITY: 'Liabilities', EQUITY: 'Equity', REVENUE: 'Revenue', EXPENSE: 'Expenses' };
  return labels[String(category || '').toUpperCase()] || (isAr ? 'غير محدد' : 'Unclassified');
}

window.handleCoaRowAction = function (code, action) {
  const acc = AWADENO.accounts.find((a) => String(a.code) === String(code));
  if (!acc || !action) return;
  if (action === 'edit') return editCoaAccountModal(code);
  if (action === 'delete') return deleteCoaAccount(code);
  if (action === 'move') return openMoveCoaAccountModal(code);
  if (action === 'add') return openAddAccountModal(code, acc.category, acc.normal_balance);
  if (action === 'report') return openAccountStatement(code);
  if (action === 'indent') return moveCoaAccountQuickStep(code, 'INDENT');
  if (action === 'outdent') return moveCoaAccountQuickStep(code, 'OUTDENT');
};

function renderCoaTreeView() {
  const isAr = AWADENO.lang === 'ar';
  const balances = getAllAccountBalances();
  const rolled = getRolledUpAccountBalances();
  const collapsed = AWADENO.coaState?.collapsedParents || {};
  const filterQ = String(AWADENO.coaState?.filterText || '').trim().toLowerCase();
  const quickParent = String(AWADENO.coaState?.quickParentCode || '');
  const nextSuggestedQuickCode = suggestNextChildCode(quickParent);

  const sortedAll = [...AWADENO.accounts].sort((a, b) => String(a.code).localeCompare(String(b.code)));
  const ordered = [];
  const visited = new Set();

  function appendTree(pCode = '', isParentCollapsed = false) {
    const children = sortedAll.filter((a) => String(a.parentCode || '') === String(pCode || '') && !visited.has(String(a.code)));
    children.forEach((ch) => {
      visited.add(String(ch.code));
      const hiddenByCollapse = isParentCollapsed && !filterQ;
      const matchesFilter = !filterQ ||
        String(ch.code).toLowerCase().includes(filterQ) ||
        String(ch.name_ar || '').toLowerCase().includes(filterQ) ||
        String(ch.name_en || '').toLowerCase().includes(filterQ);

      if (!hiddenByCollapse && matchesFilter) {
        ordered.push(ch);
      }
      const childIsCollapsed = Boolean(collapsed[String(ch.code)]);
      appendTree(ch.code, isParentCollapsed || childIsCollapsed);
    });
  }

  appendTree('', false);
  sortedAll.forEach((a) => {
    if (!visited.has(String(a.code))) {
      visited.add(String(a.code));
      ordered.push(a);
    }
  });

  const parentOptionsHtml = sortedAll.map((a) => {
    const d = getAccountDepth(a.code);
    const prefix = d === 0 ? '🌳 ' : ('　'.repeat(d) + '└── ');
    return `<option value="${escHtml(a.code)}" ${quickParent === String(a.code) ? 'selected' : ''}>${prefix}${escHtml(a.code)} — ${escHtml(isAr ? a.name_ar : a.name_en)}</option>`;
  }).join('');

  const rowsHtml = ordered.map((acc) => {
    const depth = getAccountDepth(acc.code);
    const padPx = Math.min(depth * 26, 180);
    const childCount = AWADENO.accounts.filter((ch) => String(ch.parentCode || '') === String(acc.code)).length;
    const isBranchCollapsed = Boolean(collapsed[String(acc.code)]);
    const isSelectedParent = quickParent === String(acc.code);
    const acceptsCc = acc.acceptsCostCenter !== false;

    const ccBadge = acceptsCc
      ? `<span style="padding:2px 8px;border-radius:6px;background:rgba(16,185,129,0.16);color:#10b981;font-size:0.74rem;font-weight:700;">🎯 ${isAr ? 'يقبل مركز تكلفة' : 'CC: Yes'}</span>`
      : `<span style="padding:2px 8px;border-radius:6px;background:rgba(148,163,184,0.16);color:var(--text-muted);font-size:0.74rem;font-weight:600;">⛔ ${isAr ? 'لا يقبل' : 'CC: No'}</span>`;

    const balVal = rolled[acc.code]?.rolledBalance ?? balances[acc.code]?.netBalance ?? 0;
    const levelTag = depth === 0
      ? `<span style="font-size:0.7rem;padding:1px 6px;border-radius:5px;background:rgba(2,132,199,0.18);color:var(--accent);margin-inline-start:6px;">${isAr ? 'رئيسي' : 'Root'}</span>`
      : `<span style="font-size:0.7rem;padding:1px 6px;border-radius:5px;background:rgba(148,163,184,0.16);opacity:0.88;margin-inline-start:6px;">${isAr ? `فرعي L${depth}` : `Sub L${depth}`}</span>`;

    const treeGuide = depth > 0
      ? `<span style="color:var(--accent);opacity:0.75;font-weight:700;margin-inline-end:6px;">${'│ '.repeat(Math.max(0, depth - 1))}├──</span>`
      : '';

    return `
      <tr style="cursor:pointer;${isSelectedParent ? 'background:rgba(16,185,129,0.14);outline:1px solid rgba(16,185,129,0.45);' : (depth === 0 ? 'background:rgba(2,132,199,0.07);font-weight:700;' : '')}" onclick="setQuickCoaParent('${escHtml(acc.code)}')">
        <td><strong>${escHtml(acc.code)}</strong></td>
        <td style="padding-inline-start:${10 + padPx}px;">
          ${treeGuide}
          ${childCount > 0
            ? `<button type="button" class="aw-btn-sm" style="padding:1px 6px;margin-inline-end:4px;font-size:0.72rem;" onclick="event.stopPropagation(); toggleCoaBranch('${escHtml(acc.code)}')">${isBranchCollapsed ? '+' : '−'}</button>`
            : (depth === 0 ? '🌳 ' : '📄 ')}
          <span>${escHtml(isAr ? acc.name_ar : acc.name_en)}</span>
          ${levelTag}
          ${childCount > 0 ? `<span style="font-size:0.72rem;opacity:0.75;margin-inline-start:4px;">(${childCount} ${isAr ? 'فرعي' : 'sub'})</span>` : ''}
        </td>
        <td><span style="display:inline-block;padding:3px 8px;border-radius:7px;background:rgba(2,132,199,0.12);font-size:0.78rem;font-weight:700;">${escHtml(getAccountCategoryLabel(acc.category, isAr))}</span></td>
        <td>${ccBadge}</td>
        <td style="font-weight:700;">${fmtNum(balVal)}</td>
        <td onclick="event.stopPropagation()" style="min-width:145px;">
          <select class="aw-input" style="padding:6px 8px;font-size:0.78rem;min-width:135px;" aria-label="${isAr ? 'إجراءات الحساب' : 'Account actions'}" onchange="handleCoaRowAction('${escHtml(acc.code)}',this.value); this.value='';">
            <option value="">⚙️ ${isAr ? 'اختر إجراءً...' : 'Choose action...'}</option>
            ${canEditRecord(false) ? `<option value="edit">✏️ ${isAr ? 'تعديل الحساب' : 'Edit account'}</option>` : ''}
            <option value="add">➕ ${isAr ? 'إضافة كود تحت الحساب' : 'Add sub-account'}</option>
            ${hasActionPermission('move_coa_account') ? `<option value="move">🔀 ${isAr ? 'نقل الحساب' : 'Move account'}</option>${acc.parentCode ? `<option value="outdent">⬆️ ${isAr ? 'رفع مستوى' : 'Promote level'}</option>` : ''}<option value="indent">⬇️ ${isAr ? 'إدراج تحت السابق' : 'Indent under previous'}</option>` : ''}
            <option value="report">📑 ${isAr ? 'حركة الحساب' : 'Account activity'}</option>
            ${canDeleteRecord(false) ? `<option value="delete">🗑️ ${isAr ? 'حذف الحساب' : 'Delete account'}</option>` : ''}
          </select>
        </td>
      </tr>
    `;
  }).join('');

  return `
    <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid var(--accent);">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <h3 style="margin:0 0 3px 0;">🌳 ${isAr ? 'شجرة الحسابات الهرمية (Chart of Accounts Tree)' : 'Hierarchical Chart of Accounts Tree'}</h3>
          <p style="margin:0;font-size:0.8rem;opacity:0.78;">${isAr ? 'عرض شجري متدرج للحسابات الرئيسية والفرعية مع تحديد قبول مركز التكلفة لكل حساب وتعديل أو إضافة فروع بسهولة' : 'Collapsible tree hierarchy with per-account cost center acceptance and inline branch creation'}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <input class="aw-input" style="width:205px;padding:7px 10px;font-size:0.82rem;" value="${escHtml(AWADENO.coaState.filterText || '')}" placeholder="${isAr ? '🔍 بحث سريع...' : '🔍 Quick search...'}" oninput="AWADENO.coaState.filterText=this.value; renderApp();" />
          <button type="button" class="aw-btn aw-btn-outline" onclick="openAddAccountModal('')">➕ ${isAr ? 'حساب رئيسي جديد' : 'New Root'}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="switchSubTab('accounts','trial_balance')">⚖️ ${isAr ? 'ميزان المراجعة' : 'Trial Balance'}</button>
        </div>
      </div>

      <div style="background:var(--bg-kpi);border:1px solid var(--border);border-radius:10px;padding:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
          <strong style="font-size:0.84rem;color:var(--accent);">⚡ ${isAr ? 'تكويد سريع في الشجرة تحت الحساب المحدد' : 'Quick Tree Add Under Selected Account'}</strong>
          ${quickParent ? `<span style="font-size:0.78rem;opacity:0.88;">${isAr ? 'المسار:' : 'Path:'} <strong>${escHtml(getAccountPathLabel(quickParent))}</strong></span>` : `<span style="font-size:0.78rem;opacity:0.75;">${isAr ? 'اضغط على أي حساب بالشجرة لتحديده كأب' : 'Click any account row in the tree to select parent'}</span>`}
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;align-items:end;">
          <div>
            <label style="display:block;font-size:0.74rem;margin-bottom:3px;">${isAr ? 'الحساب الأب:' : 'Parent Account:'}</label>
            <select id="coa-quick-parent" class="aw-input" onchange="AWADENO.coaState.quickParentCode=this.value; $('coa-quick-code').value=suggestNextChildCode(this.value); renderApp();">
              <option value="">${isAr ? '— حساب رئيسي —' : '— Root Account —'}</option>
              ${parentOptionsHtml}
            </select>
          </div>
          <div>
            <label style="display:block;font-size:0.74rem;margin-bottom:3px;">${isAr ? 'الكود:' : 'Code:'}</label>
            <input id="coa-quick-code" class="aw-input" value="${escHtml(nextSuggestedQuickCode)}" />
          </div>
          <div>
            <label style="display:block;font-size:0.74rem;margin-bottom:3px;">${isAr ? 'اسم الحساب:' : 'Account Name:'}</label>
            <input id="coa-quick-name-ar" class="aw-input" placeholder="${isAr ? 'اسم الحساب ثم Enter...' : 'Name then Enter...'}" onkeydown="if(event.key==='Enter'){event.preventDefault(); quickAddSubAccountInline();}" />
          </div>
          <div>
            <label style="display:block;font-size:0.74rem;margin-bottom:3px;">${isAr ? 'النوع / السداد:' : 'Mode:'}</label>
            <select id="coa-quick-mode" class="aw-input">
              <option value="GENERAL">${isAr ? 'فرعي / تجميعي' : 'Sub / Group'}</option>
              <option value="CASH">${isAr ? 'نقدي' : 'Cash'}</option>
              <option value="CREDIT">${isAr ? 'آجل' : 'Credit'}</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:0.74rem;margin-bottom:3px;">${isAr ? 'رصيد افتتاحي:' : 'Opening Bal:'}</label>
            <input id="coa-quick-open" type="number" step="0.01" class="aw-input" placeholder="0.00" />
          </div>
          <div>
            <button type="button" class="aw-btn aw-btn-success" style="width:100%;padding:9px 12px;" onclick="quickAddSubAccountInline()">➕ ${isAr ? 'إضافة وحفظ' : 'Add & Save'}</button>
          </div>
        </div>
      </div>
    </div>

    <div class="aw-card" style="padding:18px;overflow-x:auto;">
      <table class="aw-table">
        <thead>
          <tr>
            <th>${isAr ? 'الكود' : 'Code'}</th>
            <th>${isAr ? 'الشجرة الهرمية للحسابات' : 'Account Tree Hierarchy'}</th>
            <th>${isAr ? 'نوع الحساب' : 'Account Type'}</th>
            <th>${isAr ? 'مركز التكلفة' : 'Cost Center'}</th>
            <th>${isAr ? 'الرصيد التجميعي' : 'Rolled Balance'}</th>
            <th>${isAr ? 'إجراءات' : 'Actions'}</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}

function renderExpandedSectorView(sectorKey) {
  const cfg = SECTOR_CONFIG[sectorKey];
  if (!cfg) return '';
  const isAr = AWADENO.lang === 'ar';
  const canManage = hasActionPermission(cfg.permKey);
  const canDel = hasActionPermission('delete');
  const rows = AWADENO.sectors[cfg.listKey] || [];
  const totalAmt = rows.reduce((s, r) => s + Number(r.amount || 0), 0);

  if (!AWADENO.sectors.subTabs) {
    AWADENO.sectors.subTabs = { hospitals: 'operations', pharmacies: 'dispensing', shops: 'pos', malls: 'leases' };
  }
  const defaultSub = sectorKey === 'hospitals' ? 'operations'
    : (sectorKey === 'pharmacies' ? 'dispensing'
    : (sectorKey === 'shops' ? 'pos' : 'leases'));
  const activeSub = AWADENO.sectors.subTabs[sectorKey] || defaultSub;

  const subTabsMap = {
    hospitals: [
      { id: 'operations', ar: '🏥 الكشوفات والخدمات الطبية', en: 'Clinical Bills & Services' },
      { id: 'departments', ar: '🩺 الأقسام والعيادات والتأمين', en: 'Departments & Insurance' }
    ],
    pharmacies: [
      { id: 'dispensing', ar: '💊 صرف الأدوية والوصفات', en: 'Prescriptions & Dispensing' },
      { id: 'batches', ar: '📅 متابعة التشغيلات والصلاحية', en: 'Batch & Expiry Control' }
    ],
    shops: [
      { id: 'pos', ar: '🏪 مبيعات المحل ونقاط البيع', en: 'Shop Sales & POS' },
      { id: 'shifts', ar: '🧾 الورديات والتحصيل اليومي', en: 'Shifts & Daily Cash' }
    ],
    malls: [
      { id: 'leases', ar: '🏬 عقود الإيجار والوحدات', en: 'Unit Leases & Booths' },
      { id: 'services', ar: '🛠️ خدمات الصيانة والمرافق', en: 'Mall Services & Maintenance' }
    ]
  };

  const subTabs = subTabsMap[sectorKey] || [];
  const filteredRows = rows.filter((r) => {
    if (!r.subCategory) return true;
    return r.subCategory === activeSub;
  });

  return `
    <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid var(--accent);">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <h2 style="margin:0 0 4px 0;">${cfg.icon} ${isAr ? cfg.titleAr : cfg.titleEn}</h2>
          <p style="margin:0;opacity:0.75;font-size:0.84rem;">${isAr ? cfg.descAr : cfg.descEn}</p>
        </div>
        ${canManage ? `<button type="button" class="aw-btn aw-btn-primary" onclick="openSectorRecordModal('${sectorKey}')">➕ ${isAr ? 'تسجيل حركة جديدة' : 'New Entry'}</button>` : ''}
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
        ${subTabs.map((st) => `
          <button type="button" class="aw-btn-sm ${activeSub === st.id ? 'aw-btn-primary' : ''}" onclick="AWADENO.sectors.subTabs['${sectorKey}']='${st.id}'; renderApp();">${isAr ? st.ar : st.en}</button>
        `).join('')}
      </div>

      <div class="aw-kpi-grid" style="margin-top:14px;">
        <div class="aw-kpi-card">
          <div class="aw-kpi-label">${isAr ? 'عدد الحركات المسجلة' : 'Total Entries'}</div>
          <div class="aw-kpi-val">${filteredRows.length}</div>
        </div>
        <div class="aw-kpi-card">
          <div class="aw-kpi-label">${isAr ? 'إجمالي قيمة النشاط' : 'Total Sector Volume'}</div>
          <div class="aw-kpi-val" style="color:#10b981;">${fmtNum(totalAmt)} EGP</div>
        </div>
        <div class="aw-kpi-card">
          <div class="aw-kpi-label">${isAr ? 'صلاحية تشغيل النشاط' : 'Sector Permission'}</div>
          <div class="aw-kpi-val" style="font-size:0.95rem;color:${canManage ? '#10b981' : '#ef4444'};">${canManage ? (isAr ? '✅ مفعّل ومصرح' : '✅ Enabled') : (isAr ? '⛔ غير مصرح' : '⛔ Restricted')}</div>
        </div>
      </div>
    </div>

    <div class="aw-card" style="padding:18px;overflow-x:auto;">
      <h3 style="margin:0 0 12px 0;">📋 ${isAr ? 'سجل حركات النشاط والترحيل المحاسبي' : 'Sector Activity & GL Ledger'}</h3>
      <table class="aw-table">
        <thead>
          <tr>
            <th>${isAr ? 'رقم المستند' : 'Doc #'}</th>
            <th>${isAr ? 'التاريخ' : 'Date'}</th>
            <th>${isAr ? cfg.refLabelAr : cfg.refLabelEn}</th>
            <th>${isAr ? cfg.svcLabelAr : cfg.svcLabelEn}</th>
            <th>${isAr ? 'المبلغ' : 'Amount'}</th>
            <th>${isAr ? 'إجراءات' : 'Actions'}</th>
          </tr>
        </thead>
        <tbody>
          ${filteredRows.length === 0
            ? `<tr><td colspan="6" style="text-align:center;opacity:0.7;">${isAr ? 'لا توجد حركات مسجلة لهذا النشاط بعد.' : 'No records found for this sector yet.'}</td></tr>`
            : filteredRows.map((r) => `
                <tr>
                  <td><strong>${escHtml(r.docNo)}</strong></td>
                  <td>${escHtml(r.date)}</td>
                  <td>${escHtml(r.reference)}</td>
                  <td>${escHtml(r.serviceName)}</td>
                  <td style="font-weight:700;">${fmtNum(r.amount)} EGP</td>
                  <td style="display:flex;gap:6px;">
                    ${canManage ? `<button type="button" class="aw-btn-sm" onclick="openSectorRecordModal('${sectorKey}', '${r.id}')">${t('editBtn')}</button>` : ''}
                    ${canManage && canDel ? `<button type="button" class="aw-btn-sm aw-btn-danger" onclick="deleteSectorRecord('${sectorKey}', '${r.id}')">${t('deleteBtn')}</button>` : ''}
                  </td>
                </tr>
              `).join('')
          }
        </tbody>
      </table>
    </div>
  `;
}


/* =========================================================
   PRINT SHEET DESIGNER & PERMISSION-GUARDED PRINTING
   ========================================================= */


if (!AWADENO.postSavePrintState) {
  AWADENO.postSavePrintState = {
    open: false,
    tabKey: 'dashboard',
    tabTitle: '',
    summaryText: ''
  };
}

function getTabPrintSheetSpec(tabKey, customSummary = '') {
  const isAr = AWADENO.lang === 'ar';
  const mod = MODULES.find((m) => m.id === tabKey);
  const title = mod ? (isAr ? mod.ar : mod.en) : (isAr ? 'مستند / سجل النظام' : 'System Record');
  const ps = AWADENO.printSettings || {};
  const entityName = ps.companyName || AWADENO.logoSettings?.brandName || 'AWADENO ERP';
  const headerSub = ps.headerNote || (isAr ? `نموذج طباعة تبويب: ${title}` : `Print Sheet — ${title}`);
  const footerTxt = ps.footerNote || 'AWADENO ERP';
  const showProgLogo = !ps.removeProgramLogo && AWADENO.logoSettings?.showInPrint !== false;
  const showCustomLogo = Boolean(ps.showCustomPrintLogo && ps.customPrintLogoSrc);

  return {
    title,
    entityName,
    headerSub,
    footerTxt,
    showProgLogo,
    showCustomLogo,
    customLogoSrc: ps.customPrintLogoSrc || '',
    progLogoSrc: AWADENO.logoSettings?.src || DEFAULT_AWADENO_LOGO_SVG,
    progLogoRadius: getLogoRadiusCss(AWADENO.logoSettings?.shape),
    showHeader: ps.showHeader !== false,
    showFooter: ps.showFooter !== false,
    showDate: ps.showDate !== false,
    summaryText: customSummary || (isAr ? 'تم حفظ واعتماد البيانات بنجاح في النظام.' : 'Record saved and posted successfully.')
  };
}

window.openPostSavePrintSheet = function (tabKey = null, summaryText = '') {
  const activeTab = tabKey || AWADENO.currentTab || 'dashboard';
  const spec = getTabPrintSheetSpec(activeTab, summaryText);
  AWADENO.postSavePrintState = { open: true, tabKey: activeTab, ...spec };
  const root = ensureModalContainer();
  const isAr = AWADENO.lang === 'ar';
  const canPrint = hasActionPermission('print');

  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:560px;max-height:92vh;overflow-y:auto;padding:20px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid var(--border);">
          <div>
            <h3 style="margin:0;">🖨️ ${isAr ? 'معاينة شكل ورقة الطباعة بعد الحفظ' : 'Post-Save Print Sheet Preview'}</h3>
            <div style="font-size:0.78rem;opacity:0.78;">${isAr ? 'التبويب:' : 'Tab:'} <strong>${escHtml(spec.title)}</strong></div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${canPrint ? `<button type="button" class="aw-btn aw-btn-primary" onclick="triggerSystemPrint()">🖨️ ${isAr ? 'طباعة' : 'Print'}</button>` : ''}
            <button type="button" class="aw-btn aw-btn-danger" onclick="AWADENO.postSavePrintState.open=false; closeAwadenoModal();">✕ ${isAr ? 'إغلاق' : 'Close'}</button>
          </div>
        </div>

        <div style="background:#ffffff;color:#0f172a;border:1px solid #cbd5e1;border-radius:10px;padding:16px;">
          ${spec.showHeader ? `
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:12px;">
              <div style="display:flex;align-items:center;gap:10px;">
                ${spec.showProgLogo ? `<img src="${escHtml(spec.progLogoSrc)}" alt="Program Logo" style="width:40px;height:40px;object-fit:contain;border-radius:${spec.progLogoRadius};" />` : ''}
                ${spec.showCustomLogo ? `<img src="${escHtml(spec.customLogoSrc)}" alt="Company Logo" style="width:44px;height:44px;object-fit:contain;border-radius:8px;" />` : ''}
                <div>
                  <div style="font-weight:800;font-size:1.02rem;">${escHtml(spec.entityName)}</div>
                  <div style="font-size:0.76rem;color:#475569;">${escHtml(spec.headerSub)}</div>
                </div>
              </div>
              <div style="text-align:end;font-size:0.78rem;">
                <div><strong>${escHtml(spec.title)}</strong></div>
                ${spec.showDate ? `<div>${new Date().toLocaleDateString(isAr ? 'ar-EG' : 'en-US')}</div>` : ''}
              </div>
            </div>
          ` : ''}

          <div style="font-size:0.88rem;line-height:1.65;padding:8px 0;">
            ${escHtml(spec.summaryText)}
          </div>

          ${spec.showFooter ? `
            <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #cbd5e1;padding-top:8px;margin-top:14px;font-size:0.75rem;color:#475569;">
              <span>${escHtml(spec.footerTxt)}</span>
              <span>${escHtml(AWADENO.user?.name || AWADENO.user?.email || '')}</span>
            </div>
          ` : ''}
        </div>
      </div>
    </div>
  `;
};

window.triggerPostSavePrintSheetIfEnabled = function (summaryText = '') {
  const tabKey = AWADENO.regPage?.returnTab || AWADENO.currentTab || 'dashboard';
  setTimeout(() => {
    try {
      window.openPostSavePrintSheet(tabKey, summaryText);
    } catch (_) {}
  }, 60);
};

if (!AWADENO.printSettings) {
  AWADENO.printSettings = {
    companyName: 'AWADENO ERP',
    headerNote: 'تقرير / مستند رسمي معتمد',
    footerNote: 'تم الإنشاء بواسطة نظام AWADENO ERP',
    showHeader: true,
    showFooter: true,
    showDate: true,
    pageSize: 'A4',
    removeProgramLogo: false,
    showCustomPrintLogo: false,
    customPrintLogoSrc: ''
  };
}

window.handlePrintLogoUpload = function (inputEl) {
  if (!hasActionPermission('print_logo_manage') && !hasActionPermission('settings_manage')) {
    return alert(AWADENO.lang === 'ar' ? '⛔ لا تملك صلاحية تعديل لوجو ورقة الطباعة.' : '⛔ No permission to change print logo.');
  }
  const file = inputEl?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (ev) {
    const dataUrl = String(ev.target?.result || '');
    if (!dataUrl) return;
    const prev = $('prt-custom-logo-prev');
    const hid = $('prt-custom-logo-src');
    const chk = $('prt-show-custom-logo');
    if (prev) prev.src = dataUrl;
    if (hid) hid.value = dataUrl;
    if (chk) chk.checked = true;
  };
  reader.readAsDataURL(file);
};

window.openPrintDesignModal = function () {
  if (!guardAction('settings_manage', 'تصميم شكل ورقة الطباعة')) return;
  const isAr = AWADENO.lang === 'ar';
  const ps = AWADENO.printSettings || {};
  const canLogo = hasActionPermission('print_logo_manage') || hasActionPermission('settings_manage');
  const activeCustomLogo = ps.customPrintLogoSrc || '';

  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:500px;max-height:90vh;overflow-y:auto;padding:18px;">
        <h3 style="margin:0 0 12px 0;">🖨️ ${isAr ? 'تصميم شكل ورقة الطباعة ولوجو الشركة' : 'Print Sheet & Company Logo Designer'}</h3>
        <div style="display:grid;gap:10px;">
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'اسم الكيان / الشركة في الترويسة:' : 'Header Entity Name:'}</label>
            <input id="prt-cmp" class="aw-input" value="${escHtml(ps.companyName || '')}" />
          </div>
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'نص الترويسة العلوية:' : 'Header Subtitle / Note:'}</label>
            <input id="prt-hdr" class="aw-input" value="${escHtml(ps.headerNote || '')}" />
          </div>
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'نص التذييل السفلي:' : 'Footer Note:'}</label>
            <input id="prt-ftr" class="aw-input" value="${escHtml(ps.footerNote || '')}" />
          </div>
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'مقاس الورقة:' : 'Paper Size:'}</label>
            <select id="prt-size" class="aw-input">
              <option value="A4" ${ps.pageSize === 'A4' ? 'selected' : ''}>A4</option>
              <option value="A5" ${ps.pageSize === 'A5' ? 'selected' : ''}>A5</option>
              <option value="Letter" ${ps.pageSize === 'Letter' ? 'selected' : ''}>Letter</option>
            </select>
          </div>

          <div style="border:1px solid var(--border);border-radius:8px;padding:10px;display:grid;gap:8px;background:var(--bg-kpi);">
            <strong style="font-size:0.82rem;">🎨 ${isAr ? 'إدارة لوجو الورقة المطبوعة (إزالة لوجو البرنامج / إضافة لوجو الشركة):' : 'Print Sheet Logo Controls:'}</strong>
            <label style="font-size:0.83rem;color:#ef4444;font-weight:700;">
              <input id="prt-rm-prog-logo" type="checkbox" ${ps.removeProgramLogo ? 'checked' : ''} ${canLogo ? '' : 'disabled'} />
              ${isAr ? 'إزالة لوجو البرنامج من ورقة الطباعة' : 'Remove program logo from print sheet'}
            </label>
            <label style="font-size:0.83rem;color:#10b981;font-weight:700;">
              <input id="prt-show-custom-logo" type="checkbox" ${ps.showCustomPrintLogo ? 'checked' : ''} ${canLogo ? '' : 'disabled'} />
              ${isAr ? 'إظهار لوجو الشركة / المستخدم المخصص على الورقة' : 'Show custom company/user logo on print sheet'}
            </label>
            <input type="file" accept="image/*" class="aw-input" onchange="handlePrintLogoUpload(this)" ${canLogo ? '' : 'disabled'} />
            <input id="prt-custom-logo-src" type="hidden" value="${escHtml(activeCustomLogo)}" />
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <img id="prt-custom-logo-prev" src="${escHtml(activeCustomLogo || DEFAULT_AWADENO_LOGO_SVG)}" alt="Custom Print Logo" style="width:46px;height:46px;object-fit:contain;border-radius:8px;border:1px solid var(--border);background:var(--bg-card);" />
              <button type="button" class="aw-btn-sm aw-btn-danger" onclick="$('prt-custom-logo-src').value=''; $('prt-custom-logo-prev').src='${DEFAULT_AWADENO_LOGO_SVG}'; $('prt-show-custom-logo').checked=false;">${isAr ? 'مسح اللوجو المخصص' : 'Clear Custom Logo'}</button>
            </div>
          </div>

          <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:0.84rem;">
            <label><input id="prt-show-hdr" type="checkbox" ${ps.showHeader !== false ? 'checked' : ''} /> ${isAr ? 'إظهار الترويسة' : 'Show Header'}</label>
            <label><input id="prt-show-ftr" type="checkbox" ${ps.showFooter !== false ? 'checked' : ''} /> ${isAr ? 'إظهار التذييل' : 'Show Footer'}</label>
            <label><input id="prt-show-dt" type="checkbox" ${ps.showDate !== false ? 'checked' : ''} /> ${isAr ? 'إظهار تاريخ الطباعة' : 'Show Print Date'}</label>
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitPrintDesignModal()">${t('saveBtn')}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitPrintDesignModal = function () {
  AWADENO.printSettings = {
    companyName: ($('prt-cmp').value || '').trim() || 'AWADENO ERP',
    headerNote: ($('prt-hdr').value || '').trim(),
    footerNote: ($('prt-ftr').value || '').trim(),
    pageSize: $('prt-size').value || 'A4',
    removeProgramLogo: $('prt-rm-prog-logo') ? $('prt-rm-prog-logo').checked : false,
    showCustomPrintLogo: $('prt-show-custom-logo') ? $('prt-show-custom-logo').checked : false,
    customPrintLogoSrc: $('prt-custom-logo-src') ? $('prt-custom-logo-src').value : '',
    showHeader: $('prt-show-hdr').checked,
    showFooter: $('prt-show-ftr').checked,
    showDate: $('prt-show-dt').checked
  };
  safeSetStorage('awadeno_print_settings_v1', AWADENO.printSettings);
  closeAwadenoModal();
  if (AWADENO.regPage?.active) { closeRegistrationPage(); } else { renderApp(); }
};

window.triggerSystemPrint = function () {
  if (!guardAction('print', 'طباعة التقارير والوثائق')) return;
  window.print();
};


/* =========================================================
   PROFESSIONAL PROGRAM LOGO STUDIO (UPLOAD + PRESET + EMBED)
   ========================================================= */

const DEFAULT_AWADENO_LOGO_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0284c7"/><stop offset="55%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#10b981"/></linearGradient></defs><rect x="10" y="10" width="140" height="140" rx="34" fill="#0c1936" stroke="url(#g1)" stroke-width="6"/><path d="M44 114 L76 42 L88 42 L120 114 L103 114 L96 97 L68 97 L61 114 Z" fill="url(#g1)"/><polygon points="82,58 73,83 91,83" fill="#0c1936"/><circle cx="122" cy="40" r="8" fill="#10b981"/></svg>`)}`;

if (!AWADENO.logoSettings) {
  AWADENO.logoSettings = {
    src: DEFAULT_AWADENO_LOGO_SVG,
    brandName: 'AWADENO ERP',
    tagline: 'IFRS Accounting & Multi-Sector Suite',
    shape: 'rounded', // 'rounded' | 'circle' | 'square'
    showInSidebar: true,
    showInLogin: true,
    showInPrint: true
  };
}

try {
  const savedLogo = safeGetStorage('awadeno_logo_settings_v1', null);
  if (savedLogo && typeof savedLogo === 'object') {
    AWADENO.logoSettings = { ...AWADENO.logoSettings, ...savedLogo };
  }
} catch (_) {}

window.saveLogoSettings = function ({ src, brandName, tagline, shape, showInSidebar, showInLogin, showInPrint }) {
  if (!guardAction('settings_manage', 'إدارة وتصميم لوجو البرنامج')) return false;
  AWADENO.logoSettings = {
    src: src || AWADENO.logoSettings.src || DEFAULT_AWADENO_LOGO_SVG,
    brandName: String(brandName || '').trim() || 'AWADENO ERP',
    tagline: String(tagline || '').trim(),
    shape: shape || 'rounded',
    showInSidebar: Boolean(showInSidebar),
    showInLogin: Boolean(showInLogin),
    showInPrint: Boolean(showInPrint)
  };
  safeSetStorage('awadeno_logo_settings_v1', AWADENO.logoSettings);
  renderApp();
  return true;
};

window.handleLogoFileUpload = function (inputEl) {
  if (!guardAction('settings_manage', 'رفع لوجو البرنامج')) return;
  const file = inputEl?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (ev) {
    const dataUrl = String(ev.target?.result || '');
    if (!dataUrl) return;
    const prevEl = $('logo-preview-img');
    const hiddenSrcEl = $('logo-src-hidden');
    if (prevEl) prevEl.src = dataUrl;
    if (hiddenSrcEl) hiddenSrcEl.value = dataUrl;
  };
  reader.readAsDataURL(file);
};

window.applyPresetLogoStyle = function (presetKey) {
  const presets = {
    ifrs_blue: `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0369a1"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient></defs><rect x="10" y="10" width="140" height="140" rx="34" fill="#091329" stroke="url(#b)" stroke-width="6"/><path d="M44 114 L76 42 L88 42 L120 114 L103 114 L96 97 L68 97 L61 114 Z" fill="url(#b)"/><polygon points="82,58 73,83 91,83" fill="#091329"/></svg>`)}`,
    emerald_erp: `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><defs><linearGradient id="e" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#059669"/><stop offset="100%" stop-color="#34d399"/></linearGradient></defs><rect x="10" y="10" width="140" height="140" rx="34" fill="#06281e" stroke="url(#e)" stroke-width="6"/><path d="M44 114 L76 42 L88 42 L120 114 L103 114 L96 97 L68 97 L61 114 Z" fill="url(#e)"/><polygon points="82,58 73,83 91,83" fill="#06281e"/></svg>`)}`,
    royal_gold: `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><defs><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d97706"/><stop offset="100%" stop-color="#fbbf24"/></linearGradient></defs><rect x="10" y="10" width="140" height="140" rx="34" fill="#171108" stroke="url(#r)" stroke-width="6"/><path d="M44 114 L76 42 L88 42 L120 114 L103 114 L96 97 L68 97 L61 114 Z" fill="url(#r)"/><polygon points="82,58 73,83 91,83" fill="#171108"/></svg>`)}`
  };
  const chosen = presets[presetKey] || DEFAULT_AWADENO_LOGO_SVG;
  const prevEl = $('logo-preview-img');
  const hiddenSrcEl = $('logo-src-hidden');
  if (prevEl) prevEl.src = chosen;
  if (hiddenSrcEl) hiddenSrcEl.value = chosen;
};

function getLogoRadiusCss(shape) {
  if (shape === 'circle') return '50%';
  if (shape === 'square') return '6px';
  return '12px';
}

function renderProgramLogoStudioView() {
  const isAr = AWADENO.lang === 'ar';
  const ls = AWADENO.logoSettings || {};
  const canEdit = hasActionPermission('settings_manage');

  return `
    <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid var(--accent);">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <h2 style="margin:0 0 4px 0;">🎨 ${isAr ? 'استوديو تصميم وإضافة لوجو البرنامج' : 'Program Logo Studio'}</h2>
          <p style="margin:0;opacity:0.78;font-size:0.84rem;">${isAr ? 'ارفع لوجو مخصص (PNG / JPG / SVG) أو اختر هوية بصرية احترافية للعرض في القائمة الجانبية وصفحة الدخول وورقة الطباعة' : 'Upload a custom logo or pick a brand identity for sidebar, login & print sheets'}</p>
        </div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;">
      <div class="aw-card" style="padding:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;">
        <div style="font-size:0.82rem;opacity:0.75;">${isAr ? 'معاينة اللوجو الحالية' : 'Live Logo Preview'}</div>
        <img id="logo-preview-img" src="${escHtml(ls.src || DEFAULT_AWADENO_LOGO_SVG)}" alt="Logo" style="width:96px;height:96px;object-fit:contain;border-radius:${getLogoRadiusCss(ls.shape)};border:2px solid var(--border);padding:4px;background:var(--bg-kpi);" />
        <div style="font-size:1.1rem;font-weight:800;color:var(--accent);">${escHtml(ls.brandName || 'AWADENO ERP')}</div>
        <div style="font-size:0.82rem;opacity:0.8;">${escHtml(ls.tagline || '')}</div>
      </div>

      <div class="aw-card" style="padding:18px;display:grid;gap:11px;">
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'رفع ملف لوجو من الجهاز (PNG / JPG / SVG):' : 'Upload Logo File:'}</label>
          <input type="file" accept="image/*" class="aw-input" onchange="handleLogoFileUpload(this)" ${canEdit ? '' : 'disabled'} />
          <input id="logo-src-hidden" type="hidden" value="${escHtml(ls.src || DEFAULT_AWADENO_LOGO_SVG)}" />
        </div>

        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:5px;">${isAr ? 'قوالب لوجو جاهزة:' : 'Brand Presets:'}</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="aw-btn-sm" onclick="applyPresetLogoStyle('ifrs_blue')">💎 ${isAr ? 'أزرق سماوي احترافي' : 'Sky Blue'}</button>
            <button type="button" class="aw-btn-sm" onclick="applyPresetLogoStyle('emerald_erp')">🌿 ${isAr ? 'أخضر زمردي' : 'Emerald'}</button>
            <button type="button" class="aw-btn-sm" onclick="applyPresetLogoStyle('royal_gold')">👑 ${isAr ? 'ذهبي ملكي' : 'Royal Gold'}</button>
          </div>
        </div>

        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'اسم البرنامج / الشركة:' : 'Brand Name:'}</label>
          <input id="logo-brand-name" class="aw-input" value="${escHtml(ls.brandName || 'AWADENO ERP')}" ${canEdit ? '' : 'disabled'} />
        </div>

        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'الشعار اللفظي / الوصف المختصر:' : 'Tagline:'}</label>
          <input id="logo-tagline" class="aw-input" value="${escHtml(ls.tagline || '')}" ${canEdit ? '' : 'disabled'} />
        </div>

        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'شكل إطار اللوجو:' : 'Logo Frame Shape:'}</label>
          <select id="logo-shape" class="aw-input" ${canEdit ? '' : 'disabled'}>
            <option value="rounded" ${ls.shape === 'rounded' ? 'selected' : ''}>${isAr ? 'زوايا دائرية أنيقة' : 'Rounded'}</option>
            <option value="circle" ${ls.shape === 'circle' ? 'selected' : ''}>${isAr ? 'دائري كامل' : 'Circle'}</option>
            <option value="square" ${ls.shape === 'square' ? 'selected' : ''}>${isAr ? 'مربع حاد' : 'Square'}</option>
          </select>
        </div>

        <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:0.82rem;">
          <label><input id="logo-show-side" type="checkbox" ${ls.showInSidebar !== false ? 'checked' : ''} /> ${isAr ? 'القائمة الجانبية' : 'Sidebar'}</label>
          <label><input id="logo-show-login" type="checkbox" ${ls.showInLogin !== false ? 'checked' : ''} /> ${isAr ? 'شاشة الدخول' : 'Login'}</label>
          <label><input id="logo-show-print" type="checkbox" ${ls.showInPrint !== false ? 'checked' : ''} /> ${isAr ? 'ورقة الطباعة' : 'Print Sheet'}</label>
        </div>

        ${canEdit ? `
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
            <button type="button" class="aw-btn aw-btn-primary" onclick="saveLogoSettings({ src: $('logo-src-hidden').value, brandName: $('logo-brand-name').value, tagline: $('logo-tagline').value, shape: $('logo-shape').value, showInSidebar: $('logo-show-side').checked, showInLogin: $('logo-show-login').checked, showInPrint: $('logo-show-print').checked })">💾 ${isAr ? 'حفظ وتطبيق اللوجو' : 'Save Logo'}</button>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function renderApp() {
  const _rebuildNoticeToClear = AWADENO._postCodingRebuildNotice; if (_rebuildNoticeToClear) { setTimeout(() => { AWADENO._postCodingRebuildNotice = ''; }, 150); }
  if (AWADENO.regPage && AWADENO.regPage.active && typeof window.refreshRegLivePreview === 'function') {
    setTimeout(() => { try { window.refreshRegLivePreview(); } catch (_) {} }, 0);
  }
  const root = $('app') || document.body;
  const isRtl = AWADENO.lang === 'ar';
  document.documentElement.dir = isRtl ? 'rtl' : 'ltr';

  const baseCss = `
    <style>
      :root { ${getThemeCssVariables()} }
      * { box-sizing: border-box; }
      body { margin:0; font-family: 'Segoe UI', Tahoma, sans-serif; background:var(--bg-main); color:var(--text-main); }
      .aw-layout { display:flex; min-height:100vh; position:relative; }
      .aw-sidebar { width:260px; background:var(--bg-sidebar); border-inline-end:1px solid var(--border); padding:14px; flex-shrink:0; transition:0.2s ease; }
      .aw-sidebar.closed { display:none; }
      .aw-main { flex:1; min-width:0; padding:16px; }
      .aw-topbar { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; background:var(--bg-card); border:1px solid var(--border); border-radius:10px; padding:10px 14px; margin-bottom:14px; }
      .aw-nav-btn { width:100%; text-align:start; padding:10px 12px; margin-bottom:5px; border:none; border-radius:8px; background:transparent; color:var(--text-main); cursor:pointer; font-size:0.9rem; display:flex; align-items:center; gap:9px; }
      .aw-nav-btn.active { background:var(--accent); color:var(--accent-text); font-weight:700; }
      .aw-card { background:var(--bg-card); border:1px solid var(--border); border-radius:12px; color:var(--text-main); }
      .aw-kpi-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:12px; }
      .aw-kpi-card { background:var(--bg-kpi); border:1px solid var(--border); border-radius:10px; padding:13px; }
      .aw-kpi-label { font-size:0.8rem; color:var(--text-muted); }
      .aw-kpi-val { font-size:1.15rem; font-weight:800; margin-top:5px; }
      .aw-btn { padding:8px 13px; border-radius:8px; border:none; cursor:pointer; font-weight:600; font-size:0.85rem; }
      .aw-btn-primary { background:var(--accent); color:var(--accent-text); }
      .aw-btn-success { background:#10b981; color:#fff; }
      .aw-btn-danger { background:#ef4444; color:#fff; }
      .aw-btn-outline { background:transparent; border:1px solid var(--border); color:var(--text-main); }
      .aw-btn-sm { padding:5px 10px; border-radius:6px; border:1px solid var(--border); background:var(--bg-kpi); color:var(--text-main); cursor:pointer; font-size:0.8rem; }
      .aw-input { width:100%; padding:9px 11px; border-radius:8px; border:1px solid var(--border); background:var(--bg-input); color:var(--text-main); }
      .aw-table { width:100%; border-collapse:collapse; }
      .aw-table th, .aw-table td { padding:9px 10px; border-bottom:1px solid var(--border); text-align:start; white-space:nowrap; }
      .aw-table th { background:var(--bg-kpi); color:var(--text-muted); font-size:0.82rem; }
      .aw-print-header { display:none; }
      .aw-print-footer { display:none; }
      @media print {
        @page { size: ${AWADENO.printSettings?.pageSize || 'A4'}; margin: 12mm; }
        body { background:#ffffff !important; color:#0f172a !important; }
        .aw-sidebar, .aw-topbar, .aw-btn, .aw-btn-sm, .aw-no-print { display:none !important; }
        body.aw-printing-doc .aw-layout { display:none !important; }
        body.aw-printing-doc #awadeno-modal-root { position:static !important; display:block !important; background:#ffffff !important; }
        body.aw-printing-doc #awadeno-modal-root > div { position:static !important; background:#ffffff !important; padding:0 !important; display:block !important; }
        body.aw-printing-doc #awadeno-modal-root .aw-card { max-width:100% !important; max-height:none !important; overflow:visible !important; border:none !important; padding:0 !important; }
        .aw-print-page-break { page-break-before: always; break-before: page; margin-top: 18px; }
        .aw-main { padding:0 !important; margin:0 !important; width:100% !important; }
        .aw-card, .aw-kpi-card { background:#ffffff !important; color:#0f172a !important; border:1px solid #cbd5e1 !important; box-shadow:none !important; break-inside:avoid; }
        .aw-table th { background:#f1f5f9 !important; color:#0f172a !important; }
        .aw-print-header { display:${AWADENO.printSettings?.showHeader !== false ? 'flex' : 'none'} !important; justify-content:space-between; align-items:center; border-bottom:2px solid #0f172a; padding-bottom:8px; margin-bottom:12px; }
        .aw-print-footer { display:${AWADENO.printSettings?.showFooter !== false ? 'flex' : 'none'} !important; justify-content:space-between; align-items:center; border-top:1px solid #94a3b8; padding-top:8px; margin-top:14px; font-size:0.78rem; color:#475569; }
      }
      @media (max-width: 768px) {
        .aw-sidebar { position:fixed; inset-block:0; inset-inline-start:0; z-index:900; height:100vh; overflow-y:auto; box-shadow:0 10px 30px rgba(0,0,0,0.45); }
        .aw-main { padding:12px; width:100%; }
      }
    </style>
  `;

  if (!AWADENO.user) {
    root.innerHTML = `${baseCss}${renderLoginScreen()}`;
    bindLoginEvents();
    return;
  }

  if (AWADENO.regPage && AWADENO.regPage.active) {
    root.innerHTML = `${baseCss}<div style="min-height:100vh;padding:16px 20px;max-width:1440px;margin:0 auto;">${renderRegistrationPageView()}</div>`;
    return;
  }
  let contentHtml = '';
  if (false) {
    contentHtml = renderRegistrationPageView();
  } else {
  switch (AWADENO.currentTab) {
    case 'ai_copilot': contentHtml = renderAiCopilotView(); break;
    case 'treasury': contentHtml = renderTreasuryView(); break;
    case 'accounts': contentHtml = renderGeneralLedgerModule(); break;
    case 'sales': contentHtml = renderCommercialDomainView('SALES'); break;
    case 'purchases': contentHtml = renderCommercialDomainView('PURCHASES'); break;
    case 'inventory': contentHtml = renderInventoryModule(); break;
    case 'manufacturing': contentHtml = renderManufacturingView(); break;
    case 'contracting': contentHtml = renderContractingView(); break;
    case 'import_export': contentHtml = renderCommercialDomainView('PURCHASES'); break;
    case 'services': contentHtml = renderCommercialDomainView('SALES'); break;
    case 'activity_settings': contentHtml = renderActivitySettingsView(); break;
    case 'hospitals': contentHtml = renderExpandedSectorView('hospitals'); break;
    case 'pharmacies': contentHtml = renderExpandedSectorView('pharmacies'); break;
    case 'shops': contentHtml = renderExpandedSectorView('shops'); break;
    case 'malls': contentHtml = renderExpandedSectorView('malls'); break;
    case 'partners': contentHtml = renderPartnersDirectoryView(); break;
    case 'tax': contentHtml = renderTaxSummaryView(); break;
    case 'reports': contentHtml = renderUnifiedReportsHub(); break;
    case 'settings': contentHtml = renderSettingsView(); break;
    case 'item_card': contentHtml = renderItemCardReportView(); break;
    case 'stagnant': contentHtml = renderStagnantItemsReportView(); break;
    case 'turnover': contentHtml = renderTurnoverReportView(); break;
    case 'stock_ledger': contentHtml = renderComprehensiveStockLedgerView(); break;
    case 'sales_rank': contentHtml = renderSalesRankingsReportView(); break;
    case 'profitability': contentHtml = renderItemsProfitabilityReportView(); break;
    case 'cost_centers': contentHtml = renderCostCentersAndDeptsView(); break;
    case 'logo_studio': contentHtml = renderProgramLogoStudioView(); break;
    case 'permissions': contentHtml = renderPermissionsView(); break;
    default: contentHtml = renderDashboardSummary(); break;
  }
  }

  const STANDALONE_TABS = [
    { id: 'item_card', icon: '📋', ar: 'حركة صنف تفصيلي', en: 'Item Movement Card' },
    { id: 'stagnant', icon: '🧊', ar: 'رواكد المخازن', en: 'Stagnant Items' },
    { id: 'turnover', icon: '🔄', ar: 'معدل دوران الأصناف', en: 'Inventory Turnover' },
    { id: 'stock_ledger', icon: '📦', ar: 'حركات المخازن الشاملة', en: 'Full Stock Ledger' },
    { id: 'permissions', icon: '🔐', ar: 'المستخدمون والصلاحيات', en: 'Users & Permissions' }
  ];
  const activeMod = [...MODULES, ...STANDALONE_TABS].find((m) => m.id === AWADENO.currentTab) || MODULES[0];

  root.innerHTML = `
    ${baseCss}
    <div class="aw-layout">
      <aside class="aw-sidebar ${AWADENO.sidebarOpen ? '' : 'closed'}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid var(--border);">
          <div>
            <div style="display:flex;align-items:center;gap:8px;">
              ${AWADENO.logoSettings?.showInSidebar !== false ? `<img src="${escHtml(AWADENO.logoSettings?.src || DEFAULT_AWADENO_LOGO_SVG)}" alt="Logo" style="width:36px;height:36px;object-fit:contain;border-radius:${getLogoRadiusCss(AWADENO.logoSettings?.shape)};flex-shrink:0;" />` : ''}
              <div style="font-size:1.05rem;font-weight:800;color:var(--accent);">${escHtml(AWADENO.logoSettings?.brandName || 'AWADENO ERP')}</div>
            </div>
            <div style="font-size:0.74rem;opacity:0.8;">${escHtml(AWADENO.user.name || AWADENO.user.email)}</div>
          </div>
          <button type="button" class="aw-btn-sm" onclick="toggleSidebarDrawer()">✕</button>
        </div>
        ${[...MODULES, { id: 'permissions', icon: '🔐', ar: 'المستخدمون والصلاحيات', en: 'Users & Permissions' }].filter((m) => hasModulePermission(m.id)).map((m) => `
          <button type="button" class="aw-nav-btn ${AWADENO.currentTab === m.id ? 'active' : ''}" onclick="switchMainTab('${m.id}')">
            <span>${m.icon}</span>
            <span>${AWADENO.lang === 'ar' ? m.ar : m.en}</span>
          </button>
        `).join('')}
        <button type="button" class="aw-btn aw-btn-danger" style="width:100%;margin-top:14px;" onclick="performLogout()">
          🚪 ${t('logoutBtn')}
        </button>
      </aside>

      <main class="aw-main">
        <div class="aw-topbar">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="aw-btn-sm" onclick="toggleSidebarDrawer()">☰</button>
            <strong style="font-size:0.93rem;">${activeMod.icon} ${AWADENO.lang === 'ar' ? activeMod.ar : activeMod.en}</strong>
            ${(AWADENO.currentTab !== 'dashboard' || (AWADENO.regPage && AWADENO.regPage.active)) ? `
              <button type="button" class="aw-btn-sm" onclick="goBackTab()">← ${AWADENO.lang === 'ar' ? 'رجوع' : 'Back'}</button>
              <button type="button" class="aw-btn-sm aw-btn-danger" onclick="closeCurrentTabToDashboard()">✕ ${AWADENO.lang === 'ar' ? 'إغلاق' : 'Close'}</button>
            ` : ''}
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span style="padding:4px 9px;border-radius:6px;font-size:0.76rem;font-weight:700;background:${(typeof navigator !== 'undefined' && navigator.onLine) ? 'rgba(16,185,129,0.16)' : 'rgba(245,158,11,0.18)'};color:${(typeof navigator !== 'undefined' && navigator.onLine) ? '#10b981' : '#f59e0b'};">
              ${(typeof navigator !== 'undefined' && navigator.onLine) ? (AWADENO.lang === 'ar' ? '🟢 متصل' : '🟢 Online') : (AWADENO.lang === 'ar' ? '🟡 أوف لاين' : '🟡 Offline')}
            </span>
            <button type="button" class="aw-btn-sm" onclick="toggleThemeMode()">${AWADENO.theme === 'sky' ? '🌙 ' + t('darkTheme') : '☀️ ' + t('skyTheme')}</button>
            <button type="button" class="aw-btn-sm" onclick="toggleLangMode()">${AWADENO.lang === 'ar' ? 'EN' : 'عربي'}</button>
            ${hasActionPermission('print') ? `<button type="button" class="aw-btn-sm" onclick="triggerSystemPrint()">🖨️ ${AWADENO.lang === 'ar' ? 'طباعة' : 'Print'}</button>` : ''}
            ${hasActionPermission('settings_manage') ? `<button type="button" class="aw-btn-sm" onclick="openPrintDesignModal()">📄 ${AWADENO.lang === 'ar' ? 'شكل الطباعة' : 'Print Layout'}</button>` : ''}
            <button type="button" class="aw-btn-sm aw-btn-danger" onclick="performLogout()">🚪 ${t('logoutBtn')}</button>
          </div>
        </div>
        <div class="aw-print-header">
          <div>
            <div style="display:flex;align-items:center;gap:10px;">
              ${(!AWADENO.printSettings?.removeProgramLogo && AWADENO.logoSettings?.showInPrint !== false) ? `<img src="${escHtml(AWADENO.logoSettings?.src || DEFAULT_AWADENO_LOGO_SVG)}" alt="Program Logo" style="width:44px;height:44px;object-fit:contain;border-radius:${getLogoRadiusCss(AWADENO.logoSettings?.shape)};" />` : ''}
              ${(AWADENO.printSettings?.showCustomPrintLogo && AWADENO.printSettings?.customPrintLogoSrc) ? `<img src="${escHtml(AWADENO.printSettings.customPrintLogoSrc)}" alt="Company Logo" style="width:48px;height:48px;object-fit:contain;border-radius:8px;" />` : ''}
              <div style="font-size:1.15rem;font-weight:800;">${escHtml(AWADENO.printSettings?.companyName || AWADENO.logoSettings?.brandName || 'AWADENO ERP')}</div>
            </div>
            <div style="font-size:0.82rem;opacity:0.8;">${escHtml(AWADENO.printSettings?.headerNote || '')}</div>
          </div>
          <div style="text-align:end;font-size:0.82rem;">
            <div><strong>${activeMod.icon} ${escHtml(AWADENO.lang === 'ar' ? activeMod.ar : activeMod.en)}</strong></div>
            ${AWADENO.printSettings?.showDate !== false ? `<div>${new Date().toLocaleDateString(AWADENO.lang === 'ar' ? 'ar-EG' : 'en-US')}</div>` : ''}
          </div>
        </div>
        ${contentHtml}
        <div class="aw-print-footer">
          <span>${escHtml(AWADENO.printSettings?.footerNote || 'AWADENO ERP')}</span>
          <span>${escHtml(AWADENO.user?.name || AWADENO.user?.email || '')}</span>
        </div>
      </main>
    </div>
  `;
}

document.addEventListener('click', (e) => {
  const actionEl = e.target.closest('[data-aw-action]');
  if (!actionEl) return;
  const act = actionEl.getAttribute('data-aw-action');
  if (act === 'toggle-theme') {
    e.preventDefault();
    window.toggleThemeMode();
  } else if (act === 'toggle-lang') {
    e.preventDefault();
    window.toggleLangMode();
  }
});

const AUTO_LOGOUT_DELAY_MS = 15 * 60 * 1000;
const LAST_LEFT_KEY = 'awadeno_last_left_at_v12';

loadSystemUsers();
loadSession();
try {
  const savedPending = safeGetStorage('awadeno_pending_sync_v1', null);
  if (savedPending && typeof savedPending === 'object') {
    AWADENO.offlineState.pendingSyncCount = Number(savedPending.count || (savedPending.pending ? 1 : 0));
  }
  window.registerAwadenoServiceWorker();
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    window.flushOfflineSyncQueueWhenOnline();
  }
} catch (_) {}

try {
  const lastLeftAt = Number(localStorage.getItem(LAST_LEFT_KEY) || 0);
  if (AWADENO.user && lastLeftAt > 0 && (Date.now() - lastLeftAt) >= AUTO_LOGOUT_DELAY_MS) {
    AWADENO.user = null;
    localStorage.removeItem(STORAGE_KEYS.session);
    if (supabaseClient?.auth?.signOut) {
      supabaseClient.auth.signOut().catch(() => {});
    }
  }
  localStorage.removeItem(LAST_LEFT_KEY);
} catch (_) {}

let autoLogoutTimer = null;
function triggerAutoLogoutNow() {
  if (!AWADENO.user) return;
  try {
    if (supabaseClient?.auth?.signOut) {
      supabaseClient.auth.signOut().catch(() => {});
    }
  } catch (_) {}
  AWADENO.user = null;
  AWADENO.loginError = '';
  try {
    localStorage.removeItem(STORAGE_KEYS.session);
    localStorage.removeItem(LAST_LEFT_KEY);
  } catch (_) {}
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && AWADENO.user) {
    try { localStorage.setItem(LAST_LEFT_KEY, String(Date.now())); } catch (_) {}
    clearTimeout(autoLogoutTimer);
    autoLogoutTimer = setTimeout(() => {
      if (document.hidden && AWADENO.user) {
        triggerAutoLogoutNow();
        renderApp();
      }
    }, AUTO_LOGOUT_DELAY_MS);
  } else if (!document.hidden) {
    clearTimeout(autoLogoutTimer);
    try {
      const lastLeftAt = Number(localStorage.getItem(LAST_LEFT_KEY) || 0);
      localStorage.removeItem(LAST_LEFT_KEY);
      if (AWADENO.user && lastLeftAt > 0 && (Date.now() - lastLeftAt) >= AUTO_LOGOUT_DELAY_MS) {
        triggerAutoLogoutNow();
        renderApp();
      }
    } catch (_) {}
  }
});

window.addEventListener('pagehide', () => {
  if (AWADENO.user) {
    try { localStorage.setItem(LAST_LEFT_KEY, String(Date.now())); } catch (_) {}
  }
});

window.addEventListener('beforeunload', () => {
  if (AWADENO.user) {
    try { localStorage.setItem(LAST_LEFT_KEY, String(Date.now())); } catch (_) {}
  }
});

try { const sp = safeGetStorage('awadeno_print_settings_v1', null); if (sp && typeof sp === 'object') AWADENO.printSettings = { ...AWADENO.printSettings, ...sp }; } catch (_) {}
try {
  loadLocalData();
  pullSnapshotFromSupabase(false);
} catch (err) {
  console.error('AWADENO init error:', err);
}
const safeRender = () => {
  try {
    renderApp();
  } catch (err) {
    console.error('AWADENO render error:', err);
    const root = document.getElementById('app') || document.body;
    if (root) {
      root.innerHTML = `<div style="padding:20px;font-family:sans-serif;direction:rtl;color:#991b1b;background:#fef2f2;border:1px solid #fecaca;margin:16px;border-radius:10px;">
        <h3>⚠️ خطأ أثناء رسم الواجهة</h3>
        <pre style="white-space:pre-wrap;font-size:0.85rem;">${escHtml(err?.message || String(err))}</pre>
      </div>`;
    }
  }
};
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', safeRender);
} else {
  safeRender();
}


window.AWADENO = AWADENO;
window.renderApp = renderApp;
window.$ = $;
window.extractAccountCodeFromInput = extractAccountCodeFromInput;

document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-aw-fin-type], [data-aw-wh-type], [data-aw-fin-detail], [data-aw-bs-detail], [data-aw-inc-detail], [data-aw-stk-detail], [data-aw-clear-ai], [data-aw-nav-target]');
  if (!target) return;

  e.preventDefault();
  e.stopPropagation();

  if (target.hasAttribute('data-aw-fin-type')) {
    AWADENO.subTabs.financialReportType = target.getAttribute('data-aw-fin-type');
    AWADENO.subTabs.reports = 'financial_reports';
    renderApp();
    return;
  }
  if (target.hasAttribute('data-aw-wh-type')) {
    AWADENO.subTabs.warehouseReportType = target.getAttribute('data-aw-wh-type');
    AWADENO.subTabs.reports = 'warehouse_reports';
    renderApp();
    return;
  }
  if (target.hasAttribute('data-aw-fin-detail')) {
    const mode = target.getAttribute('data-aw-fin-detail');
    AWADENO.financialReportMode = mode;
    AWADENO.incomeFilters.detailLevel = mode;
    renderApp();
    return;
  }
  if (target.hasAttribute('data-aw-bs-detail')) {
    AWADENO.financialReportMode = target.getAttribute('data-aw-bs-detail');
    renderApp();
    return;
  }
  if (target.hasAttribute('data-aw-inc-detail')) {
    AWADENO.incomeFilters.detailLevel = target.getAttribute('data-aw-inc-detail');
    renderApp();
    return;
  }
  if (target.hasAttribute('data-aw-stk-detail')) {
    AWADENO.stockLedgerFilters.mode = target.getAttribute('data-aw-stk-detail');
    renderApp();
    return;
  }
  if (target.hasAttribute('data-aw-mfg-tab')) {
    AWADENO.manufacturing.activeSubTab = target.getAttribute('data-aw-mfg-tab');
    renderApp();
    return;
  }
  if (target.hasAttribute('data-aw-clear-ai')) {
    AWADENO.aiMessages = [];
    renderApp();
    return;
  }
  if (target.hasAttribute('data-aw-nav-target')) {
    const spec = target.getAttribute('data-aw-nav-target');
    if (spec === 'accounts:income_stmt') {
      AWADENO.currentTab = 'accounts';
      AWADENO.subTabs.accounts = 'income_stmt';
    } else if (spec === 'reports:item_card') {
      AWADENO.currentTab = 'reports';
      AWADENO.subTabs.reports = 'warehouse_reports';
      AWADENO.subTabs.warehouseReportType = 'item_card';
    } else if (spec === 'reports:stagnant') {
      AWADENO.currentTab = 'reports';
      AWADENO.subTabs.reports = 'warehouse_reports';
      AWADENO.subTabs.warehouseReportType = 'stagnant';
    } else if (spec === 'reports:stock_ledger') {
      AWADENO.currentTab = 'reports';
      AWADENO.subTabs.reports = 'warehouse_reports';
      AWADENO.subTabs.warehouseReportType = 'all_stock';
    } else if (spec === 'reports:turnover') {
      AWADENO.currentTab = 'reports';
      AWADENO.subTabs.reports = 'warehouse_reports';
      AWADENO.subTabs.warehouseReportType = 'turnover';
    }
    renderApp();
  }
}, true);

/* =========================================================
   UNIFIED CODING LINKS, EDITABLE CODES, COST CENTERS,
   LIVE TYPE-AHEAD SEARCH & INVOICE + JOURNAL PRINT SYSTEM
   ========================================================= */

if (!AWADENO.codingFilterState) {
  AWADENO.codingFilterState = {
    query: '',
    warehouseId: 'ALL',
    costCenterId: 'ALL',
    departmentId: 'ALL',
    partnerId: 'ALL'
  };
}

function ensureLinkedGlAccount({ parentCode = '', preferredCode = '', nameAr = '', nameEn = '', category = 'ASSET', normalBalance = 'DEBIT' }) {
  const cleanNameAr = String(nameAr || '').trim();
  if (!cleanNameAr) return '';
  const existingByName = AWADENO.accounts.find((a) => String(a.name_ar || '').trim().toLowerCase() === cleanNameAr.toLowerCase());
  if (existingByName) return String(existingByName.code);

  let targetCode = String(preferredCode || '').trim() || suggestNextChildCode(parentCode);
  while (AWADENO.accounts.some((a) => String(a.code).toLowerCase() === targetCode.toLowerCase())) {
    targetCode = suggestNextChildCode(parentCode);
  }
  const parentAcc = parentCode ? AWADENO.accounts.find((a) => String(a.code) === String(parentCode)) : null;
  AWADENO.accounts.push({
    code: targetCode,
    name_ar: cleanNameAr,
    name_en: String(nameEn || cleanNameAr).trim(),
    category: parentAcc ? parentAcc.category : category,
    sub_category: parentAcc ? parentAcc.sub_category : 'CURRENT_ASSET',
    cash_flow_type: 'OPERATING',
    normal_balance: parentAcc ? parentAcc.normal_balance : normalBalance,
    opening_balance: 0,
    is_cash_bank: false,
    parentCode: String(parentCode || '')
  });
  return targetCode;
}

function getCostCenterName(ccId) {
  if (!ccId || ccId === 'ALL') return AWADENO.lang === 'ar' ? 'الكل' : 'All';
  const cc = (AWADENO.costCenters || []).find((c) => c.id === ccId || c.code === ccId);
  return cc ? `${cc.code} - ${cc.name}` : ccId;
}

function getDepartmentName(deptIdOrCode) {
  if (!deptIdOrCode || deptIdOrCode === 'ALL') return AWADENO.lang === 'ar' ? 'الكل' : 'All';
  const dp = (AWADENO.departments || []).find((d) => d.id === deptIdOrCode || d.code === deptIdOrCode);
  return dp ? `${dp.code} - ${dp.name}` : deptIdOrCode;
}

function getLinkedCodingSummary(record) {
  const parts = [];
  if (record?.glAccountCode) parts.push(`GL: ${getAccountName(record.glAccountCode)}`);
  if (record?.warehouseId) parts.push(`WH: ${getWarehouseName(record.warehouseId)}`);
  if (record?.entityId) parts.push(`Partner: ${getPartnerName(record.entityId)}`);
  if (record?.departmentId || record?.deptCode) parts.push(`Dept: ${getDepartmentName(record.departmentId || record.deptCode)}`);
  if (record?.costCenterId) parts.push(`CC: ${getCostCenterName(record.costCenterId)}`);
  return parts.join(' | ');
}

// Editable COA account code & metadata

function isDescendantAccount(candidateParentCode, targetAccountCode) {
  const target = String(targetAccountCode || '').trim();
  let curCode = String(candidateParentCode || '').trim();
  const seen = new Set();
  while (curCode && !seen.has(curCode)) {
    if (curCode === target) return true;
    seen.add(curCode);
    const node = AWADENO.accounts.find((a) => String(a.code) === curCode);
    curCode = node ? String(node.parentCode || '').trim() : '';
  }
  return false;
}

window.openMoveCoaAccountModal = function (code) {
  if (!guardAction('move_coa_account', 'نقل وتحريك الحساب في دليل الحسابات')) return;
  const acc = AWADENO.accounts.find((a) => String(a.code) === String(code));
  if (!acc) return;
  const isAr = AWADENO.lang === 'ar';
  const currentParent = acc.parentCode ? AWADENO.accounts.find((p) => String(p.code) === String(acc.parentCode)) : null;

  const eligibleParents = [...AWADENO.accounts]
    .filter((x) => String(x.code) !== String(acc.code) && !isDescendantAccount(x.code, acc.code))
    .sort((a, b) => String(a.code).localeCompare(String(b.code)));

  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:520px;max-height:92vh;overflow-y:auto;padding:20px;border-top:4px solid #10b981;">
        <h3 style="margin:0 0 8px 0;">🔀 ${isAr ? 'نقل / تحريك حساب داخل شجرة الحسابات' : 'Move / Re-parent Account in COA Tree'}</h3>
        <div style="padding:10px 12px;border-radius:8px;background:var(--bg-kpi);margin-bottom:12px;font-size:0.83rem;display:grid;gap:4px;">
          <div><strong>${isAr ? 'الحساب المراد نقله:' : 'Account to Move:'}</strong> ${escHtml(acc.code)} — ${escHtml(isAr ? acc.name_ar : acc.name_en)}</div>
          <div><strong>${isAr ? 'الموقع الحالي:' : 'Current Parent:'}</strong> ${escHtml(currentParent ? getAccountPathLabel(currentParent.code) : (isAr ? 'حساب رئيسي (Root)' : 'Root Account'))}</div>
        </div>

        <div style="display:grid;gap:12px;">
          <div>
            <label style="display:block;font-size:0.8rem;font-weight:700;margin-bottom:4px;">${isAr ? 'اختر الحساب الأب الجديد (الوجهة في الشجرة):' : 'Select New Parent Account (Destination):'}</label>
            <select id="move-acc-parent" class="aw-input" onchange="if($('move-acc-auto-recode')?.checked){$('move-acc-new-code').value=suggestNextChildCode(this.value);}">
              <option value="" ${!acc.parentCode ? 'selected' : ''}>${isAr ? '🌳 نقل إلى المستوى الرئيسي (بدون أب)' : '🌳 Move to Root Level (No Parent)'}</option>
              ${eligibleParents.map((p) => {
                const d = getAccountDepth(p.code);
                const pad = d > 0 ? ('　'.repeat(d) + '└── ') : '🌳 ';
                return `<option value="${escHtml(p.code)}" ${String(acc.parentCode || '') === String(p.code) ? 'selected' : ''}>${pad}${escHtml(p.code)} — ${escHtml(isAr ? p.name_ar : p.name_en)}</option>`;
              }).join('')}
            </select>
          </div>

          <div style="padding:10px 12px;border-radius:8px;border:1px solid var(--border);display:grid;gap:8px;">
            <label style="font-size:0.82rem;font-weight:700;cursor:pointer;">
              <input id="move-acc-auto-recode" type="checkbox" onchange="if(this.checked){$('move-acc-new-code').value=suggestNextChildCode($('move-acc-parent').value);}else{$('move-acc-new-code').value='${escHtml(acc.code)}';}" />
              ${isAr ? 'توليد كود تسلسلي جديد تلقائيًا تحت الفرع الجديد (مع ترحيل كافة القيود والسندات للكود الجديد)' : 'Auto-generate sequential code under new parent (updates all journals & vouchers)'}
            </label>
            <div>
              <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'كود الحساب بعد النقل (يمكنك الإبقاء على الكود الحالي أو تعديله):' : 'Account Code After Move:'}</label>
              <input id="move-acc-new-code" class="aw-input" value="${escHtml(acc.code)}" />
            </div>
          </div>

          <label style="font-size:0.82rem;">
            <input id="move-acc-inherit-nature" type="checkbox" checked />
            ${isAr ? 'مواءمة التصنيف والطبيعة المحاسبية (مدين/دائن) مع الحساب الأب الجديد تلقائيًا' : 'Align account category & normal balance (Debit/Credit) with new parent'}
          </label>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-success" onclick="submitMoveCoaAccount('${escHtml(acc.code)}')">🔀 ${isAr ? 'تأكيد نقل الحساب' : 'Confirm Move'}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitMoveCoaAccount = function (oldCode) {
  if (!guardAction('move_coa_account', 'نقل وتحريك الحساب في دليل الحسابات')) return;
  const isAr = AWADENO.lang === 'ar';
  const idx = AWADENO.accounts.findIndex((a) => String(a.code) === String(oldCode));
  if (idx < 0) return;

  const newParentCode = String($('move-acc-parent')?.value || '').trim();
  const newCode = String($('move-acc-new-code')?.value || '').trim() || String(oldCode);
  const inheritNature = $('move-acc-inherit-nature') ? Boolean($('move-acc-inherit-nature').checked) : true;

  if (newParentCode === String(oldCode) || isDescendantAccount(newParentCode, oldCode)) {
    return alert(isAr ? '⛔ لا يمكن نقل الحساب تحت نفسه أو تحت أحد فروعه.' : '⛔ Cannot move an account under itself or its own sub-branch.');
  }
  if (newCode !== String(oldCode) && AWADENO.accounts.some((a) => String(a.code).toLowerCase() === newCode.toLowerCase())) {
    return alert(isAr ? '⚠️ الكود الجديد مستخدم بالفعل لحساب آخر.' : '⚠️ New account code is already in use.');
  }

  const prev = AWADENO.accounts[idx];
  const oldParentLabel = prev.parentCode ? getAccountName(prev.parentCode) : (isAr ? 'رئيسي' : 'Root');
  const newParentAcc = newParentCode ? AWADENO.accounts.find((p) => String(p.code) === newParentCode) : null;
  const newParentLabel = newParentAcc ? getAccountName(newParentAcc.code) : (isAr ? 'رئيسي' : 'Root');

  AWADENO.accounts[idx] = {
    ...prev,
    code: newCode,
    parentCode: newParentCode,
    category: (inheritNature && newParentAcc) ? newParentAcc.category : prev.category,
    sub_category: (inheritNature && newParentAcc) ? newParentAcc.sub_category : prev.sub_category,
    normal_balance: (inheritNature && newParentAcc) ? newParentAcc.normal_balance : prev.normal_balance
  };

  if (newCode !== String(oldCode)) {
    AWADENO.accounts.forEach((a) => {
      if (String(a.parentCode || '') === String(oldCode)) a.parentCode = newCode;
    });
    AWADENO.journalEntries.forEach((je) => {
      je.lines.forEach((l) => {
        if (String(l.accountCode) === String(oldCode)) l.accountCode = newCode;
      });
    });
    AWADENO.cashVouchers.forEach((v) => {
      if (String(v.treasuryAccount) === String(oldCode)) v.treasuryAccount = newCode;
      if (String(v.contraAccount) === String(oldCode)) v.contraAccount = newCode;
      if (Array.isArray(v.vchLines)) {
        v.vchLines.forEach((vl) => {
          if (String(vl.contraAccount) === String(oldCode)) vl.contraAccount = newCode;
        });
      }
    });
    (AWADENO.entities || []).forEach((e) => {
      if (String(e.glAccountCode || '') === String(oldCode)) e.glAccountCode = newCode;
    });
    (AWADENO.warehouses || []).forEach((w) => {
      if (String(w.glAccountCode || '') === String(oldCode)) w.glAccountCode = newCode;
    });
    if (String(AWADENO.statementFilters?.accountCode || '') === String(oldCode)) {
      AWADENO.statementFilters.accountCode = newCode;
    }
  }

  if (newParentCode && AWADENO.coaState?.collapsedParents) {
    delete AWADENO.coaState.collapsedParents[newParentCode];
  }

  if (typeof recordRoleAudit === 'function') {
    recordRoleAudit({
      actionType: 'MOVE_COA_ACCOUNT',
      targetUser: `${newCode} - ${prev.name_ar}`,
      details: `Moved from [${oldParentLabel}] to [${newParentLabel}] (Code: ${oldCode} -> ${newCode})`
    });
    persistSystemUsers();
  }

  persistAllData();
  closeAwadenoModal();
  renderApp();
};

window.moveCoaAccountQuickStep = function (code, direction) {
  if (!guardAction('move_coa_account', 'تحريك الحساب في دليل الحسابات')) return;
  const acc = AWADENO.accounts.find((a) => String(a.code) === String(code));
  if (!acc) return;

  if (direction === 'OUTDENT') {
    if (!acc.parentCode) return;
    const parent = AWADENO.accounts.find((p) => String(p.code) === String(acc.parentCode));
    acc.parentCode = parent ? String(parent.parentCode || '') : '';
    persistAllData();
    renderApp();
    return;
  }

  if (direction === 'INDENT') {
    const siblings = [...AWADENO.accounts]
      .filter((a) => String(a.parentCode || '') === String(acc.parentCode || ''))
      .sort((a, b) => String(a.code).localeCompare(String(b.code)));
    const myIdx = siblings.findIndex((s) => String(s.code) === String(acc.code));
    if (myIdx <= 0) {
      return alert(AWADENO.lang === 'ar'
        ? 'استخدم زر (🔀 نقل) لاختيار أي حساب أب في الشجرة.'
        : 'Use the (🔀 Move) button to choose any parent account in the tree.');
    }
    const prevSibling = siblings[myIdx - 1];
    acc.parentCode = String(prevSibling.code);
    if (AWADENO.coaState?.collapsedParents) {
      delete AWADENO.coaState.collapsedParents[String(prevSibling.code)];
    }
    persistAllData();
    renderApp();
  }
};

window.editCoaAccountModal = function (code) {
  if (!guardAction('edit', 'تعديل تكويد الحساب')) return;
  const acc = AWADENO.accounts.find((a) => String(a.code) === String(code));
  if (!acc) return;
  const isAr = AWADENO.lang === 'ar';
  const sortedAccs = [...AWADENO.accounts].sort((a, b) => String(a.code).localeCompare(String(b.code)));
  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:500px;max-height:90vh;overflow-y:auto;padding:18px;">
        <h3 style="margin:0 0 12px 0;">✏️ ${isAr ? `تعديل تكويد الحساب (${escHtml(acc.code)})` : `Edit Account Code (${escHtml(acc.code)})`}</h3>
        <div style="display:grid;gap:10px;">
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'كود الحساب (يمكن تعديله مع تحديث القيود المرتبطة):' : 'Account Code (updates linked entries):'}</label>
            <input id="edit-acc-code" class="aw-input" value="${escHtml(acc.code)}" />
          </div>
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'اسم الحساب بالعربية:' : 'Arabic Name:'}</label>
            <input id="edit-acc-ar" class="aw-input" value="${escHtml(acc.name_ar || '')}" />
          </div>
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'اسم الحساب بالإنجليزية:' : 'English Name:'}</label>
            <input id="edit-acc-en" class="aw-input" value="${escHtml(acc.name_en || '')}" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'نوع الحساب / التصنيف:' : 'Account Type / Category:'}</label>
              <select id="edit-acc-category" class="aw-input">
                <option value="ASSET" ${String(acc.category || 'ASSET').toUpperCase() === 'ASSET' ? 'selected' : ''}>${isAr ? 'أصول' : 'Assets'}</option>
                <option value="LIABILITY" ${String(acc.category).toUpperCase() === 'LIABILITY' ? 'selected' : ''}>${isAr ? 'التزامات' : 'Liabilities'}</option>
                <option value="EQUITY" ${String(acc.category).toUpperCase() === 'EQUITY' ? 'selected' : ''}>${isAr ? 'حقوق ملكية' : 'Equity'}</option>
                <option value="REVENUE" ${String(acc.category).toUpperCase() === 'REVENUE' ? 'selected' : ''}>${isAr ? 'إيرادات' : 'Revenue'}</option>
                <option value="EXPENSE" ${String(acc.category).toUpperCase() === 'EXPENSE' ? 'selected' : ''}>${isAr ? 'مصروفات' : 'Expenses'}</option>
              </select>
            </div>
            <div>
              <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'الرصيد الطبيعي:' : 'Normal Balance:'}</label>
              <select id="edit-acc-normal" class="aw-input">
                <option value="DEBIT" ${acc.normal_balance === 'DEBIT' ? 'selected' : ''}>${isAr ? 'مدين' : 'Debit'}</option>
                <option value="CREDIT" ${acc.normal_balance === 'CREDIT' ? 'selected' : ''}>${isAr ? 'دائن' : 'Credit'}</option>
              </select>
            </div>
          </div>
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'الحساب الأب:' : 'Parent Account:'}</label>
            <select id="edit-acc-parent" class="aw-input">
              <option value="">${isAr ? '— بدون حساب أب (رئيسي) —' : '— Root (No Parent) —'}</option>
              ${sortedAccs.filter((x) => String(x.code) !== String(acc.code)).map((x) => `<option value="${escHtml(x.code)}" ${String(acc.parentCode || '') === String(x.code) ? 'selected' : ''}>${escHtml(x.code)} — ${escHtml(isAr ? x.name_ar : x.name_en)}</option>`).join('')}
            </select>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'مخزن مرتبط (اختياري):' : 'Linked Warehouse:'}</label>
              <select id="edit-acc-wh" class="aw-input">
                <option value="">—</option>
                ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${acc.linkedWarehouseId === w.id ? 'selected' : ''}>${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'مركز تكلفة مرتبط (اختياري):' : 'Linked Cost Center:'}</label>
              <select id="edit-acc-cc" class="aw-input">
                <option value="">—</option>
                ${(AWADENO.costCenters || []).map((c) => `<option value="${c.id}" ${acc.linkedCostCenterId === c.id ? 'selected' : ''}>${escHtml(c.code)} — ${escHtml(c.name)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'رصيد افتتاحي:' : 'Opening Balance:'}</label>
            <input id="edit-acc-open" type="number" step="0.01" class="aw-input" value="${Number(acc.opening_balance || 0)}" />
          </div>
          <label style="font-size:0.84rem;font-weight:700;color:var(--accent);"><input id="edit-acc-cc-accept" type="checkbox" ${acc.acceptsCostCenter !== false ? 'checked' : ''} /> ${isAr ? 'يقبل مركز تكلفة (Accepts Cost Center)' : 'Accepts Cost Center'}</label>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitEditCoaAccount('${escHtml(acc.code)}')">${t('saveBtn')}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitEditCoaAccount = function (oldCode) {
  const isAr = AWADENO.lang === 'ar';
  const newCode = String($('edit-acc-code').value || '').trim();
  const name_ar = String($('edit-acc-ar').value || '').trim();
  if (!newCode || !name_ar) {
    return alert(isAr ? 'يرجى إدخال كود الحساب واسمه.' : 'Please enter code and name.');
  }
  if (newCode !== String(oldCode) && AWADENO.accounts.some((a) => String(a.code).toLowerCase() === newCode.toLowerCase())) {
    return alert(isAr ? 'الكود الجديد مستخدم بالفعل لحساب آخر.' : 'New code already exists.');
  }

  const idx = AWADENO.accounts.findIndex((a) => String(a.code) === String(oldCode));
  if (idx < 0) return;
  const prev = AWADENO.accounts[idx];
  const parentCode = String($('edit-acc-parent').value || '').trim();
  if (parentCode && (parentCode === String(oldCode) || isDescendantAccount(parentCode, oldCode))) {
    return alert(isAr ? '⛔ لا يمكن جعل الحساب تابعًا لنفسه أو لأحد فروعه.' : '⛔ Cannot set parent to self or descendant.');
  }
  const parentAcc = parentCode ? AWADENO.accounts.find((a) => String(a.code) === parentCode) : null;
  const category = String($('edit-acc-category')?.value || prev.category || 'ASSET').toUpperCase();
  const normalBalance = String($('edit-acc-normal')?.value || prev.normal_balance || 'DEBIT').toUpperCase();
  if (!['ASSET','LIABILITY','EQUITY','REVENUE','EXPENSE'].includes(category)) {
    return alert(isAr ? 'نوع الحساب غير صحيح.' : 'Invalid account category.');
  }
  if (parentAcc && String(parentAcc.category || '').toUpperCase() !== category) {
    return alert(isAr ? 'نوع الحساب الفرعي يجب أن يطابق نوع الحساب الأب. غيّر نوع الحساب الأب أولاً إذا لزم الأمر.' : 'A child account must match its parent account category. Change the parent category first if needed.');
  }

  AWADENO.accounts[idx] = {
    ...prev,
    code: newCode,
    name_ar,
    name_en: String($('edit-acc-en').value || '').trim() || name_ar,
    parentCode,
    category,
    normal_balance: normalBalance,
    linkedWarehouseId: $('edit-acc-wh').value || '',
    linkedCostCenterId: $('edit-acc-cc').value || '',
    acceptsCostCenter: $('edit-acc-cc-accept') ? Boolean($('edit-acc-cc-accept').checked) : (prev.acceptsCostCenter !== false),
    opening_balance: Number($('edit-acc-open').value || 0)
  };

  // Cascade code update across children, journals, vouchers, and statement filters
  if (newCode !== String(oldCode)) {
    AWADENO.accounts.forEach((a) => {
      if (String(a.parentCode || '') === String(oldCode)) a.parentCode = newCode;
    });
    AWADENO.journalEntries.forEach((je) => {
      je.lines.forEach((l) => {
        if (String(l.accountCode) === String(oldCode)) l.accountCode = newCode;
      });
    });
    AWADENO.cashVouchers.forEach((v) => {
      if (String(v.treasuryAccount) === String(oldCode)) v.treasuryAccount = newCode;
      if (String(v.contraAccount) === String(oldCode)) v.contraAccount = newCode;
    });
    if (String(AWADENO.statementFilters.accountCode) === String(oldCode)) {
      AWADENO.statementFilters.accountCode = newCode;
    }
  }

  persistAllData();
  closeAwadenoModal();
  if (AWADENO.regPage?.active) { closeRegistrationPage(); } else { renderApp(); }
};

// Editable Partner code & links
window.editPartnerModal = function (partnerId) {
  if (!guardAction('edit', 'تعديل تكويد عميل/مورد')) return;
  const ent = AWADENO.entities.find((e) => e.id === partnerId);
  if (!ent) return;
  const isAr = AWADENO.lang === 'ar';
  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:460px;padding:18px;">
        <h3 style="margin:0 0 12px 0;">✏️ ${isAr ? 'تعديل تكويد العميل / المورد والربط' : 'Edit Partner Code & Links'}</h3>
        <div style="display:grid;gap:10px;">
          <input id="edit-prt-code" class="aw-input" value="${escHtml(ent.code)}" placeholder="${isAr ? 'الكود' : 'Code'}" />
          <input id="edit-prt-name" class="aw-input" value="${escHtml(ent.name)}" placeholder="${isAr ? 'الاسم' : 'Name'}" />
          <select id="edit-prt-type" class="aw-input">
            <option value="CUSTOMER" ${ent.type === 'CUSTOMER' ? 'selected' : ''}>CUSTOMER (${isAr ? 'عميل' : 'Customer'})</option>
            <option value="SUPPLIER" ${ent.type === 'SUPPLIER' ? 'selected' : ''}>SUPPLIER (${isAr ? 'مورد' : 'Supplier'})</option>
          </select>
          ${renderAccountSearchInput('edit-prt-gl', ent.glAccountCode || (ent.type === 'CUSTOMER' ? '1103' : '2101'), isAr ? 'الحساب المحاسبي المرتبط:' : 'Linked GL Account:')}
          <select id="edit-prt-wh" class="aw-input">
            <option value="">${isAr ? '— المخزن المرتبط —' : '— Linked Warehouse —'}</option>
            ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${ent.warehouseId === w.id ? 'selected' : ''}>${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
          </select>
          <select id="edit-prt-cc" class="aw-input">
            <option value="">${isAr ? '— مركز التكلفة المرتبط —' : '— Linked Cost Center —'}</option>
            ${(AWADENO.costCenters || []).map((c) => `<option value="${c.id}" ${ent.costCenterId === c.id ? 'selected' : ''}>${escHtml(c.code)} — ${escHtml(c.name)}</option>`).join('')}
          </select>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitEditPartnerModal('${escHtml(ent.id)}')">${t('saveBtn')}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitEditPartnerModal = function (partnerId) {
  const idx = AWADENO.entities.findIndex((e) => e.id === partnerId);
  if (idx < 0) return;
  const code = String($('edit-prt-code').value || '').trim();
  const name = String($('edit-prt-name').value || '').trim();
  if (!code || !name) return;
  AWADENO.entities[idx] = {
    ...AWADENO.entities[idx],
    code,
    name,
    type: $('edit-prt-type').value,
    glAccountCode: extractAccountCodeFromInput($('edit-prt-gl')?.value || ''),
    warehouseId: $('edit-prt-wh').value || '',
    costCenterId: $('edit-prt-cc').value || ''
  };
  persistAllData();
  closeAwadenoModal();
  if (AWADENO.regPage?.active) { closeRegistrationPage(); } else { renderApp(); }
};

// Editable Item code & optional warehouse link
window.editItemModal = function (itemId) {
  if (!guardAction('edit', 'تعديل تكويد الصنف')) return;
  const it = AWADENO.items.find((i) => i.id === itemId);
  if (!it) return;
  const isAr = AWADENO.lang === 'ar';
  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:440px;padding:18px;">
        <h3 style="margin:0 0 12px 0;">✏️ ${isAr ? 'تعديل تكويد الصنف' : 'Edit Item Code'}</h3>
        <div style="display:grid;gap:10px;">
          <input id="edit-itm-code" class="aw-input" value="${escHtml(it.code)}" placeholder="${isAr ? 'كود الصنف' : 'Code'}" />
          <input id="edit-itm-name" class="aw-input" value="${escHtml(it.name)}" placeholder="${isAr ? 'اسم الصنف' : 'Name'}" />
          <input id="edit-itm-unit" class="aw-input" value="${escHtml(it.unit || 'قطعة')}" placeholder="${isAr ? 'الوحدة' : 'Unit'}" />
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;">
            <select id="edit-itm-source" class="aw-input"><option value="IMPORT" ${it.sourceType === 'IMPORT' ? 'selected' : ''}>مستورد</option><option value="LOCAL" ${!it.sourceType || it.sourceType === 'LOCAL' ? 'selected' : ''}>شراء محلي</option><option value="MANUFACTURED" ${it.sourceType === 'MANUFACTURED' ? 'selected' : ''}>منتج تصنيع</option><option value="SERVICE" ${it.sourceType === 'SERVICE' ? 'selected' : ''}>خدمة</option></select>
            <select id="edit-itm-type" class="aw-input">${[['RAW','خامة'],['FINISHED','منتج تام'],['TRADED','بضاعة للاتجار'],['SUPPLY','مستلزمات'],['SERVICE','خدمة']].map(([v,l]) => `<option value="${v}" ${(it.itemType || 'TRADED') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
            <select id="edit-itm-activity" class="aw-input">${PRICING_ACTIVITIES.map(([v,l]) => `<option value="${v}" ${getItemActivity(it) === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
            <select id="edit-itm-usage" class="aw-input"><option value="DIRECT_SALE" ${(it.productionUsage || 'DIRECT_SALE') === 'DIRECT_SALE' ? 'selected' : ''}>للبيع المباشر</option><option value="MANUFACTURING_INPUT" ${it.productionUsage === 'MANUFACTURING_INPUT' ? 'selected' : ''}>يدخل في التصنيع</option><option value="BOTH" ${it.productionUsage === 'BOTH' ? 'selected' : ''}>للبيع والتصنيع</option><option value="INTERNAL_USE" ${it.productionUsage === 'INTERNAL_USE' ? 'selected' : ''}>استخدام داخلي</option></select>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><input id="edit-itm-sale-price" type="number" min="0" step="0.01" class="aw-input" value="${escHtml(it.baseSalePrice ?? it.salePrice ?? 0)}" placeholder="سعر البيع الأساسي" /><input id="edit-itm-min-price" type="number" min="0" step="0.01" class="aw-input" value="${escHtml(it.minSalePrice ?? 0)}" placeholder="الحد الأدنى لسعر البيع" /></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'الرصيد الافتتاحي (اختياري):' : 'Opening Qty:'}</label>
              <input id="edit-itm-open-qty" type="number" step="0.01" class="aw-input" value="${escHtml(it.openingQty ?? '')}" placeholder="0" />
            </div>
            <div>
              <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'تكلفة الوحدة الافتتاحية:' : 'Opening Cost:'}</label>
              <input id="edit-itm-open-cost" type="number" step="0.01" class="aw-input" value="${escHtml(it.initialCost ?? '')}" placeholder="0.00" />
            </div>
          </div>
          <div>
            <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'ربط بمخزن (اختياري):' : 'Link to Warehouse (Optional):'}</label>
            <select id="edit-itm-wh" class="aw-input">
              <option value="">${isAr ? '— بدون تحديد مخزن (اختياري) —' : '— None (Optional) —'}</option>
              ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${it.warehouseId === w.id ? 'selected' : ''}>${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitEditItemModal('${escHtml(it.id)}')">${t('saveBtn')}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitEditItemModal = function (itemId) {
  const idx = AWADENO.items.findIndex((i) => i.id === itemId);
  if (idx < 0) return;
  const code = String($('edit-itm-code').value || '').trim();
  const name = String($('edit-itm-name').value || '').trim();
  if (!code || !name) return;
  AWADENO.items[idx] = {
    ...AWADENO.items[idx],
    code,
    name,
    unit: String($('edit-itm-unit').value || '').trim() || 'قطعة',
    sourceType: String($('edit-itm-source')?.value || AWADENO.items[idx].sourceType || 'LOCAL'),
    itemType: String($('edit-itm-type')?.value || AWADENO.items[idx].itemType || 'TRADED'),
    activity: String($('edit-itm-activity')?.value || AWADENO.items[idx].activity || 'GENERAL'),
    productionUsage: String($('edit-itm-usage')?.value || AWADENO.items[idx].productionUsage || 'DIRECT_SALE'),
    baseSalePrice: Number($('edit-itm-sale-price')?.value || 0),
    salePrice: Number($('edit-itm-sale-price')?.value || 0),
    minSalePrice: Number($('edit-itm-min-price')?.value || 0),
    openingQty: Number($('edit-itm-open-qty')?.value || 0),
    initialCost: Number($('edit-itm-open-cost')?.value || 0),
    warehouseId: $('edit-itm-wh')?.value || ''
  };
  persistAllData();
  closeAwadenoModal();
  if (AWADENO.regPage?.active) { closeRegistrationPage(); } else { renderApp(); }
};

// Cost Centers & Departments management (with permissions + coding links)
window.saveCostCenterRecord = function ({ id = null, code = '', name = '', deptCode = '', glAccountCode = '', warehouseId = '', active = true }) {
  if (!guardAction('cost_center_manage', 'إدارة مراكز التكلفة')) return false;
  if (!guardAction(id ? 'edit' : 'create', id ? 'تعديل مركز تكلفة' : 'إضافة مركز تكلفة')) return false;
  const cleanCode = String(code || '').trim();
  const cleanName = String(name || '').trim();
  if (!cleanCode || !cleanName) {
    alert(AWADENO.lang === 'ar' ? 'يرجى إدخال كود واسم مركز التكلفة.' : 'Please enter cost center code and name.');
    return false;
  }
  if (id) {
    const idx = AWADENO.costCenters.findIndex((c) => c.id === id);
    if (idx >= 0) {
      AWADENO.costCenters[idx] = { ...AWADENO.costCenters[idx], code: cleanCode, name: cleanName, deptCode, glAccountCode, warehouseId, active: Boolean(active) };
    }
  } else {
    AWADENO.costCenters.push({ id: uid('CC'), code: cleanCode, name: cleanName, deptCode, glAccountCode, warehouseId, active: Boolean(active) });
  }
  persistAllData();
  renderApp();
  return true;
};

window.deleteCostCenterRecord = function (id) {
  if (!guardAction('cost_center_manage', 'إدارة مراكز التكلفة') || !guardAction('delete', 'حذف مركز تكلفة')) return;
  if (!confirm(AWADENO.lang === 'ar' ? 'تأكيد حذف مركز التكلفة؟' : 'Confirm deleting cost center?')) return;
  AWADENO.costCenters = (AWADENO.costCenters || []).filter((c) => c.id !== id);
  persistAllData();
  renderApp();
};

window.saveDepartmentRecord = function ({ id = null, code = '', name = '', glAccountCode = '', warehouseId = '', costCenterId = '', active = true }) {
  if (!guardAction('cost_center_manage', 'إدارة الأقسام')) return false;
  if (!guardAction(id ? 'edit' : 'create', id ? 'تعديل قسم' : 'إضافة قسم')) return false;
  const cleanCode = String(code || '').trim();
  const cleanName = String(name || '').trim();
  if (!cleanCode || !cleanName) {
    alert(AWADENO.lang === 'ar' ? 'يرجى إدخال كود واسم القسم.' : 'Please enter department code and name.');
    return false;
  }
  if (id) {
    const idx = AWADENO.departments.findIndex((d) => d.id === id);
    if (idx >= 0) {
      AWADENO.departments[idx] = { ...AWADENO.departments[idx], code: cleanCode, name: cleanName, glAccountCode, warehouseId, costCenterId, active: Boolean(active) };
    }
  } else {
    AWADENO.departments.push({ id: uid('DEPT'), code: cleanCode, name: cleanName, glAccountCode, warehouseId, costCenterId, active: Boolean(active) });
  }
  persistAllData();
  renderApp();
  return true;
};

window.deleteDepartmentRecord = function (id) {
  if (!guardAction('cost_center_manage', 'إدارة الأقسام') || !guardAction('delete', 'حذف قسم')) return;
  if (!confirm(AWADENO.lang === 'ar' ? 'تأكيد حذف القسم؟' : 'Confirm deleting department?')) return;
  AWADENO.departments = (AWADENO.departments || []).filter((d) => d.id !== id);
  persistAllData();
  renderApp();
};

window.openCostCenterModal = function (editId = null) { if (!guardAction('cost_center_manage', 'إدارة مراكز التكلفة')) return; AWADENO.regPage = { active: true, kind: 'COST_CENTER', returnTab: 'cost_centers', draft: { editId: editId || '' } }; renderApp(); }; window._legacyOpenCostCenterModal = function (editId = null) {
  if (!guardAction('cost_center_manage', 'إدارة مراكز التكلفة')) return;
  const isAr = AWADENO.lang === 'ar';
  const existing = editId ? (AWADENO.costCenters || []).find((c) => c.id === editId) : null;
  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:480px;padding:18px;">
        <h3 style="margin:0 0 12px 0;">🎯 ${isAr ? (existing ? 'تعديل مركز تكلفة' : 'إضافة مركز تكلفة جديد') : (existing ? 'Edit Cost Center' : 'New Cost Center')}</h3>
        <div style="display:grid;gap:10px;">
          <input id="cc-code" class="aw-input" value="${existing ? escHtml(existing.code) : ''}" placeholder="${isAr ? 'كود مركز التكلفة (مثال: CC-02)' : 'Cost Center Code'}" />
          <input id="cc-name" class="aw-input" value="${existing ? escHtml(existing.name) : ''}" placeholder="${isAr ? 'اسم مركز التكلفة' : 'Cost Center Name'}" />
          <select id="cc-dept" class="aw-input">
            <option value="">${isAr ? '— القسم المرتبط —' : '— Linked Department —'}</option>
            ${(AWADENO.departments || []).map((d) => `<option value="${escHtml(d.code)}" ${existing?.deptCode === d.code ? 'selected' : ''}>${escHtml(d.code)} — ${escHtml(d.name)}</option>`).join('')}
          </select>
          <select id="cc-wh" class="aw-input">
            <option value="">${isAr ? '— المخزن المرتبط —' : '— Linked Warehouse —'}</option>
            ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${existing?.warehouseId === w.id ? 'selected' : ''}>${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
          </select>
          ${renderAccountSearchInput('cc-gl', existing?.glAccountCode || '', isAr ? 'حساب دليل الحسابات المرتبط:' : 'Linked GL Account:')}
          <label style="font-size:0.84rem;"><input id="cc-active" type="checkbox" ${existing ? (existing.active !== false ? 'checked' : '') : 'checked'} /> ${isAr ? 'مركز تكلفة نشط' : 'Active Cost Center'}</label>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitCostCenterModal('${editId || ''}')">${t('saveBtn')}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitCostCenterModal = function (editId) {
  const ok = window.saveCostCenterRecord({
    id: editId || null,
    code: $('cc-code').value,
    name: $('cc-name').value,
    deptCode: $('cc-dept').value,
    warehouseId: $('cc-wh').value,
    glAccountCode: extractAccountCodeFromInput($('cc-gl')?.value || ''),
    active: $('cc-active').checked
  });
  if (ok) closeAwadenoModal();
};

window.openDepartmentModal = function (editId = null) { if (!guardAction('cost_center_manage', 'إدارة الأقسام')) return; AWADENO.regPage = { active: true, kind: 'DEPARTMENT', returnTab: 'cost_centers', draft: { editId: editId || '' } }; renderApp(); }; window._legacyOpenDepartmentModal = function (editId = null) {
  if (!guardAction('cost_center_manage', 'إدارة الأقسام')) return;
  const isAr = AWADENO.lang === 'ar';
  const existing = editId ? (AWADENO.departments || []).find((d) => d.id === editId) : null;
  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:480px;padding:18px;">
        <h3 style="margin:0 0 12px 0;">🏛️ ${isAr ? (existing ? 'تعديل قسم' : 'إضافة قسم جديد') : (existing ? 'Edit Department' : 'New Department')}</h3>
        <div style="display:grid;gap:10px;">
          <input id="dp-code" class="aw-input" value="${existing ? escHtml(existing.code) : ''}" placeholder="${isAr ? 'كود القسم (مثال: DEPT-02)' : 'Department Code'}" />
          <input id="dp-name" class="aw-input" value="${existing ? escHtml(existing.name) : ''}" placeholder="${isAr ? 'اسم القسم' : 'Department Name'}" />
          <select id="dp-cc" class="aw-input">
            <option value="">${isAr ? '— مركز التكلفة المرتبط —' : '— Linked Cost Center —'}</option>
            ${(AWADENO.costCenters || []).map((c) => `<option value="${c.id}" ${existing?.costCenterId === c.id ? 'selected' : ''}>${escHtml(c.code)} — ${escHtml(c.name)}</option>`).join('')}
          </select>
          <select id="dp-wh" class="aw-input">
            <option value="">${isAr ? '— المخزن المرتبط —' : '— Linked Warehouse —'}</option>
            ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${existing?.warehouseId === w.id ? 'selected' : ''}>${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
          </select>
          ${renderAccountSearchInput('dp-gl', existing?.glAccountCode || '', isAr ? 'حساب دليل الحسابات المرتبط:' : 'Linked GL Account:')}
          <label style="font-size:0.84rem;"><input id="dp-active" type="checkbox" ${existing ? (existing.active !== false ? 'checked' : '') : 'checked'} /> ${isAr ? 'قسم نشط' : 'Active Department'}</label>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="aw-btn aw-btn-outline" onclick="closeAwadenoModal()">${t('cancelBtn')}</button>
          <button type="button" class="aw-btn aw-btn-primary" onclick="submitDepartmentModal('${editId || ''}')">${t('saveBtn')}</button>
        </div>
      </div>
    </div>
  `;
};

window.submitDepartmentModal = function (editId) {
  const ok = window.saveDepartmentRecord({
    id: editId || null,
    code: $('dp-code').value,
    name: $('dp-name').value,
    costCenterId: $('dp-cc').value,
    warehouseId: $('dp-wh').value,
    glAccountCode: extractAccountCodeFromInput($('dp-gl')?.value || ''),
    active: $('dp-active').checked
  });
  if (ok) closeAwadenoModal();
};

function renderCostCentersAndDeptsView() {
  const isAr = AWADENO.lang === 'ar';
  const canManage = hasActionPermission('cost_center_manage');
  const canDel = hasActionPermission('delete');
  const ccs = AWADENO.costCenters || [];
  const depts = AWADENO.departments || [];

  return `
    <div class="aw-card" style="padding:18px;margin-bottom:14px;border-inline-start:4px solid var(--accent);">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <h2 style="margin:0 0 4px 0;">🎯 ${isAr ? 'مراكز التكلفة والأقسام وربط التكويدات' : 'Cost Centers, Departments & Coding Links'}</h2>
          <p style="margin:0;opacity:0.78;font-size:0.83rem;">${isAr ? 'إدارة مراكز التكلفة والأقسام بصلاحيات وربطها مباشرة بدليل الحسابات والمخازن والعملاء والموردين' : 'Manage cost centers & departments under RBAC with full links across GL, warehouses, and partners'}</p>
        </div>
        ${canManage ? `
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="aw-btn aw-btn-primary" onclick="openCostCenterModal()">➕ ${isAr ? 'إضافة مركز تكلفة' : 'Add Cost Center'}</button>
            <button type="button" class="aw-btn aw-btn-success" onclick="openDepartmentModal()">➕ ${isAr ? 'إضافة قسم' : 'Add Department'}</button>
          </div>
        ` : ''}
      </div>
    </div>

    <div class="aw-card" style="padding:18px;margin-bottom:14px;overflow-x:auto;">
      <h3 style="margin:0 0 12px 0;">🎯 ${isAr ? 'مراكز التكلفة (Cost Centers)' : 'Cost Centers'}</h3>
      <table class="aw-table">
        <thead>
          <tr>
            <th>${isAr ? 'الكود' : 'Code'}</th>
            <th>${isAr ? 'الاسم' : 'Name'}</th>
            <th>${isAr ? 'القسم' : 'Department'}</th>
            <th>${isAr ? 'المخزن' : 'Warehouse'}</th>
            <th>${isAr ? 'الحساب المرتبط' : 'GL Account'}</th>
            <th>${isAr ? 'إجراءات' : 'Actions'}</th>
          </tr>
        </thead>
        <tbody>
          ${ccs.length === 0 ? `<tr><td colspan="6" style="text-align:center;opacity:0.7;">—</td></tr>` :
            ccs.map((c) => `
              <tr>
                <td><strong>${escHtml(c.code)}</strong></td>
                <td>${escHtml(c.name)}</td>
                <td>${escHtml(getDepartmentName(c.deptCode))}</td>
                <td>${escHtml(getWarehouseName(c.warehouseId))}</td>
                <td>${escHtml(c.glAccountCode ? getAccountName(c.glAccountCode) : '-')}</td>
                <td style="display:flex;gap:6px;">
                  ${canManage ? `<button type="button" class="aw-btn-sm" onclick="openCostCenterModal('${c.id}')">${t('editBtn')}</button>` : ''}
                  ${canManage && canDel ? `<button type="button" class="aw-btn-sm aw-btn-danger" onclick="deleteCostCenterRecord('${c.id}')">${t('deleteBtn')}</button>` : ''}
                </td>
              </tr>
            `).join('')
          }
        </tbody>
      </table>
    </div>

    <div class="aw-card" style="padding:18px;overflow-x:auto;">
      <h3 style="margin:0 0 12px 0;">🏛️ ${isAr ? 'الأقسام الإدارية والتشغيلية (Departments)' : 'Departments'}</h3>
      <table class="aw-table">
        <thead>
          <tr>
            <th>${isAr ? 'الكود' : 'Code'}</th>
            <th>${isAr ? 'اسم القسم' : 'Name'}</th>
            <th>${isAr ? 'مركز التكلفة' : 'Cost Center'}</th>
            <th>${isAr ? 'المخزن' : 'Warehouse'}</th>
            <th>${isAr ? 'الحساب المرتبط' : 'GL Account'}</th>
            <th>${isAr ? 'إجراءات' : 'Actions'}</th>
          </tr>
        </thead>
        <tbody>
          ${depts.length === 0 ? `<tr><td colspan="6" style="text-align:center;opacity:0.7;">—</td></tr>` :
            depts.map((d) => `
              <tr>
                <td><strong>${escHtml(d.code)}</strong></td>
                <td>${escHtml(d.name)}</td>
                <td>${escHtml(getCostCenterName(d.costCenterId))}</td>
                <td>${escHtml(getWarehouseName(d.warehouseId))}</td>
                <td>${escHtml(d.glAccountCode ? getAccountName(d.glAccountCode) : '-')}</td>
                <td style="display:flex;gap:6px;">
                  ${canManage ? `<button type="button" class="aw-btn-sm" onclick="openDepartmentModal('${d.id}')">${t('editBtn')}</button>` : ''}
                  ${canManage && canDel ? `<button type="button" class="aw-btn-sm aw-btn-danger" onclick="deleteDepartmentRecord('${d.id}')">${t('deleteBtn')}</button>` : ''}
                </td>
              </tr>
            `).join('')
          }
        </tbody>
      </table>
    </div>
  `;
}

// Live Type-Ahead Filterable Input component (typing even 1 letter filters & shows matching list immediately)
function renderLiveTypeaheadField({ inputId, labelText = '', value = '', options = [], onSelectExpr = '', placeholder = '' }) {
  const isAr = AWADENO.lang === 'ar';
  const q = String(value || '').trim().toLowerCase();
  const filtered = q
    ? options.filter((o) => String(o.label || '').toLowerCase().includes(q) || String(o.code || '').toLowerCase().includes(q))
    : options;
  const listBoxId = `${inputId}-live-list`;

  return `
    <div style="position:relative;">
      ${labelText ? `<label style="display:block;font-size:0.78rem;margin-bottom:4px;">${labelText}</label>` : ''}
      <input id="${inputId}" type="text" class="aw-input" value="${escHtml(value)}" placeholder="${escHtml(placeholder || (isAr ? 'اكتب حرفًا للبحث الفوري...' : 'Type a letter to filter...'))}" autocomplete="off"
        onfocus="const box=document.getElementById('${listBoxId}'); if(box) box.style.display='block';"
        oninput="const box=document.getElementById('${listBoxId}'); if(box) box.style.display='block'; ${onSelectExpr ? `(${onSelectExpr})(this.value);` : ''}" />
      <div id="${listBoxId}" style="display:${q ? 'block' : 'none'};max-height:175px;overflow-y:auto;border:1px solid var(--border);border-radius:8px;background:var(--bg-card);margin-top:4px;box-shadow:0 8px 20px rgba(0,0,0,0.25);z-index:50;">
        ${filtered.length === 0
          ? `<div style="padding:8px 10px;font-size:0.78rem;opacity:0.7;">${isAr ? 'لا توجد نتائج مطابقة' : 'No matching entries'}</div>`
          : filtered.slice(0, 25).map((opt) => `
              <div style="padding:7px 10px;font-size:0.82rem;cursor:pointer;border-bottom:1px solid rgba(128,128,128,0.12);"
                onmousedown="event.preventDefault(); const inp=document.getElementById('${inputId}'); if(inp){inp.value='${escHtml(opt.label).replace(/'/g, "\\'")}';} const box=document.getElementById('${listBoxId}'); if(box) box.style.display='none'; ${onSelectExpr ? `(${onSelectExpr})('${escHtml(opt.label).replace(/'/g, "\\'")}');` : ''}">
                <strong>${escHtml(opt.code || '')}</strong> ${opt.code ? '—' : ''} ${escHtml(opt.name || opt.label)}
              </div>
            `).join('')
        }
      </div>
    </div>
  `;
}

function renderPrintApprovalFooter(docDomain, isAr) {
  const isInventory = String(docDomain || '').toUpperCase() === 'INVENTORY';
  const roles = isInventory
    ? (isAr
        ? ['أمين المخزن', 'مراقب المخزون', 'مدير المخازن']
        : ['Storekeeper', 'Inventory Controller', 'Warehouse Manager'])
    : (isAr
        ? ['المحاسب', 'المراجع', 'مدير الحسابات', 'المدير المالي']
        : ['Accountant', 'Auditor', 'Chief Accountant', 'Financial Manager']);

  return `
    <div style="margin-top:26px;padding-top:14px;border-top:1.5px solid #94a3b8;">
      <div style="font-size:0.82rem;font-weight:800;margin-bottom:14px;color:#0f172a;">
        ${isAr ? 'الاعتمادات والتوقيعات:' : 'Approvals & Signatures:'}
      </div>
      <div style="display:grid;grid-template-columns:repeat(${roles.length}, 1fr);gap:14px;text-align:center;">
        ${roles.map((r) => `
          <div style="border:1px dashed #cbd5e1;border-radius:8px;padding:10px 6px;background:#f8fafc;">
            <div style="font-weight:800;font-size:0.84rem;color:#0f172a;margin-bottom:28px;">${escHtml(r)}</div>
            <div style="border-top:1px solid #64748b;width:80%;margin:0 auto;padding-top:6px;"></div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

window.openCashVoucherPrintModal = function (voucherId) {
  if (!guardAction('print', 'طباعة السند النقدي')) return;
  const v = AWADENO.cashVouchers.find((x) => x.id === voucherId);
  if (!v) return;
  const isAr = AWADENO.lang === 'ar';
  const isRec = v.type === 'CASH_RECEIPT';
  const je = AWADENO.journalEntries.find((j) => j.sourceId === v.id || j.reference === v.voucherNo);
  const ps = AWADENO.printSettings || {};
  const entityName = ps.companyName || AWADENO.logoSettings?.brandName || 'AWADENO ERP';
  const showProgLogo = !ps.removeProgramLogo && AWADENO.logoSettings?.showInPrint !== false;
  const showCustomLogo = Boolean(ps.showCustomPrintLogo && ps.customPrintLogoSrc);

  const vLines = Array.isArray(v.vchLines) && v.vchLines.length
    ? v.vchLines
    : [{ contraAccount: v.contraAccount, amount: v.amount, memo: v.notes }];

  const linesRowsHtml = vLines.map((ln, idx) => `
    <tr>
      <td style="padding:7px;border:1px solid #cbd5e1;">${idx + 1}</td>
      <td style="padding:7px;border:1px solid #cbd5e1;"><strong>${escHtml(getAccountName(ln.contraAccount))}</strong></td>
      <td style="padding:7px;border:1px solid #cbd5e1;">${escHtml(ln.memo || v.notes || '-')}</td>
      <td style="padding:7px;border:1px solid #cbd5e1;font-weight:700;">${fmtNum(ln.amount)} EGP</td>
    </tr>
  `).join('');

  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.72);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:780px;max-height:92vh;overflow-y:auto;padding:20px;">
        <div class="aw-no-print" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid var(--border);">
          <div>
            <h3 style="margin:0;">🖨️ ${isAr ? (isRec ? 'معاينة طباعة سند استلام نقدية' : 'معاينة طباعة سند صرف نقدية') : 'Cash Voucher Print Preview'}</h3>
            <div style="font-size:0.78rem;opacity:0.78;">${isAr ? 'رقم السند:' : 'Voucher #:'} <strong>${escHtml(v.voucherNo)}</strong></div>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="aw-btn aw-btn-primary" onclick="printInvoiceDocSheetNow()">🖨️ ${isAr ? (isRec ? 'طباعة سند الاستلام' : 'طباعة سند الصرف') : 'Print Voucher'}</button>
            <button type="button" class="aw-btn aw-btn-danger" onclick="closeAwadenoModal()">✕ ${isAr ? 'إغلاق' : 'Close'}</button>
          </div>
        </div>

        <!-- PAGE 1: CASH VOUCHER + APPROVAL SIGNATURES -->
        <div style="background:#ffffff;color:#0f172a;border:1px solid #cbd5e1;border-radius:10px;padding:18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:14px;">
            <div style="display:flex;align-items:center;gap:10px;">
              ${showProgLogo ? `<img src="${escHtml(AWADENO.logoSettings?.src || DEFAULT_AWADENO_LOGO_SVG)}" alt="Logo" style="width:42px;height:42px;object-fit:contain;border-radius:${getLogoRadiusCss(AWADENO.logoSettings?.shape)};" />` : ''}
              ${showCustomLogo ? `<img src="${escHtml(ps.customPrintLogoSrc)}" alt="Company Logo" style="width:44px;height:44px;object-fit:contain;border-radius:8px;" />` : ''}
              <div>
                <div style="font-weight:800;font-size:1.08rem;">${escHtml(entityName)}</div>
                <div style="font-size:0.86rem;color:#0284c7;font-weight:800;">${isAr ? (isRec ? '📥 سند استلام نقدية / شيكات' : '📤 سند صرف نقدية / شيكات') : (isRec ? 'Cash Receipt Voucher' : 'Cash Payment Voucher')} — ${escHtml(v.voucherNo)}</div>
              </div>
            </div>
            <div style="text-align:end;font-size:0.82rem;">
              <div><strong>${isAr ? 'التاريخ:' : 'Date:'}</strong> ${escHtml(v.date)}</div>
              <div><strong>${isAr ? 'حساب الخزينة / البنك:' : 'Treasury:'}</strong> ${escHtml(getAccountName(v.treasuryAccount))}</div>
            </div>
          </div>

          <div style="font-size:0.84rem;margin-bottom:12px;background:#f8fafc;padding:10px;border-radius:8px;border:1px solid #e2e8f0;">
            <strong>${isAr ? 'البيان العام:' : 'Description:'}</strong> ${escHtml(v.notes || '-')}
            ${v.linkedDocNo ? `<span style="margin-inline-start:12px;"><strong>${isAr ? 'مرتبط بمستند:' : 'Linked Doc:'}</strong> ${escHtml(v.linkedDocNo)}</span>` : ''}
          </div>

          <table style="width:100%;border-collapse:collapse;margin-bottom:14px;font-size:0.84rem;">
            <thead>
              <tr style="background:#f1f5f9;">
                <th style="padding:7px;border:1px solid #cbd5e1;text-align:start;">#</th>
                <th style="padding:7px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'الحساب المقابل' : 'Account'}</th>
                <th style="padding:7px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'بيان البند' : 'Memo'}</th>
                <th style="padding:7px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'المبلغ' : 'Amount'}</th>
              </tr>
            </thead>
            <tbody>
              ${linesRowsHtml}
              <tr style="font-weight:800;background:#f8fafc;">
                <td colspan="3" style="padding:8px;border:1px solid #cbd5e1;">${isAr ? 'إجمالي السند' : 'Total Voucher Amount'}</td>
                <td style="padding:8px;border:1px solid #cbd5e1;font-size:0.98rem;">${fmtNum(v.amount)} EGP</td>
              </tr>
            </tbody>
          </table>

          ${renderPrintApprovalFooter('FINANCE', isAr)}
        </div>

        <!-- PAGE 2: LINKED JOURNAL ENTRY -->
        <div class="aw-print-page-break" style="background:#ffffff;color:#0f172a;border:1px solid #cbd5e1;border-radius:10px;padding:18px;margin-top:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:12px;">
            <div style="font-weight:800;font-size:1rem;">📒 ${isAr ? `القيد المحاسبي للسند (${je ? je.entryNo : '-'})` : `Linked Journal Entry (${je ? je.entryNo : '-'})`}</div>
            <div style="font-size:0.82rem;"><strong>${isAr ? 'مرجع السند:' : 'Ref:'}</strong> ${escHtml(v.voucherNo)} | ${escHtml(v.date)}</div>
          </div>
          ${!je || !Array.isArray(je.lines) || je.lines.length === 0
            ? `<div style="font-size:0.82rem;color:#64748b;">${isAr ? 'لا يوجد قيد محاسبي مرحّل لهذا السند.' : 'No journal entry posted.'}</div>`
            : `<table style="width:100%;border-collapse:collapse;font-size:0.84rem;">
                <thead>
                  <tr style="background:#f1f5f9;">
                    <th style="padding:8px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'الحساب' : 'Account'}</th>
                    <th style="padding:8px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'مدين' : 'Debit'}</th>
                    <th style="padding:8px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'دائن' : 'Credit'}</th>
                    <th style="padding:8px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'البيان' : 'Memo'}</th>
                  </tr>
                </thead>
                <tbody>
                  ${je.lines.map((l) => `
                    <tr>
                      <td style="padding:8px;border:1px solid #cbd5e1;"><strong>${escHtml(getAccountName(l.accountCode))}</strong></td>
                      <td style="padding:8px;border:1px solid #cbd5e1;">${Number(l.debit || 0) > 0 ? fmtNum(l.debit) : '—'}</td>
                      <td style="padding:8px;border:1px solid #cbd5e1;">${Number(l.credit || 0) > 0 ? fmtNum(l.credit) : '—'}</td>
                      <td style="padding:8px;border:1px solid #cbd5e1;">${escHtml(l.memo || '')}</td>
                    </tr>
                  `).join('')}
                  <tr style="font-weight:800;background:#f8fafc;">
                    <td style="padding:8px;border:1px solid #cbd5e1;">${isAr ? 'إجمالي القيد' : 'Total'}</td>
                    <td style="padding:8px;border:1px solid #cbd5e1;">${fmtNum(je.totalDebit)}</td>
                    <td style="padding:8px;border:1px solid #cbd5e1;">${fmtNum(je.totalCredit)}</td>
                    <td style="padding:8px;border:1px solid #cbd5e1;"></td>
                  </tr>
                </tbody>
              </table>`
          }
          ${renderPrintApprovalFooter('FINANCE', isAr)}
        </div>
      </div>
    </div>
  `;
};

// Full Invoice + Linked Journal Entry Print Sheet (Page 1: Full Multi-Item Invoice, Page 2: Linked Journal Entry)
window.printInvoiceDocSheetNow = function () {
  if (!guardAction('print', 'طباعة الفاتورة والقيد المحاسبي')) return;
  document.body.classList.add('aw-printing-doc');
  setTimeout(() => {
    window.print();
    setTimeout(() => { document.body.classList.remove('aw-printing-doc'); }, 300);
  }, 60);
};

window.openInvoiceWithJournalPrintModal = function (txId) {
  if (!guardAction('print', 'طباعة الفاتورة والقيد المحاسبي')) return;
  const tx = AWADENO.transactions.find((t) => t.id === txId);
  if (!tx) return;
  const isAr = AWADENO.lang === 'ar';
  const wh = AWADENO.warehouses.find((w) => w.id === tx.warehouseId);
  const partner = AWADENO.entities.find((e) => e.id === tx.entityId);
  const je = AWADENO.journalEntries.find((j) => j.sourceId === tx.id || j.reference === tx.docNo);
  const ps = AWADENO.printSettings || {};
  const entityName = ps.companyName || AWADENO.logoSettings?.brandName || 'AWADENO ERP';
  const showProgLogo = !ps.removeProgramLogo && AWADENO.logoSettings?.showInPrint !== false;
  const showCustomLogo = Boolean(ps.showCustomPrintLogo && ps.customPrintLogoSrc);

  const docLines = Array.isArray(tx.lines) && tx.lines.length
    ? tx.lines
    : [{ itemId: tx.itemId, qty: tx.qty, unitPrice: tx.unitPrice, discount: tx.discount || 0, subtotal: tx.subtotal }];

  const linesRowsHtml = docLines.map((ln, idx) => {
    const it = AWADENO.items.find((i) => i.id === ln.itemId);
    const sub = Number(ln.subtotal ?? (Number(ln.qty || 0) * Number(ln.unitPrice || 0)));
    const disc = Number(ln.discount || 0);
    const net = Math.max(0, sub - disc);
    return `
      <tr>
        <td style="padding:7px;border:1px solid #cbd5e1;">${idx + 1}</td>
        <td style="padding:7px;border:1px solid #cbd5e1;">${escHtml(it ? `${it.code} - ${it.name}` : '-')}</td>
        <td style="padding:7px;border:1px solid #cbd5e1;">${escHtml(it?.unit || 'قطعة')}</td>
        <td style="padding:7px;border:1px solid #cbd5e1;">${fmtNum(ln.qty, 2)}</td>
        <td style="padding:7px;border:1px solid #cbd5e1;">${fmtNum(ln.unitPrice)}</td>
        <td style="padding:7px;border:1px solid #cbd5e1;">${fmtNum(sub)}</td>
        <td style="padding:7px;border:1px solid #cbd5e1;">${fmtNum(disc)}</td>
        <td style="padding:7px;border:1px solid #cbd5e1;font-weight:700;">${fmtNum(net)}</td>
      </tr>
    `;
  }).join('');

  const root = ensureModalContainer();
  root.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.72);display:flex;align-items:center;justify-content:center;z-index:9999;padding:14px;">
      <div class="aw-card" style="width:100%;max-width:780px;max-height:92vh;overflow-y:auto;padding:20px;">
        <div class="aw-no-print" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid var(--border);">
          <div>
            <h3 style="margin:0;">🖨️ ${isAr ? 'معاينة طباعة الفاتورة كاملة (ورقة 1) والقيد المحاسبي (ورقة 2)' : 'Full Invoice (Page 1) & Linked Journal Entry (Page 2)'}</h3>
            <div style="font-size:0.78rem;opacity:0.78;">${isAr ? 'رقم المستند:' : 'Doc #:'} <strong>${escHtml(tx.docNo)}</strong></div>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="aw-btn aw-btn-primary" onclick="printInvoiceDocSheetNow()">🖨️ ${isAr ? 'طباعة الفاتورة والقيد' : 'Print Invoice & JE'}</button>
            <button type="button" class="aw-btn aw-btn-danger" onclick="closeAwadenoModal()">✕ ${isAr ? 'إغلاق' : 'Close'}</button>
          </div>
        </div>

        <!-- PAGE 1: FULL INVOICE -->
        <div style="background:#ffffff;color:#0f172a;border:1px solid #cbd5e1;border-radius:10px;padding:18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:14px;">
            <div style="display:flex;align-items:center;gap:10px;">
              ${showProgLogo ? `<img src="${escHtml(AWADENO.logoSettings?.src || DEFAULT_AWADENO_LOGO_SVG)}" alt="Logo" style="width:42px;height:42px;object-fit:contain;border-radius:${getLogoRadiusCss(AWADENO.logoSettings?.shape)};" />` : ''}
              ${showCustomLogo ? `<img src="${escHtml(ps.customPrintLogoSrc)}" alt="Company Logo" style="width:44px;height:44px;object-fit:contain;border-radius:8px;" />` : ''}
              <div>
                <div style="font-weight:800;font-size:1.08rem;">${escHtml(entityName)}</div>
                <div style="font-size:0.82rem;color:#334155;font-weight:700;">${escHtml(isAr ? getDocMeta(tx.type).ar : getDocMeta(tx.type).en)} — ${escHtml(tx.docNo)}</div>
              </div>
            </div>
            <div style="text-align:end;font-size:0.82rem;">
              <div><strong>${isAr ? 'التاريخ:' : 'Date:'}</strong> ${escHtml(tx.date)}</div>
              <div><strong>${isAr ? 'المخزن:' : 'Warehouse:'}</strong> ${escHtml(wh ? `${wh.code} - ${wh.name}` : '-')}</div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;font-size:0.84rem;margin-bottom:14px;background:#f8fafc;padding:10px;border-radius:8px;border:1px solid #e2e8f0;">
            <div><strong>${isAr ? 'العميل / المورد:' : 'Partner:'}</strong> ${escHtml(partner ? `${partner.code} - ${partner.name}` : '-')}</div>
            <div><strong>${isAr ? 'القسم:' : 'Department:'}</strong> ${escHtml(getDepartmentName(tx.departmentId || tx.deptCode || 'ALL'))}</div>
            <div><strong>${isAr ? 'مركز التكلفة:' : 'Cost Center:'}</strong> ${escHtml(getCostCenterName(tx.costCenterId || 'ALL'))}</div>
            ${tx.notes ? `<div style="grid-column:1/-1;"><strong>${isAr ? 'ملاحظات:' : 'Notes:'}</strong> ${escHtml(tx.notes)}</div>` : ''}
          </div>

          <table style="width:100%;border-collapse:collapse;margin-bottom:14px;font-size:0.83rem;">
            <thead>
              <tr style="background:#f1f5f9;">
                <th style="padding:7px;border:1px solid #cbd5e1;text-align:start;">#</th>
                <th style="padding:7px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'الصنف' : 'Item'}</th>
                <th style="padding:7px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'الوحدة' : 'Unit'}</th>
                <th style="padding:7px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'الكمية' : 'Qty'}</th>
                <th style="padding:7px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'السعر' : 'Price'}</th>
                <th style="padding:7px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'الإجمالي' : 'Subtotal'}</th>
                <th style="padding:7px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'الخصم' : 'Discount'}</th>
                <th style="padding:7px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'الصافي' : 'Net'}</th>
              </tr>
            </thead>
            <tbody>${linesRowsHtml}</tbody>
          </table>

          <div style="display:grid;gap:6px;max-width:340px;margin-inline-start:auto;background:#f8fafc;padding:12px;border-radius:8px;border:1px solid #cbd5e1;font-size:0.85rem;">
            <div style="display:flex;justify-content:space-between;"><span>${isAr ? 'إجمالي الأصناف:' : 'Subtotal:'}</span><strong>${fmtNum(tx.subtotal)} EGP</strong></div>
            <div style="display:flex;justify-content:space-between;"><span>${isAr ? 'إجمالي الخصومات:' : 'Discount:'}</span><span>-${fmtNum(tx.discount || 0)} EGP</span></div>
            <div style="display:flex;justify-content:space-between;"><span>${isAr ? `ضريبة القيمة المضافة (${tx.vatRate || 0}%):` : 'VAT:'}</span><span>+${fmtNum(tx.vatAmount || 0)} EGP</span></div>
            ${Number(tx.whtAmount || 0) > 0 ? `<div style="display:flex;justify-content:space-between;"><span>${isAr ? `خصم ضريبة المنبع (${tx.whtRate || 0}%):` : 'WHT:'}</span><span>-${fmtNum(tx.whtAmount)} EGP</span></div>` : ''}
            <div style="display:flex;justify-content:space-between;border-top:2px solid #0f172a;padding-top:6px;font-size:1rem;font-weight:800;">
              <span>${isAr ? 'صافي الفاتورة:' : 'Grand Total:'}</span>
              <span>${fmtNum(tx.grandTotal)} EGP</span>
            </div>
          </div>
          ${renderPrintApprovalFooter(tx.domain || getDocMeta(tx.type).domain, isAr)}
        </div>

        <!-- PAGE 2: LINKED JOURNAL ENTRY (SEPARATE SHEET ON PRINT) -->
        <div class="aw-print-page-break" style="background:#ffffff;color:#0f172a;border:1px solid #cbd5e1;border-radius:10px;padding:18px;margin-top:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:12px;">
            <div style="font-weight:800;font-size:1rem;">📒 ${isAr ? `القيد المحاسبي للمستند (${je ? je.entryNo : '-'})` : `Linked Journal Entry (${je ? je.entryNo : '-'})`}</div>
            <div style="font-size:0.82rem;"><strong>${isAr ? 'مرجع الفاتورة:' : 'Ref:'}</strong> ${escHtml(tx.docNo)} | ${escHtml(tx.date)}</div>
          </div>
          ${!je || !Array.isArray(je.lines) || je.lines.length === 0
            ? `<div style="font-size:0.82rem;color:#64748b;">${isAr ? 'لا يوجد قيد محاسبي مرحّل لهذا المستند.' : 'No journal entry posted for this document.'}</div>`
            : `<table style="width:100%;border-collapse:collapse;font-size:0.84rem;">
                <thead>
                  <tr style="background:#f1f5f9;">
                    <th style="padding:8px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'الحساب' : 'Account'}</th>
                    <th style="padding:8px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'مدين' : 'Debit'}</th>
                    <th style="padding:8px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'دائن' : 'Credit'}</th>
                    <th style="padding:8px;border:1px solid #cbd5e1;text-align:start;">${isAr ? 'البيان' : 'Memo'}</th>
                  </tr>
                </thead>
                <tbody>
                  ${je.lines.map((l) => `
                    <tr>
                      <td style="padding:8px;border:1px solid #cbd5e1;"><strong>${escHtml(getAccountName(l.accountCode))}</strong></td>
                      <td style="padding:8px;border:1px solid #cbd5e1;">${Number(l.debit || 0) > 0 ? fmtNum(l.debit) : '—'}</td>
                      <td style="padding:8px;border:1px solid #cbd5e1;">${Number(l.credit || 0) > 0 ? fmtNum(l.credit) : '—'}</td>
                      <td style="padding:8px;border:1px solid #cbd5e1;">${escHtml(l.memo || '')}</td>
                    </tr>
                  `).join('')}
                  <tr style="font-weight:800;background:#f8fafc;">
                    <td style="padding:8px;border:1px solid #cbd5e1;">${isAr ? 'إجمالي القيد' : 'Total'}</td>
                    <td style="padding:8px;border:1px solid #cbd5e1;">${fmtNum(je.totalDebit)}</td>
                    <td style="padding:8px;border:1px solid #cbd5e1;">${fmtNum(je.totalCredit)}</td>
                    <td style="padding:8px;border:1px solid #cbd5e1;"></td>
                  </tr>
                </tbody>
              </table>`
          }
          ${renderPrintApprovalFooter(tx.domain || getDocMeta(tx.type).domain, isAr)}
        </div>
      </div>
    </div>
  `;
};

// Enhance Partners & Inventory tables to show linked cost center/department/warehouse + edit code button
const _origRenderPartnersDirectoryView = renderPartnersDirectoryView;
renderPartnersDirectoryView = function () {
  const isAr = AWADENO.lang === 'ar';
  const filter = AWADENO.subTabs.partners;
  const q = String(AWADENO.codingFilterState?.query || '').trim().toLowerCase();
  const whFilter = AWADENO.codingFilterState?.warehouseId || 'ALL';
  const ccFilter = AWADENO.codingFilterState?.costCenterId || 'ALL';

  const list = AWADENO.entities.filter((e) => {
    if (filter !== 'ALL' && e.type !== filter) return false;
    if (whFilter !== 'ALL' && e.warehouseId && e.warehouseId !== whFilter) return false;
    if (ccFilter !== 'ALL' && e.costCenterId && e.costCenterId !== ccFilter) return false;
    if (q && !String(e.code || '').toLowerCase().includes(q) && !String(e.name || '').toLowerCase().includes(q)) return false;
    return true;
  });

  const partnerOptions = AWADENO.entities.map((p) => ({ code: p.code, name: p.name, label: `${p.code} — ${p.name}` }));

  return `
    <div class="aw-card" style="padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <h2 style="margin:0;">🤝 ${isAr ? 'العملاء والموردون وربط التكويدات' : 'Customers & Suppliers Directory'}</h2>
        <button type="button" class="aw-btn aw-btn-primary" onclick="openAddPartnerModal()">➕ ${isAr ? 'تكويد جهة' : 'Add Partner'}</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-bottom:12px;padding:10px;border-radius:10px;background:var(--bg-kpi);">
        ${renderLiveTypeaheadField({
          inputId: 'prt-live-search',
          labelText: isAr ? 'بحث فوري بالكود أو الاسم:' : 'Live Search (Code/Name):',
          value: AWADENO.codingFilterState?.query || '',
          options: partnerOptions,
          onSelectExpr: `(v) => { AWADENO.codingFilterState.query = v.split('—')[0].trim(); renderApp(); }`
        })}
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'المخزن المرتبط:' : 'Linked Warehouse:'}</label>
          <select class="aw-input" onchange="AWADENO.codingFilterState.warehouseId=this.value; renderApp();">
            <option value="ALL" ${whFilter === 'ALL' ? 'selected' : ''}>${isAr ? 'جميع المخازن' : 'All Warehouses'}</option>
            ${AWADENO.warehouses.map((w) => `<option value="${w.id}" ${whFilter === w.id ? 'selected' : ''}>${escHtml(w.code)} — ${escHtml(w.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'مركز التكلفة المرتبط:' : 'Linked Cost Center:'}</label>
          <select class="aw-input" onchange="AWADENO.codingFilterState.costCenterId=this.value; renderApp();">
            <option value="ALL" ${ccFilter === 'ALL' ? 'selected' : ''}>${isAr ? 'جميع مراكز التكلفة' : 'All Cost Centers'}</option>
            ${(AWADENO.costCenters || []).map((c) => `<option value="${c.id}" ${ccFilter === c.id ? 'selected' : ''}>${escHtml(c.code)} — ${escHtml(c.name)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
        <button type="button" class="aw-btn-sm ${filter === 'ALL' ? 'aw-btn-primary' : ''}" onclick="switchSubTab('partners','ALL')">${isAr ? 'الكل' : 'All'}</button>
        <button type="button" class="aw-btn-sm ${filter === 'CUSTOMER' ? 'aw-btn-primary' : ''}" onclick="switchSubTab('partners','CUSTOMER')">${isAr ? 'عملاء' : 'Customers'}</button>
        <button type="button" class="aw-btn-sm ${filter === 'SUPPLIER' ? 'aw-btn-primary' : ''}" onclick="switchSubTab('partners','SUPPLIER')">${isAr ? 'موردون' : 'Suppliers'}</button>
      </div>

      <div style="overflow-x:auto;">
        <table class="aw-table">
          <thead>
            <tr>
              <th>${isAr ? 'الكود' : 'Code'}</th>
              <th>${isAr ? 'الاسم' : 'Name'}</th>
              <th>${isAr ? 'النوع' : 'Type'}</th>
              <th>${isAr ? 'الربط (حساب / مخزن / مركز تكلفة)' : 'Links (GL / WH / CC)'}</th>
              <th>${isAr ? 'تعديل' : 'Edit'}</th>
            </tr>
          </thead>
          <tbody>
            ${list.length === 0 ? `<tr><td colspan="5" style="text-align:center;opacity:0.7;">—</td></tr>` :
              list.map((p) => `
                <tr>
                  <td><strong>${escHtml(p.code)}</strong></td>
                  <td>${escHtml(p.name)}</td>
                  <td>${escHtml(p.type)}</td>
                  <td style="font-size:0.78rem;">${escHtml(getLinkedCodingSummary(p) || '-')}</td>
                  <td><button type="button" class="aw-btn-sm" onclick="editPartnerModal('${p.id}')">${t('editBtn')}</button></td>
                </tr>
              `).join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
};

// Add Print (Invoice + Journal Entry) button on Sales/Purchases rows
const _origRenderCommercialDomainView = renderCommercialDomainView;
renderCommercialDomainView = function (domain) {
  const isAr = AWADENO.lang === 'ar';
  const isSales = domain === 'SALES';
  const filterKey = isSales ? 'sales' : 'purchases';
  const activeFilter = AWADENO.subTabs[filterKey];
  const q = String(AWADENO.codingFilterState?.query || '').trim().toLowerCase();

  const docs = AWADENO.transactions.filter((tx) => {
    const meta = getDocMeta(tx.type);
    if (meta.domain !== domain) return false;
    if (activeFilter !== 'ALL' && tx.type !== activeFilter) return false;
    if (q) {
      const pName = getPartnerName(tx.entityId).toLowerCase();
      const it = AWADENO.items.find((i) => i.id === tx.itemId);
      const itName = (it ? `${it.code} ${it.name}` : '').toLowerCase();
      if (!String(tx.docNo || '').toLowerCase().includes(q) && !pName.includes(q) && !itName.includes(q)) return false;
    }
    return true;
  });

  const baseHtml = _origRenderCommercialDomainView(domain);
  if (!docs.length) return baseHtml;

  const rowsEnhanced = docs.map((d) => `
    <tr>
      <td><strong>${escHtml(d.docNo)}</strong></td>
      <td>${escHtml(isAr ? getDocMeta(d.type).ar : getDocMeta(d.type).en)}</td>
      <td>${escHtml(d.date)}</td>
      <td style="font-weight:700;">${fmtNum(d.grandTotal)} EGP</td>
      <td style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="aw-btn-sm aw-btn-primary" onclick="openInvoiceWithJournalPrintModal('${d.id}')">🖨️ ${isAr ? 'طباعة الفاتورة والقيد' : 'Print Inv+JE'}</button>
        ${(d.type === 'SALE' || d.type === 'PURCHASE') ? `<button type="button" class="aw-btn-sm ${d.type === 'SALE' ? 'aw-btn-success' : 'aw-btn-primary'}" onclick="openQuickSettleInvoiceModal('${d.id}')">${d.type === 'SALE' ? (isAr ? '💵 تحصيل' : '💵 Collect') : (isAr ? '💳 سداد' : '💳 Pay')}</button>` : ''}
        <button type="button" class="aw-btn-sm" onclick="openCommercialModal('${domain}', '${d.id}')">${t('editBtn')}</button>
        <button type="button" class="aw-btn-sm aw-btn-danger" onclick="deleteDocTx('${d.id}')">${t('deleteBtn')}</button>
      </td>
    </tr>
  `).join('');

  return baseHtml.replace(/<tbody>[\s\S]*?<\/tbody>/, `<tbody>${rowsEnhanced}</tbody>`);
};

// Enhance registration form to include cost center & department selectors + live search helper
const _origRenderRegistrationPageView = renderRegistrationPageView;
renderRegistrationPageView = function () {
  let html = _origRenderRegistrationPageView();
  const isAr = AWADENO.lang === 'ar';
  const d = AWADENO.regPage?.draft || {};

  const ccSelectHtml = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px;">
      <div>
        <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'مركز التكلفة:' : 'Cost Center:'}</label>
        <select id="reg-cost-center" class="aw-input" onchange="updateRegDraftField('costCenterId', this.value)">
          <option value="">${isAr ? '— اختياري —' : '— Optional —'}</option>
          ${(AWADENO.costCenters || []).map((c) => `<option value="${c.id}" ${d.costCenterId === c.id ? 'selected' : ''}>${escHtml(c.code)} — ${escHtml(c.name)}</option>`).join('')}
        </select>
      </div>
      <div>
        <label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'القسم:' : 'Department:'}</label>
        <select id="reg-department" class="aw-input" onchange="updateRegDraftField('departmentId', this.value)">
          <option value="">${isAr ? '— اختياري —' : '— Optional —'}</option>
          ${(AWADENO.departments || []).map((dp) => `<option value="${dp.id}" ${d.departmentId === dp.id ? 'selected' : ''}>${escHtml(dp.code)} — ${escHtml(dp.name)}</option>`).join('')}
        </select>
      </div>
    </div>
  `;

  const notesAnchor = `<label style="display:block;font-size:0.78rem;margin-bottom:4px;">${isAr ? 'البيان / ملاحظات الفاتورة:' : 'Notes / Description:'}</label>`;
  if (html.includes(notesAnchor)) {
    html = html.replace(notesAnchor, ccSelectHtml + notesAnchor);
  }
  return html;
};


document.addEventListener('input', (e) => {
  const id = e.target?.id;
  if (!id || !AWADENO.regPage?.active) return;
  if (id === 'vch-treasury-input') {
    const prevFx = getFxConversionInfo(AWADENO.regPage.draft, [AWADENO.regPage.draft.treasuryAccount]).isForeign;
    AWADENO.regPage.draft.treasuryDisplay = e.target.value;
    AWADENO.regPage.draft.treasuryAccount = extractAccountCodeFromInput(e.target.value);
    const nextFx = getFxConversionInfo(AWADENO.regPage.draft, [AWADENO.regPage.draft.treasuryAccount]).isForeign;
    if (prevFx !== nextFx) { renderApp(); return; }
    window.refreshRegLivePreview();
    return;
  }
  if (id === 'je-dr-input' || id === 'je-cr-input') {
    const prevFx = getFxConversionInfo(AWADENO.regPage.draft, [AWADENO.regPage.draft.drCode, AWADENO.regPage.draft.crCode]).isForeign;
    if (id === 'je-dr-input') { AWADENO.regPage.draft.drDisplay = e.target.value; AWADENO.regPage.draft.drCode = extractAccountCodeFromInput(e.target.value); }
    if (id === 'je-cr-input') { AWADENO.regPage.draft.crDisplay = e.target.value; AWADENO.regPage.draft.crCode = extractAccountCodeFromInput(e.target.value); }
    const nextFx = getFxConversionInfo(AWADENO.regPage.draft, [AWADENO.regPage.draft.drCode, AWADENO.regPage.draft.crCode]).isForeign;
    if (prevFx !== nextFx) { renderApp(); return; }
    window.refreshRegLivePreview();
    return;
  } const vMatch = id.match(/^vch-line-acc-(\d+)$/); if (vMatch) { const i = Number(vMatch[1]); if (AWADENO.regPage.draft.vchLines?.[i]) { AWADENO.regPage.draft.vchLines[i].contraAccount = extractAccountCodeFromInput(e.target.value); window.refreshRegLivePreview(); } return; }
  const map = {
    'doc-inv-acc': 'inventoryAccountCode',
    'doc-prt-acc': 'partnerAccountCode',
    'doc-rev-acc': 'revenueAccountCode',
    'doc-vat-acc': 'vatAccountCode',
    'doc-wht-acc': 'whtAccountCode',
    'doc-cogs-acc': 'cogsAccountCode',
    'doc-disc-acc': 'discountAccountCode',
    'stk-inv-acc': 'inventoryAccountCode',
    'stk-contra-acc': 'stockContraAccountCode'
  };
  if (map[id]) {
    const code = extractAccountCodeFromInput(e.target.value);
    if (code) updateRegDraftField(map[id], code);
  }
}, true);

export { AWADENO, renderApp, computeAccountStatement, computeStatementOfCashFlows, computeIncomeStatement, computeBalanceSheet };
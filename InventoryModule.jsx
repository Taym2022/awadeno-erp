import React, { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

// ملاحظة: إذا كان لديك ملف supabaseClient جاهز في مشروعك، استبدل السطرين التاليين باستيراده مباشرة
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const STOCK_FIELDS = ['current_stock', 'stock_quantity', 'quantity', 'balance', 'qty'];
const WAREHOUSE_TABLES = ['warehouses', 'inventory_warehouses'];

function detectStockField(item) {
  if (!item) return 'current_stock';
  for (const field of STOCK_FIELDS) {
    if (field in item && item[field] !== undefined) return field;
  }
  return 'current_stock';
}

function getItemStock(item) {
  if (!item) return 0;
  for (const field of STOCK_FIELDS) {
    if (item[field] !== undefined && item[field] !== null && item[field] !== '') {
      return Number(item[field]) || 0;
    }
  }
  return 0;
}

export default function InventoryModule({
  lang = 'ar',
  theme = 'dark',
}) {
  const isAr = lang === 'ar';
  const isDark = theme === 'dark';

  const [activeTab, setActiveTab] = useState('transactions'); // 'transactions' | 'items' | 'warehouses' | 'report'
  const [warehouses, setWarehouses] = useState([]);
  const [warehouseTableName, setWarehouseTableName] = useState('warehouses');
  const [items, setItems] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState(null); // { type: 'success' | 'error', text: '' }

  // نماذج الإضافة والتعديل - المخازن
  const [whForm, setWhForm] = useState({ id: null, name: '', location: '' });
  const [showWhModal, setShowWhModal] = useState(false);

  // نماذج الإضافة والتعديل - الأصناف
  const [itemForm, setItemForm] = useState({
    id: null,
    code: '',
    name: '',
    unit: 'قطعة',
    unit_cost: 0,
    opening_stock: 0,
  });
  const [showItemModal, setShowItemModal] = useState(false);

  // نماذج الإضافة والتعديل - حركات الصرف والإضافة
  const [trxForm, setTrxForm] = useState({
    id: null,
    type: 'IN',
    item_id: '',
    warehouse_id: '',
    entity_name: '',
    unit: 'قطعة',
    quantity: 1,
    unit_cost: 0,
    notes: '',
    transaction_date: new Date().toISOString().slice(0, 10),
  });
  const [showTrxModal, setShowTrxModal] = useState(false);

  // فلاتر التقرير التفصيلي
  const [reportFilters, setReportFilters] = useState({
    fromDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
    toDate: new Date().toISOString().slice(0, 10),
    warehouseId: 'ALL',
    itemId: 'ALL',
    entityName: 'ALL',
    typeFilter: 'ALL',
  });

  const notify = (type, text) => {
    setBanner({ type, text });
    setTimeout(() => {
      setBanner((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  };

  async function detectAndLoadWarehouses() {
    for (const tbl of WAREHOUSE_TABLES) {
      const { data, error } = await supabase.from(tbl).select('*').order('created_at', { ascending: false });
      if (!error) {
        setWarehouseTableName(tbl);
        setWarehouses(data || []);
        return data || [];
      }
    }
    setWarehouses([]);
    return [];
  }

  async function loadAllData() {
    setLoading(true);
    try {
      const [whData, itemsRes, trxRes] = await Promise.all([
        detectAndLoadWarehouses(),
        supabase.from('inventory_items').select('*').order('created_at', { ascending: false }),
        supabase.from('inventory_transactions').select('*').order('transaction_date', { ascending: false }),
      ]);

      if (itemsRes.error) throw itemsRes.error;
      if (trxRes.error) throw trxRes.error;

      const loadedItems = itemsRes.data || [];
      const loadedTrx = trxRes.data || [];

      setItems(loadedItems);
      setTransactions(loadedTrx);

      if (!trxForm.warehouse_id && whData.length > 0) {
        setTrxForm((prev) => ({ ...prev, warehouse_id: whData[0].id }));
      }
      if (!trxForm.item_id && loadedItems.length > 0) {
        const first = loadedItems[0];
        setTrxForm((prev) => ({
          ...prev,
          item_id: first.id,
          unit: first.unit || 'قطعة',
          unit_cost: Number(first.unit_cost) || 0,
        }));
      }
    } catch (err) {
      notify('error', err.message || (isAr ? 'تعذر تحميل البيانات' : 'Failed to load data'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllData();
  }, []);

  // إعادة احتساب رصيد وقيمة الصنف من واقع الحركات المسجلة
  async function recalculateItemBalance(itemId) {
    if (!itemId) return;
    const item = items.find((i) => i.id === itemId);
    if (!item) return;

    const { data: itemTrx, error } = await supabase
      .from('inventory_transactions')
      .select('type, transaction_type, quantity, qty')
      .eq('item_id', itemId);

    if (error) return;

    let netQty = 0;
    for (const row of itemTrx || []) {
      const t = (row.type || row.transaction_type || '').toUpperCase();
      const q = Number(row.quantity ?? row.qty ?? 0) || 0;
      if (t === 'OUT' || t === 'ISSUE' || t === 'صرف') {
        netQty -= q;
      } else {
        netQty += q;
      }
    }

    const stockField = detectStockField(item);
    const unitCost = Number(item.unit_cost) || 0;
    const totalValue = Number((netQty * unitCost).toFixed(2));

    const updatePayload = {
      [stockField]: netQty,
      total_value: totalValue,
    };

    await supabase.from('inventory_items').update(updatePayload).eq('id', itemId);
  }

  // ==================== إدارة المخازن ====================
  function openNewWarehouse() {
    setWhForm({ id: null, name: '', location: '' });
    setShowWhModal(true);
  }

  function openEditWarehouse(wh) {
    setWhForm({
      id: wh.id,
      name: wh.name || '',
      location: wh.location || wh.address || '',
    });
    setShowWhModal(true);
  }

  async function saveWarehouse(e) {
    e.preventDefault();
    if (!whForm.name.trim()) {
      notify('error', isAr ? 'يرجى إدخال اسم المخزن' : 'Warehouse name is required');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: whForm.name.trim(),
        location: whForm.location.trim(),
      };

      if (whForm.id) {
        const { error } = await supabase.from(warehouseTableName).update(payload).eq('id', whForm.id);
        if (error) throw error;
        notify('success', isAr ? 'تم تعديل بيانات المخزن بنجاح' : 'Warehouse updated successfully');
      } else {
        const { error } = await supabase.from(warehouseTableName).insert([payload]);
        if (error) throw error;
        notify('success', isAr ? 'تم إضافة المخزن بنجاح' : 'Warehouse added successfully');
      }

      setShowWhModal(false);
      await loadAllData();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setLoading(false);
    }
  }

  async function deleteWarehouse(wh) {
    const hasTrx = transactions.some((t) => t.warehouse_id === wh.id);
    if (hasTrx) {
      notify(
        'error',
        isAr
          ? 'لا يمكن حذف المخزن لوجود حركات مخزنية مرتبطة به'
          : 'Cannot delete warehouse because it has linked transactions'
      );
      return;
    }

    const confirmed = window.confirm(
      isAr ? `هل أنت متأكد من حذف المخزن "${wh.name}"؟` : `Delete warehouse "${wh.name}"?`
    );
    if (!confirmed) return;

    setLoading(true);
    try {
      const { error } = await supabase.from(warehouseTableName).delete().eq('id', wh.id);
      if (error) throw error;
      notify('success', isAr ? 'تم حذف المخزن بنجاح' : 'Warehouse deleted');
      await loadAllData();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setLoading(false);
    }
  }

  // ==================== إدارة الأصناف ====================
  function openNewItem() {
    setItemForm({
      id: null,
      code: '',
      name: '',
      unit: 'قطعة',
      unit_cost: 0,
      opening_stock: 0,
    });
    setShowItemModal(true);
  }

  function openEditItem(item) {
    setItemForm({
      id: item.id,
      code: item.code || item.item_code || '',
      name: item.name || item.item_name || '',
      unit: item.unit || 'قطعة',
      unit_cost: Number(item.unit_cost) || 0,
      opening_stock: getItemStock(item),
    });
    setShowItemModal(true);
  }

  async function saveItem(e) {
    e.preventDefault();
    if (!itemForm.name.trim()) {
      notify('error', isAr ? 'يرجى إدخال اسم الصنف' : 'Item name is required');
      return;
    }

    setLoading(true);
    try {
      const unitCost = Number(itemForm.unit_cost) || 0;
      const qty = Number(itemForm.opening_stock) || 0;
      const totalValue = Number((qty * unitCost).toFixed(2));

      const sampleItem = items[0] || {};
      const stockField = detectStockField(sampleItem);

      const basePayload = {
        name: itemForm.name.trim(),
        unit: itemForm.unit.trim() || 'قطعة',
        unit_cost: unitCost,
        total_value: totalValue,
        [stockField]: qty,
      };

      if (itemForm.code.trim()) {
        basePayload.code = itemForm.code.trim();
      }

      if (itemForm.id) {
        const { error } = await supabase.from('inventory_items').update(basePayload).eq('id', itemForm.id);
        if (error) throw error;
        notify('success', isAr ? 'تم تعديل الصنف بنجاح' : 'Item updated successfully');
      } else {
        const { error } = await supabase.from('inventory_items').insert([basePayload]);
        if (error) throw error;
        notify('success', isAr ? 'تم تكويد الصنف بنجاح' : 'Item created successfully');
      }

      setShowItemModal(false);
      await loadAllData();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setLoading(false);
    }
  }

  async function deleteItem(item) {
    const hasTrx = transactions.some((t) => t.item_id === item.id);
    if (hasTrx) {
      notify(
        'error',
        isAr
          ? 'لا يمكن حذف الصنف لوجود حركات صرف أو إضافة مسجلة عليه'
          : 'Cannot delete item with existing transactions'
      );
      return;
    }

    const confirmed = window.confirm(
      isAr ? `هل أنت متأكد من حذف الصنف "${item.name}"؟` : `Delete item "${item.name}"?`
    );
    if (!confirmed) return;

    setLoading(true);
    try {
      const { error } = await supabase.from('inventory_items').delete().eq('id', item.id);
      if (error) throw error;
      notify('success', isAr ? 'تم حذف الصنف بنجاح' : 'Item deleted');
      await loadAllData();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setLoading(false);
    }
  }

  // ==================== حركات الإضافة والصرف ====================
  function openNewTransaction(defaultType = 'IN') {
    const firstItem = items[0];
    setTrxForm({
      id: null,
      type: defaultType,
      item_id: firstItem?.id || '',
      warehouse_id: warehouses[0]?.id || '',
      entity_name: '',
      unit: firstItem?.unit || 'قطعة',
      quantity: 1,
      unit_cost: Number(firstItem?.unit_cost) || 0,
      notes: '',
      transaction_date: new Date().toISOString().slice(0, 10),
    });
    setShowTrxModal(true);
  }

  function openEditTransaction(trx) {
    setTrxForm({
      id: trx.id,
      type: (trx.type || trx.transaction_type || 'IN').toUpperCase() === 'OUT' ? 'OUT' : 'IN',
      item_id: trx.item_id || '',
      warehouse_id: trx.warehouse_id || warehouses[0]?.id || '',
      entity_name: trx.entity_name || '',
      unit: trx.unit || 'قطعة',
      quantity: Number(trx.quantity ?? trx.qty ?? 1) || 1,
      unit_cost: Number(trx.unit_cost) || 0,
      notes: trx.notes || trx.description || '',
      transaction_date: (trx.transaction_date || trx.created_at || new Date().toISOString()).slice(0, 10),
    });
    setShowTrxModal(true);
  }

  function handleTrxItemChange(newItemId) {
    const selected = items.find((i) => i.id === newItemId);
    setTrxForm((prev) => ({
      ...prev,
      item_id: newItemId,
      unit: selected?.unit || prev.unit || 'قطعة',
      unit_cost: selected ? Number(selected.unit_cost) || 0 : prev.unit_cost,
    }));
  }

  async function saveTransaction(e) {
    e.preventDefault();
    if (!trxForm.item_id) {
      notify('error', isAr ? 'يرجى اختيار الصنف' : 'Please select an item');
      return;
    }
    const qty = Number(trxForm.quantity) || 0;
    const unitCost = Number(trxForm.unit_cost) || 0;
    if (qty <= 0) {
      notify('error', isAr ? 'يجب أن تكون الكمية أكبر من صفر' : 'Quantity must be greater than zero');
      return;
    }

    setLoading(true);
    try {
      const oldTrx = trxForm.id ? transactions.find((t) => t.id === trxForm.id) : null;

      const payload = {
        type: trxForm.type,
        transaction_type: trxForm.type,
        item_id: trxForm.item_id,
        warehouse_id: trxForm.warehouse_id || null,
        entity_name: trxForm.entity_name.trim(),
        unit: trxForm.unit.trim() || 'قطعة',
        quantity: qty,
        qty: qty,
        unit_cost: unitCost,
        notes: trxForm.notes.trim(),
        transaction_date: trxForm.transaction_date,
      };

      if (trxForm.id) {
        const { error } = await supabase.from('inventory_transactions').update(payload).eq('id', trxForm.id);
        if (error) throw error;
        await recalculateItemBalance(trxForm.item_id);
        if (oldTrx?.item_id && oldTrx.item_id !== trxForm.item_id) {
          await recalculateItemBalance(oldTrx.item_id);
        }
        notify('success', isAr ? 'تم تعديل الحركة وتحديث الرصيد' : 'Transaction updated & stock recalculated');
      } else {
        const { error } = await supabase.from('inventory_transactions').insert([payload]);
        if (error) throw error;
        await recalculateItemBalance(trxForm.item_id);
        notify('success', isAr ? 'تم حفظ إذن الحركة وتحديث الرصيد' : 'Transaction saved & stock recalculated');
      }

      setShowTrxModal(false);
      await loadAllData();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setLoading(false);
    }
  }

  async function deleteTransaction(trx) {
    const confirmed = window.confirm(
      isAr
        ? 'هل أنت متأكد من حذف هذه الحركة؟ سيتم عكس أثرها على رصيد الصنف تلقائياً.'
        : 'Delete this transaction and recalculate stock?'
    );
    if (!confirmed) return;

    setLoading(true);
    try {
      const { error } = await supabase.from('inventory_transactions').delete().eq('id', trx.id);
      if (error) throw error;
      if (trx.item_id) {
        await recalculateItemBalance(trx.item_id);
      }
      notify('success', isAr ? 'تم حذف الحركة وتحديث الرصيد' : 'Transaction deleted & stock updated');
      await loadAllData();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setLoading(false);
    }
  }

  // ==================== التقرير التفصيلي ====================
  const uniqueEntities = useMemo(() => {
    const set = new Set();
    for (const t of transactions) {
      if (t.entity_name && t.entity_name.trim()) {
        set.add(t.entity_name.trim());
      }
    }
    return Array.from(set).sort();
  }, [transactions]);

  const filteredReportRows = useMemo(() => {
    return transactions
      .filter((t) => {
        const d = (t.transaction_date || t.created_at || '').slice(0, 10);
        if (reportFilters.fromDate && d < reportFilters.fromDate) return false;
        if (reportFilters.toDate && d > reportFilters.toDate) return false;

        if (reportFilters.warehouseId !== 'ALL' && t.warehouse_id !== reportFilters.warehouseId) {
          return false;
        }
        if (reportFilters.itemId !== 'ALL' && t.item_id !== reportFilters.itemId) {
          return false;
        }
        if (reportFilters.entityName !== 'ALL' && (t.entity_name || '').trim() !== reportFilters.entityName) {
          return false;
        }
        const trxType = (t.type || t.transaction_type || 'IN').toUpperCase();
        if (reportFilters.typeFilter !== 'ALL' && trxType !== reportFilters.typeFilter) {
          return false;
        }
        return true;
      })
      .map((t) => {
        const item = items.find((i) => i.id === t.item_id);
        const wh = warehouses.find((w) => w.id === t.warehouse_id);
        const qty = Number(t.quantity ?? t.qty ?? 0) || 0;
        const unitCost = Number(t.unit_cost ?? item?.unit_cost ?? 0) || 0;
        const totalCost = Number(t.total_cost ?? qty * unitCost) || 0;
        const trxType = (t.type || t.transaction_type || 'IN').toUpperCase() === 'OUT' ? 'OUT' : 'IN';

        return {
          ...t,
          dateStr: (t.transaction_date || t.created_at || '').slice(0, 10),
          trxType,
          itemName: item ? `${item.code ? item.code + ' - ' : ''}${item.name}` : '-',
          warehouseName: wh?.name || '-',
          unitLabel: t.unit || item?.unit || 'قطعة',
          entityLabel: t.entity_name || (isAr ? 'غير محدد' : 'Unspecified'),
          qty,
          unitCost,
          totalCost,
        };
      });
  }, [transactions, items, warehouses, reportFilters, isAr]);

  const reportSummary = useMemo(() => {
    let inQty = 0;
    let outQty = 0;
    let inValue = 0;
    let outValue = 0;

    for (const r of filteredReportRows) {
      if (r.trxType === 'OUT') {
        outQty += r.qty;
        outValue += r.totalCost;
      } else {
        inQty += r.qty;
        inValue += r.totalCost;
      }
    }

    return {
      count: filteredReportRows.length,
      inQty,
      outQty,
      inValue,
      outValue,
      netValue: inValue - outValue,
    };
  }, [filteredReportRows]);

  // ألوان متناسقة مع الوضع الليلي والنهاري
  const palette = isDark
    ? {
        bg: '#0b1120',
        card: '#111827',
        cardAlt: '#1e293b',
        text: '#f8fafc',
        muted: '#94a3b8',
        border: '#334155',
        accent: '#f59e0b',
        accentText: '#0f172a',
      }
    : {
        bg: '#f1f5f9',
        card: '#ffffff',
        cardAlt: '#f8fafc',
        text: '#0f172a',
        muted: '#475569',
        border: '#cbd5e1',
        accent: '#d97706',
        accentText: '#ffffff',
      };

  const liveTrxTotal = (Number(trxForm.quantity) || 0) * (Number(trxForm.unit_cost) || 0);
  const liveItemTotal = (Number(itemForm.opening_stock) || 0) * (Number(itemForm.unit_cost) || 0);

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
        minHeight: '100vh',
        padding: '16px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      {/* شريط التنبيهات */}
      {banner && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '10px',
            marginBottom: '14px',
            fontWeight: 600,
            backgroundColor: banner.type === 'error' ? '#dc2626' : '#16a34a',
            color: '#ffffff',
          }}
        >
          {banner.text}
        </div>
      )}

      {/* أزرار التنقل السريع وأدوات الإدخال */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
        <button
          onClick={() => setActiveTab('transactions')}
          style={{
            padding: '10px 14px',
            borderRadius: '8px',
            border: `1px solid ${palette.border}`,
            backgroundColor: activeTab === 'transactions' ? palette.accent : palette.card,
            color: activeTab === 'transactions' ? palette.accentText : palette.text,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {isAr ? 'إذن إضافة / صرف والحركات' : 'Transactions & Log'}
        </button>

        <button
          onClick={() => setActiveTab('items')}
          style={{
            padding: '10px 14px',
            borderRadius: '8px',
            border: `1px solid ${palette.border}`,
            backgroundColor: activeTab === 'items' ? palette.accent : palette.card,
            color: activeTab === 'items' ? palette.accentText : palette.text,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {isAr ? 'الأصناف والأسعار' : 'Items & Pricing'}
        </button>

        <button
          onClick={() => setActiveTab('warehouses')}
          style={{
            padding: '10px 14px',
            borderRadius: '8px',
            border: `1px solid ${palette.border}`,
            backgroundColor: activeTab === 'warehouses' ? palette.accent : palette.card,
            color: activeTab === 'warehouses' ? palette.accentText : palette.text,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {isAr ? 'دليل المخازن' : 'Warehouses'}
        </button>

        <button
          onClick={() => setActiveTab('report')}
          style={{
            padding: '10px 14px',
            borderRadius: '8px',
            border: `1px solid ${palette.border}`,
            backgroundColor: activeTab === 'report' ? palette.accent : palette.card,
            color: activeTab === 'report' ? palette.accentText : palette.text,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {isAr ? 'تقرير الحركة والجهات' : 'Detailed Movement Report'}
        </button>
      </div>

      {/* أزرار الإجراءات السريعة */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '18px' }}>
        <button
          onClick={() => openNewTransaction('IN')}
          style={{
            padding: '9px 14px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: '#16a34a',
            color: '#fff',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {isAr ? '+ إذن إضافة / صرف' : '+ New Movement'}
        </button>

        <button
          onClick={openNewItem}
          style={{
            padding: '9px 14px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: '#2563eb',
            color: '#fff',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {isAr ? '+ تكويد صنف' : '+ New Item'}
        </button>

        <button
          onClick={openNewWarehouse}
          style={{
            padding: '9px 14px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: '#7c3aed',
            color: '#fff',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {isAr ? '+ تكويد مخزن' : '+ New Warehouse'}
        </button>
      </div>

      {loading && (
        <div style={{ marginBottom: '12px', color: palette.muted }}>
          {isAr ? 'جاري التحديث...' : 'Syncing...'}
        </div>
      )}

      {/* ==================== تبويب 1: حركات الصرف والإضافة ==================== */}
      {activeTab === 'transactions' && (
        <div
          style={{
            backgroundColor: palette.card,
            border: `1px solid ${palette.border}`,
            borderRadius: '12px',
            padding: '14px',
            overflowX: 'auto',
          }}
        >
          <h3 style={{ marginTop: 0 }}>
            {isAr ? 'سجل حركات المخزون (تعديل / حذف)' : 'Inventory Transactions Log'}
          </h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ backgroundColor: palette.cardAlt, textAlign: isAr ? 'right' : 'left' }}>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'التاريخ' : 'Date'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'النوع' : 'Type'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'الصنف' : 'Item'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'المخزن' : 'Warehouse'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'جهة الصرف/الإضافة' : 'Entity'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'الوحدة' : 'Unit'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'الكمية' : 'Qty'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'سعر الوحدة' : 'Unit Cost'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'القيمة' : 'Total'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'إجراءات' : 'Actions'}
                </th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => {
                const item = items.find((i) => i.id === t.item_id);
                const wh = warehouses.find((w) => w.id === t.warehouse_id);
                const qty = Number(t.quantity ?? t.qty ?? 0) || 0;
                const unitCost = Number(t.unit_cost ?? item?.unit_cost ?? 0) || 0;
                const totalCost = Number(t.total_cost ?? qty * unitCost) || 0;
                const isOut = (t.type || t.transaction_type || '').toUpperCase() === 'OUT';

                return (
                  <tr key={t.id}>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                      {(t.transaction_date || t.created_at || '').slice(0, 10)}
                    </td>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: 700,
                          backgroundColor: isOut ? '#7f1d1d' : '#14532d',
                          color: '#fff',
                        }}
                      >
                        {isOut ? (isAr ? 'صرف (OUT)' : 'OUT') : isAr ? 'إضافة (IN)' : 'IN'}
                      </span>
                    </td>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                      {item ? `${item.code ? item.code + ' - ' : ''}${item.name}` : '-'}
                    </td>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                      {wh?.name || '-'}
                    </td>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                      {t.entity_name || '-'}
                    </td>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                      {t.unit || item?.unit || 'قطعة'}
                    </td>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>{qty}</td>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                      {unitCost.toFixed(2)}
                    </td>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}`, fontWeight: 700 }}>
                      {totalCost.toFixed(2)}
                    </td>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}`, whiteSpace: 'nowrap' }}>
                      <button
                        onClick={() => openEditTransaction(t)}
                        style={{
                          marginInlineEnd: '6px',
                          padding: '5px 9px',
                          borderRadius: '6px',
                          border: 'none',
                          backgroundColor: '#0284c7',
                          color: '#fff',
                          cursor: 'pointer',
                        }}
                      >
                        {isAr ? 'تعديل' : 'Edit'}
                      </button>
                      <button
                        onClick={() => deleteTransaction(t)}
                        style={{
                          padding: '5px 9px',
                          borderRadius: '6px',
                          border: 'none',
                          backgroundColor: '#dc2626',
                          color: '#fff',
                          cursor: 'pointer',
                        }}
                      >
                        {isAr ? 'حذف' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan="10" style={{ padding: '16px', textAlign: 'center', color: palette.muted }}>
                    {isAr ? 'لا توجد حركات مسجلة بعد' : 'No transactions found'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ==================== تبويب 2: الأصناف ==================== */}
      {activeTab === 'items' && (
        <div
          style={{
            backgroundColor: palette.card,
            border: `1px solid ${palette.border}`,
            borderRadius: '12px',
            padding: '14px',
            overflowX: 'auto',
          }}
        >
          <h3 style={{ marginTop: 0 }}>
            {isAr ? 'دليل الأصناف والوحدات والتكاليف (تعديل / حذف)' : 'Items Master & Valuation'}
          </h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ backgroundColor: palette.cardAlt, textAlign: isAr ? 'right' : 'left' }}>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'الكود' : 'Code'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'اسم الصنف' : 'Item Name'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'الوحدة' : 'Unit'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'الرصيد' : 'Stock'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'سعر الوحدة' : 'Unit Cost'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'القيمة الإجمالية' : 'Total Value'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'إجراءات' : 'Actions'}
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const stock = getItemStock(item);
                const cost = Number(item.unit_cost) || 0;
                const val = Number(item.total_value ?? stock * cost) || 0;
                return (
                  <tr key={item.id}>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                      {item.code || '-'}
                    </td>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}`, fontWeight: 600 }}>
                      {item.name}
                    </td>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                      {item.unit || 'قطعة'}
                    </td>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>{stock}</td>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                      {cost.toFixed(2)}
                    </td>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}`, fontWeight: 700 }}>
                      {val.toFixed(2)}
                    </td>
                    <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}`, whiteSpace: 'nowrap' }}>
                      <button
                        onClick={() => openEditItem(item)}
                        style={{
                          marginInlineEnd: '6px',
                          padding: '5px 9px',
                          borderRadius: '6px',
                          border: 'none',
                          backgroundColor: '#0284c7',
                          color: '#fff',
                          cursor: 'pointer',
                        }}
                      >
                        {isAr ? 'تعديل' : 'Edit'}
                      </button>
                      <button
                        onClick={() => deleteItem(item)}
                        style={{
                          padding: '5px 9px',
                          borderRadius: '6px',
                          border: 'none',
                          backgroundColor: '#dc2626',
                          color: '#fff',
                          cursor: 'pointer',
                        }}
                      >
                        {isAr ? 'حذف' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr>
                  <td colSpan="7" style={{ padding: '16px', textAlign: 'center', color: palette.muted }}>
                    {isAr ? 'لا توجد أصناف مكودة بعد' : 'No items found'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ==================== تبويب 3: المخازن ==================== */}
      {activeTab === 'warehouses' && (
        <div
          style={{
            backgroundColor: palette.card,
            border: `1px solid ${palette.border}`,
            borderRadius: '12px',
            padding: '14px',
            overflowX: 'auto',
          }}
        >
          <h3 style={{ marginTop: 0 }}>
            {isAr ? 'دليل المخازن (تعديل / حذف)' : 'Warehouses Directory'}
          </h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ backgroundColor: palette.cardAlt, textAlign: isAr ? 'right' : 'left' }}>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'اسم المخزن' : 'Warehouse Name'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'الموقع / الوصف' : 'Location'}
                </th>
                <th style={{ padding: '10px', borderBottom: `1px solid ${palette.border}` }}>
                  {isAr ? 'إجراءات' : 'Actions'}
                </th>
              </tr>
            </thead>
            <tbody>
              {warehouses.map((wh) => (
                <tr key={wh.id}>
                  <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}`, fontWeight: 600 }}>
                    {wh.name}
                  </td>
                  <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                    {wh.location || wh.address || '-'}
                  </td>
                  <td style={{ padding: '9px', borderBottom: `1px solid ${palette.border}`, whiteSpace: 'nowrap' }}>
                    <button
                      onClick={() => openEditWarehouse(wh)}
                      style={{
                        marginInlineEnd: '6px',
                        padding: '5px 9px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: '#0284c7',
                        color: '#fff',
                        cursor: 'pointer',
                      }}
                    >
                      {isAr ? 'تعديل' : 'Edit'}
                    </button>
                    <button
                      onClick={() => deleteWarehouse(wh)}
                      style={{
                        padding: '5px 9px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: '#dc2626',
                        color: '#fff',
                        cursor: 'pointer',
                      }}
                    >
                      {isAr ? 'حذف' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))}
              {warehouses.length === 0 && (
                <tr>
                  <td colSpan="3" style={{ padding: '16px', textAlign: 'center', color: palette.muted }}>
                    {isAr ? 'لا توجد مخازن مسجلة بعد' : 'No warehouses found'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ==================== تبويب 4: التقرير التفصيلي ==================== */}
      {activeTab === 'report' && (
        <div
          style={{
            backgroundColor: palette.card,
            border: `1px solid ${palette.border}`,
            borderRadius: '12px',
            padding: '14px',
          }}
        >
          <h3 style={{ marginTop: 0 }}>
            {isAr
              ? 'تقرير تفصيلي بحركة الأصناف والجهات والمخازن خلال فترة'
              : 'Detailed Item, Entity & Warehouse Movement Report'}
          </h3>

          {/* فلاتر التقرير */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: '10px',
              marginBottom: '14px',
              padding: '12px',
              borderRadius: '10px',
              backgroundColor: palette.cardAlt,
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px', color: palette.muted }}>
                {isAr ? 'من تاريخ' : 'From Date'}
              </label>
              <input
                type="date"
                value={reportFilters.fromDate}
                onChange={(e) => setReportFilters((p) => ({ ...p, fromDate: e.target.value }))}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${palette.border}`, backgroundColor: palette.card, color: palette.text }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px', color: palette.muted }}>
                {isAr ? 'إلى تاريخ' : 'To Date'}
              </label>
              <input
                type="date"
                value={reportFilters.toDate}
                onChange={(e) => setReportFilters((p) => ({ ...p, toDate: e.target.value }))}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${palette.border}`, backgroundColor: palette.card, color: palette.text }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px', color: palette.muted }}>
                {isAr ? 'المخزن' : 'Warehouse'}
              </label>
              <select
                value={reportFilters.warehouseId}
                onChange={(e) => setReportFilters((p) => ({ ...p, warehouseId: e.target.value }))}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${palette.border}`, backgroundColor: palette.card, color: palette.text }}
              >
                <option value="ALL">{isAr ? 'كل المخازن' : 'All Warehouses'}</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px', color: palette.muted }}>
                {isAr ? 'الصنف' : 'Item'}
              </label>
              <select
                value={reportFilters.itemId}
                onChange={(e) => setReportFilters((p) => ({ ...p, itemId: e.target.value }))}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${palette.border}`, backgroundColor: palette.card, color: palette.text }}
              >
                <option value="ALL">{isAr ? 'كل الأصناف' : 'All Items'}</option>
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.code ? `${i.code} - ` : ''}
                    {i.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px', color: palette.muted }}>
                {isAr ? 'الجهة (صرف / إضافة)' : 'Entity'}
              </label>
              <select
                value={reportFilters.entityName}
                onChange={(e) => setReportFilters((p) => ({ ...p, entityName: e.target.value }))}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${palette.border}`, backgroundColor: palette.card, color: palette.text }}
              >
                <option value="ALL">{isAr ? 'كل الجهات' : 'All Entities'}</option>
                {uniqueEntities.map((ent) => (
                  <option key={ent} value={ent}>
                    {ent}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px', color: palette.muted }}>
                {isAr ? 'نوع الحركة' : 'Movement Type'}
              </label>
              <select
                value={reportFilters.typeFilter}
                onChange={(e) => setReportFilters((p) => ({ ...p, typeFilter: e.target.value }))}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${palette.border}`, backgroundColor: palette.card, color: palette.text }}
              >
                <option value="ALL">{isAr ? 'الكل (إضافة وصرف)' : 'All'}</option>
                <option value="OUT">{isAr ? 'صرف فقط (OUT)' : 'OUT Only'}</option>
                <option value="IN">{isAr ? 'إضافة فقط (IN)' : 'IN Only'}</option>
              </select>
            </div>
          </div>

          {/* بطاقات ملخص التقرير */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '10px',
              marginBottom: '14px',
            }}
          >
            <div style={{ padding: '10px', borderRadius: '8px', backgroundColor: palette.cardAlt }}>
              <div style={{ fontSize: '12px', color: palette.muted }}>
                {isAr ? 'إجمالي كمية الصرف' : 'Total OUT Qty'}
              </div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#f87171' }}>{reportSummary.outQty}</div>
            </div>
            <div style={{ padding: '10px', borderRadius: '8px', backgroundColor: palette.cardAlt }}>
              <div style={{ fontSize: '12px', color: palette.muted }}>
                {isAr ? 'إجمالي قيمة الصرف' : 'Total OUT Value'}
              </div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#f87171' }}>
                {reportSummary.outValue.toFixed(2)}
              </div>
            </div>
            <div style={{ padding: '10px', borderRadius: '8px', backgroundColor: palette.cardAlt }}>
              <div style={{ fontSize: '12px', color: palette.muted }}>
                {isAr ? 'إجمالي كمية الإضافة' : 'Total IN Qty'}
              </div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#4ade80' }}>{reportSummary.inQty}</div>
            </div>
            <div style={{ padding: '10px', borderRadius: '8px', backgroundColor: palette.cardAlt }}>
              <div style={{ fontSize: '12px', color: palette.muted }}>
                {isAr ? 'إجمالي قيمة الإضافة' : 'Total IN Value'}
              </div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#4ade80' }}>
                {reportSummary.inValue.toFixed(2)}
              </div>
            </div>
          </div>

          {/* جدول تفاصيل التقرير */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ backgroundColor: palette.cardAlt, textAlign: isAr ? 'right' : 'left' }}>
                  <th style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                    {isAr ? 'التاريخ' : 'Date'}
                  </th>
                  <th style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                    {isAr ? 'النوع' : 'Type'}
                  </th>
                  <th style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                    {isAr ? 'المخزن' : 'Warehouse'}
                  </th>
                  <th style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                    {isAr ? 'الصنف' : 'Item'}
                  </th>
                  <th style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                    {isAr ? 'الجهة' : 'Entity'}
                  </th>
                  <th style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                    {isAr ? 'الوحدة' : 'Unit'}
                  </th>
                  <th style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                    {isAr ? 'الكمية' : 'Qty'}
                  </th>
                  <th style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                    {isAr ? 'سعر الوحدة' : 'Unit Cost'}
                  </th>
                  <th style={{ padding: '9px', borderBottom: `1px solid ${palette.border}` }}>
                    {isAr ? 'القيمة' : 'Value'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredReportRows.map((r) => (
                  <tr key={r.id}>
                    <td style={{ padding: '8px', borderBottom: `1px solid ${palette.border}` }}>{r.dateStr}</td>
                    <td style={{ padding: '8px', borderBottom: `1px solid ${palette.border}` }}>
                      {r.trxType === 'OUT' ? (isAr ? 'صرف' : 'OUT') : isAr ? 'إضافة' : 'IN'}
                    </td>
                    <td style={{ padding: '8px', borderBottom: `1px solid ${palette.border}` }}>{r.warehouseName}</td>
                    <td style={{ padding: '8px', borderBottom: `1px solid ${palette.border}` }}>{r.itemName}</td>
                    <td style={{ padding: '8px', borderBottom: `1px solid ${palette.border}` }}>{r.entityLabel}</td>
                    <td style={{ padding: '8px', borderBottom: `1px solid ${palette.border}` }}>{r.unitLabel}</td>
                    <td style={{ padding: '8px', borderBottom: `1px solid ${palette.border}` }}>{r.qty}</td>
                    <td style={{ padding: '8px', borderBottom: `1px solid ${palette.border}` }}>
                      {r.unitCost.toFixed(2)}
                    </td>
                    <td style={{ padding: '8px', borderBottom: `1px solid ${palette.border}`, fontWeight: 700 }}>
                      {r.totalCost.toFixed(2)}
                    </td>
                  </tr>
                ))}
                {filteredReportRows.length === 0 && (
                  <tr>
                    <td colSpan="9" style={{ padding: '14px', textAlign: 'center', color: palette.muted }}>
                      {isAr ? 'لا توجد حركات مطابقة للفلاتر المختارة' : 'No matching records'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== نافذة إضافة/تعديل حركة ==================== */}
      {showTrxModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 50,
          }}
        >
          <form
            onSubmit={saveTransaction}
            style={{
              width: '100%',
              maxWidth: '460px',
              backgroundColor: palette.card,
              border: `1px solid ${palette.accent}`,
              borderRadius: '14px',
              padding: '18px',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <h3 style={{ marginTop: 0 }}>
              {trxForm.id
                ? isAr
                  ? 'تعديل حركة مخزنية'
                  : 'Edit Movement'
                : isAr
                ? 'إذن إضافة / صرف'
                : 'New Inventory Movement'}
            </h3>

            <div style={{ marginBottom: '10px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>
                {isAr ? 'نوع الحركة' : 'Type'}
              </label>
              <select
                value={trxForm.type}
                onChange={(e) => setTrxForm((p) => ({ ...p, type: e.target.value }))}
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.cardAlt, color: palette.text }}
              >
                <option value="IN">{isAr ? 'إذن إضافة (IN)' : 'IN'}</option>
                <option value="OUT">{isAr ? 'إذن صرف (OUT)' : 'OUT'}</option>
              </select>
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>
                {isAr ? 'المخزن' : 'Warehouse'}
              </label>
              <select
                value={trxForm.warehouse_id}
                onChange={(e) => setTrxForm((p) => ({ ...p, warehouse_id: e.target.value }))}
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.cardAlt, color: palette.text }}
              >
                <option value="">{isAr ? 'اختر المخزن' : 'Select warehouse'}</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>
                {isAr ? 'الصنف' : 'Item'}
              </label>
              <select
                value={trxForm.item_id}
                onChange={(e) => handleTrxItemChange(e.target.value)}
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.cardAlt, color: palette.text }}
              >
                <option value="">{isAr ? 'اختر الصنف' : 'Select item'}</option>
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.code ? `${i.code} - ` : ''}
                    {i.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>
                {isAr ? 'جهة الصرف أو الإضافة' : 'Entity (Department / Supplier / Customer)'}
              </label>
              <input
                type="text"
                value={trxForm.entity_name}
                onChange={(e) => setTrxForm((p) => ({ ...p, entity_name: e.target.value }))}
                placeholder={isAr ? 'مثال: قسم البلاستيك أو مورد...' : 'e.g. Plastics Dept / Supplier'}
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.cardAlt, color: palette.text, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>
                  {isAr ? 'الوحدة' : 'Unit'}
                </label>
                <input
                  type="text"
                  value={trxForm.unit}
                  onChange={(e) => setTrxForm((p) => ({ ...p, unit: e.target.value }))}
                  style={{ width: '100%', padding: '9px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.cardAlt, color: palette.text, boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>
                  {isAr ? 'التاريخ' : 'Date'}
                </label>
                <input
                  type="date"
                  value={trxForm.transaction_date}
                  onChange={(e) => setTrxForm((p) => ({ ...p, transaction_date: e.target.value }))}
                  style={{ width: '100%', padding: '9px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.cardAlt, color: palette.text, boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px' }}>
                  {isAr ? 'الكمية' : 'Quantity'}
                </label>
                <input
                  type="number"
                  step="any"
                  value={trxForm.quantity}
                  onChange={(e) => setTrxForm((p) => ({ ...p, quantity: e.target.value }))}
                  style={{ width: '100%', padding: '8px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.cardAlt, color: palette.text, boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px' }}>
                  {isAr ? 'سعر الوحدة' : 'Unit Cost'}
                </label>
                <input
                  type="number"
                  step="any"
                  value={trxForm.unit_cost}
                  onChange={(e) => setTrxForm((p) => ({ ...p, unit_cost: e.target.value }))}
                  style={{ width: '100%', padding: '8px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.cardAlt, color: palette.text, boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px' }}>
                  {isAr ? 'القيمة' : 'Total Value'}
                </label>
                <input
                  type="text"
                  readOnly
                  value={liveTrxTotal.toFixed(2)}
                  style={{ width: '100%', padding: '8px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.bg, color: palette.accent, fontWeight: 700, boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>
                {isAr ? 'البيان / الملاحظات' : 'Notes'}
              </label>
              <input
                type="text"
                value={trxForm.notes}
                onChange={(e) => setTrxForm((p) => ({ ...p, notes: e.target.value }))}
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: '#ffffff', color: '#0f172a', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="submit"
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: palette.accent,
                  color: palette.accentText,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {isAr ? 'حفظ' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => setShowTrxModal(false)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: `1px solid ${palette.border}`,
                  backgroundColor: 'transparent',
                  color: palette.text,
                  cursor: 'pointer',
                }}
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== نافذة إضافة/تعديل صنف ==================== */}
      {showItemModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 50,
          }}
        >
          <form
            onSubmit={saveItem}
            style={{
              width: '100%',
              maxWidth: '440px',
              backgroundColor: palette.card,
              border: `1px solid ${palette.accent}`,
              borderRadius: '14px',
              padding: '18px',
            }}
          >
            <h3 style={{ marginTop: 0 }}>
              {itemForm.id ? (isAr ? 'تعديل صنف' : 'Edit Item') : isAr ? 'تكويد صنف جديد' : 'New Item'}
            </h3>

            <div style={{ marginBottom: '10px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>
                {isAr ? 'كود الصنف' : 'Item Code'}
              </label>
              <input
                type="text"
                value={itemForm.code}
                onChange={(e) => setItemForm((p) => ({ ...p, code: e.target.value }))}
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.cardAlt, color: palette.text, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>
                {isAr ? 'اسم الصنف' : 'Item Name'}
              </label>
              <input
                type="text"
                value={itemForm.name}
                onChange={(e) => setItemForm((p) => ({ ...p, name: e.target.value }))}
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.cardAlt, color: palette.text, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>
                  {isAr ? 'الوحدة' : 'Unit'}
                </label>
                <input
                  type="text"
                  value={itemForm.unit}
                  onChange={(e) => setItemForm((p) => ({ ...p, unit: e.target.value }))}
                  placeholder={isAr ? 'قطعة / كجم / متر' : 'pcs / kg / m'}
                  style={{ width: '100%', padding: '9px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.cardAlt, color: palette.text, boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>
                  {isAr ? 'سعر الوحدة' : 'Unit Cost'}
                </label>
                <input
                  type="number"
                  step="any"
                  value={itemForm.unit_cost}
                  onChange={(e) => setItemForm((p) => ({ ...p, unit_cost: e.target.value }))}
                  style={{ width: '100%', padding: '9px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.cardAlt, color: palette.text, boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>
                  {isAr ? 'الكمية / الرصيد' : 'Quantity / Stock'}
                </label>
                <input
                  type="number"
                  step="any"
                  value={itemForm.opening_stock}
                  onChange={(e) => setItemForm((p) => ({ ...p, opening_stock: e.target.value }))}
                  style={{ width: '100%', padding: '9px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.cardAlt, color: palette.text, boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>
                  {isAr ? 'القيمة' : 'Total Value'}
                </label>
                <input
                  type="text"
                  readOnly
                  value={liveItemTotal.toFixed(2)}
                  style={{ width: '100%', padding: '9px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.bg, color: palette.accent, fontWeight: 700, boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="submit"
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: palette.accent,
                  color: palette.accentText,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {isAr ? 'حفظ' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => setShowItemModal(false)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: `1px solid ${palette.border}`,
                  backgroundColor: 'transparent',
                  color: palette.text,
                  cursor: 'pointer',
                }}
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== نافذة إضافة/تعديل مخزن ==================== */}
      {showWhModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 50,
          }}
        >
          <form
            onSubmit={saveWarehouse}
            style={{
              width: '100%',
              maxWidth: '400px',
              backgroundColor: palette.card,
              border: `1px solid ${palette.accent}`,
              borderRadius: '14px',
              padding: '18px',
            }}
          >
            <h3 style={{ marginTop: 0 }}>
              {whForm.id ? (isAr ? 'تعديل مخزن' : 'Edit Warehouse') : isAr ? 'تكويد مخزن جديد' : 'New Warehouse'}
            </h3>

            <div style={{ marginBottom: '10px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>
                {isAr ? 'اسم المخزن' : 'Warehouse Name'}
              </label>
              <input
                type="text"
                value={whForm.name}
                onChange={(e) => setWhForm((p) => ({ ...p, name: e.target.value }))}
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.cardAlt, color: palette.text, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>
                {isAr ? 'الموقع / العنوان' : 'Location'}
              </label>
              <input
                type="text"
                value={whForm.location}
                onChange={(e) => setWhForm((p) => ({ ...p, location: e.target.value }))}
                style={{ width: '100%', padding: '9px', borderRadius: '8px', border: `1px solid ${palette.border}`, backgroundColor: palette.cardAlt, color: palette.text, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="submit"
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: palette.accent,
                  color: palette.accentText,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {isAr ? 'حفظ' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => setShowWhModal(false)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: `1px solid ${palette.border}`,
                  backgroundColor: 'transparent',
                  color: palette.text,
                  cursor: 'pointer',
                }}
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

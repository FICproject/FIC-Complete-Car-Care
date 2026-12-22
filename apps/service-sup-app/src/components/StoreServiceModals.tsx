import React, { useEffect, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, Wrench, X } from 'lucide-react-native';
import { BrandGradientButton } from './BrandButton';
import { EquipmentVisual } from './BrandVisuals';
import { ThemeTokens, formatINR } from '../theme/tokens';
import {
  FranchiseSLA,
  GarageService,
  SERVICE_CATEGORIES,
  STORE_CATEGORIES,
  ServiceCategory,
  ServiceDeliveryMode,
  StoreCategory,
  StoreProduct,
} from '../types/portal';

/* ---------------- 1. ADD / EDIT STORE PRODUCT MODAL ---------------- */
export const ProductFormModal: React.FC<{
  theme: ThemeTokens;
  editingProduct: StoreProduct | null | 'new';
  onClose: () => void;
  onSave: (product: Omit<StoreProduct, 'id'>, existingId?: string, fromApi?: boolean) => void;
}> = ({ theme, editingProduct, onClose, onSave }) => {
  const isNew = editingProduct === 'new';
  const existing = editingProduct && editingProduct !== 'new' ? editingProduct : null;

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<StoreCategory>(STORE_CATEGORIES[0]);
  const [unitPrice, setUnitPrice] = useState('15000');
  const [stockQty, setStockQty] = useState('10');
  const [reorderLevel, setReorderLevel] = useState('5');
  const [unit, setUnit] = useState('Unit');
  const [warrantyMonths, setWarrantyMonths] = useState('12');
  const [description, setDescription] = useState('');
  const [specsText, setSpecsText] = useState('');

  useEffect(() => {
    if (existing) {
      setSku(existing.sku);
      setName(existing.name);
      setBrand(existing.brand);
      setCategory(existing.category);
      setUnitPrice(String(existing.unitPrice));
      setStockQty(String(existing.stockQty));
      setReorderLevel(String(existing.reorderLevel));
      setUnit(existing.unit);
      setWarrantyMonths(String(existing.warrantyMonths));
      setDescription(existing.description);
      setSpecsText(existing.specs.join(', '));
    } else if (isNew) {
      setSku(`FIC-EQ-${Math.floor(100 + Math.random() * 899)}`);
      setName('');
      setBrand('FIC Industrial');
      setCategory(STORE_CATEGORIES[0]);
      setUnitPrice('18500');
      setStockQty('10');
      setReorderLevel('5');
      setUnit('Unit');
      setWarrantyMonths('12');
      setDescription('');
      setSpecsText('Commercial Duty, 1-Year FIC Support');
    }
  }, [existing, isNew]);

  if (!editingProduct) return null;

  const visualTypeForCategory = (cat: StoreCategory): StoreProduct['visualType'] => {
    if (cat === 'Pressure Washers & Vacuums') return 'pressure_washer';
    if (cat === 'Polishing & Detailing Machines') return 'polisher';
    if (cat === 'Diagnostics & Air Tools') return 'diagnostics';
    if (cat === 'Hand Toolkits & Lifts') return 'toolkit';
    return 'chemical';
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.centerOverlay, { backgroundColor: theme.overlay }]}>
        <View style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.border }]}>
          <View style={styles.between}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {existing ? `Edit Product · ${existing.sku}` : 'Add Procurement Product'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={theme.textMuted} strokeWidth={1.75} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            <View style={styles.twoCol}>
              <View style={{ flex: 0.42 }}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>SKU Code</Text>
                <TextInput
                  value={sku}
                  onChangeText={setSku}
                  style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
                />
              </View>
              <View style={{ flex: 0.58 }}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Brand</Text>
                <TextInput
                  value={brand}
                  onChangeText={setBrand}
                  style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
                />
              </View>
            </View>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Product Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Heavy-Duty Foam Cannon Pro"
              placeholderTextColor={theme.textSubtle}
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
            />
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Category</Text>
            <View style={styles.chipsWrap}>
              {STORE_CATEGORIES.map(c => {
                const active = category === c;
                return (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setCategory(c)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.brandEnd : theme.surfaceAlt,
                        borderColor: active ? theme.brandEnd : theme.borderStrong,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.text }]}>
                      {c}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.twoCol}>
              <View style={styles.flex1}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Unit Price (₹)</Text>
                <TextInput
                  value={unitPrice}
                  onChangeText={setUnitPrice}
                  keyboardType="numeric"
                  style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Stock Qty</Text>
                <TextInput
                  value={stockQty}
                  onChangeText={setStockQty}
                  keyboardType="numeric"
                  style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
                />
              </View>
            </View>
            <View style={styles.threeCol}>
              <View style={styles.flex1}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Alert ≤</Text>
                <TextInput
                  value={reorderLevel}
                  onChangeText={setReorderLevel}
                  keyboardType="numeric"
                  style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Unit</Text>
                <TextInput
                  value={unit}
                  onChangeText={setUnit}
                  style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Warranty (Mo)</Text>
                <TextInput
                  value={warrantyMonths}
                  onChangeText={setWarrantyMonths}
                  keyboardType="numeric"
                  style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
                />
              </View>
            </View>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Description</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              multiline
              style={[styles.input, styles.multiline, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
            />
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              Technical Highlights (comma separated)
            </Text>
            <TextInput
              value={specsText}
              onChangeText={setSpecsText}
              style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
            />
            <View style={styles.modalFooter}>
              <TouchableOpacity
                onPress={onClose}
                style={[styles.cancelBtn, { borderColor: theme.borderStrong }]}
              >
                <Text style={[styles.cancelBtnText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>
              <BrandGradientButton
                small
                height={40}
                disabled={!name.trim()}
                label={existing ? 'Update Product' : 'Create Product'}
                onPress={() => {
                  onSave(
                    {
                      sku: sku.trim(),
                      name: name.trim(),
                      brand: brand.trim() || 'FIC Industrial',
                      category,
                      unitPrice: Number(unitPrice) || 0,
                      gstPct: 18,
                      stockQty: Number(stockQty) || 0,
                      reorderLevel: Number(reorderLevel) || 5,
                      unit: unit.trim() || 'Unit',
                      imageUrl: existing?.imageUrl,
                      visualType: existing?.visualType ?? visualTypeForCategory(category),
                      warrantyMonths: Number(warrantyMonths) || 12,
                      description: description.trim() || 'Commercial B2B automotive equipment.',
                      specs: specsText
                        .split(',')
                        .map(s => s.trim())
                        .filter(Boolean),
                      active: true,
                    },
                    existing?.id,
                    existing?.fromApi,
                  );
                  onClose();
                }}
                style={{ flex: 1 }}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

/* ---------------- 2. VIEW PRODUCT DETAILS MODAL ---------------- */
export const ProductDetailModal: React.FC<{
  theme: ThemeTokens;
  product: StoreProduct | null;
  onClose: () => void;
  onEdit: (product: StoreProduct) => void;
}> = ({ theme, product, onClose, onEdit }) => {
  if (!product) return null;
  const isLow = product.stockQty <= product.reorderLevel;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity
        activeOpacity={1}
        onPress={onClose}
        style={[styles.centerOverlay, { backgroundColor: theme.overlay }]}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => {}}
          style={[
            styles.modalCard,
            { backgroundColor: theme.modalBg, borderColor: theme.border, padding: 0, overflow: 'hidden' },
          ]}
        >
          <View style={{ position: 'relative' }}>
            <EquipmentVisual product={product} theme={theme} height={150} />
            <TouchableOpacity onPress={onClose} style={styles.floatingClose}>
              <X size={18} color="#0F172A" strokeWidth={1.75} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
            <View>
              <Text style={{ fontSize: 11.5, color: theme.textSubtle }}>
                <Text style={{ color: theme.brandEnd, fontWeight: '700' }}>{product.sku}</Text>
                {' · '}
                {product.brand}
                {' · '}
                {product.category}
              </Text>
              <Text style={[styles.detailTitle, { color: theme.text }]}>{product.name}</Text>
            </View>
            <Text style={{ fontSize: 13, color: theme.textMuted, lineHeight: 19 }}>
              {product.description}
            </Text>
            <View
              style={[
                styles.stripRow,
                { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
              ]}
            >
              <View style={styles.stripCell}>
                <Text style={[styles.stripLabel, { color: theme.textSubtle }]}>Unit Price</Text>
                <Text style={[styles.stripVal, { color: theme.text }]}>
                  {formatINR(product.unitPrice)}
                </Text>
                <Text style={[styles.stripSub, { color: theme.textSubtle }]}>
                  +{product.gstPct}% GST
                </Text>
              </View>
              <View style={[styles.stripCell, styles.stripBorder, { borderLeftColor: theme.border }]}>
                <Text style={[styles.stripLabel, { color: theme.textSubtle }]}>Stock</Text>
                <Text style={[styles.stripVal, { color: isLow ? '#BE123C' : '#047857' }]}>
                  {product.stockQty} {product.unit}s
                </Text>
                <Text style={[styles.stripSub, { color: theme.textSubtle }]}>
                  Alert ≤ {product.reorderLevel}
                </Text>
              </View>
              <View style={[styles.stripCell, styles.stripBorder, { borderLeftColor: theme.border }]}>
                <Text style={[styles.stripLabel, { color: theme.textSubtle }]}>Warranty</Text>
                <Text style={[styles.stripVal, { color: theme.text }]}>
                  {product.warrantyMonths} Mo
                </Text>
                <Text style={[styles.stripSub, { color: theme.textSubtle }]}>FIC Support</Text>
              </View>
            </View>
            <View style={{ gap: 6 }}>
              <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                Technical Specifications
              </Text>
              {product.specs.map((spec, idx) => (
                <View key={idx} style={styles.specRow}>
                  <Check size={14} color="#D97706" strokeWidth={2} />
                  <Text style={{ fontSize: 12.5, color: theme.textMuted, flex: 1 }}>{spec}</Text>
                </View>
              ))}
            </View>
            <View style={styles.modalFooter}>
              <TouchableOpacity
                onPress={onClose}
                style={[styles.cancelBtn, { borderColor: theme.borderStrong }]}
              >
                <Text style={[styles.cancelBtnText, { color: theme.text }]}>Close</Text>
              </TouchableOpacity>
              <BrandGradientButton
                small
                height={40}
                label="Edit Product Specs"
                onPress={() => {
                  onClose();
                  onEdit(product);
                }}
                style={{ flex: 1 }}
              />
            </View>
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

/* ---------------- 3. ADD GARAGE SERVICE MODAL ---------------- */
export const AddServiceModal: React.FC<{
  theme: ThemeTokens;
  visible: boolean;
  franchises: FranchiseSLA[];
  defaultFranchiseId?: string;
  onClose: () => void;
  onSubmit: (service: Omit<GarageService, 'id'>) => void;
}> = ({ theme, visible, franchises, defaultFranchiseId, onClose, onSubmit }) => {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ServiceCategory>(SERVICE_CATEGORIES[0]);
  const [isBasic, setIsBasic] = useState(true);
  const [mode, setMode] = useState<ServiceDeliveryMode>('garage');
  const [price, setPrice] = useState('1499');
  const [duration, setDuration] = useState('60');
  const [warranty, setWarranty] = useState('30');
  const [description, setDescription] = useState('');
  const [selectedFranchises, setSelectedFranchises] = useState<string[]>([]);

  useEffect(() => {
    if (visible) {
      setCode(`SRV-CS-${Math.floor(600 + Math.random() * 390)}`);
      setName('');
      setCategory(SERVICE_CATEGORIES[0]);
      setIsBasic(true);
      setMode('garage');
      setPrice('1499');
      setDuration('60');
      setWarranty('30');
      setDescription('');
      setSelectedFranchises(
        defaultFranchiseId && defaultFranchiseId !== 'all'
          ? [defaultFranchiseId]
          : franchises.map(f => f.id),
      );
    }
  }, [visible, defaultFranchiseId, franchises]);

  if (!visible) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity
        activeOpacity={1}
        onPress={onClose}
        style={[styles.centerOverlay, { backgroundColor: theme.overlay }]}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => {}}
          style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.border }]}
        >
          <View style={styles.between}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
              <Wrench size={18} color="#D97706" strokeWidth={1.75} />
              <Text style={[styles.modalTitle, { color: theme.text }]}>Add Garage Service</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={theme.textMuted} strokeWidth={1.75} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            <View style={styles.twoCol}>
              <View style={{ flex: 0.4 }}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Code</Text>
                <TextInput
                  value={code}
                  onChangeText={setCode}
                  style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
                />
              </View>
              <View style={{ flex: 0.6 }}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Service Name</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Throttle Body Cleaning"
                  placeholderTextColor={theme.textSubtle}
                  style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
                />
              </View>
            </View>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Category</Text>
            <View style={styles.chipsWrap}>
              {SERVICE_CATEGORIES.map(c => {
                const active = category === c;
                return (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setCategory(c)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.brandEnd : theme.surfaceAlt,
                        borderColor: active ? theme.brandEnd : theme.borderStrong,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.text }]}>
                      {c}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Delivery Mode</Text>
            <View style={styles.threeCol}>
              {(
                [
                  ['garage', 'Garage'],
                  ['doorstep', 'Doorstep'],
                  ['both', 'Both'],
                ] as [ServiceDeliveryMode, string][]
              ).map(([m, label]) => {
                const active = mode === m;
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setMode(m)}
                    style={[
                      styles.chip,
                      {
                        flex: 1,
                        alignItems: 'center',
                        backgroundColor: active ? theme.brandEnd : theme.surfaceAlt,
                        borderColor: active ? theme.brandEnd : theme.borderStrong,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.text }]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.threeCol}>
              <View style={styles.flex1}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Price (₹)</Text>
                <TextInput
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="numeric"
                  style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Mins</Text>
                <TextInput
                  value={duration}
                  onChangeText={setDuration}
                  keyboardType="numeric"
                  style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
                />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Warranty (d)</Text>
                <TextInput
                  value={warranty}
                  onChangeText={setWarranty}
                  keyboardType="numeric"
                  style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
                />
              </View>
            </View>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Scope Description</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              multiline
              placeholder="Describe inspections and checklist deliverables..."
              placeholderTextColor={theme.textSubtle}
              style={[styles.input, styles.multiline, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.text }]}
            />
            <View style={styles.switchRow}>
              <Text style={{ fontSize: 12, color: theme.textMuted, flex: 1 }}>
                Classify as Core Basic Garage Service
              </Text>
              <Switch
                value={isBasic}
                onValueChange={setIsBasic}
                trackColor={{ true: theme.brand, false: theme.borderStrong }}
              />
            </View>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              Assign to Franchises ({selectedFranchises.length})
            </Text>
            <View style={styles.chipsWrap}>
              {franchises.map(f => {
                const checked = selectedFranchises.includes(f.id);
                return (
                  <TouchableOpacity
                    key={f.id}
                    onPress={() =>
                      setSelectedFranchises(prev =>
                        checked ? prev.filter(id => id !== f.id) : [...prev, f.id],
                      )
                    }
                    style={[
                      styles.chip,
                      {
                        backgroundColor: checked ? theme.brandSoft : theme.surfaceAlt,
                        borderColor: checked ? theme.brand : theme.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: checked ? theme.brandEnd : theme.textMuted },
                      ]}
                    >
                      {checked ? 'Active · ' : ''}
                      {f.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.modalFooter}>
              <TouchableOpacity
                onPress={onClose}
                style={[styles.cancelBtn, { borderColor: theme.borderStrong }]}
              >
                <Text style={[styles.cancelBtnText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>
              <BrandGradientButton
                small
                height={40}
                disabled={!name.trim()}
                label="Save Service"
                onPress={() => {
                  onSubmit({
                    code: code.trim() || `SRV-${Date.now().toString().slice(-4)}`,
                    name: name.trim(),
                    category,
                    description: description.trim() || 'Standard automotive workshop service package.',
                    isBasicGarageService: isBasic,
                    deliveryMode: mode,
                    standardPrice: Number(price) || 0,
                    estimatedDurationMins: Number(duration) || 45,
                    warrantyDays: Number(warranty) || 0,
                    franchiseIds: selectedFranchises,
                  });
                  onClose();
                }}
                style={{ flex: 1 }}
              />
            </View>
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  twoCol: { flexDirection: 'row', gap: 8 },
  threeCol: { flexDirection: 'row', gap: 8 },
  centerOverlay: { flex: 1, justifyContent: 'center', padding: 16 },
  modalCard: { borderWidth: 1, borderRadius: 18, padding: 16, maxHeight: '90%' },
  modalTitle: { fontSize: 16, fontWeight: '800', flex: 1 },
  modalBody: { paddingTop: 10, gap: 6 },
  fieldLabel: { fontSize: 11.5, fontWeight: '700', marginTop: 4 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 11, height: 40, fontSize: 13 },
  multiline: { height: 70, paddingTop: 9, textAlignVertical: 'top' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  chipText: { fontSize: 11, fontWeight: '600' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  modalFooter: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  cancelBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 16,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: { fontSize: 13, fontWeight: '700' },
  floatingClose: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailTitle: { fontSize: 17, fontWeight: '800', marginTop: 4 },
  stripRow: { flexDirection: 'row', borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  stripCell: { flex: 1, padding: 10, gap: 2 },
  stripBorder: { borderLeftWidth: 1 },
  stripLabel: { fontSize: 10, fontWeight: '600' },
  stripVal: { fontSize: 13, fontWeight: '800' },
  stripSub: { fontSize: 10 },
  specRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});

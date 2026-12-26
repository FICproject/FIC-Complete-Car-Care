import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  TextInput,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import {
  ChevronLeft,
  ChevronDown,
  Car,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  Star,
  Search,
  X,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';

const VEHICLE_TYPES = ['Car', 'SUV', 'Bike', 'Hatchback', 'Sedan'];
const FUEL_TYPES = ['Petrol', 'Diesel', 'Electric', 'CNG', 'Hybrid'];
const INDIAN_REG_REGEX = /^([A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}|[0-9]{2}BH[0-9]{4}[A-Z]{1,2})$/;

const CAR_MODELS_BY_BRAND = {
  'Maruti Suzuki': ['Swift', 'Baleno', 'Wagon R', 'Alto K10', 'Dzire', 'Brezza', 'Ertiga', 'Fronx', 'Grand Vitara', 'Ignis', 'Celerio', 'Eeco', 'Jimny', 'XL6', 'Ciaz', 'Invicto'],
  Hyundai: ['Creta', 'Venue', 'i20', 'Grand i10 Nios', 'Verna', 'Aura', 'Exter', 'Alcazar', 'Tucson', 'Ioniq 5'],
  Tata: ['Nexon', 'Punch', 'Tiago', 'Tigor', 'Altroz', 'Harrier', 'Safari', 'Curvv', 'Tiago EV', 'Nexon EV'],
  Mahindra: ['Scorpio-N', 'Scorpio Classic', 'XUV700', 'XUV 3XO', 'Thar', 'Thar Roxx', 'Bolero', 'Bolero Neo', 'XUV400'],
  Honda: ['City', 'Amaze', 'Elevate', 'Jazz', 'WR-V'],
  Toyota: ['Innova Crysta', 'Innova Hycross', 'Fortuner', 'Glanza', 'Urban Cruiser Hyryder', 'Taisor', 'Hilux', 'Camry'],
  Kia: ['Seltos', 'Sonet', 'Carens', 'Carnival', 'EV6'],
  Skoda: ['Kushaq', 'Slavia', 'Kodiaq', 'Superb'],
  Volkswagen: ['Virtus', 'Taigun', 'Tiguan'],
  MG: ['Hector', 'Hector Plus', 'Astor', 'ZS EV', 'Comet EV', 'Windsor EV'],
  Renault: ['Kwid', 'Triber', 'Kiger'],
  Nissan: ['Magnite', 'X-Trail'],
  Jeep: ['Compass', 'Meridian', 'Wrangler'],
  Ford: ['EcoSport', 'Endeavour', 'Figo', 'Aspire'],
  'Citroën': ['C3', 'C3 Aircross', 'eC3', 'Basalt', 'C5 Aircross'],
  BYD: ['Atto 3', 'Seal', 'e6', 'eMAX 7'],
  'Mercedes-Benz': ['A-Class', 'C-Class', 'E-Class', 'GLA', 'GLC', 'GLE'],
  BMW: ['2 Series', '3 Series', '5 Series', 'X1', 'X3', 'X5'],
  Audi: ['A4', 'A6', 'Q3', 'Q5', 'Q7'],
  Volvo: ['XC40', 'XC60', 'XC90', 'C40 Recharge'],
};
const BRAND_LIST = [...Object.keys(CAR_MODELS_BY_BRAND), 'Other'];

export function MyVehicleScreen({
  vehicles,
  onBack,
  onAddPress,
  onEditPress,
  onDeleteVehicle,
  onSetDefault,
}) {
  const handleDelete = (v) => {
    Alert.alert(
      'Delete Vehicle?',
      `Are you sure you want to remove ${v.reg} (${v.brand} ${v.model})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => onDeleteVehicle(v.id) },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Vehicles</Text>
        <TouchableOpacity onPress={onAddPress} style={styles.addHeaderBtn}>
          <Plus size={18} color={COLORS.white} strokeWidth={2.2} />
          <Text style={styles.addHeaderText}>Add</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {vehicles.length === 0 ? (
          <View style={styles.emptyCard}>
            <Car size={44} color={COLORS.primary} strokeWidth={1.75} />
            <Text style={styles.emptyTitle}>No Vehicles Added</Text>
            <Text style={styles.emptySub}>Add your vehicle to book roadside assistance faster.</Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={onAddPress}>
              <Text style={styles.primaryBtnText}>Add Vehicle</Text>
            </TouchableOpacity>
          </View>
        ) : (
          vehicles.map((v) => (
            <View
              key={v.id}
              style={[
                styles.card,
                v.isDefault && { borderColor: COLORS.primary, borderWidth: 1.5 },
              ]}
            >
              <View style={styles.cardTop}>
                <View style={styles.iconBox}>
                  <Car size={24} color={COLORS.navy} strokeWidth={1.75} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.regText}>{v.reg}</Text>
                    {v.isDefault && (
                      <View style={styles.defaultBadge}>
                        <Star size={10} color={COLORS.primary} strokeWidth={2.2} />
                        <Text style={styles.defaultBadgeText}>Default</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.modelText}>
                    {v.brand} {v.model}
                  </Text>
                  <Text style={styles.metaText}>
                    {v.type} • {v.fuel} • {v.year} • {v.color}
                  </Text>
                </View>
              </View>

              <View style={styles.cardActions}>
                {!v.isDefault && (
                  <TouchableOpacity
                    style={styles.actionChip}
                    onPress={() => onSetDefault(v.id)}
                  >
                    <CheckCircle2 size={14} color={COLORS.primary} strokeWidth={2} />
                    <Text style={styles.actionChipText}>Set Default</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.actionChip}
                  onPress={() => onEditPress(v)}
                >
                  <Edit3 size={14} color={COLORS.navy} strokeWidth={2} />
                  <Text style={[styles.actionChipText, { color: COLORS.navy }]}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionChip}
                  onPress={() => handleDelete(v)}
                >
                  <Trash2 size={14} color={COLORS.emergency} strokeWidth={2} />
                  <Text style={[styles.actionChipText, { color: COLORS.emergency }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        <TouchableOpacity style={styles.primaryBtn} onPress={onAddPress}>
          <Text style={styles.primaryBtnText}>+ Add New Vehicle</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

export function AddVehicleScreen({ initialVehicle = null, onBack, onSave }) {
  const [reg, setReg] = useState((initialVehicle?.reg || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
  const [brand, setBrand] = useState(initialVehicle?.brand || '');
  const [model, setModel] = useState(initialVehicle?.model || '');
  const [customBrandMode, setCustomBrandMode] = useState(
    Boolean(initialVehicle?.brand && !CAR_MODELS_BY_BRAND[initialVehicle.brand])
  );
  const [customModelMode, setCustomModelMode] = useState(false);
  const [pickerType, setPickerType] = useState(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [type, setType] = useState(initialVehicle?.type || 'Car');
  const [fuel, setFuel] = useState(initialVehicle?.fuel || 'Petrol');
  const [year, setYear] = useState(initialVehicle?.year ? String(initialVehicle.year) : '');
  const [color, setColor] = useState(initialVehicle?.color || '');

  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (saving) return;
    const normalizedReg = reg.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!normalizedReg || !brand.trim() || !model.trim() || !year.trim() || !color.trim()) {
      Alert.alert('Validation', 'Please fill in Registration Number, Brand, Model, Year, and Color.');
      return;
    }
    if (!INDIAN_REG_REGEX.test(normalizedReg)) {
      Alert.alert('Validation', 'Please enter a valid Indian vehicle registration number.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        id: initialVehicle?._id || initialVehicle?.id || '',
        reg: normalizedReg,
        brand: brand.trim(),
        model: model.trim(),
        type,
        fuel,
        year: year.trim(),
        color: color.trim(),
        isDefault: initialVehicle?.isDefault || false,
      });
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save vehicle.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <ChevronLeft size={22} color={COLORS.textPrimary} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{initialVehicle ? 'Edit Vehicle' : 'Add Vehicle'}</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.formCard}>
          <Text style={styles.label}>Registration Number *</Text>
          <TextInput
            style={styles.input}
            value={reg}
            onChangeText={(v) => setReg(v.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            placeholder="e.g. KA01AB1234"
            autoCapitalize="characters"
            maxLength={13}
            placeholderTextColor={COLORS.textSecondary}
          />

          <Text style={styles.label}>Vehicle Brand *</Text>
          <TouchableOpacity
            style={styles.dropdownBtn}
            onPress={() => {
              setPickerSearch('');
              setPickerType('brand');
            }}
            activeOpacity={0.8}
          >
            <Text style={[styles.dropdownText, !brand && styles.dropdownPlaceholder]}>
              {customBrandMode ? 'Other' : brand || 'Select Vehicle Brand'}
            </Text>
            <ChevronDown size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
          {customBrandMode && (
            <TextInput
              style={[styles.input, { marginTop: 8 }]}
              value={brand}
              onChangeText={setBrand}
              placeholder="Enter custom brand name"
              placeholderTextColor={COLORS.textSecondary}
            />
          )}

          <Text style={styles.label}>Vehicle Model *</Text>
          <TouchableOpacity
            style={[styles.dropdownBtn, !brand && styles.dropdownDisabled]}
            disabled={!brand}
            onPress={() => {
              setPickerSearch('');
              setPickerType('model');
            }}
            activeOpacity={0.8}
          >
            <Text style={[styles.dropdownText, !model && styles.dropdownPlaceholder]}>
              {!brand
                ? 'Select Vehicle Brand first'
                : customModelMode
                ? 'Other'
                : model || 'Select Vehicle Model'}
            </Text>
            <ChevronDown size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
          {customModelMode && (
            <TextInput
              style={[styles.input, { marginTop: 8 }]}
              value={model}
              onChangeText={setModel}
              placeholder="Enter custom model / variant"
              placeholderTextColor={COLORS.textSecondary}
            />
          )}

          <Text style={styles.label}>Vehicle Type</Text>
          <View style={styles.chipRow}>
            {VEHICLE_TYPES.map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setType(t)}
                style={[styles.selectChip, type === t && styles.selectChipActive]}
              >
                <Text style={[styles.selectChipText, type === t && styles.selectChipTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Fuel Type</Text>
          <View style={styles.chipRow}>
            {FUEL_TYPES.map((f) => (
              <TouchableOpacity
                key={f}
                onPress={() => setFuel(f)}
                style={[styles.selectChip, fuel === f && styles.selectChipActive]}
              >
                <Text style={[styles.selectChipText, fuel === f && styles.selectChipTextActive]}>{f}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Manufacturing Year *</Text>
          <TextInput
            style={styles.input}
            value={year}
            onChangeText={setYear}
            placeholder="e.g. 2023"
            keyboardType="number-pad"
            maxLength={4}
            placeholderTextColor={COLORS.textSecondary}
          />

          <Text style={styles.label}>Vehicle Color *</Text>
          <TextInput
            style={styles.input}
            value={color}
            onChangeText={setColor}
            placeholder="e.g. Polar White"
            placeholderTextColor={COLORS.textSecondary}
          />

          <TouchableOpacity style={[styles.primaryBtn, { marginTop: 12 }]} onPress={handleSave}>
            <Text style={styles.primaryBtnText}>{initialVehicle ? 'Update Vehicle' : 'Save Vehicle'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal
        visible={Boolean(pickerType)}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerType(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {pickerType === 'brand' ? 'Select Vehicle Brand' : `Select ${brand} Model`}
              </Text>
              <TouchableOpacity onPress={() => setPickerType(null)} style={styles.backBtn}>
                <X size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalSearchRow}>
              <Search size={16} color={COLORS.textSecondary} />
              <TextInput
                style={styles.modalSearchInput}
                value={pickerSearch}
                onChangeText={setPickerSearch}
                placeholder="Search..."
                placeholderTextColor={COLORS.textSecondary}
              />
            </View>
            <FlatList
              data={(pickerType === 'brand'
                ? BRAND_LIST
                : [...(CAR_MODELS_BY_BRAND[brand] || []), 'Other']
              ).filter((item) => item.toLowerCase().includes(pickerSearch.trim().toLowerCase()))}
              keyExtractor={(item) => item}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => {
                    if (pickerType === 'brand') {
                      if (item === 'Other') {
                        setCustomBrandMode(true);
                        setBrand('');
                      } else {
                        setCustomBrandMode(false);
                        setBrand(item);
                      }
                      setModel('');
                      setCustomModelMode(false);
                    } else {
                      if (item === 'Other') {
                        setCustomModelMode(true);
                        setModel('');
                      } else {
                        setCustomModelMode(false);
                        setModel(item);
                      }
                    }
                    setPickerType(null);
                  }}
                >
                  <Text style={styles.modalItemText}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { height: 56, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  addHeaderBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  addHeaderText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  scroll: { padding: 16, gap: 12, paddingBottom: 110 },
  emptyCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 24, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: COLORS.border },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  emptySub: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center' },
  card: { backgroundColor: COLORS.white, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 12 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 48, height: 48, borderRadius: 14, backgroundColor: '#FFF5E8', alignItems: 'center', justifyContent: 'center' },
  regText: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  defaultBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFF0DC', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  defaultBadgeText: { fontSize: 10, fontWeight: '800', color: COLORS.primary },
  modelText: { fontSize: 13, fontWeight: '700', color: COLORS.navy, marginTop: 2 },
  metaText: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  cardActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10 },
  actionChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, backgroundColor: COLORS.background },
  actionChipText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  primaryBtn: { backgroundColor: COLORS.primary, borderRadius: 24, paddingVertical: 14, alignItems: 'center', paddingHorizontal: 20 },
  primaryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
  formCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 8 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary, marginTop: 4 },
  input: { backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, height: 44, fontSize: 14, color: COLORS.textPrimary },
  inputErr: { borderColor: '#EF4444' },
  errText: { fontSize: 11, color: '#EF4444', fontWeight: '600', marginTop: 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 4 },
  selectChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.background },
  selectChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  selectChipText: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  selectChipTextActive: { color: COLORS.white },
  dropdownBtn: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownDisabled: { opacity: 0.6 },
  dropdownText: { fontSize: 14, color: COLORS.textPrimary, fontWeight: '600' },
  dropdownPlaceholder: { color: COLORS.textSecondary, fontWeight: '400' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '75%', padding: 16 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  modalSearchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 12, height: 42, marginBottom: 10 },
  modalSearchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  modalItem: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  modalItemText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
});

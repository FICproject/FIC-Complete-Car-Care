import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Car,
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  Star,
  Fuel,
  Gauge,
  Calendar,
  X,
  Shield,
  Wrench,
  AlertTriangle,
  CheckCircle2,
  Upload,
  FileText,
  Settings,
  UserCheck,
  Activity,
} from 'lucide-react';
import { useCustomer } from '../context/CustomerContext';

const VEHICLE_TYPES = [
  'Hatchback',
  'Sedan',
  'SUV',
  'MUV',
  'Luxury Car',
  'Electric Vehicle',
  'Other',
];

const FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'LPG', 'Electric', 'Hybrid'];
const TRANSMISSIONS = ['Manual', 'Automatic', 'AMT', 'CVT', 'DCT'];

const USAGE_TYPES = [
  { value: 'Personal Use', desc: 'Daily personal and family travel.' },
  { value: 'Office Commute', desc: 'Regular travel to and from the workplace.' },
  { value: 'Commercial Use', desc: 'Business and commercial transportation.' },
  { value: 'Taxi / Cab', desc: 'Used for passenger transportation.' },
  { value: 'Rental Vehicle', desc: 'Used for rental services.' },
  { value: 'Long-Distance Travel', desc: 'Frequently used for highway and long-distance journeys.' },
  { value: 'Occasional Use', desc: 'Used only occasionally.' },
];

const MONTHLY_RUNNING_OPTIONS = [
  { label: 'Below 500 KM', value: 400 },
  { label: '500–1,000 KM', value: 750 },
  { label: '1,000–2,000 KM', value: 1500 },
  { label: '2,000–3,000 KM', value: 2500 },
  { label: '3,000–5,000 KM', value: 4000 },
  { label: 'Above 5,000 KM', value: 6000 },
];

const USAGE_FREQUENCIES = [
  'Daily',
  '3–4 Days a Week',
  '1–2 Days a Week',
  'Occasionally',
];

const OWNERSHIP_TYPES = ['First Owner', 'Second Owner', 'Third Owner', 'Company Owned'];
const PURCHASE_TYPES = ['New Vehicle', 'Used Vehicle'];
const INSURANCE_TYPES = ['Comprehensive', 'Third Party', 'Own Damage'];

const EMPTY_VEHICLE = {
  regNumber: '',
  vehicleType: 'SUV',
  brand: '',
  model: '',
  variant: '',
  year: new Date().getFullYear(),
  color: '',
  image: '',
  fuelType: 'Petrol',
  transmission: 'Manual',
  engineCapacity: '',
  seatingCapacity: 5,
  odometer: '',
  chassisNumber: '',
  engineNumber: '',
  usageType: 'Personal Use',
  avgMonthlyRunning: 750,
  usageFrequency: 'Daily',
  ownerName: '',
  ownershipType: 'First Owner',
  purchaseDate: '',
  purchaseType: 'New Vehicle',
  regDate: '',
  rtoLocation: '',
  regState: '',
  regValidity: '',
  rcDocument: '',
  insuranceProvider: '',
  policyNumber: '',
  insuranceType: 'Comprehensive',
  policyStartDate: '',
  policyExpiryDate: '',
  insuranceDocument: '',
};

// Manufacturer-specific recommended service intervals (in KM)
function getManufacturerIntervalKm(vehicle) {
  const brand = (vehicle.brand || '').toLowerCase();
  const fuel = (vehicle.fuelType || '').toLowerCase();
  if (fuel === 'electric' || vehicle.vehicleType === 'Electric Vehicle') return 15000;
  if (['bmw', 'mercedes', 'audi', 'volvo', 'jaguar', 'land rover'].some((b) => brand.includes(b))) {
    return 15000;
  }
  if (['maruti', 'suzuki', 'hyundai', 'tata', 'mahindra', 'kia', 'honda', 'toyota'].some((b) => brand.includes(b))) {
    return fuel === 'diesel' ? 10000 : 10000;
  }
  return 10000;
}

function getMaintenanceInsights(vehicle, vehicleBookings) {
  const intervalKm = getManufacturerIntervalKm(vehicle);
  const currentOdo = Number(vehicle.odometer) || 0;
  const completedBookings = vehicleBookings.filter((b) => b.status === 'Completed');
  const lastServiceOdo = completedBookings.length > 0
    ? Number(completedBookings[0].odometerAtService || currentOdo - 3500)
    : Math.floor(currentOdo / intervalKm) * intervalKm;

  const nextServiceOdo = lastServiceOdo + intervalKm;
  const kmRemaining = Math.max(0, nextServiceOdo - currentOdo);
  const monthlyKm = Number(vehicle.avgMonthlyRunning) || 750;
  const monthsRemaining = monthlyKm > 0 ? +(kmRemaining / monthlyKm).toFixed(1) : null;

  let insuranceAlert = null;
  if (vehicle.policyExpiryDate) {
    const daysLeft = Math.ceil((new Date(vehicle.policyExpiryDate) - new Date()) / (1000 * 60 * 60 * 24));
    if (daysLeft < 0) {
      insuranceAlert = { type: 'expired', text: `Insurance expired ${Math.abs(daysLeft)} days ago` };
    } else if (daysLeft <= 30) {
      insuranceAlert = { type: 'warning', text: `Insurance expires in ${daysLeft} days` };
    } else {
      insuranceAlert = { type: 'ok', text: `Insurance valid (${daysLeft} days left)` };
    }
  }

  return {
    intervalKm,
    nextServiceOdo,
    kmRemaining,
    monthsRemaining,
    isDueSoon: kmRemaining <= 1000,
    insuranceAlert,
  };
}

export default function MyVehiclesPage({
  embeddedAddOnly = false,
  externalOpen = false,
  onExternalClose,
  onVehicleAdded,
} = {}) {
  const { vehicles, bookings, addVehicle, updateVehicle, deleteVehicle } = useCustomer();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [defaultId, setDefaultId] = useState(vehicles[0]?.id || '');

  const [showForm, setShowForm] = useState(searchParams.get('add') === 'true');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_VEHICLE);
  const [errors, setErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState('');
  const [detailVehicle, setDetailVehicle] = useState(null);
  const [deleteConfirmVehicle, setDeleteConfirmVehicle] = useState(null);

  const defaultVehicle = useMemo(
    () => vehicles.find((v) => v.id === defaultId) || vehicles[0] || null,
    [vehicles, defaultId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      const matchesSearch =
        !q ||
        (v.regNumber || '').toLowerCase().includes(q) ||
        (v.brand || '').toLowerCase().includes(q) ||
        (v.model || '').toLowerCase().includes(q);
      const matchesType = typeFilter === 'All' || v.vehicleType === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [vehicles, search, typeFilter]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_VEHICLE);
    setErrors({});
    setShowForm(true);
  };

  const openEdit = (v) => {
    setEditingId(v.id);
    setForm({ ...EMPTY_VEHICLE, ...v });
    setErrors({});
    setShowForm(true);
  };

  const handleFileChange = (field, e, allowedTypes, maxMb = 5) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!allowedTypes.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        [field]: `Invalid file format. Allowed: ${allowedTypes.map((t) => t.split('/')[1].toUpperCase()).join(', ')}`,
      }));
      return;
    }
    if (file.size > maxMb * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, [field]: `File size must be under ${maxMb}MB.` }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, [field]: reader.result }));
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    };
    reader.readAsDataURL(file);
  };

  const validateField = (field, value) => {
    let msg = '';
    if (field === 'regNumber') {
      const normalized = (value || '').toUpperCase().replace(/[\s-]+/g, '');
      if (!normalized) {
        msg = 'Registration number is mandatory.';
      } else if (!/^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/.test(normalized)) {
        msg = 'Enter a valid Indian registration number (e.g., KA03MN4821).';
      }
    } else if (field === 'brand') {
      if (!value.trim()) {
        msg = 'Vehicle brand is mandatory.';
      } else if (!/^[A-Za-z][A-Za-z\s\-&]{1,39}$/.test(value.trim())) {
        msg = 'Enter a valid brand name using letters only (e.g., Hyundai).';
      }
    } else if (field === 'model') {
      if (!value.trim()) {
        msg = 'Vehicle model is mandatory.';
      } else if (!/^[A-Za-z][A-Za-z0-9\s\-]{1,39}$/.test(value.trim())) {
        msg = 'Enter a valid model name starting with a letter (e.g., Creta, i20).';
      }
    } else if (field === 'color') {
      if (value.trim() && !/^[A-Za-z\s]{2,30}$/.test(value.trim())) {
        msg = 'Enter a valid color name using letters only (e.g., Polar White).';
      }
    }
    setErrors((prev) => {
      const next = { ...prev };
      if (msg) next[field] = msg;
      else delete next[field];
      return next;
    });
  };

  const validateForm = () => {
    const nextErrors = {};
    const normalized = (form.regNumber || '').toUpperCase().replace(/[\s-]+/g, '');
    if (!normalized) {
      nextErrors.regNumber = 'Registration number is mandatory.';
    } else if (!/^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/.test(normalized)) {
      nextErrors.regNumber = 'Enter a valid Indian registration number (e.g., KA03MN4821).';
    } else {
      const duplicate = vehicles.some(
        (v) => v.id !== editingId && (v.regNumber || '').toUpperCase().replace(/[\s-]+/g, '') === normalized
      );
      if (duplicate) {
        nextErrors.regNumber = 'This registration number is already registered in your account.';
      }
    }

    if (!form.vehicleType) nextErrors.vehicleType = 'Vehicle type is mandatory.';

    if (!form.brand.trim()) {
      nextErrors.brand = 'Vehicle brand is mandatory.';
    } else if (!/^[A-Za-z][A-Za-z\s\-&]{1,39}$/.test(form.brand.trim())) {
      nextErrors.brand = 'Enter a valid brand name using letters only (e.g., Hyundai, Maruti Suzuki).';
    }

    if (!form.model.trim()) {
      nextErrors.model = 'Vehicle model is mandatory.';
    } else if (!/^[A-Za-z][A-Za-z0-9\s\-]{1,39}$/.test(form.model.trim())) {
      nextErrors.model = 'Enter a valid model name starting with a letter (e.g., Creta, i20).';
    }

    if (form.color && form.color.trim() && !/^[A-Za-z\s]{2,30}$/.test(form.color.trim())) {
      nextErrors.color = 'Enter a valid color name using letters only (e.g., Polar White).';
    }

    const yearNum = Number(form.year);
    if (!form.year || isNaN(yearNum) || yearNum < 1980 || yearNum > new Date().getFullYear() + 1) {
      nextErrors.year = 'Enter a valid manufacturing year.';
    }

    if (!form.fuelType) nextErrors.fuelType = 'Fuel type is mandatory.';
    if (!form.transmission) nextErrors.transmission = 'Transmission type is mandatory.';

    if (form.odometer === '' || form.odometer === null || isNaN(Number(form.odometer)) || Number(form.odometer) < 0) {
      nextErrors.odometer = 'Current odometer reading must be a valid non-negative number.';
    }

    if (!form.usageType) nextErrors.usageType = 'Please select how you use your vehicle.';

    if (
      form.avgMonthlyRunning === '' ||
      form.avgMonthlyRunning === null ||
      isNaN(Number(form.avgMonthlyRunning)) ||
      Number(form.avgMonthlyRunning) < 0
    ) {
      nextErrors.avgMonthlyRunning = 'Average monthly running must be a valid non-negative number.';
    }

    if (!form.ownerName.trim()) nextErrors.ownerName = 'Registered owner name is mandatory.';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = {
      ...form,
      regNumber: form.regNumber.toUpperCase().trim(),
      odometer: Number(form.odometer),
      avgMonthlyRunning: Number(form.avgMonthlyRunning),
      year: Number(form.year),
    };

    if (editingId) {
      updateVehicle(editingId, payload);
      setSuccessMsg(`Vehicle ${payload.regNumber} updated successfully.`);
    } else {
      const created = await addVehicle(payload);
      setSuccessMsg(`Vehicle ${payload.regNumber} added to your garage.`);
      onVehicleAdded?.(created);
      onExternalClose?.();
    }
    setShowForm(false);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const confirmDelete = () => {
    if (!deleteConfirmVehicle) return;
    deleteVehicle(deleteConfirmVehicle.id);
    setSuccessMsg(`Vehicle ${deleteConfirmVehicle.regNumber} removed.`);
    setDeleteConfirmVehicle(null);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171717]">My Vehicles</h1>
            <p className="text-sm text-[#666666] mt-1">
              Manage your registered vehicles, usage details, and smart maintenance reminders.
            </p>
          </div>
          <button
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-2 bg-[#E5091B] text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-[#B80716] transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" strokeWidth={1.75} />
            Add New Vehicle
          </button>
        </div>

        {/* Success Banner */}
        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl flex items-center justify-between text-sm font-medium">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
              {successMsg}
            </span>
            <button onClick={() => setSuccessMsg('')} className="text-emerald-600 hover:text-emerald-800">
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-50 text-[#E5091B] flex items-center justify-center">
              <Car className="w-6 h-6" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#888888]">
                Total Registered Vehicles
              </p>
              <p className="text-2xl font-extrabold text-[#171717]">{vehicles.length}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Star className="w-6 h-6 fill-amber-500" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#888888]">
                Default Vehicle
              </p>
              <p className="text-base font-extrabold text-[#171717] truncate">
                {defaultVehicle
                  ? `${defaultVehicle.brand} ${defaultVehicle.model} (${defaultVehicle.regNumber})`
                  : 'None selected'}
              </p>
            </div>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#888888] absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Registration Number, Brand, or Model..."
              className="w-full pl-10 pr-4 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-4 py-2.5 border border-[#E5E5E5] rounded-xl text-sm bg-white focus:outline-none focus:border-[#E5091B]"
          >
            <option value="All">All Vehicle Types</option>
            {VEHICLE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Vehicle Cards */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-12 text-center">
            <Car className="w-12 h-12 text-[#CCCCCC] mx-auto mb-3" strokeWidth={1.75} />
            <h3 className="text-lg font-bold text-[#171717]">No vehicles found</h3>
            <p className="text-sm text-[#666666] mt-1 mb-5">
              {vehicles.length === 0
                ? 'Add your first vehicle to get started with smart maintenance and instant service booking.'
                : 'Try adjusting your search or vehicle type filter.'}
            </p>
            {vehicles.length === 0 && (
              <button
                onClick={openAdd}
                className="inline-flex items-center gap-2 bg-[#E5091B] text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-[#B80716]"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} />
                Add New Vehicle
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((v) => {
              const isDefault = defaultVehicle?.id === v.id;
              return (
                <div
                  key={v.id}
                  className={`bg-white rounded-2xl border overflow-hidden flex flex-col transition-shadow hover:shadow-md ${
                    isDefault ? 'border-[#E5091B]' : 'border-[#EBEBEB]'
                  }`}
                >
                  {/* Vehicle Image */}
                  <div className="relative h-44 bg-[#171717] flex items-center justify-center overflow-hidden">
                    {v.image ? (
                      <img src={v.image} alt={`${v.brand} ${v.model}`} className="w-full h-full object-cover" />
                    ) : (
                      <Car className="w-16 h-16 text-[#555555]" strokeWidth={1.5} />
                    )}
                    <span className="absolute top-3 left-3 bg-[#171717]/85 text-white text-xs font-bold px-2.5 py-1 rounded-lg tracking-wide">
                      {v.regNumber}
                    </span>
                    {isDefault && (
                      <span className="absolute top-3 right-3 bg-[#E5091B] text-white text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1">
                        <Star className="w-3 h-3 fill-white" strokeWidth={1.75} />
                        Default
                      </span>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col space-y-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-lg font-extrabold text-[#171717] truncate">
                          {v.brand} {v.model}
                        </h3>
                        <span className="text-xs font-semibold bg-[#F5F5F5] text-[#555555] px-2 py-0.5 rounded-md">
                          {v.year}
                        </span>
                      </div>
                      <p className="text-xs text-[#777777] mt-0.5">
                        {v.vehicleType || 'Car'} {v.variant ? `• ${v.variant}` : ''}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-xs text-[#555555]">
                      <div className="flex items-center gap-1.5 bg-[#FAFAFA] px-2.5 py-2 rounded-lg border border-[#F0F0F0]">
                        <Fuel className="w-3.5 h-3.5 text-[#E5091B]" strokeWidth={1.75} />
                        <span>{v.fuelType}</span>
                      </div>
                      <div className="flex items-center gap-1.5 bg-[#FAFAFA] px-2.5 py-2 rounded-lg border border-[#F0F0F0]">
                        <Settings className="w-3.5 h-3.5 text-[#E5091B]" strokeWidth={1.75} />
                        <span>{v.transmission}</span>
                      </div>
                      <div className="flex items-center gap-1.5 bg-[#FAFAFA] px-2.5 py-2 rounded-lg border border-[#F0F0F0]">
                        <Gauge className="w-3.5 h-3.5 text-[#E5091B]" strokeWidth={1.75} />
                        <span>{Number(v.odometer || 0).toLocaleString('en-IN')} KM</span>
                      </div>
                      <div className="flex items-center gap-1.5 bg-[#FAFAFA] px-2.5 py-2 rounded-lg border border-[#F0F0F0]">
                        <Activity className="w-3.5 h-3.5 text-[#E5091B]" strokeWidth={1.75} />
                        <span className="truncate">{v.usageType || 'Personal Use'}</span>
                      </div>
                    </div>

                    {v.policyExpiryDate && (
                      <div className="flex items-center gap-2 text-xs text-[#666666] bg-blue-50/60 border border-blue-100 px-3 py-2 rounded-lg">
                        <Shield className="w-3.5 h-3.5 text-blue-600 shrink-0" strokeWidth={1.75} />
                        <span>Insurance Expiry: {v.policyExpiryDate}</span>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="pt-2 mt-auto border-t border-[#F0F0F0] space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setDetailVehicle(v)}
                          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold text-[#171717] hover:bg-[#F5F5F5]"
                        >
                          <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                          View Details
                        </button>
                        <Link
                          to={`/book?vehicle=${v.id}`}
                          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#E5091B] text-white text-xs font-bold hover:bg-[#B80716]"
                        >
                          <Wrench className="w-3.5 h-3.5" strokeWidth={1.75} />
                          Book Service
                        </Link>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        {!isDefault ? (
                          <button
                            onClick={() => setDefaultId(v.id)}
                            className="text-xs font-semibold text-[#555555] hover:text-[#E5091B] flex items-center gap-1"
                          >
                            <Star className="w-3.5 h-3.5" strokeWidth={1.75} />
                            Set as Default
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-[#E5091B]">Primary Vehicle</span>
                        )}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEdit(v)}
                            className="p-1.5 text-[#666666] hover:text-[#171717] rounded-lg hover:bg-[#F5F5F5]"
                            title="Edit Vehicle"
                          >
                            <Edit2 className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmVehicle(v)}
                            className="p-1.5 text-[#666666] hover:text-[#E5091B] rounded-lg hover:bg-red-50"
                            title="Delete Vehicle"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Vehicle Modal */}
      {(embeddedAddOnly ? externalOpen : showForm) &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="sticky top-0 z-10 bg-white border-b border-[#EBEBEB] px-6 py-4 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold text-[#171717]">
                    {editingId ? 'Edit Vehicle' : 'Add New Vehicle'}
                  </h2>
                  <p className="text-xs text-[#666666]">
                    Fields marked with * are mandatory.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowForm(false);
                    onExternalClose?.();
                  }}
                  className="p-2 rounded-xl hover:bg-[#F5F5F5] text-[#666666]"
                >
                  <X className="w-5 h-5" strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-8">
                {/* Section A: Basic Vehicle Information */}
                <section className="space-y-4">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#E5091B] border-b border-[#F0F0F0] pb-2">
                    Section A: Basic Vehicle Information
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">
                        Vehicle Registration Number *
                      </label>
                      <input
                        type="text"
                        maxLength={13}
                        value={form.regNumber}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          setForm({ ...form, regNumber: val });
                          validateField('regNumber', val);
                        }}
                        placeholder="e.g., KA03MN4821"
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm uppercase focus:outline-none focus:border-[#E5091B]"
                      />
                      {errors.regNumber && <p className="text-xs text-[#E5091B] mt-1">{errors.regNumber}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Vehicle Type *</label>
                      <select
                        value={form.vehicleType}
                        onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm bg-white focus:outline-none focus:border-[#E5091B]"
                      >
                        {VEHICLE_TYPES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                      {errors.vehicleType && <p className="text-xs text-[#E5091B] mt-1">{errors.vehicleType}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Vehicle Brand *</label>
                      <select
                        value={form.brand}
                        onChange={(e) => {
                          setForm({ ...form, brand: e.target.value });
                          validateField('brand', e.target.value);
                        }}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm bg-white focus:outline-none focus:border-[#E5091B]"
                      >
                        <option value="">Select Car Brand</option>
                        {[
                          'Maruti Suzuki',
                          'Hyundai',
                          'Tata',
                          'Mahindra',
                          'Kia',
                          'Toyota',
                          'Honda',
                          'MG',
                          'Skoda',
                          'Volkswagen',
                          'Renault',
                          'Nissan',
                          'Ford',
                          'Jeep',
                          'Citroen',
                          'BMW',
                          'Mercedes-Benz',
                          'Audi',
                          'Volvo',
                          'Jaguar',
                          'Land Rover',
                          'Porsche',
                          'Lexus',
                          'BYD',
                          'Other',
                        ].map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                      {errors.brand && <p className="text-xs text-[#E5091B] mt-1">{errors.brand}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Vehicle Model *</label>
                      <input
                        type="text"
                        value={form.model}
                        onChange={(e) => {
                          setForm({ ...form, model: e.target.value });
                          validateField('model', e.target.value);
                        }}
                        placeholder="e.g., Creta"
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                      {errors.model && <p className="text-xs text-[#E5091B] mt-1">{errors.model}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Vehicle Variant</label>
                      <input
                        type="text"
                        value={form.variant}
                        onChange={(e) => setForm({ ...form, variant: e.target.value })}
                        placeholder="e.g., SX(O)"
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Manufacturing Year *</label>
                      <input
                        type="number"
                        value={form.year}
                        onChange={(e) => setForm({ ...form, year: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                      {errors.year && <p className="text-xs text-[#E5091B] mt-1">{errors.year}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Vehicle Color</label>
                      <input
                        type="text"
                        value={form.color}
                        onChange={(e) => {
                          setForm({ ...form, color: e.target.value });
                          validateField('color', e.target.value);
                        }}
                        placeholder="e.g., Polar White"
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                      {errors.color && <p className="text-xs text-[#E5091B] mt-1">{errors.color}</p>}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-[#333333] mb-1">Vehicle Image Upload</label>
                      <label className="flex items-center gap-3 px-4 py-2.5 border border-dashed border-[#CCCCCC] rounded-xl cursor-pointer hover:border-[#E5091B] text-sm text-[#666666]">
                        <Upload className="w-4 h-4 text-[#E5091B]" strokeWidth={1.75} />
                        <span>{form.image ? 'Image selected (click to change)' : 'Upload JPG/PNG (max 5MB)'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => handleFileChange('image', e, ['image/jpeg', 'image/png', 'image/webp'])}
                        />
                      </label>
                      {errors.image && <p className="text-xs text-[#E5091B] mt-1">{errors.image}</p>}
                    </div>
                  </div>
                </section>

                {/* Section B: Vehicle Technical Information */}
                <section className="space-y-4">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#E5091B] border-b border-[#F0F0F0] pb-2">
                    Section B: Vehicle Technical Information
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Fuel Type *</label>
                      <select
                        value={form.fuelType}
                        onChange={(e) => setForm({ ...form, fuelType: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm bg-white focus:outline-none focus:border-[#E5091B]"
                      >
                        {FUEL_TYPES.map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                      {errors.fuelType && <p className="text-xs text-[#E5091B] mt-1">{errors.fuelType}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Transmission Type *</label>
                      <select
                        value={form.transmission}
                        onChange={(e) => setForm({ ...form, transmission: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm bg-white focus:outline-none focus:border-[#E5091B]"
                      >
                        {TRANSMISSIONS.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                      {errors.transmission && <p className="text-xs text-[#E5091B] mt-1">{errors.transmission}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Engine Capacity (CC)</label>
                      <input
                        type="text"
                        value={form.engineCapacity}
                        onChange={(e) => setForm({ ...form, engineCapacity: e.target.value })}
                        placeholder="e.g., 1497 cc"
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Seating Capacity</label>
                      <input
                        type="number"
                        value={form.seatingCapacity}
                        onChange={(e) => setForm({ ...form, seatingCapacity: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Current Odometer Reading (KM) *</label>
                      <input
                        type="number"
                        min="0"
                        value={form.odometer}
                        onChange={(e) => setForm({ ...form, odometer: e.target.value })}
                        placeholder="e.g., 45000"
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                      {errors.odometer && <p className="text-xs text-[#E5091B] mt-1">{errors.odometer}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Chassis Number</label>
                      <input
                        type="text"
                        value={form.chassisNumber}
                        onChange={(e) => setForm({ ...form, chassisNumber: e.target.value.toUpperCase() })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm uppercase focus:outline-none focus:border-[#E5091B]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Engine Number</label>
                      <input
                        type="text"
                        value={form.engineNumber}
                        onChange={(e) => setForm({ ...form, engineNumber: e.target.value.toUpperCase() })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm uppercase focus:outline-none focus:border-[#E5091B]"
                      />
                    </div>
                  </div>
                </section>

                {/* Section C: Vehicle Usage Details */}
                <section className="space-y-5 bg-[#FAFAFA] p-5 rounded-2xl border border-[#EBEBEB]">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#E5091B] border-b border-[#E5E5E5] pb-2">
                    Section C: Vehicle Usage Details
                  </h3>

                  <div>
                    <label className="block text-xs font-bold text-[#333333] mb-1">
                      1. How many kilometres does your vehicle currently run? (KM) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.odometer}
                      onChange={(e) => setForm({ ...form, odometer: e.target.value })}
                      placeholder="Example: 45000"
                      className="w-full sm:w-72 px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm bg-white focus:outline-none focus:border-[#E5091B]"
                    />
                    {errors.odometer && <p className="text-xs text-[#E5091B] mt-1">{errors.odometer}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#333333] mb-2">
                      2. How do you use your vehicle? *
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {USAGE_TYPES.map((u) => {
                        const selected = form.usageType === u.value;
                        return (
                          <button
                            key={u.value}
                            type="button"
                            onClick={() => setForm({ ...form, usageType: u.value })}
                            className={`text-left p-3 rounded-xl border transition-all ${
                              selected
                                ? 'border-[#E5091B] bg-red-50/60'
                                : 'border-[#E5E5E5] bg-white hover:border-[#CCCCCC]'
                            }`}
                          >
                            <p className="text-xs font-bold text-[#171717]">{u.value}</p>
                            <p className="text-[11px] text-[#666666] mt-0.5">{u.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                    {errors.usageType && <p className="text-xs text-[#E5091B] mt-1">{errors.usageType}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#333333] mb-2">
                      3. Approximately how many kilometres do you drive per month?
                    </label>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {MONTHLY_RUNNING_OPTIONS.map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setForm({ ...form, avgMonthlyRunning: opt.value })}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                            Number(form.avgMonthlyRunning) === opt.value
                              ? 'bg-[#E5091B] text-white border-[#E5091B]'
                              : 'bg-white text-[#333333] border-[#E5E5E5]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={form.avgMonthlyRunning}
                      onChange={(e) => setForm({ ...form, avgMonthlyRunning: e.target.value })}
                      placeholder="Or enter exact KM per month"
                      className="w-full sm:w-72 px-3.5 py-2 border border-[#E5E5E5] rounded-xl text-sm bg-white focus:outline-none focus:border-[#E5091B]"
                    />
                    {errors.avgMonthlyRunning && (
                      <p className="text-xs text-[#E5091B] mt-1">{errors.avgMonthlyRunning}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#333333] mb-2">
                      4. How frequently do you use your vehicle?
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {USAGE_FREQUENCIES.map((freq) => (
                        <button
                          key={freq}
                          type="button"
                          onClick={() => setForm({ ...form, usageFrequency: freq })}
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                            form.usageFrequency === freq
                              ? 'bg-[#171717] text-white border-[#171717]'
                              : 'bg-white text-[#333333] border-[#E5E5E5]'
                          }`}
                        >
                          {freq}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Section D: Ownership Information */}
                <section className="space-y-4">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#E5091B] border-b border-[#F0F0F0] pb-2">
                    Section D: Ownership Information
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Registered Owner Name *</label>
                      <input
                        type="text"
                        value={form.ownerName}
                        onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                        placeholder="Full name as on RC"
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                      {errors.ownerName && <p className="text-xs text-[#E5091B] mt-1">{errors.ownerName}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Ownership Type</label>
                      <select
                        value={form.ownershipType}
                        onChange={(e) => setForm({ ...form, ownershipType: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm bg-white focus:outline-none focus:border-[#E5091B]"
                      >
                        {OWNERSHIP_TYPES.map((o) => (
                          <option key={o} value={o}>{o}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Purchase Date</label>
                      <input
                        type="date"
                        value={form.purchaseDate}
                        onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Purchase Type</label>
                      <select
                        value={form.purchaseType}
                        onChange={(e) => setForm({ ...form, purchaseType: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm bg-white focus:outline-none focus:border-[#E5091B]"
                      >
                        {PURCHASE_TYPES.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </section>

                {/* Section E: Registration Information */}
                <section className="space-y-4">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#E5091B] border-b border-[#F0F0F0] pb-2">
                    Section E: Registration Information
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Registration Date</label>
                      <input
                        type="date"
                        value={form.regDate}
                        onChange={(e) => setForm({ ...form, regDate: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">RTO Location</label>
                      <input
                        type="text"
                        value={form.rtoLocation}
                        onChange={(e) => setForm({ ...form, rtoLocation: e.target.value })}
                        placeholder="e.g., Bengaluru East"
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Registration State</label>
                      <input
                        type="text"
                        value={form.regState}
                        onChange={(e) => setForm({ ...form, regState: e.target.value })}
                        placeholder="e.g., Karnataka"
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Registration Validity</label>
                      <input
                        type="date"
                        value={form.regValidity}
                        onChange={(e) => setForm({ ...form, regValidity: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-[#333333] mb-1">RC Document Upload</label>
                      <label className="flex items-center gap-3 px-4 py-2.5 border border-dashed border-[#CCCCCC] rounded-xl cursor-pointer hover:border-[#E5091B] text-sm text-[#666666]">
                        <FileText className="w-4 h-4 text-[#E5091B]" strokeWidth={1.75} />
                        <span>{form.rcDocument ? 'RC Document uploaded' : 'Upload PDF/JPG/PNG (max 5MB)'}</span>
                        <input
                          type="file"
                          accept="application/pdf,image/jpeg,image/png"
                          className="hidden"
                          onChange={(e) =>
                            handleFileChange('rcDocument', e, ['application/pdf', 'image/jpeg', 'image/png'])
                          }
                        />
                      </label>
                      {errors.rcDocument && <p className="text-xs text-[#E5091B] mt-1">{errors.rcDocument}</p>}
                    </div>
                  </div>
                </section>

                {/* Section F: Insurance Information */}
                <section className="space-y-4">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#E5091B] border-b border-[#F0F0F0] pb-2">
                    Section F: Insurance Information
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Insurance Provider</label>
                      <input
                        type="text"
                        value={form.insuranceProvider}
                        onChange={(e) => setForm({ ...form, insuranceProvider: e.target.value })}
                        placeholder="e.g., HDFC ERGO"
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Policy Number</label>
                      <input
                        type="text"
                        value={form.policyNumber}
                        onChange={(e) => setForm({ ...form, policyNumber: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Insurance Type</label>
                      <select
                        value={form.insuranceType}
                        onChange={(e) => setForm({ ...form, insuranceType: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm bg-white focus:outline-none focus:border-[#E5091B]"
                      >
                        {INSURANCE_TYPES.map((i) => (
                          <option key={i} value={i}>{i}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Insurance Start Date</label>
                      <input
                        type="date"
                        value={form.policyStartDate}
                        onChange={(e) => setForm({ ...form, policyStartDate: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Insurance Expiry Date</label>
                      <input
                        type="date"
                        value={form.policyExpiryDate}
                        onChange={(e) => setForm({ ...form, policyExpiryDate: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:border-[#E5091B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#333333] mb-1">Insurance Document Upload</label>
                      <label className="flex items-center gap-3 px-4 py-2.5 border border-dashed border-[#CCCCCC] rounded-xl cursor-pointer hover:border-[#E5091B] text-sm text-[#666666]">
                        <FileText className="w-4 h-4 text-[#E5091B]" strokeWidth={1.75} />
                        <span>{form.insuranceDocument ? 'Policy uploaded' : 'Upload PDF/JPG/PNG'}</span>
                        <input
                          type="file"
                          accept="application/pdf,image/jpeg,image/png"
                          className="hidden"
                          onChange={(e) =>
                            handleFileChange('insuranceDocument', e, ['application/pdf', 'image/jpeg', 'image/png'])
                          }
                        />
                      </label>
                      {errors.insuranceDocument && (
                        <p className="text-xs text-[#E5091B] mt-1">{errors.insuranceDocument}</p>
                      )}
                    </div>
                  </div>
                </section>

                {/* Form Footer */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#EBEBEB]">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-5 py-2.5 rounded-xl border border-[#E5E5E5] text-sm font-semibold text-[#555555] hover:bg-[#F5F5F5]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#E5091B] text-white text-sm font-bold hover:bg-[#B80716]"
                  >
                    Save Vehicle
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Vehicle Details Modal */}
      {detailVehicle &&
        createPortal(
          (() => {
            const vBookings = bookings.filter(
              (b) => b.vehicleId === detailVehicle.id || b.regNumber === detailVehicle.regNumber
            );
            const insights = getMaintenanceInsights(detailVehicle, vBookings);

            return (
              <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
                <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
                  <div className="sticky top-0 bg-white border-b border-[#EBEBEB] px-6 py-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-extrabold text-[#171717]">
                        {detailVehicle.brand} {detailVehicle.model} ({detailVehicle.regNumber})
                      </h2>
                      <p className="text-xs text-[#666666]">
                        {detailVehicle.vehicleType} • {detailVehicle.year} • {detailVehicle.fuelType}
                      </p>
                    </div>
                    <button
                      onClick={() => setDetailVehicle(null)}
                      className="p-2 rounded-xl hover:bg-[#F5F5F5] text-[#666666]"
                    >
                      <X className="w-5 h-5" strokeWidth={1.75} />
                    </button>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* Smart Maintenance Reminders */}
                    <div className="bg-[#FAFAFA] border border-[#EBEBEB] rounded-2xl p-4 space-y-3">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#E5091B] flex items-center gap-1.5">
                        <Wrench className="w-4 h-4" strokeWidth={1.75} />
                        Smart Maintenance & Reminders
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="bg-white p-3 rounded-xl border border-[#EBEBEB]">
                          <p className="text-[#888888] font-semibold">Recommended Interval</p>
                          <p className="text-sm font-bold text-[#171717] mt-0.5">
                            Every {insights.intervalKm.toLocaleString('en-IN')} KM
                          </p>
                        </div>
                        <div className="bg-white p-3 rounded-xl border border-[#EBEBEB]">
                          <p className="text-[#888888] font-semibold">Next Service Due</p>
                          <p className="text-sm font-bold text-[#171717] mt-0.5">
                            At {insights.nextServiceOdo.toLocaleString('en-IN')} KM ({insights.kmRemaining.toLocaleString('en-IN')} KM left
                            {insights.monthsRemaining !== null ? ` • ~${insights.monthsRemaining} mo` : ''})
                          </p>
                        </div>
                      </div>
                      {insights.insuranceAlert && (
                        <div
                          className={`flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-xl ${
                            insights.insuranceAlert.type === 'expired'
                              ? 'bg-red-50 text-[#E5091B]'
                              : insights.insuranceAlert.type === 'warning'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                          {insights.insuranceAlert.text}
                        </div>
                      )}
                    </div>

                    {/* Technical & Usage Specs */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 bg-[#FAFAFA] rounded-xl">
                        <p className="text-[#888888]">Odometer</p>
                        <p className="font-bold text-[#171717] mt-0.5">
                          {Number(detailVehicle.odometer || 0).toLocaleString('en-IN')} KM
                        </p>
                      </div>
                      <div className="p-3 bg-[#FAFAFA] rounded-xl">
                        <p className="text-[#888888]">Usage Type</p>
                        <p className="font-bold text-[#171717] mt-0.5">{detailVehicle.usageType || 'Personal Use'}</p>
                      </div>
                      <div className="p-3 bg-[#FAFAFA] rounded-xl">
                        <p className="text-[#888888]">Monthly Running</p>
                        <p className="font-bold text-[#171717] mt-0.5">
                          {Number(detailVehicle.avgMonthlyRunning || 0).toLocaleString('en-IN')} KM/mo
                        </p>
                      </div>
                      <div className="p-3 bg-[#FAFAFA] rounded-xl">
                        <p className="text-[#888888]">Usage Frequency</p>
                        <p className="font-bold text-[#171717] mt-0.5">{detailVehicle.usageFrequency || 'Daily'}</p>
                      </div>
                      <div className="p-3 bg-[#FAFAFA] rounded-xl">
                        <p className="text-[#888888]">Transmission</p>
                        <p className="font-bold text-[#171717] mt-0.5">{detailVehicle.transmission}</p>
                      </div>
                      <div className="p-3 bg-[#FAFAFA] rounded-xl">
                        <p className="text-[#888888]">Owner</p>
                        <p className="font-bold text-[#171717] mt-0.5">{detailVehicle.ownerName || '—'}</p>
                      </div>
                    </div>

                    {/* Service History */}
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#171717] mb-2">
                        Previous Service History ({vBookings.length})
                      </h3>
                      {vBookings.length === 0 ? (
                        <p className="text-xs text-[#666666] bg-[#FAFAFA] p-4 rounded-xl">
                          No service records found for this vehicle yet.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {vBookings.map((b) => (
                            <div
                              key={b.id}
                              className="flex items-center justify-between p-3 border border-[#EBEBEB] rounded-xl text-xs"
                            >
                              <div>
                                <p className="font-bold text-[#171717]">{b.serviceName || 'Vehicle Service'}</p>
                                <p className="text-[#666666]">{b.date || b.createdAt}</p>
                              </div>
                              <span className="px-2.5 py-1 rounded-lg bg-[#F5F5F5] font-semibold text-[#171717]">
                                {b.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex justify-end gap-3 pt-2 border-t border-[#EBEBEB]">
                      <Link
                        to={`/book?vehicle=${detailVehicle.id}`}
                        className="px-5 py-2.5 rounded-xl bg-[#E5091B] text-white text-sm font-bold hover:bg-[#B80716]"
                      >
                        Book Service Now
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })(),
          document.body
        )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmVehicle &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
              <div className="flex items-center gap-3 text-[#E5091B]">
                <AlertTriangle className="w-6 h-6 shrink-0" strokeWidth={1.75} />
                <h3 className="text-lg font-extrabold text-[#171717]">Delete Vehicle?</h3>
              </div>
              <p className="text-sm text-[#555555]">
                Are you sure you want to remove{' '}
                <span className="font-bold text-[#171717]">
                  {deleteConfirmVehicle.brand} {deleteConfirmVehicle.model} ({deleteConfirmVehicle.regNumber})
                </span>{' '}
                from your account?
              </p>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => setDeleteConfirmVehicle(null)}
                  className="px-4 py-2 rounded-xl border border-[#E5E5E5] text-sm font-semibold text-[#555555] hover:bg-[#F5F5F5]"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="px-4 py-2 rounded-xl bg-[#E5091B] text-white text-sm font-bold hover:bg-[#B80716]"
                >
                  Delete Vehicle
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

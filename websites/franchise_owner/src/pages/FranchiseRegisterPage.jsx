import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  Landmark,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Store,
  Trash2,
  Truck,
  Upload,
  UserCheck,
} from 'lucide-react';

const DRAFT_KEY = 'fic_cccp_franchise_reg_draft_v1';

const STEPS = [
  {
    id: 1,
    shortTitle: 'Owner',
    title: 'Owner & Login Details',
    subtitle: 'Create your Franchise Owner portal account',
    icon: UserCheck,
  },
  {
    id: 2,
    shortTitle: 'Workshop',
    title: 'Workshop & Services',
    subtitle: 'Tell us your hub location, capacity & service modes',
    icon: Building2,
  },
  {
    id: 3,
    shortTitle: 'KYC & Bank',
    title: 'KYC & Payout Account',
    subtitle: 'Identity verification & automated bank settlement',
    icon: Landmark,
  },
  {
    id: 4,
    shortTitle: 'Documents',
    title: 'Documents & Submit',
    subtitle: 'Upload proofs, review details & confirm MOU',
    icon: FileCheck2,
  },
];

const PARTNER_PROFILES = [
  { id: 'Existing Garage Owner', desc: 'Running a multi-brand car workshop' },
  { id: 'Car Service Centre', desc: 'Established multi-bay service hub' },
  { id: 'Detailing & Wash Studio', desc: 'Foam wash, PPF, ceramic & detailing' },
  { id: 'New Hub Investor', desc: 'Setting up a new CCCP franchise hub' },
];

const INDIAN_STATES = [
  'Karnataka',
  'Tamil Nadu',
  'Maharashtra',
  'Telangana',
  'Kerala',
  'Andhra Pradesh',
  'Delhi NCR',
  'Gujarat',
  'Rajasthan',
  'Uttar Pradesh',
  'West Bengal',
  'Punjab',
  'Madhya Pradesh',
];

const FALLBACK_CATEGORIES = [
  'Periodic Maintenance',
  'Foam & Interior Detailing',
  'AC & Cooling Care',
  'Brakes & Suspension',
  'Battery & Electrical',
  'Wheel Alignment & Tyres',
  'Denting & Painting',
  'Ceramic & PPF Coating',
];

const INITIAL_FORM = {
  partnerProfile: 'Existing Garage Owner',
  name: '',
  phone: '',
  alternateMobile: '',
  gender: 'Male',
  dob: '',
  email: '',
  password: '',
  confirmPassword: '',
  garageName: '',
  address: '',
  city: 'Bengaluru',
  district: 'Bengaluru Urban',
  state: 'Karnataka',
  pincode: '',
  premisesType: 'rented',
  bayCount: 4,
  techCount: 3,
  supportedModes: ['shop_visit'],
  authorizedServices: ['Periodic Maintenance', 'Foam & Interior Detailing'],
  panNumber: '',
  aadhaarNumber: '',
  gstin: '',
  tradeLicenseNo: '',
  accountHolder: '',
  accountNumber: '',
  ifsc: '',
  upiId: '',
  mouSigned: false,
};

const INPUT_CLASS =
  'w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#171717] placeholder:text-slate-400 focus:outline-none focus:border-[#0A2A5E] transition-colors';

function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function FranchiseRegisterPage() {
  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const [form, setForm] = useState(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...INITIAL_FORM, ...parsed, password: '', confirmPassword: '' };
      }
    } catch {
      // ignore invalid draft
    }
    return INITIAL_FORM;
  });

  const [docs, setDocs] = useState({
    idPanDoc: null,
    bankProofDoc: null,
    gstDoc: null,
    garagePhotos: [],
  });

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);

  useEffect(() => {
    let active = true;
    fetch('/api/v1/public/catalog')
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!active || !payload?.success || !Array.isArray(payload.data)) return;
        const dynamicCats = Array.from(
          new Set(payload.data.map((s) => s.category).filter(Boolean))
        );
        if (dynamicCats.length > 0) {
          setCategories(Array.from(new Set([...dynamicCats, ...FALLBACK_CATEGORIES])));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      const { password, confirmPassword, ...safeDraft } = form;
      localStorage.setItem(DRAFT_KEY, JSON.stringify(safeDraft));
    } catch {
      // ignore quota errors
    }
  }, [form]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const toggleMode = (mode) => {
    setForm((prev) => {
      const exists = prev.supportedModes.includes(mode);
      if (exists && prev.supportedModes.length === 1) return prev;
      const next = exists
        ? prev.supportedModes.filter((m) => m !== mode)
        : [...prev.supportedModes, mode];
      return { ...prev, supportedModes: next };
    });
  };

  const toggleService = (cat) => {
    setForm((prev) => {
      const exists = prev.authorizedServices.includes(cat);
      const next = exists
        ? prev.authorizedServices.filter((c) => c !== cat)
        : [...prev.authorizedServices, cat];
      return { ...prev, authorizedServices: next };
    });
    if (errors.authorizedServices) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.authorizedServices;
        return next;
      });
    }
  };

  const compressImageToDataUrl = (file, maxDim = 1280, quality = 0.72) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read file'));
      reader.onload = () => {
        if (!file.type.startsWith('image/')) {
          return resolve({ dataUrl: String(reader.result || ''), size: file.size });
        }
        const img = new Image();
        img.onerror = () => resolve({ dataUrl: String(reader.result || ''), size: file.size });
        img.onload = () => {
          try {
            let { width, height } = img;
            if (width > maxDim || height > maxDim) {
              if (width >= height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve({ dataUrl: String(reader.result || ''), size: file.size });
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', quality);
            const approxBytes = Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);
            resolve({ dataUrl, size: approxBytes > 0 ? approxBytes : file.size });
          } catch {
            resolve({ dataUrl: String(reader.result || ''), size: file.size });
          }
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });

  const handleSingleFile = async (key, fileList) => {
    const file = fileList?.[0];
    if (!file) return;
    const MAX_PDF_BYTES = 2.5 * 1024 * 1024;
    if (!file.type.startsWith('image/') && file.size > MAX_PDF_BYTES) {
      setErrors((prev) => ({
        ...prev,
        [key]: 'Document is larger than 2.5 MB. Please upload a smaller PDF or a photo.',
      }));
      return;
    }
    try {
      const { dataUrl, size } = await compressImageToDataUrl(file);
      setDocs((prev) => ({
        ...prev,
        [key]: { name: file.name, size, type: file.type.startsWith('image/') ? 'image/jpeg' : file.type, dataUrl },
      }));
      if (errors[key]) {
        setErrors((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }
      if (submitError) setSubmitError('');
    } catch {
      setErrors((prev) => ({
        ...prev,
        [key]: 'Could not process this file. Please try another image or PDF.',
      }));
    }
  };

  const handleMultiPhotos = (fileList) => {
    const files = Array.from(fileList || []).slice(0, 6);
    if (!files.length) return;
    setDocs((prev) => ({
      ...prev,
      garagePhotos: [
        ...prev.garagePhotos,
        ...files.map((f) => ({ name: f.name, size: f.size, type: f.type })),
      ].slice(0, 6),
    }));
    if (errors.garagePhotos) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.garagePhotos;
        return next;
      });
    }
  };

  const validateStep = (targetStep) => {
    const nextErrors = {};

    if (targetStep === 1) {
      const trimmedName = form.name.trim();
      if (trimmedName.length < 2 || !/^[a-zA-Z\s]+$/.test(trimmedName)) {
        nextErrors.name = 'Owner Full Name must contain only letters and spaces (minimum 2 characters)';
      }
      const cleanPhone = form.phone.replace(/\D/g, '');
      if (cleanPhone.length > 0 && !/^[6-9]/.test(cleanPhone)) {
        nextErrors.phone = 'Mobile number must start with 6, 7, 8, or 9';
      } else if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        nextErrors.phone = 'Please enter a valid 10-digit Indian mobile number';
      }
      const cleanAlt = (form.alternateMobile || '').replace(/\D/g, '');
      if (cleanAlt) {
        if (!/^[6-9]\d{9}$/.test(cleanAlt)) {
          nextErrors.alternateMobile = 'Enter a valid 10-digit Indian mobile number starting with 6–9.';
        } else if (cleanAlt === cleanPhone) {
          nextErrors.alternateMobile = 'Alternate mobile cannot be the same as primary mobile.';
        }
      }
      if (!form.gender) {
        nextErrors.gender = 'Please select your gender.';
      }
      const today = new Date();
      const maxDobDate = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
      const dobDate = form.dob ? new Date(`${form.dob}T00:00:00`) : null;
      if (!form.dob || !dobDate || Number.isNaN(dobDate.getTime()) || dobDate > maxDobDate) {
        nextErrors.dob = 'Applicant must be at least 18 years old.';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        nextErrors.email = 'Enter a valid business or personal email.';
      }
      if (form.password.length < 6) {
        nextErrors.password = 'Password must be at least 6 characters.';
      }
      if (form.password !== form.confirmPassword) {
        nextErrors.confirmPassword = 'Passwords do not match.';
      }
    }

    if (targetStep === 2) {
      if (!form.garageName.trim()) nextErrors.garageName = 'Enter your workshop or hub name.';
      if (!form.address.trim()) nextErrors.address = 'Enter the workshop street address.';
      if (!form.city.trim()) nextErrors.city = 'Enter your city.';
      if (!/^\d{6}$/.test(form.pincode.trim())) {
        nextErrors.pincode = 'Enter a valid 6-digit service pincode.';
      }
      if (form.authorizedServices.length === 0) {
        nextErrors.authorizedServices = 'Select at least one service category.';
      }
    }

    if (targetStep === 3) {
      const cleanPan = form.panNumber.trim().toUpperCase();
      if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(cleanPan)) {
        nextErrors.panNumber = 'Enter a valid 10-character PAN (e.g., ABCDE1234F).';
      }
      const cleanAadhaar = form.aadhaarNumber.replace(/\D/g, '');
      if (cleanAadhaar.length !== 12) {
        nextErrors.aadhaarNumber = 'Enter a valid 12-digit Aadhaar number.';
      }
      if (!form.accountHolder.trim()) {
        nextErrors.accountHolder = 'Enter the bank account holder name.';
      }
      if (form.accountNumber.replace(/\s/g, '').length < 8) {
        nextErrors.accountNumber = 'Enter a valid bank account number.';
      }
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifsc.trim().toUpperCase())) {
        nextErrors.ifsc = 'Enter a valid 11-character IFSC (e.g., HDFC0001234).';
      }
    }

    if (targetStep === 4) {
      if (!docs.idPanDoc) nextErrors.idPanDoc = 'Please attach Owner PAN or Aadhaar copy.';
      if (!docs.bankProofDoc) nextErrors.bankProofDoc = 'Please attach a cancelled cheque or bank proof.';
      if (docs.garagePhotos.length === 0) {
        nextErrors.garagePhotos = 'Attach at least 1 workshop front or service bay photo.';
      }
      if (!form.mouSigned) {
        nextErrors.mouSigned = 'Please accept the FIC CCCP Franchise MOU & Quality SLA terms.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = async () => {
    if (!validateStep(step)) return;
    if (step === 1) {
      try {
        const res = await fetch('/api/v1/auth/check-availability', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: form.email, phone: form.phone }),
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.success && json?.data) {
          const dupErrors = {};
          if (json.data.emailExists) {
            dupErrors.email = 'This email address is already registered. Please use another email.';
          }
          if (json.data.phoneExists) {
            dupErrors.phone = 'This mobile number is already registered. Please use another number.';
          }
          if (Object.keys(dupErrors).length > 0) {
            setErrors((prev) => ({ ...prev, ...dupErrors }));
            return;
          }
        }
      } catch {
        // Proceed if offline; backend submit will still validate
      }
    }
    setStep((s) => Math.min(4, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setErrors({});
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStepJump = (target) => {
    if (target < step) {
      setErrors({});
      setStep(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (target === step + 1 && validateStep(step)) {
      setStep(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(4)) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const response = await fetch('/api/v1/auth/register/franchise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partnerProfile: form.partnerProfile,
          name: form.name.trim(),
          phone: form.phone.replace(/\D/g, ''),
          alternateMobile: (form.alternateMobile || '').replace(/\D/g, ''),
          gender: form.gender,
          dob: form.dob,
          email: form.email.trim().toLowerCase(),
          password: form.password,
          garageName: form.garageName.trim(),
          address: form.address.trim(),
          state: form.state,
          district: form.district.trim() || form.city.trim(),
          city: form.city.trim(),
          pincode: form.pincode.trim(),
          premisesType: form.premisesType,
          bayCount: Number(form.bayCount) || 2,
          techCount: Number(form.techCount) || 2,
          supportedModes: form.supportedModes,
          authorizedServices: form.authorizedServices,
          panNumber: form.panNumber.trim().toUpperCase(),
          aadhaarNumber: form.aadhaarNumber.replace(/\D/g, ''),
          gstin: form.gstin.trim().toUpperCase(),
          tradeLicenseNo: form.tradeLicenseNo.trim(),
          bankDetails: {
            accountHolder: form.accountHolder.trim(),
            accountNumber: form.accountNumber.trim(),
            ifsc: form.ifsc.trim().toUpperCase(),
            upiId: form.upiId.trim(),
          },
          kycDocs: {
            gstDocUrl: docs.gstDoc?.dataUrl || (docs.gstDoc ? `uploaded://${docs.gstDoc.name}` : ''),
            bankProofUrl: docs.bankProofDoc?.dataUrl || (docs.bankProofDoc ? `uploaded://${docs.bankProofDoc.name}` : ''),
            mouPdfUrl: docs.idPanDoc?.dataUrl || (docs.idPanDoc ? `uploaded://${docs.idPanDoc.name}` : ''),
            garagePhotos: docs.garagePhotos.map((p) => `uploaded://${p.name}`),
          },
          mouSigned: Boolean(form.mouSigned),
        }),
      });

      let data = null;
      try {
        const rawText = await response.text();
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        data = null;
      }
      if (!response.ok || !data?.success) {
        if (response.status === 413) {
          setSubmitError('Uploaded documents are too large. Please re-upload your photos or use smaller PDFs (under 2 MB each).');
        } else if (response.status >= 500) {
          setSubmitError('Server is temporarily busy or waking up. Please wait a few seconds and try again.');
        } else {
          setSubmitError(data?.message || 'Unable to submit registration. Please verify your details.');
        }
        return;
      }

      localStorage.removeItem(DRAFT_KEY);
      setSubmittedResult({
        applicationRef:
          data.data?.franchise?.applicationRef ||
          `FRN-APP-${String(data.data?.franchise?._id || Date.now()).slice(-6).toUpperCase()}`,
        garageName: form.garageName.trim(),
        ownerName: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        city: form.city.trim(),
        pincode: form.pincode.trim(),
        servicesCount: form.authorizedServices.length,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setSubmitError('Could not reach the FIC CCCP server. Please check your internet connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const progressPct = useMemo(() => Math.round((step / STEPS.length) * 100), [step]);

  return (
    <div className="min-h-[calc(100vh-4rem)] grid lg:grid-cols-12 bg-[#F5F5F5]">
      {/* Left Automotive Visual Panel — matches existing LoginPage / RegisterPage */}
      <div className="lg:col-span-5 relative bg-[#171717] text-white flex flex-col justify-between p-8 sm:p-10 lg:p-12 min-h-[260px] lg:min-h-full overflow-hidden">
        {!heroImgFailed && (
          <img
            src={`${import.meta.env.BASE_URL}images/franchise-bg.jpg`}
            alt="CCCP automotive service workshop"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-45"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#171717]/85 via-[#171717]/65 to-[#171717]/95" />

        {/* Top Back Link */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link
            to="/become-partner"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Back to Partnership Overview</span>
          </Link>
        </div>

        {/* Center / Bottom Brand Copy & Step Guide */}
        <div className="relative z-10 space-y-6 my-8 lg:my-0">
          <div className="space-y-2.5 max-w-md">
            <p className="text-xs font-semibold tracking-wider text-blue-400">
              CCCP Partner Network
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight text-balance">
              Register Your <span className="text-[#FACC15]">Car Care Hub</span>
            </h1>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Join CCCP in four quick steps. Your progress saves automatically while you fill in your workshop, KYC, and payout details.
            </p>
          </div>

          {/* Interactive Step Progress List inside Left Visual Panel */}
          <div className="hidden lg:block pt-5 border-t border-white/15 space-y-2.5 max-w-md">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const isDone = submittedResult ? true : step > s.id;
              const isCurrent = !submittedResult && step === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={Boolean(submittedResult)}
                  onClick={() => handleStepJump(s.id)}
                  className={`w-full text-left px-3.5 py-3 rounded-xl border transition flex items-center gap-3 cursor-pointer disabled:cursor-default ${
                    isCurrent
                      ? 'bg-white/12 border-white/25'
                      : isDone
                        ? 'bg-white/5 border-white/10 hover:bg-white/10'
                        : 'bg-transparent border-transparent opacity-65 hover:opacity-90'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isDone
                        ? 'bg-emerald-600 text-white'
                        : isCurrent
                          ? 'bg-[#0A2A5E] text-white'
                          : 'bg-white/10 text-neutral-300'
                    }`}
                  >
                    {isDone ? (
                      <Check className="w-4 h-4" strokeWidth={2} />
                    ) : (
                      <Icon className="w-4 h-4" strokeWidth={1.75} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white">{s.title}</div>
                    <div className="text-xs text-neutral-300 truncate">{s.subtitle}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quiet Footer Note on Left Panel */}
        <div className="relative z-10 hidden lg:flex items-center justify-between text-xs text-neutral-400 pt-4 border-t border-white/10">
          <span>Your Car, Our Care. Always at Your Service.</span>
          <a href="/franchise-portal/" className="text-white hover:text-blue-300 font-semibold transition-colors">
            Partner Login →
          </a>
        </div>
      </div>

      {/* Right Form Column — matches existing RegisterPage / LoginPage white card on #F5F5F5 */}
      <div className="lg:col-span-7 flex flex-col items-center justify-center p-5 sm:p-8 lg:p-10">
        {submittedResult ? (
          <div className="max-w-xl w-full bg-white rounded-2xl border border-slate-200 p-7 sm:p-9 shadow-xl space-y-6 animate-dropdown">
            <div className="text-center space-y-2.5">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" strokeWidth={1.75} />
              </div>
              <p className="text-xs font-semibold text-emerald-700">Franchise Application Submitted</p>
              <h2 className="text-2xl font-extrabold text-[#171717]">
                Welcome to CCCP, {submittedResult.ownerName}
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Your Franchise Owner account and KYC dossier for{' '}
                <strong className="text-[#171717]">{submittedResult.garageName}</strong> have been sent to Main Admin for verification.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#F5F5F5] border border-slate-200 text-xs">
              <div>
                <p className="text-slate-500">Application Reference</p>
                <p className="font-mono text-sm font-bold text-[#171717] mt-0.5 tabular-nums">
                  {submittedResult.applicationRef}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Current KYC Status</p>
                <p className="text-sm font-bold text-amber-700 mt-0.5">Pending Admin Verification</p>
              </div>
              <div>
                <p className="text-slate-500">Portal Login Email</p>
                <p className="font-mono text-xs font-semibold text-[#171717] mt-0.5">
                  {submittedResult.email}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Requested Zone</p>
                <p className="text-xs font-semibold text-[#171717] mt-0.5">
                  {submittedResult.city} · {submittedResult.pincode} · {submittedResult.servicesCount} services
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-4">
              <p className="font-bold text-[#171717]">What happens next</p>
              <ol className="space-y-1.5 list-decimal list-inside">
                <li>Main Admin verifies your PAN, bank proof, and workshop photos.</li>
                <li>Your service pincode ({submittedResult.pincode}) is approved and your Franchise Code is issued.</li>
                <li>Sign in anytime to your Franchise Owner Portal to track approval and accept bookings.</li>
              </ol>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link
                to="/franchise/login"
                className="flex-1 py-3 px-4 rounded-xl bg-[#0A2A5E] hover:bg-[#1E3A8A] text-white font-semibold text-sm text-center shadow-md inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Sign In to Franchise Portal</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </Link>
              <Link
                to="/"
                className="py-3 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#171717] font-semibold text-sm text-center transition-colors"
              >
                Back to Home
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="max-w-xl w-full bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xl space-y-5 animate-dropdown"
          >
            {/* Card Header + Step Bar */}
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-extrabold text-[#171717]">
                    Franchise Registration
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Step {step} of {STEPS.length} · {STEPS[step - 1].title}
                  </p>
                </div>
                <span className="text-xs font-semibold tabular-nums text-[#0A2A5E]">
                  {progressPct}%
                </span>
              </div>

              {/* Clean Segmented 4-Step Progress Bar */}
              <div className="grid grid-cols-4 gap-2">
                {STEPS.map((s) => {
                  const active = step === s.id;
                  const done = step > s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleStepJump(s.id)}
                      className="text-left space-y-1.5 cursor-pointer group"
                    >
                      <div
                        className={`h-1.5 rounded-full transition-colors ${
                          done || active ? 'bg-[#0A2A5E]' : 'bg-slate-200 group-hover:bg-slate-300'
                        }`}
                      />
                      <span
                        className={`block text-[11px] font-semibold truncate ${
                          active
                            ? 'text-[#171717]'
                            : done
                              ? 'text-slate-600'
                              : 'text-slate-400'
                        }`}
                      >
                        {s.id}. {s.shortTitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {submitError && (
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>{submitError}</span>
              </div>
            )}

            {/* STEP 1: OWNER & LOGIN */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Partner Profile
                  </label>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {PARTNER_PROFILES.map((p) => {
                      const active = form.partnerProfile === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => updateField('partnerProfile', p.id)}
                          className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                            active
                              ? 'border-[#0A2A5E] bg-blue-50/50'
                              : 'border-slate-200 bg-white hover:border-slate-400'
                          }`}
                        >
                          <div className="text-xs font-bold text-[#171717]">{p.id}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{p.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Owner Full Name *
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const cleaned = raw.replace(/[^a-zA-Z\s]/g, '');
                        updateField('name', cleaned);
                        if (raw !== cleaned || (cleaned.trim().length > 0 && cleaned.trim().length < 2)) {
                          setErrors((prev) => ({
                            ...prev,
                            name: 'Owner Full Name must contain only letters and spaces (minimum 2 characters)',
                          }));
                        } else {
                          setErrors((prev) => ({ ...prev, name: '' }));
                        }
                      }}
                      onBlur={() => {
                        if (form.name.trim().length < 2) {
                          setErrors((prev) => ({
                            ...prev,
                            name: 'Owner Full Name must contain only letters and spaces (minimum 2 characters)',
                          }));
                        }
                      }}
                      placeholder="e.g., Vikram Shetty"
                      className={`${INPUT_CLASS} ${errors.name ? '!border-red-500' : ''}`}
                    />
                    {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mobile Number *
                    </label>
                    <div className={`flex items-center rounded-xl border overflow-hidden focus-within:border-[#0A2A5E] bg-white ${errors.phone ? 'border-red-500' : 'border-slate-200'}`}>
                      <span className="px-3 py-2.5 bg-[#F5F5F5] text-xs font-mono font-semibold text-slate-600 border-r border-slate-200">
                        +91
                      </span>
                      <input
                        type="tel"
                        maxLength={10}
                        value={form.phone}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                          updateField('phone', digits);
                          if (digits.length > 0 && !/^[6-9]/.test(digits)) {
                            setErrors((prev) => ({
                              ...prev,
                              phone: 'Mobile number must start with 6, 7, 8, or 9',
                            }));
                          } else {
                            setErrors((prev) => ({ ...prev, phone: '' }));
                          }
                        }}
                        onBlur={() => {
                          if (form.phone.length > 0 && !/^[6-9]\d{9}$/.test(form.phone)) {
                            setErrors((prev) => ({
                              ...prev,
                              phone: !/^[6-9]/.test(form.phone)
                                ? 'Mobile number must start with 6, 7, 8, or 9'
                                : 'Please enter a valid 10-digit Indian mobile number',
                            }));
                          }
                        }}
                        placeholder="9845012345"
                        className="w-full px-3 py-2.5 text-sm font-mono text-[#171717] focus:outline-none"
                      />
                    </div>
                    {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Alternate Mobile
                    </label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={form.alternateMobile}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                        updateField('alternateMobile', digits);
                        if (digits && !/^[6-9]\d{9}$/.test(digits)) {
                          setErrors((prev) => ({ ...prev, alternateMobile: 'Enter a valid 10-digit Indian mobile number starting with 6–9.' }));
                        } else if (digits && digits === form.phone) {
                          setErrors((prev) => ({ ...prev, alternateMobile: 'Alternate mobile cannot be the same as primary mobile.' }));
                        } else {
                          setErrors((prev) => ({ ...prev, alternateMobile: '' }));
                        }
                      }}
                      placeholder="10-digit mobile (optional)"
                      className={`${INPUT_CLASS} font-mono ${errors.alternateMobile ? '!border-red-500' : ''}`}
                    />
                    {errors.alternateMobile && <p className="text-xs text-red-600 mt-1">{errors.alternateMobile}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Gender *
                      </label>
                      <select
                        value={form.gender}
                        onChange={(e) => updateField('gender', e.target.value)}
                        className={`${INPUT_CLASS} bg-white`}
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                      {errors.gender && <p className="text-xs text-red-600 mt-1">{errors.gender}</p>}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Date of Birth *
                      </label>
                      <input
                        type="date"
                        max={(() => {
                          const d = new Date();
                          return `${d.getFullYear() - 18}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                        })()}
                        value={form.dob}
                        onChange={(e) => {
                          updateField('dob', e.target.value);
                          setErrors((prev) => ({ ...prev, dob: '' }));
                        }}
                        className={`${INPUT_CLASS} !px-2.5 text-xs sm:text-sm min-w-0 ${errors.dob ? '!border-red-500' : ''}`}
                      />
                      {errors.dob && <p className="text-xs text-red-600 mt-1">{errors.dob}</p>}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Business / Owner Email *
                    </label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="owner@yourgarage.in"
                      className={INPUT_CLASS}
                    />
                    {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Create Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={form.password}
                        onChange={(e) => updateField('password', e.target.value)}
                        placeholder="Min. 6 characters"
                        className={`${INPUT_CLASS} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#171717] cursor-pointer"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" strokeWidth={1.75} />
                        ) : (
                          <Eye className="w-4 h-4" strokeWidth={1.75} />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="text-xs text-red-600 mt-1">{errors.password}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Confirm Password *
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={form.confirmPassword}
                      onChange={(e) => updateField('confirmPassword', e.target.value)}
                      placeholder="Re-enter password"
                      className={INPUT_CLASS}
                    />
                    {errors.confirmPassword && (
                      <p className="text-xs text-red-600 mt-1">{errors.confirmPassword}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: WORKSHOP & SERVICES */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Workshop / Garage Name *
                    </label>
                    <input
                      type="text"
                      value={form.garageName}
                      onChange={(e) => updateField('garageName', e.target.value)}
                      placeholder="e.g., AutoCare Hub HSR Layout"
                      className={INPUT_CLASS}
                    />
                    {errors.garageName && (
                      <p className="text-xs text-red-600 mt-1">{errors.garageName}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        Workshop Address *
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (!navigator.geolocation) return;
                          navigator.geolocation.getCurrentPosition(
                            async (pos) => {
                              try {
                                const { latitude, longitude } = pos.coords;
                                const r = await fetch(
                                  `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
                                );
                                const d = await r.json();
                                const addr = d?.address || {};
                                const street = [addr.house_number, addr.road, addr.suburb, addr.neighbourhood]
                                  .filter(Boolean)
                                  .join(', ');
                                updateField('address', street || d?.display_name || '');
                                updateField('city', addr.city || addr.town || addr.village || '');
                                updateField('district', addr.state_district || addr.county || '');
                                updateField('state', addr.state || '');
                                const pin = String(addr.postcode || '').replace(/\D/g, '').slice(0, 6);
                                if (pin.length === 6) updateField('pincode', pin);
                              } catch {
                                // Allow manual entry
                              }
                            },
                            () => {},
                            { enableHighAccuracy: true, timeout: 8000 }
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#0A2A5E] text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        <MapPin className="w-3 h-3" strokeWidth={1.75} />
                        Detect Live Location
                      </button>
                    </div>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => updateField('address', e.target.value)}
                      placeholder="Plot / Building No., Street, Landmark"
                      className={INPUT_CLASS}
                    />
                    {errors.address && (
                      <p className="text-xs text-red-600 mt-1">{errors.address}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      value={form.city}
                      onChange={(e) => updateField('city', e.target.value)}
                      placeholder="Bengaluru"
                      className={INPUT_CLASS}
                    />
                    {errors.city && <p className="text-xs text-red-600 mt-1">{errors.city}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      State *
                    </label>
                    <select
                      value={form.state}
                      onChange={(e) => updateField('state', e.target.value)}
                      className={INPUT_CLASS}
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      District
                    </label>
                    <input
                      type="text"
                      value={form.district}
                      onChange={(e) => updateField('district', e.target.value)}
                      placeholder="Bengaluru Urban"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Service Pincode *
                    </label>
                    <div className="relative">
                      <MapPin
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                        strokeWidth={1.75}
                      />
                      <input
                        type="text"
                        maxLength={6}
                        value={form.pincode}
                        onChange={async (e) => {
                          const pin = e.target.value.replace(/\D/g, '').slice(0, 6);
                          updateField('pincode', pin);
                          if (pin.length === 6) {
                            try {
                              const r = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
                              const d = await r.json();
                              const first = Array.isArray(d) ? d[0] : null;
                              if (first?.Status === 'Success' && first.PostOffice?.length > 0) {
                                const po = first.PostOffice[0];
                                updateField('state', po.State || form.state);
                                updateField('district', po.District || form.district);
                                updateField('city', (po.Block && po.Block !== 'NA' ? po.Block : po.Division || po.District) || form.city);
                              } else {
                                setErrors((prev) => ({ ...prev, pincode: 'Invalid PIN Code. Please enter a valid Indian PIN Code.' }));
                              }
                            } catch {
                              // Allow manual entry on network error
                            }
                          }
                        }}
                        placeholder="560102"
                        className={`${INPUT_CLASS} pl-9 font-mono`}
                      />
                    </div>
                    {errors.pincode && (
                      <p className="text-xs text-red-600 mt-1">{errors.pincode}</p>
                    )}
                  </div>
                </div>

                {/* Premises, Bays & Technicians */}
                <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-slate-100">
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                      Premises
                    </span>
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F5F5F5]">
                      {[
                        { id: 'owned', label: 'Owned' },
                        { id: 'rented', label: 'Rented' },
                      ].map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => updateField('premisesType', p.id)}
                          className={`py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                            form.premisesType === p.id
                              ? 'bg-[#171717] text-white'
                              : 'text-slate-600 hover:text-[#171717]'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                      Service Bays
                    </span>
                    <div className="flex items-center justify-between border border-slate-200 rounded-xl px-2 py-1">
                      <button
                        type="button"
                        onClick={() => updateField('bayCount', Math.max(1, form.bayCount - 1))}
                        className="p-1 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
                        aria-label="Decrease bays"
                      >
                        <Minus className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                      <span className="font-mono text-sm font-bold tabular-nums text-[#171717]">
                        {form.bayCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateField('bayCount', Math.min(30, form.bayCount + 1))}
                        className="p-1 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
                        aria-label="Increase bays"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                      Technicians
                    </span>
                    <div className="flex items-center justify-between border border-slate-200 rounded-xl px-2 py-1">
                      <button
                        type="button"
                        onClick={() => updateField('techCount', Math.max(1, form.techCount - 1))}
                        className="p-1 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
                        aria-label="Decrease technicians"
                      >
                        <Minus className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                      <span className="font-mono text-sm font-bold tabular-nums text-[#171717]">
                        {form.techCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateField('techCount', Math.min(50, form.techCount + 1))}
                        className="p-1 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
                        aria-label="Increase technicians"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Delivery Modes */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Service Delivery Modes *
                  </label>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {[
                      { id: 'shop_visit', label: 'Shop Visit (In-Bay)', icon: Store },
                      { id: 'doorstep', label: 'Doorstep / Pickup & Drop', icon: Truck },
                    ].map((mode) => {
                      const Icon = mode.icon;
                      const active = form.supportedModes.includes(mode.id);
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => toggleMode(mode.id)}
                          className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition cursor-pointer ${
                            active
                              ? 'border-[#0A2A5E] bg-blue-50/50 text-[#171717]'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 shrink-0 ${active ? 'text-[#0A2A5E]' : 'text-slate-400'}`}
                            strokeWidth={1.75}
                          />
                          <span className="text-xs font-semibold">{mode.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Service Categories */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Services Offered *
                    </label>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {form.authorizedServices.length} selected
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {categories.map((cat) => {
                      const selected = form.authorizedServices.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleService(cat)}
                          className={`px-3 py-2 rounded-xl border text-left text-xs font-semibold transition cursor-pointer truncate ${
                            selected
                              ? 'border-[#0A2A5E] bg-blue-50 text-[#0A2A5E]'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                  {errors.authorizedServices && (
                    <p className="text-xs text-[#0A2A5E]">{errors.authorizedServices}</p>
                  )}
                </div>
              </div>
            )}

            {/* STEP 3: KYC & SETTLEMENT BANK */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="space-y-3">
                  <p className="text-xs font-bold text-slate-500">Identity &amp; Tax Details</p>
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        PAN Number *
                      </label>
                      <input
                        type="text"
                        maxLength={10}
                        value={form.panNumber}
                        onChange={(e) => updateField('panNumber', e.target.value.toUpperCase())}
                        placeholder="ABCDE1234F"
                        className={`${INPUT_CLASS} font-mono uppercase`}
                      />
                      {errors.panNumber && (
                        <p className="text-xs text-red-600 mt-1">{errors.panNumber}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Aadhaar Number *
                      </label>
                      <input
                        type="text"
                        maxLength={14}
                        value={form.aadhaarNumber}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                          updateField('aadhaarNumber', digits.replace(/(\d{4})(?=\d)/g, '$1 '));
                        }}
                        placeholder="1234 5678 9012"
                        className={`${INPUT_CLASS} font-mono`}
                      />
                      {errors.aadhaarNumber && (
                        <p className="text-xs text-red-600 mt-1">{errors.aadhaarNumber}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        GSTIN <span className="font-normal text-slate-400">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        maxLength={15}
                        value={form.gstin}
                        onChange={(e) => updateField('gstin', e.target.value.toUpperCase())}
                        placeholder="29ABCDE1234F1Z5"
                        className={`${INPUT_CLASS} font-mono uppercase`}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Trade License No. <span className="font-normal text-slate-400">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={form.tradeLicenseNo}
                        onChange={(e) => updateField('tradeLicenseNo', e.target.value)}
                        placeholder="BBMP/TL/2026/..."
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-slate-500">Settlement Bank Account</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Automated payouts are transferred directly to this account after service delivery.
                    </p>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Account Holder Name *
                      </label>
                      <input
                        type="text"
                        value={form.accountHolder}
                        onChange={(e) => updateField('accountHolder', e.target.value)}
                        placeholder="AutoCare Hub Pvt Ltd"
                        className={INPUT_CLASS}
                      />
                      {errors.accountHolder && (
                        <p className="text-xs text-red-600 mt-1">{errors.accountHolder}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Bank Account Number *
                      </label>
                      <input
                        type="text"
                        value={form.accountNumber}
                        onChange={(e) => updateField('accountNumber', e.target.value.replace(/\D/g, ''))}
                        placeholder="50200012345678"
                        className={`${INPUT_CLASS} font-mono`}
                      />
                      {errors.accountNumber && (
                        <p className="text-xs text-red-600 mt-1">{errors.accountNumber}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        IFSC Code *
                      </label>
                      <input
                        type="text"
                        maxLength={11}
                        value={form.ifsc}
                        onChange={(e) => updateField('ifsc', e.target.value.toUpperCase())}
                        placeholder="HDFC0001234"
                        className={`${INPUT_CLASS} font-mono uppercase`}
                      />
                      {errors.ifsc && <p className="text-xs text-red-600 mt-1">{errors.ifsc}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Business UPI ID <span className="font-normal text-slate-400">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={form.upiId}
                        onChange={(e) => updateField('upiId', e.target.value)}
                        placeholder="autocarehub@okhdfcbank"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: DOCUMENTS & MOU */}
            {step === 4 && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    {
                      key: 'idPanDoc',
                      title: 'Owner PAN / Aadhaar',
                      required: true,
                      icon: FileText,
                    },
                    {
                      key: 'bankProofDoc',
                      title: 'Cancelled Cheque / Bank Proof',
                      required: true,
                      icon: Landmark,
                    },
                    {
                      key: 'gstDoc',
                      title: 'GST / Trade License',
                      required: false,
                      icon: FileCheck2,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    const attached = docs[item.key];
                    return (
                      <div
                        key={item.key}
                        className={`rounded-xl border p-3.5 space-y-2 transition ${
                          attached
                            ? 'border-emerald-300 bg-emerald-50/40'
                            : errors[item.key]
                              ? 'border-blue-300 bg-blue-50/30'
                              : 'border-dashed border-slate-300 bg-[#F5F5F5]/60'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${attached ? 'text-emerald-700' : 'text-[#0A2A5E]'}`}
                            strokeWidth={1.75}
                          />
                          <span className="text-xs font-semibold text-[#171717]">
                            {item.title} {item.required && <span className="text-[#0A2A5E]">*</span>}
                          </span>
                        </div>

                        {attached ? (
                          <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-emerald-200 text-[11px]">
                            <span className="font-mono text-emerald-800 truncate">
                              {attached.name} ({formatFileSize(attached.size)})
                            </span>
                            <button
                              type="button"
                              onClick={() => setDocs((p) => ({ ...p, [item.key]: null }))}
                              className="text-slate-400 hover:text-[#0A2A5E] cursor-pointer"
                              aria-label={`Remove ${item.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                            </button>
                          </div>
                        ) : (
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#0A2A5E] text-xs font-semibold text-[#171717] cursor-pointer transition">
                            <Upload className="w-3.5 h-3.5 text-[#0A2A5E]" strokeWidth={1.75} />
                            <span>Choose File</span>
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              className="hidden"
                              onChange={(e) => handleSingleFile(item.key, e.target.files)}
                            />
                          </label>
                        )}
                        {errors[item.key] && (
                          <p className="text-[11px] text-[#0A2A5E]">{errors[item.key]}</p>
                        )}
                      </div>
                    );
                  })}

                  {/* Multi-file Workshop Photos */}
                  <div
                    className={`rounded-xl border p-3.5 space-y-2 transition ${
                      docs.garagePhotos.length > 0
                        ? 'border-emerald-300 bg-emerald-50/40'
                        : errors.garagePhotos
                          ? 'border-blue-300 bg-blue-50/30'
                          : 'border-dashed border-slate-300 bg-[#F5F5F5]/60'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Camera
                        className={`w-4 h-4 shrink-0 ${
                          docs.garagePhotos.length > 0 ? 'text-emerald-700' : 'text-[#0A2A5E]'
                        }`}
                        strokeWidth={1.75}
                      />
                      <span className="text-xs font-semibold text-[#171717]">
                        Workshop Photos <span className="text-[#0A2A5E]">*</span>
                      </span>
                    </div>

                    {docs.garagePhotos.length > 0 && (
                      <div className="space-y-1">
                        {docs.garagePhotos.map((photo, idx) => (
                          <div
                            key={`${photo.name}-${idx}`}
                            className="flex items-center justify-between gap-2 bg-white px-2.5 py-1 rounded-lg border border-emerald-200 text-[11px]"
                          >
                            <span className="font-mono text-emerald-800 truncate">{photo.name}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setDocs((p) => ({
                                  ...p,
                                  garagePhotos: p.garagePhotos.filter((_, i) => i !== idx),
                                }))
                              }
                              className="text-slate-400 hover:text-[#0A2A5E] cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" strokeWidth={1.75} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#0A2A5E] text-xs font-semibold text-[#171717] cursor-pointer transition">
                      <Upload className="w-3.5 h-3.5 text-[#0A2A5E]" strokeWidth={1.75} />
                      <span>{docs.garagePhotos.length > 0 ? 'Add More' : 'Upload Photos'}</span>
                      <input
                        type="file"
                        multiple
                        accept=".jpg,.jpeg,.png,.webp"
                        className="hidden"
                        onChange={(e) => handleMultiPhotos(e.target.files)}
                      />
                    </label>
                    {errors.garagePhotos && (
                      <p className="text-[11px] text-[#0A2A5E]">{errors.garagePhotos}</p>
                    )}
                  </div>
                </div>

                {/* Compact Review Summary */}
                <div className="p-3.5 rounded-xl bg-[#F5F5F5] border border-slate-200 text-xs text-slate-600 grid sm:grid-cols-2 gap-x-4 gap-y-1">
                  <div>
                    <span className="text-slate-400">Owner: </span>
                    <strong className="text-[#171717]">{form.name}</strong> ({form.phone})
                  </div>
                  <div>
                    <span className="text-slate-400">Hub: </span>
                    <strong className="text-[#171717]">{form.garageName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Zone: </span>
                    {form.city} · <span className="font-mono">{form.pincode}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">KYC: </span>
                    <span className="font-mono">{form.panNumber}</span> ·{' '}
                    <span className="font-mono">{form.ifsc}</span>
                  </div>
                </div>

                {/* Digital MOU Checkbox */}
                <div>
                  <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.mouSigned}
                      onChange={(e) => updateField('mouSigned', e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-[#0A2A5E] focus:ring-[#0A2A5E]"
                    />
                    <span className="leading-relaxed">
                      I accept the <strong className="text-[#171717]">CCCP Franchise MOU &amp; Quality SLA</strong>, confirming genuine OEM/OES parts usage, live photo QC updates, and platform settlement terms.
                    </span>
                  </label>
                  {errors.mouSigned && (
                    <p className="text-xs text-red-600 mt-1">{errors.mouSigned}</p>
                  )}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                disabled={step === 1}
                onClick={handleBack}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-[#171717] cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Previous</span>
              </button>

              {step < 4 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#0A2A5E] hover:bg-white hover:text-[#0A2A5E] border border-[#0A2A5E] text-white text-sm font-semibold shadow-md cursor-pointer transition-colors"
                >
                  <span>Next Step</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0A2A5E] hover:bg-white hover:text-[#0A2A5E] border border-[#0A2A5E] disabled:opacity-60 text-white text-sm font-semibold shadow-md cursor-pointer transition-colors"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <span>Register Franchise</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                    </>
                  )}
                </button>
              )}
            </div>

            <p className="text-center text-xs text-slate-500">
              Already a registered partner?{' '}
              <a href="/franchise-portal/" className="font-semibold text-[#171717] hover:text-[#0A2A5E]">
                Sign in to Franchise Portal
              </a>
            </p>
          </form>
        )}

        {/* Bottom 4 Trust Tiles — matches existing LoginPage exactly */}
        <div className="max-w-xl w-full mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px] text-slate-600">
          <div className="bg-white rounded-xl border border-slate-200 py-2 px-1 font-medium">Auto Payouts</div>
          <div className="bg-white rounded-xl border border-slate-200 py-2 px-1 font-medium">OEM Parts</div>
          <div className="bg-white rounded-xl border border-slate-200 py-2 px-1 font-medium">Steady Bookings</div>
          <div className="bg-white rounded-xl border border-slate-200 py-2 px-1 font-medium">Brand Trust</div>
        </div>
      </div>
    </div>
  );
}

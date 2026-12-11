const MOCK_VEHICLES = {
  KA03MN4821: {
    regNumber: 'KA 03 MN 4821',
    makeModel: 'Hyundai Creta SX (O) Turbo',
    fuelType: 'Petrol',
    regYear: '2022',
    ownerMasked: 'A**** S*****',
    insuranceStatus: 'Expiring Soon',
    insuranceExpiry: '2026-12-19',
    pucStatus: 'Valid (till 2027-03-10)',
    rtoOffice: 'Indiranagar RTO (KA-03)',
    vehicleClass: 'Motor Car (LMV)',
  },
  MH02AB1234: {
    regNumber: 'MH 02 AB 1234',
    makeModel: 'Honda City ZX CVT',
    fuelType: 'Petrol',
    regYear: '2021',
    ownerMasked: 'P**** M****',
    insuranceStatus: 'Active',
    insuranceExpiry: '2027-05-14',
    pucStatus: 'Valid (till 2027-01-22)',
    rtoOffice: 'Andheri West RTO (MH-02)',
    vehicleClass: 'Motor Car (LMV)',
  },
  DL01CA9999: {
    regNumber: 'DL 01 CA 9999',
    makeModel: 'Tata Nexon EV Max',
    fuelType: 'Electric',
    regYear: '2023',
    ownerMasked: 'R**** K*******',
    insuranceStatus: 'Active',
    insuranceExpiry: '2027-08-01',
    pucStatus: 'Exempt (Electric)',
    rtoOffice: 'Mall Road RTO (DL-01)',
    vehicleClass: 'Motor Car (LMV)',
  },
};

export function normalizeReg(input) {
  return (input || '').toUpperCase().replace(/\s+/g, '');
}

export function isValidIndianReg(normalized) {
  return /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/.test(normalized);
}

export async function lookupVehicleDemo(rawInput) {
  const normalized = normalizeReg(rawInput);
  await new Promise((r) => setTimeout(r, 450));

  if (MOCK_VEHICLES[normalized]) {
    return { ...MOCK_VEHICLES[normalized], isDemo: true };
  }

  return {
    regNumber: rawInput.toUpperCase().trim(),
    makeModel: 'Maruti Suzuki Baleno Alpha',
    fuelType: 'Petrol',
    regYear: '2022',
    ownerMasked: 'V**** S****',
    insuranceStatus: 'Active',
    insuranceExpiry: '2027-04-18',
    pucStatus: 'Valid (till 2027-02-15)',
    rtoOffice: `${normalized.slice(0, 2)}-${normalized.slice(2, 4)} Regional RTO`,
    vehicleClass: 'Motor Car (LMV)',
    isDemo: true,
  };
}

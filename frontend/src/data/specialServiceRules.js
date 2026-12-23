// Bộ quy tắc 11 dịch vụ đặc biệt, trẻ em, trẻ sơ sinh & thú cưng của Vi Vu Air

export const PASSENGER_TYPE_META = {
  ADULT: { label: 'Người lớn', desc: 'Từ 12 tuổi trở lên', badge: 'bg-slate-100 text-slate-700' },
  CHILD: { label: 'Trẻ em (CHD)', desc: 'Từ 2 đến dưới 12 tuổi · 85% giá vé', badge: 'bg-sky-50 text-sky-700' },
  INFANT: { label: 'Em bé (INF)', desc: '14 ngày – dưới 2 tuổi · Ngồi lòng (miễn phí)', badge: 'bg-amber-50 text-amber-800' },
};

export const SPECIAL_SERVICES = [
  { code: 'NONE', label: 'Không yêu cầu dịch vụ đặc biệt', group: 'Cơ bản', require24h: false, fee: 0 },
  { code: 'WCHR', label: 'WCHR · Xe lăn hỗ trợ trên sân đỗ', group: 'Xe lăn (Mục 1)', require24h: true, fee: 0 },
  { code: 'WCHS', label: 'WCHS · Xe lăn lên xuống tàu bay (cần 1 người ≥18t đi cùng)', group: 'Xe lăn (Mục 1)', require24h: true, fee: 0 },
  { code: 'WCHC', label: 'WCHC · Xe lăn trên khoang tàu bay (cần 1 người ≥18t đi cùng)', group: 'Xe lăn (Mục 1)', require24h: true, fee: 0 },
  { code: 'BLND', label: 'BLND · Hành khách khiếm thị (tối đa 2 BLND / 1 người ≥18t)', group: 'Thị giác / Thính giác (Mục 2–3)', require24h: false, fee: 0 },
  { code: 'DEAF', label: 'DEAF · Hành khách khiếm thính', group: 'Thị giác / Thính giác (Mục 2–3)', require24h: false, fee: 0 },
  { code: 'EXST', label: 'EXST · Mua thêm ghế phụ ngồi cạnh (+1 suất vé)', group: 'Ghế & Sức khỏe (Mục 4–6)', require24h: false, fee: 0 },
  { code: 'PREG', label: 'PREG · Phụ nữ mang thai (tối đa 32 tuần)', group: 'Ghế & Sức khỏe (Mục 4–6)', require24h: false, fee: 0 },
  { code: 'MEDA', label: 'MEDA · Cần xác nhận sức khỏe trước chuyến bay', group: 'Ghế & Sức khỏe (Mục 4–6)', require24h: false, fee: 0 },
  { code: 'UMNR', label: 'UMNR · Trẻ em đi một mình (6 – <12 tuổi)', group: 'Trẻ đi một mình (Mục 7)', require24h: true, fee: 0 },
  { code: 'YPTA', label: 'YPTA · Trẻ vị thành niên đi một mình (12 – <14 tuổi)', group: 'Trẻ đi một mình (Mục 7)', require24h: true, fee: 0 },
  { code: 'PETC', label: 'SKY PET (PETC) · Mang chó/mèo trong lồng trên khoang (+500.000đ)', group: 'Dịch vụ mở rộng (Mục 10–11)', require24h: true, fee: 500000 },
  { code: 'SKYM', label: 'SKY MATE (SKYM) · Hỗ trợ suốt hành trình bay (+250.000đ)', group: 'Dịch vụ mở rộng (Mục 10–11)', require24h: true, fee: 250000 },
];

// Nhóm lựa chọn hiển thị cho khách (ngôn ngữ đời thường, mã viết tắt chỉ là nhãn phụ)
export const SERVICE_GROUPS = [
  { id: 'mobility', icon: '♿', title: 'Đi lại khó khăn', hint: 'Cần xe lăn' },
  { id: 'senses', icon: '👁️', title: 'Mắt / Tai', hint: 'Khiếm thị, khiếm thính' },
  { id: 'health', icon: '🩺', title: 'Sức khỏe', hint: 'Mang thai, cần giấy sức khỏe' },
  { id: 'seat', icon: '🐾', title: 'Ghế & thú cưng', hint: 'Mua thêm ghế, mang chó/mèo' },
  { id: 'alone', icon: '🧒', title: 'Đi một mình / cần người dẫn', hint: 'Trẻ đi một mình, nhân viên đồng hành' },
];

export const SERVICE_GUIDE = {
  WCHR: {
    group: 'mobility',
    title: 'Xe lăn ở sân bay',
    desc: 'Tôi tự lên xuống máy bay và đi lại trên máy bay được, chỉ cần xe lăn ở nhà ga và sân đỗ.',
    price: 'Miễn phí',
    need24h: true,
  },
  WCHS: {
    group: 'mobility',
    title: 'Xe lăn + hỗ trợ lên xuống máy bay',
    desc: 'Tôi cần giúp khi lên xuống cầu thang máy bay, nhưng tự đi lại được trong khoang.',
    price: 'Miễn phí',
    need24h: true,
    companion: 'Cần 1 người từ 18 tuổi đi cùng',
  },
  WCHC: {
    group: 'mobility',
    title: 'Xe lăn + hỗ trợ cả trong khoang máy bay',
    desc: 'Tôi không tự di chuyển được ở bất kỳ đâu, kể cả trong khoang.',
    price: 'Miễn phí',
    need24h: true,
    companion: 'Cần 1 người từ 18 tuổi đi cùng',
  },
  BLND: {
    group: 'senses',
    title: 'Khiếm thị',
    desc: 'Tôi không nhìn thấy hoặc nhìn rất kém, cần nhân viên hỗ trợ.',
    price: 'Miễn phí',
    companion: 'Mỗi người đi cùng (≥18t) kèm tối đa 2 khách khiếm thị',
  },
  DEAF: {
    group: 'senses',
    title: 'Khiếm thính',
    desc: 'Tôi không nghe được hoặc nghe rất kém, cần nhân viên hỗ trợ.',
    price: 'Miễn phí',
  },
  PREG: {
    group: 'health',
    title: 'Phụ nữ mang thai',
    desc: 'Nhập số tuần thai. Tối đa 32 tuần; từ tuần 28 cần giấy khám thai không quá 7 ngày.',
    price: 'Miễn phí',
    adultOnly: true,
  },
  MEDA: {
    group: 'health',
    title: 'Cần giấy xác nhận sức khỏe',
    desc: 'Mới phẫu thuật, bệnh tim phổi, gãy xương mới bó bột, bệnh lây nhiễm… cần bác sĩ xác nhận đủ sức bay.',
    price: 'Miễn phí',
  },
  EXST: {
    group: 'seat',
    title: 'Mua thêm 1 ghế ngồi cạnh',
    desc: 'Dành cho khách cần ngồi rộng hơn hoặc muốn có thêm chỗ.',
    price: '+ 1 suất vé',
  },
  PETC: {
    group: 'seat',
    title: 'Mang chó / mèo lên khoang',
    desc: 'Thú cưng để trong lồng kín dưới gầm ghế. Tối đa 1 lồng/khách, tổng ≤ 10kg.',
    price: '+ 500.000đ / lồng',
    need24h: true,
    adultOnly: true,
  },
  UMNR: {
    group: 'alone',
    title: 'Trẻ 6 – dưới 12 tuổi đi một mình',
    desc: 'Cần người đưa tiễn ở sân bay đi và người đón ở sân bay đến.',
    price: 'Miễn phí',
    need24h: true,
    childOnly: true,
  },
  YPTA: {
    group: 'alone',
    title: 'Bạn 12 – dưới 14 tuổi đi một mình',
    desc: 'Cần người đưa tiễn ở sân bay đi và người đón ở sân bay đến.',
    price: 'Miễn phí',
    need24h: true,
    adultOnly: true,
  },
  SKYM: {
    group: 'alone',
    title: 'Nhân viên đồng hành suốt chuyến đi',
    desc: 'Hỗ trợ làm thủ tục, chỉ đường ở ga đi và ga đến.',
    price: '+ 250.000đ',
    need24h: true,
  },
};

/** Danh sách dịch vụ phù hợp với từng hành khách (theo loại vé và tuổi nếu đã nhập ngày sinh). */
export function getServicesForPassenger(passengerType, ageYears) {
  const type = (passengerType || 'ADULT').toUpperCase();
  return Object.entries(SERVICE_GUIDE)
    .filter(([code, info]) => {
      if (type === 'INFANT') return code === 'MEDA' || code === 'EXST';
      if (type === 'CHILD') {
        if (info.adultOnly) return false;
        if (code === 'PREG') return false;
        if (code === 'UMNR' && ageYears !== null && (ageYears < 6 || ageYears >= 12)) return false;
        return true;
      }
      if (info.childOnly) return false;
      if (code === 'YPTA' && ageYears !== null && (ageYears < 12 || ageYears >= 14)) return false;
      return true;
    })
    .map(([code, info]) => ({ code, ...info }));
}

const DISQUALIFYING_COMPANION_SSR = new Set(['WCHR', 'WCHS', 'WCHC', 'BLND', 'DEAF', 'MEDA']);
const REQUIRE_24H_SSR = new Set(['WCHR', 'WCHS', 'WCHC', 'UMNR', 'YPTA', 'PETC', 'SKYM']);
export const EXIT_ROW_NUMBER = 5;

export function createEmptyPassenger(passengerType = 'ADULT') {
  return {
    passengerType,
    gender: 'Nam',
    lastName: '',
    firstName: '',
    dob: '',
    country: 'Việt Nam',
    phone: '',
    email: '',
    idCard: '',
    address: '',
    skyjoyId: '',
    specialServiceCode: 'NONE',
    specialServiceNote: '',
    pregnantWeeks: '',
    pregnantCertConfirmed: false,
    medicalCertConfirmed: false,
    selfReliantConfirmed: true,
    guardianFormConfirmed: false,
    noCabinLiftAccepted: false,
    guideDog: false,
    extraSeatCount: 0,
    petCount: 0,
    allowPromo: false,
    allowSurvey: false,
    saveForNext: false,
    agreeTerms: false,
  };
}

export function syncPassengersWithSearch(prevList = [], adults = 1, children = 0, infants = 0) {
  const existingAdults = prevList.filter((p) => (p.passengerType || 'ADULT') === 'ADULT');
  const existingChildren = prevList.filter((p) => p.passengerType === 'CHILD');
  const existingInfants = prevList.filter((p) => p.passengerType === 'INFANT');

  const next = [];
  for (let i = 0; i < Math.max(1, adults); i++) {
    next.push(existingAdults[i] ? { ...existingAdults[i], passengerType: 'ADULT' } : createEmptyPassenger('ADULT'));
  }
  for (let i = 0; i < Math.max(0, children); i++) {
    next.push(existingChildren[i] ? { ...existingChildren[i], passengerType: 'CHILD' } : createEmptyPassenger('CHILD'));
  }
  for (let i = 0; i < Math.max(0, infants); i++) {
    next.push(existingInfants[i] ? { ...existingInfants[i], passengerType: 'INFANT' } : createEmptyPassenger('INFANT'));
  }
  return next;
}

export function needsOwnSeat(p) {
  const type = (p?.type || p?.passengerType || 'ADULT').toUpperCase();
  if (type !== 'INFANT') return true;
  const ssr = (p?.specialServiceCode || 'NONE').toUpperCase();
  return ssr === 'EXST' || Number(p?.extraSeatCount || 0) > 0;
}

export function isRestrictedFromExitRow(p) {
  const type = (p?.type || p?.passengerType || 'ADULT').toUpperCase();
  const ssr = (p?.specialServiceCode || 'NONE').toUpperCase();
  const pets = Number(p?.petCount || 0);
  return type !== 'ADULT' || ssr !== 'NONE' || pets > 0;
}

export function calcAgeOnDate(dobStr, depIso) {
  if (!dobStr) return { years: null, days: null };
  const dob = new Date(`${dobStr}T00:00:00`);
  const dep = depIso ? new Date(depIso) : new Date();
  if (Number.isNaN(dob.getTime()) || Number.isNaN(dep.getTime())) return { years: null, days: null };
  const depDate = new Date(dep.getFullYear(), dep.getMonth(), dep.getDate());
  const days = Math.floor((depDate - dob) / 86400000);
  let years = depDate.getFullYear() - dob.getFullYear();
  const m = depDate.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && depDate.getDate() < dob.getDate())) years--;
  return { years, days };
}

export function validatePassengerGroup(passengers = [], departureTimeIso = null) {
  const errors = [];
  const warnings = [];
  const now = new Date();
  const dep = departureTimeIso ? new Date(departureTimeIso) : new Date(Date.now() + 48 * 3600 * 1000);
  const hoursToDep = (dep.getTime() - now.getTime()) / 3600000;

  let eligibleCompanionAdults = 0;
  let infantCount = 0;
  let childUnder6Count = 0;
  let child6To12WithoutUmnr = 0;
  let youth12To14Count = 0;
  let wchsWchcCount = 0;
  let medaCompanionNeeded = 0;
  let blndCount = 0;
  let totalPets = 0;

  passengers.forEach((p, idx) => {
    const type = (p.type || p.passengerType || 'ADULT').toUpperCase();
    const ssr = (p.specialServiceCode || 'NONE').toUpperCase();
    const fullName = `${p.lastName || ''} ${p.firstName || ''}`.trim();
    const label = `Hành khách ${idx + 1}${fullName ? ` (${fullName})` : ''}`;
    const { years, days } = calcAgeOnDate(p.dob, departureTimeIso);

    if (p.dob && days !== null && days < 0) {
      errors.push(`${label}: Ngày sinh không thể sau ngày khởi hành.`);
    }

    if (type === 'INFANT') {
      infantCount++;
      if (days !== null && days < 14) {
        errors.push(`${label}: Vi Vu Air từ chối vận chuyển trẻ sơ sinh dưới 14 ngày tuổi.`);
      }
      if (years !== null && years >= 2) {
        errors.push(`${label}: Khách từ 2 tuổi trở lên phải đặt loại Trẻ em (CHD) hoặc Người lớn.`);
      }
    } else if (type === 'CHILD') {
      if (years !== null && (years < 2 || years >= 12)) {
        errors.push(`${label}: Trẻ em (CHD) phải từ 2 đến dưới 12 tuổi tại ngày bay.`);
      }
      if (years === null || years < 6) {
        childUnder6Count++;
      } else if (ssr !== 'UMNR') {
        child6To12WithoutUmnr++;
      }
    } else {
      if (years !== null && years < 12) {
        errors.push(`${label}: Hành khách dưới 12 tuổi phải chọn loại Trẻ em hoặc Em bé.`);
      }
      if (years !== null && years < 14 && ssr !== 'YPTA') {
        youth12To14Count++;
      }
      const isAdult18Plus = years === null || years >= 18;
      if (isAdult18Plus && !DISQUALIFYING_COMPANION_SSR.has(ssr)) {
        eligibleCompanionAdults++;
      }
      if (years !== null && years >= 60) {
        warnings.push(`${label}: Khách cao tuổi (≥ 60 tuổi) — được ưu tiên phục vụ tại quầy & cửa lên tàu.`);
      }
    }

    if (REQUIRE_24H_SSR.has(ssr) && hoursToDep < 24) {
      errors.push(`${label}: Dịch vụ ${ssr} bắt buộc đặt trước ít nhất 24 tiếng trước giờ bay (chuyến này còn ${Math.max(0, Math.floor(hoursToDep))}h).`);
    }

    if (ssr === 'WCHS' || ssr === 'WCHC') wchsWchcCount++;
    if (ssr === 'WCHC' && !p.noCabinLiftAccepted) {
      errors.push(`${label}: Khách WCHC cần tick xác nhận chấp nhận không có thiết bị nâng trên khoang tàu bay.`);
    }
    if (ssr === 'BLND') blndCount++;

    if (ssr === 'PREG') {
      if (type !== 'ADULT') {
        errors.push(`${label}: Dịch vụ phụ nữ mang thai (PREG) chỉ áp dụng cho người lớn.`);
      } else {
        const w = Number(p.pregnantWeeks);
        if (!w || w < 1 || w > 42) {
          errors.push(`${label}: Vui lòng nhập số tuần thai hợp lệ (1–42 tuần).`);
        } else if (w > 32) {
          errors.push(`${label}: Vi Vu Air từ chối vận chuyển phụ nữ mang thai trên 32 tuần (${w} tuần).`);
        } else if (w > 27 && !p.pregnantCertConfirmed) {
          errors.push(`${label}: Thai kỳ 27–32 tuần cần xác nhận có giấy khám thai bác sĩ chuyên khoa ≤ 7 ngày.`);
        }
      }
    }

    if (ssr === 'MEDA') {
      if (!p.medicalCertConfirmed) {
        errors.push(`${label}: Khách cần xác nhận sức khỏe (MEDA) phải xác nhận có giấy khám bệnh viện ≤ 7 ngày & ký thỏa thuận trách nhiệm.`);
      }
      if (!p.selfReliantConfirmed) medaCompanionNeeded++;
    }

    if (ssr === 'UMNR') {
      if (type !== 'CHILD' || (years !== null && (years < 6 || years >= 12))) {
        errors.push(`${label}: Trẻ em đi một mình (UM) áp dụng cho độ tuổi 6 đến dưới 12 tuổi.`);
      }
      if (!p.guardianFormConfirmed) {
        errors.push(`${label}: Vui lòng xác nhận có người đưa đón 2 đầu & hoàn tất Giấy đăng ký khách nhỏ tuổi đi một mình.`);
      }
    }

    if (ssr === 'YPTA') {
      if (years !== null && (years < 12 || years >= 14)) {
        errors.push(`${label}: Trẻ vị thành niên đi một mình (YPTA) áp dụng cho độ tuổi 12 đến dưới 14 tuổi.`);
      }
      if (!p.guardianFormConfirmed) {
        errors.push(`${label}: Vui lòng xác nhận có người đưa đón 2 đầu & ký giấy thỏa thuận trách nhiệm YPTA.`);
      }
    }

    const pPets = ssr === 'PETC' ? Math.max(1, Number(p.petCount || 1)) : Number(p.petCount || 0);
    if (pPets > 1) {
      errors.push(`${label}: Mỗi hành khách chỉ được mang tối đa 01 lồng thú cưng.`);
    }
    if (pPets > 0 && hoursToDep < 24) {
      errors.push(`${label}: Dịch vụ SKY PET bắt buộc đặt trước ít nhất 24 tiếng trước giờ khởi hành.`);
    }
    totalPets += pPets;
  });

  if (infantCount > 0) {
    if (eligibleCompanionAdults < 1) {
      errors.push('Trẻ sơ sinh (INF) bắt buộc đi cùng ít nhất 1 người lớn ≥ 18 tuổi không thuộc diện hỗ trợ đặc biệt.');
    } else if (infantCount > eligibleCompanionAdults) {
      errors.push('Mỗi người lớn đủ điều kiện chỉ được đi cùng tối đa 01 trẻ sơ sinh (INF).');
    }
  }

  if (childUnder6Count > 0) {
    if (eligibleCompanionAdults < 1) {
      errors.push('Trẻ em dưới 6 tuổi bắt buộc đi cùng người lớn ≥ 18 tuổi đủ điều kiện.');
    } else if (childUnder6Count > eligibleCompanionAdults * 2 - infantCount) {
      errors.push('Mỗi người lớn chỉ được đi cùng tối đa 1 Em bé + 1 Trẻ dưới 6 tuổi, hoặc tối đa 2 Trẻ dưới 6 tuổi.');
    }
  }

  if (child6To12WithoutUmnr > 0 && eligibleCompanionAdults < 1) {
    errors.push('Trẻ em 6–<12 tuổi đi không có người lớn ≥ 18 tuổi đi cùng phải chọn dịch vụ UMNR (đặt trước 24h).');
  }
  if (youth12To14Count > 0 && eligibleCompanionAdults < 1) {
    errors.push('Hành khách 12–<14 tuổi đi không có người lớn ≥ 18 tuổi đi cùng phải chọn dịch vụ YPTA (đặt trước 24h).');
  }

  if (wchsWchcCount + medaCompanionNeeded > eligibleCompanionAdults) {
    errors.push('Khách WCHS/WCHC hoặc MEDA không tự phục vụ bắt buộc có người lớn ≥ 18 tuổi khỏe mạnh đi cùng theo tỷ lệ 1:1.');
  }

  if (blndCount > 0) {
    if (eligibleCompanionAdults > 0) {
      if (blndCount > eligibleCompanionAdults * 2) {
        errors.push('Mỗi người lớn ≥ 18 tuổi đủ sức khỏe chỉ được đi kèm tối đa 02 khách khiếm thị (BLND).');
      }
    } else {
      if (hoursToDep < 24) {
        errors.push('Khách khiếm thị (BLND) đi một mình bắt buộc đặt trước ít nhất 24 tiếng.');
      }
      passengers.forEach((p, idx) => {
        if ((p.specialServiceCode || 'NONE') === 'BLND' && !p.selfReliantConfirmed) {
          errors.push(`Hành khách ${idx + 1} (BLND đi một mình): Cần xác nhận tự phục vụ & có người hỗ trợ tại 2 sân bay.`);
        }
      });
    }
  }

  if (eligibleCompanionAdults === 0) {
    passengers.forEach((p, idx) => {
      if ((p.specialServiceCode || 'NONE') === 'DEAF') {
        if (hoursToDep < 24) {
          errors.push(`Hành khách ${idx + 1} (DEAF đi một mình): Bắt buộc đặt trước ít nhất 24 tiếng.`);
        }
        if (!p.selfReliantConfirmed) {
          errors.push(`Hành khách ${idx + 1} (DEAF đi một mình): Cần xác nhận tự ăn uống & tự phục vụ suốt chuyến bay.`);
        }
      }
    });
  }

  if (totalPets > 2) {
    errors.push('Mỗi chuyến bay chỉ tiếp nhận tối đa 02 lồng thú cưng (SKY PET) trên khoang.');
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function computeGroupFareSummary(selectedFlight, selectedFare, passengers = []) {
  if (!selectedFlight || !selectedFare) {
    return { rawBaseFareVnd: 0, ssrSurchargeVnd: 0, feePayingPax: 0, unitAdultFare: 0 };
  }
  const unitAdultFare = Math.round(selectedFlight.basePrice * selectedFare.multiplier);
  let rawBaseFareVnd = 0;
  let ssrSurchargeVnd = 0;
  let feePayingPax = 0;

  passengers.forEach((p) => {
    const type = (p.type || p.passengerType || 'ADULT').toUpperCase();
    const ssr = (p.specialServiceCode || 'NONE').toUpperCase();
    if (type === 'INFANT') {
      rawBaseFareVnd += 0;
    } else if (type === 'CHILD') {
      rawBaseFareVnd += Math.round(unitAdultFare * 0.85);
      feePayingPax++;
    } else {
      rawBaseFareVnd += unitAdultFare;
      feePayingPax++;
    }

    const exst = ssr === 'EXST' ? Math.max(1, Number(p.extraSeatCount || 1)) : Number(p.extraSeatCount || 0);
    ssrSurchargeVnd += unitAdultFare * exst;

    const pets = ssr === 'PETC' ? Math.max(1, Number(p.petCount || 1)) : Number(p.petCount || 0);
    const freeGuideDog = Boolean(p.guideDog) && (ssr === 'BLND' || ssr === 'DEAF');
    if (pets > 0 && !freeGuideDog) {
      ssrSurchargeVnd += 500000 * pets;
    }
    if (ssr === 'SKYM') {
      ssrSurchargeVnd += 250000;
    }
  });

  return { rawBaseFareVnd, ssrSurchargeVnd, feePayingPax, unitAdultFare };
}

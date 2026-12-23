// Danh sách hành khách của một lần đặt vé (người lớn, trẻ em, em bé)
export const TYPE_LABEL = { ADULT: 'Người lớn', CHILD: 'Trẻ em', INFANT: 'Em bé' };

export const hasSeat = (p) =>
  p.type !== 'INFANT' || p.specialServiceCode === 'EXST' || Number(p.extraSeatCount || 0) > 0;

export const fullName = (p) => [p.lastName, p.firstName].filter(Boolean).join(' ').trim().toUpperCase();

const blank = (type, index) => ({
  key: `${type}-${index}`,
  type,
  label: `${TYPE_LABEL[type]} ${index + 1}`,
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
  guardianKey: '',
  seat: null,
  baggageId: '20kg',
  extraIds: [],
  travelSafe: true,
  specialServiceCode: 'NONE',
  specialServiceNote: '',
  pregnantWeeks: '',
  pregnantCertConfirmed: false,
  medicalCertConfirmed: false,
  selfReliantConfirmed: true,
  guardianFormConfirmed: false,
  noCabinLiftAccepted: false,
  extraSeatCount: 0,
  petCount: 0,
});

// Dựng danh sách theo số lượng đã chọn lúc tìm chuyến, giữ lại thông tin đã nhập
export function buildPassengers(searchParams, previous = []) {
  const kept = Object.fromEntries(previous.map((p) => [p.key, p]));
  const list = [
    ['ADULT', searchParams.adults || 1],
    ['CHILD', searchParams.children || 0],
    ['INFANT', searchParams.infants || 0],
  ].flatMap(([type, count]) =>
    Array.from({ length: count }, (_, i) => ({ ...blank(type, i), ...kept[`${type}-${i}`] }))
  );
  const adults = list.filter((p) => p.type === 'ADULT');
  let infant = 0;
  return list.map((p) => {
    if (p.type !== 'INFANT') return p;
    const fallback = adults[infant++]?.key || '';
    return { ...p, guardianKey: adults.some((a) => a.key === p.guardianKey) ? p.guardianKey : fallback };
  });
}

// Tuổi tròn tính tại ngày bay
export function ageOn(dob, date) {
  const born = new Date(dob);
  const at = new Date(date);
  const beforeBirthday =
    at.getMonth() < born.getMonth() ||
    (at.getMonth() === born.getMonth() && at.getDate() < born.getDate());
  return at.getFullYear() - born.getFullYear() - (beforeBirthday ? 1 : 0);
}

export function validatePassengers(list, departDate) {
  const errors = {};
  const ids = {};
  const carried = {};
  list.forEach((p) => {
    const e = {};
    if (!p.lastName.trim()) e.lastName = '*Vui lòng nhập họ';
    if (!p.firstName.trim()) e.firstName = '*Vui lòng nhập tên đệm và tên';
    if (p.dob && new Date(p.dob) > new Date()) {
      e.dob = '*Ngày sinh không được ở tương lai';
    } else if (!p.dob) {
      e.dob = '*Vui lòng chọn ngày sinh';
    } else {
      const age = ageOn(p.dob, departDate);
      if (p.type === 'ADULT' && age < 12) e.dob = '*Người lớn phải từ 12 tuổi tại ngày bay';
      if (p.type === 'CHILD' && (age < 2 || age >= 12)) e.dob = '*Trẻ em từ 2 đến dưới 12 tuổi tại ngày bay';
      if (p.type === 'INFANT' && age >= 2) e.dob = '*Em bé phải dưới 2 tuổi tại ngày bay';
    }
    if (p.type === 'ADULT') {
      if (!p.idCard.trim()) e.idCard = '*Vui lòng nhập CCCD / Hộ chiếu';
      if (!p.phone.trim()) e.phone = '*Vui lòng nhập số điện thoại';
      if (!p.email.trim()) e.email = '*Vui lòng nhập địa chỉ email';
    }
    const id = p.type === 'INFANT' ? '' : p.idCard.trim().toUpperCase();
    if (id) {
      if (ids[id]) e.idCard = '*Số CCCD / hộ chiếu bị trùng với hành khách khác';
      ids[id] = true;
    }
    if (p.type === 'INFANT') {
      if (!p.guardianKey) e.guardianKey = '*Vui lòng chọn người lớn đi kèm';
      else if (carried[p.guardianKey]) e.guardianKey = '*Mỗi người lớn chỉ kèm được 1 em bé';
      carried[p.guardianKey] = true;
    }
    if (Object.keys(e).length) errors[p.key] = e;
  });
  return errors;
}

// Dữ liệu hành khách gửi lên sàn (báo giá và đặt vé dùng chung)
export function toRequest(list, { withServices }) {
  return list.map((p) => ({
    type: p.type,
    fullName: fullName(p) || p.label,
    idNumber: p.type === 'INFANT' ? '' : p.idCard.trim(),
    gender: p.gender,
    dateOfBirth: p.dob || null,
    guardianIndex: p.type === 'INFANT' ? list.findIndex((a) => a.key === p.guardianKey) : null,
    seatId: hasSeat(p) && p.seat?.id ? p.seat.id : null,
    baggageId: withServices && hasSeat(p) ? p.baggageId : 'none',
    extraIds: withServices && hasSeat(p) ? p.extraIds : [],
    travelSafe: withServices && hasSeat(p) ? p.travelSafe : false,
    specialServiceCode: p.specialServiceCode || 'NONE',
    specialServiceNote: p.specialServiceNote || '',
    pregnantWeeks: p.pregnantWeeks ? Number(p.pregnantWeeks) : null,
    pregnantCertConfirmed: Boolean(p.pregnantCertConfirmed),
    medicalCertConfirmed: Boolean(p.medicalCertConfirmed),
    selfReliantConfirmed: p.selfReliantConfirmed !== false,
    guardianFormConfirmed: Boolean(p.guardianFormConfirmed),
    noCabinLiftAccepted: Boolean(p.noCabinLiftAccepted),
    extraSeatCount: (p.specialServiceCode || 'NONE') === 'EXST' ? Math.max(1, Number(p.extraSeatCount || 1)) : Number(p.extraSeatCount || 0),
    petCount: (p.specialServiceCode || 'NONE') === 'PETC' ? Math.max(1, Number(p.petCount || 1)) : Number(p.petCount || 0),
  }));
}

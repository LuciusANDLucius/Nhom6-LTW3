package com.example.airlineapi.service;

import com.example.airlineapi.dto.AircraftDTO;
import com.example.airlineapi.dto.AircraftMaintenanceDTO;
import com.example.airlineapi.dto.AircraftRequest;
import com.example.airlineapi.dto.FlightData;
import com.example.airlineapi.dto.MaintenanceRequest;
import com.example.airlineapi.exception.BadRequestException;
import com.example.airlineapi.exception.NotFoundException;
import com.example.airlineapi.model.AircraftMaintenanceRecord;
import com.example.airlineapi.model.AircraftRecord;
import com.example.airlineapi.model.CheckInRecord;
import com.example.airlineapi.model.FlightRecord;
import com.example.airlineapi.repository.AircraftMaintenanceRepository;
import com.example.airlineapi.repository.AircraftRepository;
import com.example.airlineapi.repository.CheckInRepository;
import com.example.airlineapi.repository.FlightRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Quản trị đội tàu bay (bảng aircraft) và lịch bảo dưỡng định kỳ/đột xuất (bảng aircraft_maintenance).
 * Cung cấp kiểm tra ràng buộc khả dụng tàu bay trước khi phân bổ hoặc đổi máy bay (Aircraft Swap).
 */
@Service
public class AircraftFleetService {
    private final AircraftRepository aircraftRepository;
    private final AircraftMaintenanceRepository maintenanceRepository;
    private final FlightRepository flightRepository;
    private final CheckInRepository checkInRepository;
    private final AuditLogService audit;

    public AircraftFleetService(AircraftRepository aircraftRepository,
                                AircraftMaintenanceRepository maintenanceRepository,
                                FlightRepository flightRepository,
                                CheckInRepository checkInRepository,
                                AuditLogService audit) {
        this.aircraftRepository = aircraftRepository;
        this.maintenanceRepository = maintenanceRepository;
        this.flightRepository = flightRepository;
        this.checkInRepository = checkInRepository;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<AircraftDTO> listAll() {
        return aircraftRepository.findAllByOrderByCodeAsc().stream()
                .map(AircraftDTO::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public AircraftRecord findEntityByCode(String code) {
        if (code == null || code.isBlank()) {
            return null;
        }
        return aircraftRepository.findByCode(code.trim().toUpperCase()).orElse(null);
    }

    @Transactional
    public AircraftDTO create(AircraftRequest req, String actor) {
        if (req == null) {
            throw new BadRequestException("Thiếu thông tin tàu bay");
        }
        String code = normalizeCode(req.getCode());
        if (aircraftRepository.existsByCode(code)) {
            throw new BadRequestException("Mã tàu bay " + code + " đã tồn tại trong đội bay");
        }
        String type = normalizeText(req.getAircraftType(), "Cần nhập loại tàu bay (VD: Airbus A321neo)", 40);
        String homeBase = normalizeAirport(req.getHomeBase());
        int biz = req.getBusinessSeats() == null ? 12 : req.getBusinessSeats();
        int eco = req.getEconomySeats() == null ? 48 : req.getEconomySeats();
        if (biz < 0 || eco <= 0 || biz + eco > 400) {
            throw new BadRequestException("Cấu hình ghế không hợp lệ (Thương gia >= 0, Phổ thông > 0)");
        }
        String status = normalizeStatus(req.getStatus(), AircraftRecord.STATUS_ACTIVE);
        String note = cut(req.getNote(), 255);

        AircraftRecord saved = aircraftRepository.save(
                new AircraftRecord(code, type, homeBase, biz, eco, status, note));
        audit.record(actor, "CREATE_AIRCRAFT", code,
                "Thêm tàu bay " + code + " (" + type + ", căn cứ " + homeBase + ", " + status + ")");
        return AircraftDTO.from(saved);
    }

    @Transactional
    public AircraftDTO update(String rawCode, AircraftRequest req, String actor) {
        if (req == null) {
            throw new BadRequestException("Thiếu dữ liệu cập nhật tàu bay");
        }
        String code = normalizeCode(rawCode);
        AircraftRecord record = aircraftRepository.findByCode(code)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy tàu bay " + code));

        if (req.getAircraftType() != null && !req.getAircraftType().isBlank()) {
            record.setAircraftType(normalizeText(req.getAircraftType(), "Loại tàu bay không hợp lệ", 40));
        }
        if (req.getHomeBase() != null && !req.getHomeBase().isBlank()) {
            record.setHomeBase(normalizeAirport(req.getHomeBase()));
        }
        if (req.getBusinessSeats() != null) {
            if (req.getBusinessSeats() < 0) {
                throw new BadRequestException("Số ghế Thương gia phải >= 0");
            }
            record.setBusinessSeats(req.getBusinessSeats());
        }
        if (req.getEconomySeats() != null) {
            if (req.getEconomySeats() <= 0) {
                throw new BadRequestException("Số ghế Phổ thông phải > 0");
            }
            record.setEconomySeats(req.getEconomySeats());
        }
        if (req.getStatus() != null && !req.getStatus().isBlank()) {
            record.setStatus(normalizeStatus(req.getStatus(), record.getStatus()));
        }
        if (req.getNote() != null) {
            record.setNote(cut(req.getNote().trim(), 255));
        }
        assertCapacityForSoldTickets(record);
        record.setUpdatedAt(LocalDateTime.now());
        AircraftRecord saved = aircraftRepository.save(record);
        audit.record(actor, "UPDATE_AIRCRAFT", code,
                "Cập nhật tàu bay " + code + " (" + saved.getAircraftType() + ", " + saved.getHomeBase()
                        + ", trạng thái " + saved.getStatus() + ")");
        return AircraftDTO.from(saved);
    }

    // Không cho thu nhỏ cấu hình ghế xuống dưới số vé đã bán của bất kỳ chuyến sắp bay nào đang dùng tàu này
    private void assertCapacityForSoldTickets(AircraftRecord aircraft) {
        LocalDate today = LocalDate.now();
        for (FlightRecord f : flightRepository
                .findByAircraftCodeAndFlightDateBetweenOrderByFlightDateAscLegSequenceAscDepartureTimeAsc(
                        aircraft.getCode(), today, today.plusYears(1))) {
            if ("CANCELLED".equalsIgnoreCase(f.getStatus()) || f.getDepartureTime().isBefore(LocalDateTime.now())) continue;
            long business = 0;
            long economy = 0;
            for (CheckInRecord t : checkInRepository.findByFlightNumberAndFlightDateOrderBySequenceNumberAscIdAsc(
                    f.getFlightNumber(), f.getFlightDate())) {
                if (!"ACTIVE".equalsIgnoreCase(t.getTicketStatus()) || !t.occupiesSeat()) continue;
                if ("business".equalsIgnoreCase(t.getFareClass())) business++;
                else economy++;
            }
            if (business > aircraft.getBusinessSeats() || economy > aircraft.getEconomySeats()) {
                throw new BadRequestException("Chuyến " + f.getFlightId() + " đã bán " + business + " vé thương gia / "
                        + economy + " vé phổ thông, không thể giảm số ghế của tàu " + aircraft.getCode() + " xuống thấp hơn");
            }
        }
    }

    @Transactional
    public AircraftDTO changeStatus(String rawCode, String rawStatus, String note, String actor) {
        String code = normalizeCode(rawCode);
        AircraftRecord record = aircraftRepository.findByCode(code)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy tàu bay " + code));
        String nextStatus = normalizeStatus(rawStatus, null);
        if (nextStatus == null) {
            throw new BadRequestException("Trạng thái tàu bay phải là ACTIVE, MAINTENANCE hoặc AOG");
        }
        String oldStatus = record.getStatus();
        record.setStatus(nextStatus);
        if (note != null) {
            record.setNote(cut(note.trim(), 255));
        }
        record.setUpdatedAt(LocalDateTime.now());
        AircraftRecord saved = aircraftRepository.save(record);
        audit.record(actor, "UPDATE_AIRCRAFT_STATUS", code,
                "Trạng thái tàu bay " + code + ": " + oldStatus + " -> " + nextStatus
                        + (saved.getNote() != null && !saved.getNote().isBlank() ? " (" + saved.getNote() + ")" : ""));
        return AircraftDTO.from(saved);
    }

    @Transactional(readOnly = true)
    public List<AircraftMaintenanceDTO> listMaintenance(String rawCode) {
        String code = normalizeCode(rawCode);
        return maintenanceRepository.findByAircraftCodeOrderByStartTimeDesc(code).stream()
                .map(AircraftMaintenanceDTO::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AircraftMaintenanceDTO> listUpcomingMaintenance() {
        return maintenanceRepository.findByEndTimeAfterOrderByStartTimeAsc(LocalDateTime.now().minusDays(1)).stream()
                .map(AircraftMaintenanceDTO::from)
                .toList();
    }

    @Transactional
    public Map<String, Object> addMaintenance(String rawCode, MaintenanceRequest req, String actor) {
        if (req == null) {
            throw new BadRequestException("Thiếu thông tin lịch bảo dưỡng");
        }
        String code = normalizeCode(rawCode);
        if (!aircraftRepository.existsByCode(code)) {
            throw new NotFoundException("Không tìm thấy tàu bay " + code);
        }
        if (req.getStartTime() == null || req.getEndTime() == null) {
            throw new BadRequestException("Cần nhập đầy đủ thời gian bắt đầu và kết thúc bảo dưỡng");
        }
        if (!req.getEndTime().isAfter(req.getStartTime())) {
            throw new BadRequestException("Thời gian kết thúc bảo dưỡng phải sau thời gian bắt đầu");
        }
        String type = req.getMaintenanceType() == null ? "A_CHECK" : req.getMaintenanceType().trim().toUpperCase();
        if (!AircraftMaintenanceRecord.VALID_TYPES.contains(type)) {
            throw new BadRequestException("Loại bảo dưỡng phải là A_CHECK, C_CHECK hoặc AOG_REPAIR");
        }
        String note = cut(req.getNote() != null ? req.getNote().trim() : null, 255);

        AircraftMaintenanceRecord saved = maintenanceRepository.save(
                new AircraftMaintenanceRecord(code, req.getStartTime(), req.getEndTime(), type, note, actor));

        // Tìm các chuyến bay chưa hủy đang trùng khung giờ bảo dưỡng để OCC biết cần đổi tàu bay (Swap)
        LocalDate fromDate = req.getStartTime().toLocalDate().minusDays(1);
        LocalDate toDate = req.getEndTime().toLocalDate().plusDays(1);
        List<FlightData> conflictingFlights = flightRepository
                .findByAircraftCodeAndFlightDateBetweenOrderByFlightDateAscLegSequenceAscDepartureTimeAsc(code, fromDate, toDate)
                .stream()
                .filter(f -> !"CANCELLED".equalsIgnoreCase(f.getStatus()))
                .filter(f -> f.getDepartureTime().isBefore(req.getEndTime()) && f.getArrivalTime().isAfter(req.getStartTime()))
                .map(FlightRecord::toData)
                .toList();

        audit.record(actor, "ADD_MAINTENANCE", code,
                "Tạo lịch bảo dưỡng " + type + " cho " + code + " (" + req.getStartTime() + " -> " + req.getEndTime() + ")"
                        + (conflictingFlights.isEmpty() ? "" : " - " + conflictingFlights.size() + " chuyến cần đổi tàu bay"));

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("maintenance", AircraftMaintenanceDTO.from(saved));
        result.put("conflictingFlights", conflictingFlights);
        return result;
    }

    @Transactional
    public Map<String, Object> deleteMaintenance(Long id, String actor) {
        AircraftMaintenanceRecord rec = maintenanceRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy lịch bảo dưỡng id = " + id));
        maintenanceRepository.delete(rec);
        audit.record(actor, "DELETE_MAINTENANCE", rec.getAircraftCode(),
                "Xóa lịch bảo dưỡng " + rec.getMaintenanceType() + " (" + rec.getStartTime() + " -> " + rec.getEndTime() + ")");
        return Map.of("deleted", true, "id", id, "aircraftCode", rec.getAircraftCode());
    }

    /**
     * Kiểm tra tàu bay có sẵn sàng để khai thác trong khung [departureTime, arrivalTime] hay không:
     * - Từ chối nếu tàu bay đang AOG hoặc MAINTENANCE.
     * - Từ chối nếu khung giờ chuyến bay trùng lịch bảo dưỡng của tàu bay đó.
     */
    @Transactional(readOnly = true)
    public void validateAircraftAssignable(String aircraftCode, LocalDateTime dep, LocalDateTime arr) {
        if (aircraftCode == null || aircraftCode.isBlank()) {
            return;
        }
        String code = aircraftCode.trim().toUpperCase();
        AircraftRecord aircraft = aircraftRepository.findByCode(code).orElse(null);
        if (aircraft != null) {
            if (AircraftRecord.STATUS_AOG.equalsIgnoreCase(aircraft.getStatus())) {
                throw new BadRequestException("Tàu bay " + code
                        + " đang ở trạng thái AOG (dừng khai thác khẩn cấp), không thể phân bổ chuyến bay");
            }
            if (AircraftRecord.STATUS_MAINTENANCE.equalsIgnoreCase(aircraft.getStatus())) {
                throw new BadRequestException("Tàu bay " + code
                        + " đang ở trạng thái bảo dưỡng (MAINTENANCE), không thể phân bổ chuyến bay");
            }
        }
        List<AircraftMaintenanceRecord> overlaps = maintenanceRepository
                .findByAircraftCodeAndEndTimeAfterAndStartTimeBefore(code, dep, arr);
        if (!overlaps.isEmpty()) {
            AircraftMaintenanceRecord m = overlaps.get(0);
            throw new BadRequestException("Tàu bay " + code + " bị trùng lịch bảo dưỡng " + m.getMaintenanceType()
                    + " (" + m.getStartTime() + " → " + m.getEndTime() + "), vui lòng chọn tàu bay khác");
        }
    }

    private String normalizeCode(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BadRequestException("Cần nhập mã đăng ký tàu bay (VD: VN-A607)");
        }
        String code = raw.trim().toUpperCase();
        if (!code.matches("[A-Z0-9-]{3,20}")) {
            throw new BadRequestException("Mã tàu bay chỉ gồm chữ in hoa, số và dấu '-' (3-20 ký tự)");
        }
        return code;
    }

    private String normalizeAirport(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BadRequestException("Cần nhập sân bay căn cứ (VD: SGN, HAN)");
        }
        String norm = raw.trim().toUpperCase();
        if (!norm.matches("[A-Z]{3}")) {
            throw new BadRequestException("Mã sân bay căn cứ phải gồm 3 chữ cái");
        }
        return norm;
    }

    private String normalizeStatus(String raw, String defaultVal) {
        if (raw == null || raw.isBlank()) {
            return defaultVal;
        }
        String norm = raw.trim().toUpperCase();
        if (!AircraftRecord.VALID_STATUSES.contains(norm)) {
            throw new BadRequestException("Trạng thái tàu bay chỉ chấp nhận: ACTIVE, MAINTENANCE hoặc AOG");
        }
        return norm;
    }

    private String normalizeText(String raw, String errMsg, int max) {
        if (raw == null || raw.isBlank()) {
            throw new BadRequestException(errMsg);
        }
        return cut(raw.trim(), max);
    }

    private String cut(String s, int max) {
        return s == null || s.length() <= max ? s : s.substring(0, max);
    }
}

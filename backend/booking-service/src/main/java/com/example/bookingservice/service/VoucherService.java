package com.example.bookingservice.service;

import com.example.bookingservice.dto.VoucherRequest;
import com.example.bookingservice.dto.VoucherValidateResponse;
import com.example.bookingservice.exception.BadRequestException;
import com.example.bookingservice.exception.ForbiddenException;
import com.example.bookingservice.model.Voucher;
import com.example.bookingservice.model.VoucherUsage;
import com.example.bookingservice.repository.VoucherRepository;
import com.example.bookingservice.repository.VoucherUsageRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class VoucherService {
    private static final Logger log = LoggerFactory.getLogger(VoucherService.class);

    private final VoucherRepository voucherRepository;
    private final VoucherUsageRepository usageRepository;

    public VoucherService(VoucherRepository voucherRepository, VoucherUsageRepository usageRepository) {
        this.voucherRepository = voucherRepository;
        this.usageRepository = usageRepository;
    }

    public record AppliedVoucher(Voucher voucher, BigDecimal discountAmount) {}

    public List<Voucher> getAll(String role) {
        requireAdmin(role);
        return voucherRepository.findAllByOrderByIdDesc();
    }

    public List<Voucher> getActiveVouchers() {
        return voucherRepository.findActiveVouchers(LocalDateTime.now());
    }

    public Voucher create(String role, VoucherRequest req) {
        requireAdmin(role);
        String code = normalizeCode(req.getCode());
        if (voucherRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw new BadRequestException("Mã voucher " + code + " đã tồn tại!");
        }
        Voucher v = new Voucher();
        applyRequest(v, req, code);
        return voucherRepository.save(v);
    }

    public Voucher update(Long id, String role, VoucherRequest req) {
        requireAdmin(role);
        Voucher v = voucherRepository.findById(id)
                .orElseThrow(() -> new BadRequestException("Không tìm thấy voucher id = " + id));
        String code = normalizeCode(req.getCode());
        Optional<Voucher> existing = voucherRepository.findByCodeIgnoreCase(code);
        if (existing.isPresent() && !existing.get().getId().equals(id)) {
            throw new BadRequestException("Mã voucher " + code + " đã tồn tại!");
        }
        applyRequest(v, req, code);
        return voucherRepository.save(v);
    }

    public Voucher toggleActive(Long id, String role) {
        requireAdmin(role);
        Voucher v = voucherRepository.findById(id)
                .orElseThrow(() -> new BadRequestException("Không tìm thấy voucher id = " + id));
        v.setActive(!v.isActive());
        return voucherRepository.save(v);
    }

    public void delete(Long id, String role) {
        requireAdmin(role);
        Voucher v = voucherRepository.findById(id)
                .orElseThrow(() -> new BadRequestException("Không tìm thấy voucher id = " + id));
        if (v.getUsedCount() != null && v.getUsedCount() > 0) {
            throw new BadRequestException("Voucher đã có lượt sử dụng, không thể xóa. Hãy tắt hoạt động (Tạm ngưng) thay thế!");
        }
        voucherRepository.delete(v);
    }

    public VoucherValidateResponse validate(String rawCode, Long userId, BigDecimal orderAmount) {
        if (rawCode == null || rawCode.isBlank()) {
            return VoucherValidateResponse.invalid("", "Vui lòng nhập mã voucher!");
        }
        String code = rawCode.trim().toUpperCase();
        BigDecimal amount = orderAmount != null ? orderAmount : BigDecimal.ZERO;
        try {
            AppliedVoucher applied = checkAndCalculate(code, userId, amount);
            Voucher v = applied.voucher();
            return new VoucherValidateResponse(
                    true,
                    v.getCode(),
                    v.getDescription(),
                    v.getDiscountType(),
                    v.getDiscountValue(),
                    applied.discountAmount(),
                    "Áp dụng mã " + v.getCode() + " thành công!");
        } catch (BadRequestException e) {
            return VoucherValidateResponse.invalid(code, e.getMessage());
        }
    }

    public AppliedVoucher checkAndCalculate(String rawCode, Long userId, BigDecimal orderAmount) {
        String code = rawCode.trim().toUpperCase();
        Voucher v = voucherRepository.findByCodeIgnoreCase(code)
                .orElseThrow(() -> new BadRequestException("Mã voucher '" + code + "' không tồn tại!"));

        LocalDateTime now = LocalDateTime.now();
        if (!v.isActive()) {
            throw new BadRequestException("Mã voucher '" + code + "' hiện đang tạm ngưng!");
        }
        if (v.getStartAt() != null && now.isBefore(v.getStartAt())) {
            throw new BadRequestException("Mã voucher '" + code + "' chưa đến thời gian áp dụng!");
        }
        if (v.getEndAt() != null && now.isAfter(v.getEndAt())) {
            throw new BadRequestException("Mã voucher '" + code + "' đã hết hạn sử dụng!");
        }
        if (v.getUsageLimit() != null && v.getUsedCount() >= v.getUsageLimit()) {
            throw new BadRequestException("Mã voucher '" + code + "' đã hết lượt sử dụng!");
        }
        BigDecimal minOrder = v.getMinOrderAmount() != null ? v.getMinOrderAmount() : BigDecimal.ZERO;
        if (orderAmount.compareTo(minOrder) < 0) {
            throw new BadRequestException("Đơn hàng chưa đạt giá trị tối thiểu " + minOrder.longValue() + " VND để dùng mã " + code + "!");
        }
        if (userId != null && v.getPerUserLimit() != null && v.getPerUserLimit() > 0) {
            long userUsed = usageRepository.countByVoucherIdAndUserIdAndStatus(v.getId(), userId, "USED");
            if (userUsed >= v.getPerUserLimit()) {
                throw new BadRequestException("Bạn đã sử dụng hết lượt cho mã voucher '" + code + "'!");
            }
        }

        BigDecimal discount = computeDiscountAmount(v, orderAmount);
        return new AppliedVoucher(v, discount);
    }

    @Transactional
    public void recordUsage(Voucher voucher, Long userId, Long bookingId, BigDecimal discountAmount) {
        int updated = voucherRepository.tryIncrementUsage(voucher.getId());
        if (updated == 0) {
            throw new BadRequestException("Mã voucher '" + voucher.getCode() + "' vừa hết lượt sử dụng!");
        }
        VoucherUsage usage = new VoucherUsage();
        usage.setVoucherId(voucher.getId());
        usage.setUserId(userId);
        usage.setBookingId(bookingId);
        usage.setDiscountAmount(discountAmount != null ? discountAmount : BigDecimal.ZERO);
        usage.setStatus("USED");
        usageRepository.save(usage);
    }

    @Transactional
    public void releaseForBooking(Long bookingId) {
        if (bookingId == null) return;
        usageRepository.findByBookingId(bookingId).ifPresent(usage -> {
            if ("USED".equals(usage.getStatus())) {
                usage.setStatus("RELEASED");
                usageRepository.save(usage);
                voucherRepository.decrementUsage(usage.getVoucherId());
                log.info("Đã hoàn lượt voucher (id={}) cho booking id={}", usage.getVoucherId(), bookingId);
            }
        });
    }

    @Transactional
    public void seedDefaultsIfEmpty() {
        if (voucherRepository.count() > 0) return;
        LocalDateTime now = LocalDateTime.now().minusDays(1);
        LocalDateTime nextYear = LocalDateTime.now().plusYears(1);

        createSeed("VIVU10", "Giảm 10% giá vé cơ bản (tối đa 300.000đ)", "PERCENT",
                BigDecimal.valueOf(10), BigDecimal.valueOf(300000), BigDecimal.valueOf(500000),
                500, 3, now, nextYear);
        createSeed("VIVU0DONG", "Ưu đãi săn vé giảm ngay 150.000đ", "FIXED",
                BigDecimal.valueOf(150000), null, BigDecimal.valueOf(800000),
                200, 2, now, nextYear);
        createSeed("VIVUBUSINESS", "Giảm 15% cho đơn từ 2.000.000đ (tối đa 600.000đ)", "PERCENT",
                BigDecimal.valueOf(15), BigDecimal.valueOf(600000), BigDecimal.valueOf(2000000),
                100, 2, now, nextYear);
        log.info("Đã khởi tạo 3 voucher mẫu cho sàn (VIVU10, VIVU0DONG, VIVUBUSINESS)");
    }

    private void createSeed(String code, String desc, String type, BigDecimal value,
                            BigDecimal maxDiscount, BigDecimal minOrder, Integer usageLimit,
                            Integer perUserLimit, LocalDateTime startAt, LocalDateTime endAt) {
        Voucher v = new Voucher();
        v.setCode(code);
        v.setDescription(desc);
        v.setDiscountType(type);
        v.setDiscountValue(value);
        v.setMaxDiscountAmount(maxDiscount);
        v.setMinOrderAmount(minOrder);
        v.setUsageLimit(usageLimit);
        v.setUsedCount(0);
        v.setPerUserLimit(perUserLimit);
        v.setStartAt(startAt);
        v.setEndAt(endAt);
        v.setActive(true);
        voucherRepository.save(v);
    }

    private BigDecimal computeDiscountAmount(Voucher v, BigDecimal orderAmount) {
        if (orderAmount == null || orderAmount.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }
        BigDecimal discount;
        if ("PERCENT".equalsIgnoreCase(v.getDiscountType())) {
            discount = orderAmount.multiply(v.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
            if (v.getMaxDiscountAmount() != null && v.getMaxDiscountAmount().compareTo(BigDecimal.ZERO) > 0) {
                discount = discount.min(v.getMaxDiscountAmount());
            }
        } else {
            discount = v.getDiscountValue();
        }
        if (discount.compareTo(orderAmount) > 0) {
            discount = orderAmount;
        }
        return discount.max(BigDecimal.ZERO);
    }

    private void applyRequest(Voucher v, VoucherRequest req, String code) {
        if (req.getDiscountType() == null ||
                (!"PERCENT".equalsIgnoreCase(req.getDiscountType()) && !"FIXED".equalsIgnoreCase(req.getDiscountType()))) {
            throw new BadRequestException("Loại giảm giá phải là PERCENT hoặc FIXED!");
        }
        String type = req.getDiscountType().toUpperCase();
        if (req.getDiscountValue() == null || req.getDiscountValue().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Giá trị giảm phải lớn hơn 0!");
        }
        if ("PERCENT".equals(type) && req.getDiscountValue().compareTo(BigDecimal.valueOf(100)) > 0) {
            throw new BadRequestException("Phần trăm giảm không được vượt quá 100%!");
        }
        if (req.getStartAt() == null || req.getEndAt() == null || !req.getEndAt().isAfter(req.getStartAt())) {
            throw new BadRequestException("Thời gian kết thúc phải sau thời gian bắt đầu!");
        }
        v.setCode(code);
        v.setDescription(req.getDescription() != null ? req.getDescription().trim() : "");
        v.setDiscountType(type);
        v.setDiscountValue(req.getDiscountValue().setScale(0, RoundingMode.HALF_UP));
        v.setMaxDiscountAmount("PERCENT".equals(type) && req.getMaxDiscountAmount() != null
                && req.getMaxDiscountAmount().compareTo(BigDecimal.ZERO) > 0
                ? req.getMaxDiscountAmount().setScale(0, RoundingMode.HALF_UP)
                : null);
        v.setMinOrderAmount(req.getMinOrderAmount() != null && req.getMinOrderAmount().compareTo(BigDecimal.ZERO) > 0
                ? req.getMinOrderAmount().setScale(0, RoundingMode.HALF_UP)
                : BigDecimal.ZERO);
        v.setUsageLimit(req.getUsageLimit() != null && req.getUsageLimit() > 0 ? req.getUsageLimit() : null);
        v.setPerUserLimit(req.getPerUserLimit() != null && req.getPerUserLimit() > 0 ? req.getPerUserLimit() : 1);
        v.setStartAt(req.getStartAt());
        v.setEndAt(req.getEndAt());
        if (req.getActive() != null) {
            v.setActive(req.getActive());
        }
    }

    private String normalizeCode(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BadRequestException("Vui lòng nhập mã voucher!");
        }
        String code = raw.trim().toUpperCase();
        if (!code.matches("[A-Z0-9_-]{3,30}")) {
            throw new BadRequestException("Mã voucher chỉ gồm 3-30 ký tự chữ in hoa, số, '-' hoặc '_'!");
        }
        return code;
    }

    private void requireAdmin(String role) {
        if (!"ADMIN".equals(role)) {
            throw new ForbiddenException("Chỉ quản trị viên sàn mới được quản lý voucher!");
        }
    }
}

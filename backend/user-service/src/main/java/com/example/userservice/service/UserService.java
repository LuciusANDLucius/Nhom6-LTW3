package com.example.userservice.service;

import com.example.userservice.dto.AdminUserRequest;
import com.example.userservice.dto.AuthResponse;
import com.example.userservice.dto.RegisterRequest;
import com.example.userservice.dto.UserDTO;
import com.example.userservice.exception.BadRequestException;
import com.example.userservice.exception.ForbiddenException;
import com.example.userservice.exception.UnauthorizedException;
import com.example.userservice.exception.UserNotFoundException;
import com.example.userservice.model.User;
import com.example.userservice.repository.NotificationRepository;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.security.JwtUtil;
import com.example.userservice.security.LockedUserRegistry;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
public class UserService {
    private static final Set<String> VALID_ROLES = Set.of("USER", "ADMIN");
    private static final String EMAIL_PATTERN = "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$";
    private final UserRepository repository;
    private final NotificationRepository notificationRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final LockedUserRegistry lockedUserRegistry;

    public UserService(UserRepository repository, NotificationRepository notificationRepository,
                       PasswordEncoder passwordEncoder, JwtUtil jwtUtil, LockedUserRegistry lockedUserRegistry) {
        this.repository = repository;
        this.notificationRepository = notificationRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.lockedUserRegistry = lockedUserRegistry;
    }

    public List<UserDTO> getAll() {
        return repository.findAll().stream().map(UserDTO::from).toList();
    }

    public UserDTO getById(Long id) {
        User user = repository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("Không tìm thấy User có id = " + id));
        return UserDTO.from(user);
    }

    // Đăng ký tài khoản mới, vai trò mặc định là USER
    public AuthResponse register(RegisterRequest request) {
        if (isBlank(request.getEmail()) || isBlank(request.getPassword()) || isBlank(request.getFullName())) {
            throw new BadRequestException("Vui lòng nhập đầy đủ email, mật khẩu và họ tên!");
        }
        if (request.getPassword().length() < 6) {
            throw new BadRequestException("Mật khẩu phải có ít nhất 6 ký tự!");
        }
        String email = request.getEmail().trim();
        if (!email.matches(EMAIL_PATTERN)) {
            throw new BadRequestException("Email không hợp lệ!");
        }
        if (repository.findByEmail(email).isPresent()) {
            throw new BadRequestException("Email này đã được đăng ký!");
        }

        User user = new User();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName().trim());
        user.setPhone(request.getPhone());
        user.setRole("USER");
        user.setStatus("ACTIVE");
        User saved = repository.save(user);
        return new AuthResponse(jwtUtil.generateToken(saved), UserDTO.from(saved));
    }

    // Đăng nhập cho mọi vai trò (USER hoặc ADMIN), trả về token JWT
    public AuthResponse login(String email, String password) {
        if (isBlank(email) || isBlank(password)) {
            throw new UnauthorizedException("Vui lòng nhập đầy đủ email và mật khẩu!");
        }
        User user = repository.findByEmail(email.trim())
                .orElseThrow(() -> new UnauthorizedException("Email hoặc mật khẩu không chính xác!"));
        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new UnauthorizedException("Email hoặc mật khẩu không chính xác!");
        }
        if ("LOCKED".equalsIgnoreCase(user.getStatus())) {
            throw new ForbiddenException("Tài khoản của bạn đã bị khóa bởi quản trị viên!");
        }
        return new AuthResponse(jwtUtil.generateToken(user), UserDTO.from(user));
    }

    // Admin tạo mới người dùng (có thể chọn vai trò USER hoặc ADMIN)
    public UserDTO createByAdmin(AdminUserRequest request) {
        if (request == null || isBlank(request.getEmail()) || isBlank(request.getFullName()) || isBlank(request.getPassword())) {
            throw new BadRequestException("Vui lòng nhập đầy đủ họ tên, email và mật khẩu!");
        }
        String email = request.getEmail().trim().toLowerCase();
        if (!email.matches(EMAIL_PATTERN)) {
            throw new BadRequestException("Email không hợp lệ!");
        }
        if (request.getPassword().length() < 6) {
            throw new BadRequestException("Mật khẩu phải có ít nhất 6 ký tự!");
        }
        if (repository.findByEmail(email).isPresent()) {
            throw new BadRequestException("Email này đã tồn tại trong hệ thống!");
        }
        String role = normalizeRole(request.getRole(), "USER");

        User user = new User();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName().trim());
        user.setPhone(isBlank(request.getPhone()) ? null : request.getPhone().trim());
        user.setRole(role);
        user.setStatus("ACTIVE");
        return UserDTO.from(repository.save(user));
    }

    // Admin khóa / mở khóa tài khoản người dùng (ACTIVE | LOCKED)
    public UserDTO updateStatusByAdmin(Long id, String rawStatus, Long requesterId) {
        if (isBlank(rawStatus)) {
            throw new BadRequestException("Vui lòng chọn trạng thái (ACTIVE hoặc LOCKED)!");
        }
        String nextStatus = rawStatus.trim().toUpperCase();
        if (!"ACTIVE".equals(nextStatus) && !"LOCKED".equals(nextStatus)) {
            throw new BadRequestException("Trạng thái tài khoản chỉ chấp nhận: ACTIVE hoặc LOCKED!");
        }
        User user = repository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("Không tìm thấy User có id = " + id));

        if ("LOCKED".equals(nextStatus)) {
            if (id.equals(requesterId)) {
                throw new BadRequestException("Không thể tự khóa tài khoản đang đăng nhập!");
            }
            if ("ADMIN".equals(user.getRole()) && repository.countByRole("ADMIN") <= 1) {
                throw new BadRequestException("Không thể khóa quản trị viên (ADMIN) cuối cùng!");
            }
        }
        repository.updateStatus(id, nextStatus);
        user.setStatus(nextStatus);
        UserDTO saved = UserDTO.from(user);
        // Báo cho api-gateway: tài khoản bị khóa thì token đang còn hạn cũng bị chặn ngay
        if ("LOCKED".equals(nextStatus)) {
            lockedUserRegistry.markLocked(id);
        } else {
            lockedUserRegistry.markActive(id);
        }
        return saved;
    }

    private String normalizeRole(String raw, String fallback) {
        if (isBlank(raw)) return fallback;
        String r = raw.trim().toUpperCase();
        if (!VALID_ROLES.contains(r)) {
            throw new BadRequestException("Vai trò chỉ chấp nhận: USER hoặc ADMIN!");
        }
        return r;
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}

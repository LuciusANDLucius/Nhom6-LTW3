package com.example.userservice.service;

import com.example.userservice.dto.AuthResponse;
import com.example.userservice.dto.RegisterRequest;
import com.example.userservice.dto.UserDTO;
import com.example.userservice.exception.BadRequestException;
import com.example.userservice.exception.UnauthorizedException;
import com.example.userservice.exception.UserNotFoundException;
import com.example.userservice.model.User;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.security.JwtUtil;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UserService {
    private final UserRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public UserService(UserRepository repository, PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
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
        if (repository.findByEmail(email).isPresent()) {
            throw new BadRequestException("Email này đã được đăng ký!");
        }

        User user = new User();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName().trim());
        user.setPhone(request.getPhone());
        user.setRole("USER");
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
        return new AuthResponse(jwtUtil.generateToken(user), UserDTO.from(user));
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}

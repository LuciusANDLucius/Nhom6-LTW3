package com.flight.booking.service;

import com.flight.booking.entity.User;
import java.util.List;

public interface UserService {
    List<User> getAllUsers();
    User getUserById(Long id);
    User saveUser(User user);
    User updateUserStatus(Long id, String status);
    void deleteUser(Long id);
    User login(String usernameOrEmail, String password);
}


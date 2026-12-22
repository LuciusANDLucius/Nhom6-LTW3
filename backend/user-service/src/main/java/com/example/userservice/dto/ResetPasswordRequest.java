package com.example.userservice.dto;

public record ResetPasswordRequest(String email, String code, String newPassword) {}

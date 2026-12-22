package com.example.userservice.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

@Service
public class EmailService {
    private final JavaMailSender mailSender;
    private final boolean enabled;
    private final String overrideTo;
    private final String from;

    public EmailService(JavaMailSender mailSender,
                        @Value("${app.mail.enabled}") boolean enabled,
                        @Value("${app.mail.override-to}") String overrideTo,
                        @Value("${spring.mail.username}") String from) {
        this.mailSender = mailSender;
        this.enabled = enabled;
        this.overrideTo = overrideTo;
        this.from = from;
    }

    public boolean isEnabled() {
        return enabled && !from.isBlank();
    }

    // Mọi thư đang được chuyển về địa chỉ demo, không tới địa chỉ của khách
    public boolean isOverridden() {
        return !overrideTo.isBlank();
    }

    public void send(String to, String subject, String codeLabel, String code, String message) {
        String recipient = overrideTo.isBlank() ? to : overrideTo.trim();
        try {
            MimeMessage mail = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mail, "UTF-8");
            helper.setFrom(from, "Vi Vu Air");
            helper.setTo(recipient);
            helper.setSubject(subject);
            helper.setText(html(subject, codeLabel, code, message), true);
            mailSender.send(mail);
        } catch (MessagingException | java.io.UnsupportedEncodingException e) {
            throw new IllegalStateException("Không soạn được email: " + subject, e);
        }
    }

    private String html(String subject, String codeLabel, String code, String message) {
        return """
                <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden">
                  <div style="background:#E1251B;color:#fff;padding:16px 24px;font-size:20px;font-weight:bold">Vi Vu Air</div>
                  <div style="padding:24px;color:#1f2937">
                    <h2 style="margin:0 0 12px;font-size:18px">%s</h2>
                    <p style="margin:0 0 16px">%s: <strong style="color:#E1251B;font-size:18px">%s</strong></p>
                    <p style="margin:0;line-height:1.6">%s</p>
                  </div>
                  <div style="background:#f9fafb;color:#6b7280;padding:12px 24px;font-size:12px">Email tự động, vui lòng không trả lời.</div>
                </div>
                """.formatted(HtmlUtils.htmlEscape(subject, "UTF-8"), HtmlUtils.htmlEscape(codeLabel, "UTF-8"),
                HtmlUtils.htmlEscape(code, "UTF-8"),
                HtmlUtils.htmlEscape(message, "UTF-8"));
    }
}

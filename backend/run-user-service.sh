#!/bin/bash
# Chạy user-service, tự nạp biến môi trường (gồm cấu hình Gmail) từ backend/.env.
# Dùng:  cd backend && ./run-user-service.sh
cd "$(dirname "$0")" || exit 1
if [ -f .env ]; then
  # Chỉ lấy các biến MAIL_*: nạp cả JWT_SECRET sẽ làm token lệch với api-gateway
  set -a; eval "$(grep '^MAIL_' .env)"; set +a
  echo "Đã nạp cấu hình từ backend/.env (gửi email: ${MAIL_ENABLED:-false})"
else
  echo "Không có backend/.env: không gửi email"
fi
exec java -jar user-service/target/user-service-1.0.0.jar

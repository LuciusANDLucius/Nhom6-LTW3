#!/bin/bash
# Chạy flight-service, tự nạp biến môi trường từ file backend/.env (nếu có).
# Dùng:  cd backend && ./run-flight-service.sh
cd "$(dirname "$0")" || exit 1

if [ -f .env ]; then
  set -a          # mọi biến đọc từ .env đều được xuất ra môi trường
  . ./.env
  set +a
  echo "Đã nạp cấu hình từ backend/.env (so sánh giá: ${PRICE_COMPARE_ENABLED:-false})"
else
  echo "Không có backend/.env: chạy cấu hình mặc định (tính năng so sánh giá TẮT)"
fi

exec java -jar flight-service/target/flight-service-1.0.0.jar

#!/bin/bash
# Chạy airline-api (API giả của hãng bay), tự nạp biến môi trường từ backend/.env.
# Dùng:  cd backend && ./run-airline-api.sh
cd "$(dirname "$0")" || exit 1
if [ -f .env ]; then
  set -a; . ./.env; set +a
  echo "Đã nạp cấu hình từ backend/.env"
else
  echo "Không có backend/.env: endpoint admin của airline-api sẽ bị khóa"
fi
exec java -jar airline-api/target/airline-api-1.0.0.jar

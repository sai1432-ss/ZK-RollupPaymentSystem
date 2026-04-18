FROM ghcr.io/cirruslabs/flutter:stable

WORKDIR /app

# Copy frontend files
COPY . .

RUN flutter pub get
RUN flutter build web

EXPOSE 8080

# Serve the flutter web app
CMD ["flutter", "run", "-d", "web-server", "--web-port", "8080", "--web-hostname", "0.0.0.0", "--dart-define=API_BASE_URL=http://localhost:3000/api"]
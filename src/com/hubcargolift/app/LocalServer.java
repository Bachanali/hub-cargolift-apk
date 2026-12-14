package com.hubcargolift.app;

import android.content.Context;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * Tiny loopback HTTP server that runs entirely inside the app.
 *
 * - Static pages (index.html, login.html, css, js, fonts, images) are served from
 *   the APK's assets/www folder, so the whole UI renders locally - no public web host.
 * - /api/* calls are proxied to the live Cargo Lift backend, with the caller's
 *   Authorization header forwarded, so login and all data come from the real server.
 */
public final class LocalServer {

    private static final String API_BASE =
            "https://1st-instance.tail5b9279.ts.net/Hub_CargoLift";
    private static final String ASSET_ROOT = "www/";

    private final Context context;
    private ServerSocket serverSocket;
    private Thread thread;
    private volatile boolean running;
    private int port;

    public LocalServer(Context context) {
        this.context = context;
    }

    public int start() throws IOException {
        serverSocket = new ServerSocket(0, 32, InetAddress.getByName("127.0.0.1"));
        port = serverSocket.getLocalPort();
        running = true;
        thread = new Thread(this::loop, "hubcargolift-local-server");
        thread.setDaemon(true);
        thread.start();
        return port;
    }

    public void stop() {
        running = false;
        try {
            if (serverSocket != null) serverSocket.close();
        } catch (IOException ignored) {
        }
    }

    private void loop() {
        while (running) {
            try {
                final Socket socket = serverSocket.accept();
                Thread worker = new Thread(() -> handle(socket), "hubcargolift-request");
                worker.setDaemon(true);
                worker.start();
            } catch (Exception e) {
                if (!running) break;
            }
        }
    }

    /** Reads one header/request line without consuming any of the body. */
    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream(256);
        int b;
        while ((b = in.read()) != -1) {
            if (b == '\n') break;
            if (b != '\r') out.write(b);
        }
        return out.toString("ISO-8859-1");
    }

    private void handle(Socket socket) {
        try (socket) {
            socket.setSoTimeout(30000);
            InputStream in = socket.getInputStream();
            OutputStream out = socket.getOutputStream();

            String requestLine = readLine(in);
            if (requestLine == null || requestLine.isEmpty()) return;
            String[] parts = requestLine.split(" ");
            if (parts.length < 2) return;
            String method = parts[0].toUpperCase(Locale.ROOT);
            String rawTarget = parts[1];

            String contentType = "";
            String authorization = "";
            int contentLength = 0;
            String line;
            while ((line = readLine(in)) != null && !line.isEmpty()) {
                int colon = line.indexOf(':');
                if (colon < 0) continue;
                String key = line.substring(0, colon).trim().toLowerCase(Locale.ROOT);
                String value = line.substring(colon + 1).trim();
                if ("content-type".equals(key)) contentType = value;
                else if ("authorization".equals(key)) authorization = value;
                else if ("content-length".equals(key)) {
                    try {
                        contentLength = Integer.parseInt(value);
                    } catch (NumberFormatException ignored) {
                    }
                }
            }

            byte[] body = new byte[0];
            if (contentLength > 0) {
                body = new byte[contentLength];
                int read = 0;
                while (read < contentLength) {
                    int n = in.read(body, read, contentLength - read);
                    if (n < 0) break;
                    read += n;
                }
                if (read < contentLength) {
                    byte[] trimmed = new byte[read];
                    System.arraycopy(body, 0, trimmed, 0, read);
                    body = trimmed;
                }
            }

            int q = rawTarget.indexOf('?');
            String path = q >= 0 ? rawTarget.substring(0, q) : rawTarget;
            String query = q >= 0 ? rawTarget.substring(q + 1) : "";

            byte[] responseBody;
            int status;
            String responseType;

            if (path.startsWith("/api/")) {
                String apiUrl = API_BASE + path + (query.isEmpty() ? "" : "?" + query);
                HttpURLConnection conn = null;
                try {
                    conn = (HttpURLConnection) new URL(apiUrl).openConnection();
                    conn.setRequestMethod(method);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(25000);
                    conn.setInstanceFollowRedirects(true);
                    conn.setRequestProperty("User-Agent", "HubCargolift-Local/1.0");
                    conn.setRequestProperty("Accept", "application/json");
                    if (!contentType.isEmpty()) conn.setRequestProperty("Content-Type", contentType);
                    if (!authorization.isEmpty()) conn.setRequestProperty("Authorization", authorization);
                    if (body.length > 0) {
                        conn.setDoOutput(true);
                        try (OutputStream os = conn.getOutputStream()) {
                            os.write(body);
                            os.flush();
                        }
                    }
                    status = conn.getResponseCode();
                    String ct = conn.getContentType();
                    responseType = ct == null || ct.isEmpty() ? "application/json" : ct;
                    InputStream stream = status < 400 ? conn.getInputStream() : conn.getErrorStream();
                    responseBody = readAll(stream);
                } catch (Exception e) {
                    status = 502;
                    responseType = "application/json; charset=utf-8";
                    responseBody = ("{\"error\":\"Backend unreachable: "
                            + String.valueOf(e.getMessage()).replace("\"", "'") + "\"}")
                            .getBytes(StandardCharsets.UTF_8);
                } finally {
                    if (conn != null) conn.disconnect();
                }
            } else {
                String assetPath = ASSET_ROOT + (path.equals("/") ? "index.html" : path.substring(1));
                try (InputStream asset = context.getAssets().open(assetPath)) {
                    responseBody = readAll(asset);
                    status = 200;
                    responseType = mime(assetPath);
                } catch (Exception e) {
                    // Single-page fallback: unknown paths render the dashboard shell.
                    try (InputStream asset = context.getAssets().open(ASSET_ROOT + "index.html")) {
                        responseBody = readAll(asset);
                        status = 200;
                        responseType = "text/html; charset=utf-8";
                    } catch (Exception fatal) {
                        responseBody = "Not found".getBytes(StandardCharsets.UTF_8);
                        status = 404;
                        responseType = "text/plain; charset=utf-8";
                    }
                }
            }

            StringBuilder header = new StringBuilder();
            header.append("HTTP/1.1 ").append(status).append(' ')
                    .append(status == 200 ? "OK" : status == 404 ? "Not Found" : "Error").append("\r\n");
            header.append("Content-Type: ").append(responseType).append("\r\n");
            header.append("Content-Length: ").append(responseBody.length).append("\r\n");
            header.append("Cache-Control: no-store\r\n");
            header.append("Connection: close\r\n\r\n");
            out.write(header.toString().getBytes("ISO-8859-1"));
            out.write(responseBody);
            out.flush();
        } catch (Exception ignored) {
            // client disconnected - nothing to do
        }
    }

    private static byte[] readAll(InputStream in) throws IOException {
        if (in == null) return new byte[0];
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[16 * 1024];
        int n;
        while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
        return out.toByteArray();
    }

    private static String mime(String path) {
        String lower = path.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".html")) return "text/html; charset=utf-8";
        if (lower.endsWith(".css")) return "text/css; charset=utf-8";
        if (lower.endsWith(".js")) return "application/javascript; charset=utf-8";
        if (lower.endsWith(".json")) return "application/json; charset=utf-8";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".ico")) return "image/x-icon";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".woff")) return "font/woff";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }
}

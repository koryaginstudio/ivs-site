import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import tls from "node:tls";
import { mailErrorMessage, mailStatus, sendMail } from "../lib/admin/mail.ts";

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve(typeof address === "object" && address ? address.port : 0);
    });
  });
}

function close(server) {
  return new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

function makeCert() {
  const dir = mkdtempSync(join(tmpdir(), "ivs-mail-"));
  const key = join(dir, "key.pem");
  const cert = join(dir, "cert.pem");
  const openssl = process.platform === "win32" ? "C:\\Program Files\\Git\\usr\\bin\\openssl.exe" : "openssl";
  execFileSync(openssl, ["req", "-x509", "-newkey", "rsa:2048", "-keyout", key, "-out", cert, "-days", "1", "-nodes", "-subj", "/CN=localhost"], { stdio: "ignore" });
  return { dir, key: readFileSync(key), cert: readFileSync(cert) };
}

function startSmtp({ key, cert, auth = "ok", recipient = "ok" }) {
  const messages = [];
  const server = tls.createServer({ key, cert }, (socket) => {
    let buffer = "";
    let stage = "banner";
    let data = "";
    socket.write("220 mock.ivs.test ESMTP\r\n");
    socket.on("data", (part) => {
      buffer += part.toString("utf8");
      if (stage === "data") {
        data += buffer;
        buffer = "";
        if (data.includes("\r\n.\r\n")) {
          messages.push(data);
          stage = "done";
          socket.write("250 queued\r\n");
        }
        return;
      }
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (stage === "banner" && /^EHLO /i.test(line)) {
          stage = "auth";
          socket.write("250-mock.ivs.test\r\n250 AUTH LOGIN PLAIN\r\n");
        } else if (stage === "auth" && line === "AUTH LOGIN") {
          stage = "user";
          socket.write("334 VXNlcm5hbWU6\r\n");
        } else if (stage === "user") {
          stage = "pass";
          socket.write("334 UGFzc3dvcmQ6\r\n");
        } else if (stage === "pass") {
          if (auth === "fail") {
            stage = "fail";
            socket.write("535 5.7.8 Authentication failed\r\n");
          } else {
            stage = "mail";
            socket.write("235 2.7.0 Authentication successful\r\n");
          }
        } else if (stage === "mail" && /^MAIL FROM:/i.test(line)) {
          stage = "rcpt";
          socket.write("250 sender ok\r\n");
        } else if (stage === "rcpt" && /^RCPT TO:/i.test(line)) {
          if (recipient === "fail") socket.write("550 5.1.1 mailbox unavailable\r\n");
          else {
            stage = "data-wait";
            socket.write("250 recipient ok\r\n");
          }
        } else if (stage === "data-wait" && line === "DATA") {
          stage = "data";
          socket.write("354 go ahead\r\n");
        } else if (/^QUIT/i.test(line)) {
          socket.write("221 bye\r\n");
          socket.end();
        }
      }
    });
  });
  return { server, messages };
}

test("mail status needs password when SMTP login is set", () => {
  process.env.IVS_SMTP_HOST = "mail.example.test";
  process.env.IVS_MAIL_FROM = "site@example.test";
  process.env.IVS_SMTP_USER = "site@example.test";
  process.env.IVS_SMTP_PASS = "";
  const status = mailStatus();
  assert.equal(status.ready, false);
  assert.match(status.reason, /IVS_SMTP_PASS/);
});

test("mail error keeps SMTP reply", () => {
  assert.match(mailErrorMessage(new Error("Вход на почтовый сервер не удался: 535 5.7.8 Authentication failed")), /логин или пароль/);
  assert.match(mailErrorMessage(new Error("Почтовый сервер не принял получателя a@example.test: 550 5.1.1 mailbox unavailable")), /550/);
});

test("SMTP client sends a letter after AUTH LOGIN", async () => {
  const certs = makeCert();
  const mock = startSmtp(certs);
  const port = await listen(mock.server);
  process.env.IVS_SMTP_HOST = "127.0.0.1";
  process.env.IVS_SMTP_PORT = String(port);
  process.env.IVS_SMTP_SECURE = "1";
  process.env.IVS_SMTP_USER = "site@example.test";
  process.env.IVS_SMTP_PASS = "secret";
  process.env.IVS_MAIL_FROM = "site@example.test";
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
  try {
    await sendMail({ to: ["desk@example.test"], subject: "Проверка", text: "Текст письма" });
    assert.equal(mock.messages.length, 1);
    assert.match(mock.messages[0], /Subject:/);
  } finally {
    await close(mock.server);
    rmSync(certs.dir, { recursive: true, force: true });
    delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  }
});

test("SMTP client reports rejected login", async () => {
  const certs = makeCert();
  const mock = startSmtp({ ...certs, auth: "fail" });
  const port = await listen(mock.server);
  process.env.IVS_SMTP_HOST = "127.0.0.1";
  process.env.IVS_SMTP_PORT = String(port);
  process.env.IVS_SMTP_SECURE = "1";
  process.env.IVS_SMTP_USER = "site@example.test";
  process.env.IVS_SMTP_PASS = "wrong";
  process.env.IVS_MAIL_FROM = "site@example.test";
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
  try {
    await assert.rejects(() => sendMail({ to: ["desk@example.test"], subject: "Проверка", text: "Текст" }), /535/);
  } finally {
    await close(mock.server);
    rmSync(certs.dir, { recursive: true, force: true });
    delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  }
});

test("SMTP client reports rejected recipient", async () => {
  const certs = makeCert();
  const mock = startSmtp({ ...certs, recipient: "fail" });
  const port = await listen(mock.server);
  process.env.IVS_SMTP_HOST = "127.0.0.1";
  process.env.IVS_SMTP_PORT = String(port);
  process.env.IVS_SMTP_SECURE = "1";
  process.env.IVS_SMTP_USER = "site@example.test";
  process.env.IVS_SMTP_PASS = "secret";
  process.env.IVS_MAIL_FROM = "site@example.test";
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
  try {
    await assert.rejects(() => sendMail({ to: ["desk@example.test"], subject: "Проверка", text: "Текст" }), /550/);
  } finally {
    await close(mock.server);
    rmSync(certs.dir, { recursive: true, force: true });
    delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  }
});

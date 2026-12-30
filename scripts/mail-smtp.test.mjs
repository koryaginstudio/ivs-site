import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import net from "node:net";
import tls from "node:tls";
import { mailEnv, mailErrorMessage, mailFrom, mailStatus, sendMail, smtpUsesTls } from "../lib/admin/mail.ts";
import { readServerLog, redactSecrets, serverLogFile } from "../lib/admin/server-log.ts";

const previousDataDir = process.env.IVS_DATA_DIR;
const logRoot = mkdtempSync(join(tmpdir(), "ivs-mail-log-"));
process.env.IVS_DATA_DIR = logRoot;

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

function attachSmtp(socket, { messages, auth = "ok", recipient = "ok", sender = "ok", starttls = false, closeAfterReject = false, key, cert }) {
  let buffer = "";
  let stage = starttls ? "plain" : "banner";
  let data = "";
  let active = socket;
  active.write("220 mock.ivs.test ESMTP\r\n");
  const onData = (part) => {
    buffer += part.toString("utf8");
    if (stage === "data") {
      data += buffer;
      buffer = "";
      if (data.includes("\r\n.\r\n")) {
        messages.push(data);
        stage = "done";
        active.write("250 queued\r\n");
      }
      return;
    }
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if ((stage === "plain" || stage === "banner") && /^EHLO /i.test(line)) {
        if (stage === "plain") {
          stage = "starttls";
          active.write("250-mock.ivs.test\r\n250-STARTTLS\r\n250 AUTH LOGIN PLAIN\r\n");
        } else {
          stage = "auth";
          active.write("250-mock.ivs.test\r\n250 AUTH LOGIN PLAIN\r\n");
        }
      } else if (stage === "starttls" && /^STARTTLS/i.test(line)) {
        stage = "tls-wait";
        active.write("220 Ready to start TLS\r\n");
        active.removeListener("data", onData);
        const secure = new tls.TLSSocket(active, { isServer: true, key, cert });
        active = secure;
        buffer = "";
        stage = "banner";
        secure.on("data", onData);
      } else if (stage === "auth" && line === "AUTH LOGIN") {
        stage = "user";
        active.write("334 VXNlcm5hbWU6\r\n");
      } else if (stage === "user") {
        stage = "pass";
        active.write("334 UGFzc3dvcmQ6\r\n");
      } else if (stage === "pass") {
        if (auth === "fail" || auth === "fail-nocr") {
          stage = "fail";
          active.write(auth === "fail-nocr" ? "535 5.7.8 Authentication failed" : "535 5.7.8 Authentication failed\r\n");
          if (closeAfterReject || auth === "fail-nocr") active.end();
        } else {
          stage = "mail";
          active.write("235 2.7.0 Authentication successful\r\n");
        }
      } else if (stage === "mail" && /^MAIL FROM:/i.test(line)) {
        if (sender === "fail") {
          active.write("553 5.7.1 Sender address rejected\r\n");
          if (closeAfterReject) active.end();
        } else {
          stage = "rcpt";
          active.write("250 sender ok\r\n");
        }
      } else if (stage === "rcpt" && /^RCPT TO:/i.test(line)) {
        if (recipient === "fail") {
          active.write("550 5.1.1 mailbox unavailable\r\n");
          if (closeAfterReject) active.end();
        } else {
          stage = "data-wait";
          active.write("250 recipient ok\r\n");
        }
      } else if (stage === "data-wait" && line === "DATA") {
        stage = "data";
        active.write("354 go ahead\r\n");
      } else if (/^QUIT/i.test(line)) {
        active.write("221 bye\r\n");
        active.end();
      }
    }
  };
  active.on("data", onData);
}

function startSmtp({ key, cert, auth = "ok", recipient = "ok", sender = "ok", closeAfterReject = false }) {
  const messages = [];
  const server = tls.createServer({ key, cert }, (socket) => {
    attachSmtp(socket, { messages, auth, recipient, sender, closeAfterReject, key, cert });
  });
  return { server, messages };
}

function startStarttlsSmtp({ key, cert, auth = "ok", recipient = "ok" }) {
  const messages = [];
  const server = net.createServer((socket) => {
    attachSmtp(socket, { messages, auth, recipient, starttls: true, key, cert });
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

test("mail env strips wrapping quotes and spaces", () => {
  assert.equal(mailEnv("  'mail.example.test'  "), "mail.example.test");
  assert.equal(mailEnv('"site@example.test"'), "site@example.test");
  assert.equal(mailEnv("  secret  "), "secret");
  process.env.IVS_SMTP_HOST = " 'mail.example.test' ";
  process.env.IVS_MAIL_FROM = '"site@example.test"';
  process.env.IVS_SMTP_USER = "'site@example.test'";
  process.env.IVS_SMTP_PASS = "'secret'";
  const status = mailStatus();
  assert.equal(status.ready, true);
  assert.equal(status.detail, "mail.example.test");
  assert.equal(mailFrom(), "site@example.test");
});

test("port 465 uses TLS and port 587 uses STARTTLS", () => {
  assert.equal(smtpUsesTls(465, ""), true);
  assert.equal(smtpUsesTls(465, "0"), true);
  assert.equal(smtpUsesTls(587, "1"), false);
  assert.equal(smtpUsesTls(587, ""), false);
  assert.equal(smtpUsesTls(2525, "'1'"), true);
});

test("mail error keeps SMTP reply", () => {
  const auth = mailErrorMessage(new Error("Вход на почтовый сервер не удался: 535 5.7.8 Authentication failed"));
  assert.match(auth, /логин или пароль/);
  assert.match(auth, /535 5\.7\.8 Authentication failed/);
  assert.doesNotMatch(auth, /^Письмо не ушло\. Проверьте настройки почты на сервере\.$/);
  const staged = mailErrorMessage(new Error("этап AUTH, код 535, ответ сервера: 535 5.7.8 Authentication failed. Вход на почтовый сервер не удался"));
  assert.match(staged, /этап AUTH/);
  assert.match(staged, /код 535/);
  assert.match(staged, /Authentication failed/);
  const recipient = mailErrorMessage(new Error("Почтовый сервер не принял получателя a@example.test: 550 5.1.1 mailbox unavailable"));
  assert.match(recipient, /550/);
  const dns = mailErrorMessage(new Error("Не удалось подключиться к mail.example.test:465. ENOTFOUND getaddrinfo ENOTFOUND mail.example.test"));
  assert.match(dns, /Не найден адрес почтового сервера/);
  assert.match(dns, /ENOTFOUND/);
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
    await assert.rejects(
      () => sendMail({ to: ["desk@example.test"], subject: "Проверка", text: "Текст" }),
      /этап AUTH, код 535, ответ сервера: 535/,
    );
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
    await assert.rejects(
      () => sendMail({ to: ["desk@example.test"], subject: "Проверка", text: "Текст" }),
      /этап RCPT TO, код 550, ответ сервера: 550/,
    );
  } finally {
    await close(mock.server);
    rmSync(certs.dir, { recursive: true, force: true });
    delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  }
});

test("SMTP client keeps reply when server closes without newline", async () => {
  const certs = makeCert();
  const mock = startSmtp({ ...certs, auth: "fail-nocr" });
  const port = await listen(mock.server);
  process.env.IVS_SMTP_HOST = "127.0.0.1";
  process.env.IVS_SMTP_PORT = String(port);
  process.env.IVS_SMTP_SECURE = "1";
  process.env.IVS_SMTP_USER = "site@example.test";
  process.env.IVS_SMTP_PASS = "wrong-secret";
  process.env.IVS_MAIL_FROM = "site@example.test";
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
  try {
    await assert.rejects(
      () => sendMail({ to: ["desk@example.test"], subject: "Проверка", text: "Текст" }),
      /этап AUTH, код 535, ответ сервера: 535 5\.7\.8 Authentication failed/,
    );
    const log = readServerLog().map((item) => item.message).join("\n");
    assert.match(log, /отказ SMTP: этап AUTH, код 535, ответ сервера: 535/);
    assert.doesNotMatch(log, /wrong-secret/);
    const shown = mailErrorMessage(new Error("этап AUTH, код 535, ответ сервера: 535 5.7.8 Authentication failed"));
    assert.match(shown, /этап AUTH/);
    assert.match(shown, /код 535/);
  } finally {
    await close(mock.server);
    rmSync(certs.dir, { recursive: true, force: true });
    delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  }
});

test("SMTP client reports rejected sender with reply code", async () => {
  const certs = makeCert();
  const mock = startSmtp({ ...certs, sender: "fail", closeAfterReject: true });
  const port = await listen(mock.server);
  process.env.IVS_SMTP_HOST = "127.0.0.1";
  process.env.IVS_SMTP_PORT = String(port);
  process.env.IVS_SMTP_SECURE = "1";
  process.env.IVS_SMTP_USER = "site@example.test";
  process.env.IVS_SMTP_PASS = "secret";
  process.env.IVS_MAIL_FROM = "site@example.test";
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
  try {
    await assert.rejects(
      () => sendMail({ to: ["desk@example.test"], subject: "Проверка", text: "Текст" }),
      /этап MAIL FROM, код 553, ответ сервера: 553/,
    );
    const log = readServerLog().map((item) => item.message).join("\n");
    assert.match(log, /отказ SMTP: этап MAIL FROM, код 553/);
  } finally {
    await close(mock.server);
    rmSync(certs.dir, { recursive: true, force: true });
    delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  }
});

test("SMTP client strips quoted env and sends over STARTTLS", async () => {
  const certs = makeCert();
  const mock = startStarttlsSmtp(certs);
  const port = await listen(mock.server);
  process.env.IVS_SMTP_HOST = "'127.0.0.1'";
  process.env.IVS_SMTP_PORT = "'" + port + "'";
  delete process.env.IVS_SMTP_SECURE;
  process.env.IVS_SMTP_USER = "'site@example.test'";
  process.env.IVS_SMTP_PASS = "'secret'";
  process.env.IVS_MAIL_FROM = "'site@example.test'";
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
  try {
    await sendMail({ to: ["desk@example.test"], subject: "Проверка", text: "Текст письма" });
    assert.equal(mock.messages.length, 1);
  } finally {
    await close(mock.server);
    rmSync(certs.dir, { recursive: true, force: true });
    delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
    delete process.env.IVS_SMTP_SECURE;
  }
});

test("mail log records SMTP dialogue without secrets", async () => {
  const certs = makeCert();
  const mock = startSmtp(certs);
  const port = await listen(mock.server);
  process.env.IVS_SMTP_HOST = "127.0.0.1";
  process.env.IVS_SMTP_PORT = String(port);
  process.env.IVS_SMTP_SECURE = "1";
  process.env.IVS_SMTP_USER = "site@example.test";
  process.env.IVS_SMTP_PASS = "secret-pass";
  process.env.IVS_MAIL_FROM = "site@example.test";
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
  try {
    await sendMail({ to: ["desk@example.test"], subject: "Проверка журнала", text: "Текст письма" });
    const log = readServerLog().map((item) => item.message).join("\n");
    const file = readFileSync(serverLogFile(), "utf8");
    assert.match(log, /SMTP 127\.0\.0\.1:/);
    assert.match(log, /TLS сразу: да/);
    assert.match(log, /приветствие SMTP: 220/);
    assert.match(log, /AUTH: вход принят/);
    assert.match(log, /MAIL FROM:<site@example.test>/);
    assert.match(log, /RCPT TO:<desk@example.test>/);
    assert.match(log, /клиент: DATA/);
    assert.match(log, /успех за /);
    assert.doesNotMatch(log, /secret-pass/);
    assert.doesNotMatch(file, /secret-pass/);
    assert.doesNotMatch(log, /AUTH PLAIN [A-Za-z0-9+/=]{8,}/);
  } finally {
    await close(mock.server);
    rmSync(certs.dir, { recursive: true, force: true });
    delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  }
});

test("mail log records rejected AUTH without password", async () => {
  const certs = makeCert();
  const mock = startSmtp({ ...certs, auth: "fail" });
  const port = await listen(mock.server);
  process.env.IVS_SMTP_HOST = "127.0.0.1";
  process.env.IVS_SMTP_PORT = String(port);
  process.env.IVS_SMTP_SECURE = "1";
  process.env.IVS_SMTP_USER = "site@example.test";
  process.env.IVS_SMTP_PASS = "wrong-secret";
  process.env.IVS_MAIL_FROM = "site@example.test";
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
  try {
    await assert.rejects(() => sendMail({ to: ["desk@example.test"], subject: "Проверка", text: "Текст" }), /535/);
    const log = readServerLog().map((item) => item.message).join("\n");
    assert.match(log, /отказ SMTP: этап AUTH, код 535, ответ сервера: 535/);
    assert.match(log, /ошибка/);
    assert.doesNotMatch(log, /wrong-secret/);
  } finally {
    await close(mock.server);
    rmSync(certs.dir, { recursive: true, force: true });
    delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  }
});

test("redactSecrets hides SMTP password", () => {
  process.env.IVS_SMTP_PASS = "hidden-secret";
  assert.equal(redactSecrets("login failed hidden-secret"), "login failed ***");
  assert.match(redactSecrets("AUTH PLAIN AGFkbWluAHNlY3JldA=="), /AUTH PLAIN \*\*\*/);
});

test.after(() => {
  rmSync(logRoot, { recursive: true, force: true });
  if (previousDataDir === undefined) delete process.env.IVS_DATA_DIR;
  else process.env.IVS_DATA_DIR = previousDataDir;
});

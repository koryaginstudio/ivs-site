import "server-only";
import { spawn } from "node:child_process";
import net from "node:net";
import tls from "node:tls";

const emailAddress = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

export type MailAttachment = { filename: string; contentType: string; bytes: Buffer };
export type MailMessage = { to: string[]; subject: string; text: string; attachments?: MailAttachment[] };
export type MailStatus = {
  ready: boolean;
  mode: "smtp" | "sendmail" | "none";
  detail: string;
  reason: string;
};

export function mailEnv(value: string | undefined) {
  let text = (value ?? "").replace(/^\uFEFF/, "").trim();
  if (text.length >= 2) {
    const first = text[0];
    const last = text[text.length - 1];
    if ((first === "'" && last === "'") || (first === '"' && last === '"')) {
      text = text.slice(1, -1).trim();
    }
  }
  return text;
}

const trim = mailEnv;

export function smtpUsesTls(port: number, secureFlag = "") {
  if (port === 465) return true;
  if (port === 587) return false;
  const flag = mailEnv(secureFlag).toLowerCase();
  return flag === "1" || flag === "true" || flag === "yes";
}

export function mailFrom() {
  return trim(process.env.IVS_MAIL_FROM) || trim(process.env.IVS_REGISTRATION_FROM);
}

export function mailStatus(): MailStatus {
  const from = mailFrom();
  const smtpHost = trim(process.env.IVS_SMTP_HOST);
  const sendmail = trim(process.env.IVS_SENDMAIL_PATH);
  const user = trim(process.env.IVS_SMTP_USER);
  const pass = trim(process.env.IVS_SMTP_PASS);
  if (smtpHost) {
    if (!from || !emailAddress.test(from)) {
      return { ready: false, mode: "smtp", detail: smtpHost, reason: "Не задан корректный адрес отправителя IVS_MAIL_FROM." };
    }
    if (user && !pass) {
      return { ready: false, mode: "smtp", detail: smtpHost, reason: "Задан логин SMTP, но нет пароля IVS_SMTP_PASS. После правки перезапустите сайт." };
    }
    return { ready: true, mode: "smtp", detail: smtpHost, reason: "" };
  }
  if (sendmail.startsWith("/") && from && emailAddress.test(from)) {
    return { ready: true, mode: "sendmail", detail: sendmail, reason: "" };
  }
  return { ready: false, mode: "none", detail: "", reason: "Почта на сервере ещё не настроена. Заявки сохраняются, письма не уходят." };
}

export function publicOrigin() {
  return trim(process.env.IVS_PUBLIC_ORIGIN).replace(/\/$/, "");
}

function encodeHeader(value: string) {
  return "=?UTF-8?B?" + Buffer.from(value).toString("base64") + "?=";
}

function wrapBase64(value: Buffer | string) {
  const raw = Buffer.isBuffer(value) ? value.toString("base64") : Buffer.from(value).toString("base64");
  return raw.match(/.{1,76}/g)?.join("\r\n") || "";
}

function safeName(value: string) {
  return value.replace(/["\r\n]/g, "").slice(0, 120) || "file";
}

function smtpReply(text: string) {
  return text.replace(/\s+/g, " ").trim().slice(0, 180);
}

function failSmtp(step: string, reply?: { code: number; text: string }): never {
  const detail = reply ? smtpReply(reply.text) : "";
  throw new Error(detail ? step + ": " + detail : step);
}

function withRawReason(summary: string, raw: string) {
  const detail = raw.replace(/\s+/g, " ").trim().slice(0, 400);
  if (!detail) return summary;
  if (summary.includes(detail)) return summary;
  return summary.replace(/\.$/, "") + ". " + detail;
}

export function mailErrorMessage(error: unknown) {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  const text = raw.replace(/\s+/g, " ").trim();
  const lower = text.toLowerCase();
  if (!text) return "Письмо не ушло. Почтовый сервер не вернул причину.";
  if (text.startsWith("Письмо не ушло.")) return text.slice(0, 420);
  if (/enotfound|getaddrinfo|не найден адрес/i.test(text)) {
    return withRawReason("Письмо не ушло. Не найден адрес почтового сервера. Проверьте IVS_SMTP_HOST.", text);
  }
  if (/econnrefused|отказал в соединении/i.test(text)) {
    return withRawReason("Письмо не ушло. Почтовый сервер отказал в соединении. Проверьте хост, порт и доступ с сервера сайта.", text);
  }
  if (/etimedout|не ответил|timeout/i.test(text)) {
    return withRawReason("Письмо не ушло. Почтовый сервер не ответил. Проверьте хост, порт и доступ с сервера сайта.", text);
  }
  if (/econnreset|оборвал/i.test(text)) {
    return withRawReason("Письмо не ушло. Соединение с почтовым сервером оборвалось. Проверьте порт 465 или 587 и доступ с сервера сайта.", text);
  }
  if (/certificate|cert_|unable to verify|altname|self[- ]signed|сертификат/i.test(lower)) {
    return withRawReason("Письмо не ушло. Сертификат почтового сервера не подошёл.", text);
  }
  if (/^535\b|authentication|логин|парол/i.test(text) || /вход на почтовый сервер/i.test(text)) {
    return withRawReason("Письмо не ушло. Почтовый сервер не принял логин или пароль.", text);
  }
  return withRawReason("Письмо не ушло.", text);
}

function buildMessage(from: string, message: MailMessage) {
  const recipients = [...new Set(message.to.map((item) => item.trim()).filter((item) => emailAddress.test(item)))];
  if (!recipients.length) throw new Error("Не указаны адресаты письма");
  const boundary = "ivs-" + Date.now().toString(16);
  const headers = [
    "From: " + from,
    "To: " + recipients.join(", "),
    "Subject: " + encodeHeader(message.subject),
    "Date: " + new Date().toUTCString(),
    "MIME-Version: 1.0",
  ];
  if (!message.attachments?.length) {
    return {
      recipients,
      raw: [...headers, "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrapBase64(message.text), ""].join("\r\n"),
    };
  }
  const parts = [
    "--" + boundary,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    wrapBase64(message.text),
  ];
  for (const file of message.attachments) {
    const filename = safeName(file.filename);
    parts.push(
      "--" + boundary,
      "Content-Type: " + file.contentType + "; name=\"" + filename + "\"",
      "Content-Transfer-Encoding: base64",
      "Content-Disposition: attachment; filename=\"" + filename + "\"",
      "",
      wrapBase64(file.bytes),
    );
  }
  parts.push("--" + boundary + "--", "");
  return {
    recipients,
    raw: [...headers, "Content-Type: multipart/mixed; boundary=\"" + boundary + "\"", "", ...parts].join("\r\n"),
  };
}

function smtpReader(socket: net.Socket) {
  let buffer = "";
  const replies: Array<{ code: number; text: string }> = [];
  const waiters: Array<(value: { code: number; text: string }) => void> = [];
  const failers: Array<(error: Error) => void> = [];
  const fail = (error: Error) => {
    while (failers.length) failers.shift()?.(error);
  };
  const flush = () => {
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    let chunk = "";
    for (const line of lines) {
      chunk += line + "\n";
      if (/^\d{3} /.test(line)) {
        const reply = { code: Number(line.slice(0, 3)), text: chunk };
        const waiter = waiters.shift();
        if (waiter) waiter(reply);
        else replies.push(reply);
        chunk = "";
      }
    }
  };
  socket.on("data", (part) => {
    buffer += part.toString("utf8");
    flush();
  });
  socket.on("error", (error) => fail(error));
  socket.on("close", () => fail(new Error("Почтовый сервер закрыл соединение")));
  const next = () => new Promise<{ code: number; text: string }>((resolve, reject) => {
    const ready = replies.shift();
    if (ready) resolve(ready);
    else {
      waiters.push(resolve);
      failers.push(reject);
    }
  });
  return next;
}

async function smtpCommand(socket: net.Socket, next: () => Promise<{ code: number; text: string }>, command: string | null, ok: number[], step: string) {
  if (command !== null) socket.write(command + "\r\n");
  const response = await next();
  if (!ok.includes(response.code)) failSmtp(step, response);
  return response;
}

function connectError(error: unknown, host: string, port: number) {
  const err = error instanceof Error ? error : new Error(String(error ?? ""));
  const code = "code" in err && typeof err.code === "string" ? err.code + " " : "";
  const text = (err.message || String(error ?? "")).trim();
  return new Error("Не удалось подключиться к " + host + ":" + port + ". " + (code + text).trim());
}

function tlsOptions(host: string, port?: number) {
  return net.isIP(host) ? { host, port } : { host, port, servername: host };
}

async function openSocket(host: string, port: number, secure: boolean) {
  const socket = secure ? tls.connect(tlsOptions(host, port)) : net.connect({ host, port });
  socket.setTimeout(15000, () => socket.destroy(new Error("Почтовый сервер не ответил")));
  try {
    await new Promise<void>((resolve, reject) => {
      socket.once(secure ? "secureConnect" : "connect", () => resolve());
      socket.once("error", reject);
    });
  } catch (error) {
    socket.destroy();
    throw connectError(error, host, port);
  }
  return socket;
}

async function upgradeTls(socket: net.Socket, host: string) {
  const secure = tls.connect({ socket, ...tlsOptions(host) });
  secure.setTimeout(15000, () => secure.destroy(new Error("Почтовый сервер не ответил")));
  try {
    await new Promise<void>((resolve, reject) => {
      secure.once("secureConnect", () => resolve());
      secure.once("error", reject);
    });
  } catch (error) {
    secure.destroy();
    throw connectError(error, host, 0);
  }
  return secure;
}

function smtpHeloName() {
  const domain = mailFrom().split("@")[1];
  return domain || "ivs-site.local";
}

async function smtpAuth(socket: net.Socket, next: () => Promise<{ code: number; text: string }>, user: string, pass: string, ehlo: string) {
  const caps = ehlo.toUpperCase();
  const plainOnly = /\bAUTH\b[^\n]*\bPLAIN\b/.test(caps) && !/\bLOGIN\b/.test(caps);
  if (!plainOnly) {
    socket.write("AUTH LOGIN\r\n");
    const challenge = await next();
    if (challenge.code === 334) {
      await smtpCommand(socket, next, Buffer.from(user).toString("base64"), [334], "Почтовый сервер не принял логин");
      await smtpCommand(socket, next, Buffer.from(pass).toString("base64"), [235], "Вход на почтовый сервер не удался");
      return;
    }
    if (challenge.code === 235) return;
    if (![500, 502, 504].includes(challenge.code)) failSmtp("Вход на почтовый сервер не удался", challenge);
  }
  const token = Buffer.from("\u0000" + user + "\u0000" + pass).toString("base64");
  await smtpCommand(socket, next, "AUTH PLAIN " + token, [235], "Вход на почтовый сервер не удался");
}

async function sendSmtp(from: string, recipients: string[], raw: string) {
  const host = trim(process.env.IVS_SMTP_HOST);
  const port = Number(trim(process.env.IVS_SMTP_PORT) || "587");
  const user = trim(process.env.IVS_SMTP_USER);
  const pass = trim(process.env.IVS_SMTP_PASS);
  const secure = smtpUsesTls(port, process.env.IVS_SMTP_SECURE);
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Некорректная настройка SMTP");

  let socket = await openSocket(host, port, secure);
  let next = smtpReader(socket);
  try {
    await smtpCommand(socket, next, null, [220], "Почтовый сервер не поздоровался");
    let ehlo = await smtpCommand(socket, next, "EHLO " + smtpHeloName(), [250], "Почтовый сервер отклонил EHLO");
    if (!secure) {
      await smtpCommand(socket, next, "STARTTLS", [220], "Почтовый сервер не включил шифрование");
      socket = await upgradeTls(socket, host);
      next = smtpReader(socket);
      ehlo = await smtpCommand(socket, next, "EHLO " + smtpHeloName(), [250], "Почтовый сервер отклонил EHLO");
    }
    if (user) await smtpAuth(socket, next, user, pass, ehlo.text);
    await smtpCommand(socket, next, "MAIL FROM:<" + from + ">", [250], "Почтовый сервер не принял отправителя");
    for (const recipient of recipients) await smtpCommand(socket, next, "RCPT TO:<" + recipient + ">", [250, 251], "Почтовый сервер не принял получателя " + recipient);
    await smtpCommand(socket, next, "DATA", [354], "Почтовый сервер не принял письмо");
    socket.write(raw.replace(/^\./gm, "..") + "\r\n.\r\n");
    await smtpCommand(socket, next, null, [250], "Почтовый сервер не сохранил письмо");
    socket.write("QUIT\r\n");
  } finally {
    socket.end();
  }
}

async function sendSendmail(raw: string) {
  const executable = trim(process.env.IVS_SENDMAIL_PATH);
  if (!executable.startsWith("/")) throw new Error("Некорректная настройка почтового транспорта");
  await new Promise<void>((resolve, reject) => {
    const child = spawn(/*turbopackIgnore: true*/ executable, ["-t", "-oi"], { stdio: ["pipe", "ignore", "ignore"] });
    const timer = setTimeout(() => { child.kill(); reject(new Error("Почтовый сервер не ответил")); }, 8000);
    child.once("error", (error) => { clearTimeout(timer); reject(error); });
    child.stdin.on("error", (error) => { clearTimeout(timer); reject(error); });
    child.once("close", (code) => { clearTimeout(timer); code === 0 ? resolve() : reject(new Error("Почтовый сервер отклонил сообщение")); });
    child.stdin.end(raw);
  });
}

export async function sendMail(message: MailMessage) {
  const status = mailStatus();
  const from = mailFrom();
  if (!status.ready || !from) throw new Error(status.reason || "Почта на сервере ещё не настроена");
  const built = buildMessage(from, message);
  if (status.mode === "smtp") await sendSmtp(from, built.recipients, built.raw);
  else await sendSendmail(built.raw);
}
